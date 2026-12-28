/* ==========================================================================
   Englisch (Klasse 4, Insel „English Corner“): handgeschriebene Daten.
   LT.k4.ed = { V, byEn, TOPICS, HOM, SYN, NAMES, LEX, MISS, QA, SIT, TEXTS, … }
   Varietät: BRITISCH durchgängig (colour, Mum, have got, football, grey, favourite, autumn, litre, film, Maths/PE). Amerikanische Formen (color, soccer, gray,
   fall, movie …) stehen nirgends, auch nicht als Ablenker.
   Quellen und Auswahl: Themen nach LehrplanPLUS Bayern Englisch 3/4 (Freunde und Familie, Schule, Freizeit und Feste, Einkaufen) und der Konkretisierung
   (Körper/Kleidung/Befinden, Essen und Trinken, Natur, Haus und Wohnung, Reiseland England). Eine Wortliste des Lehrplans war im Netz nicht abrufbar:
   die Wörter sind eine eigene Auswahl des Grundwortschatzes (Stufe lv 1 = sehr häufig/Anfangsunterricht … 4 = seltener/länger).
   Jedes Wort: en (Grundform), de (EINE Übersetzung, in der ganzen Liste einmalig), pos, topic, lv, Beispielsatz, optional pic (nur eindeutige Bilder).
   pos: n Nomen (zählbar), nu Nomen (nicht zählbar), np Nomen (nur Mehrzahl), v Verb, adj, adv, prep, num, x Gruß/Redewendung, prop Eigenname.
   Optionen: pl unregelmäßige Mehrzahl, cap groß geschrieben (Eigennamen, Wochentage, Monate, Fächer …), syn Gruppe bedeutungsgleicher
   Wörter (nie zusammen als Auswahl; weitere Paare in ED.SYN), gleich klingende Wörter stehen in ED.HOM, grp Gruppe überlappender Bildinhalte (nie zusammen bei Bildaufgaben), rev:0 nicht Deutsch→Englisch fragen (deutsches Wort passt zu mehreren), col Farbwert.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const K = LT.k4;
  const ED = (K.ed = {});

  /* ---- Themen (Anzeige) ---- */
  ED.TOPICS = {
    greet: 'Begrüßen, Höflichkeit und Befinden', num: 'Zahlen', col: 'Farben', fam: 'Familie und Freunde', ani: 'Tiere', school: 'Schule',
    food: 'Essen und Trinken', cloth: 'Kleidung', weather: 'Wetter und Natur', time: 'Tage, Monate, Zeit', hobby: 'Freizeit und Sport', body: 'Körper',
    house: 'Haus und Zimmer', town: 'Stadt und Verkehr', shop: 'Einkaufen', fest: 'Feste und Geburtstag', verb: 'Tätigkeiten', adj: 'Wie ist es?', land: 'Länder', job: 'Berufe und Arbeit',
  };

  const rows = [];
  /** topic, pos, lv, Zeilen [en, de, Beispielsatz, pic?, Optionen?] */
  function T(topic, pos, lv, list) {
    list.forEach((r) => {
      const o = Object.assign({ en: r[0], de: r[1], ex: r[2], pos, topic, lv }, r[4] || {});
      if (r[3]) o.pic = r[3];
      rows.push(o);
    });
  }

  /* ======================= Begrüßen, Höflichkeit, Befinden ======================= */
  T('greet', 'x', 1, [
    ['hello', 'hallo', 'Hello, I am Tom.', null],
    ['goodbye', 'auf Wiedersehen', 'Goodbye, Mrs Brown.'],
    ['bye', 'tschüs', 'Bye, see you tomorrow!', null],
    ['good morning', 'guten Morgen', 'Good morning, class!'],
    ['good night', 'gute Nacht', 'Good night, Mum.'],
    ['please', 'bitte', 'Can I have a pencil, please?', null, { rev: 0 }],
    ['thank you', 'danke', 'Thank you very much.'],
    ['sorry', 'tut mir leid', 'Sorry, I am late.'],
    ['yes', 'ja', 'Yes, I like pizza.'],
    ['no', 'nein', 'No, thank you.', null],
  ]);
  T('greet', 'x', 2, [
    ['good evening', 'guten Abend', 'Good evening, Mr Green.'],
    ['welcome', 'willkommen', 'Welcome to our school!'],
    ['happy birthday', 'alles Gute zum Geburtstag', 'Happy birthday, Anna!'],
  ]);
  T('adj', 'adj', 1, [
    ['happy', 'glücklich', 'I am happy today.'],
    ['sad', 'traurig', 'The girl is sad.'],
    ['tired', 'müde', 'My dad is tired.'],
    ['hungry', 'hungrig', 'I am hungry.'],
    ['thirsty', 'durstig', 'The dog is thirsty.'],
    ['fine', 'prima', 'I am fine, thank you.'],
    ['good', 'gut', 'This is a good book.'],
    ['bad', 'schlecht', 'The weather is bad today.'],
    ['big', 'groß', 'We have got a big garden.'],
    ['small', 'klein', 'I have got a small bag.'],
    ['new', 'neu', 'I have got a new pen.'],
    ['old', 'alt', 'My grandpa is very old.'],
    ['hot', 'heiß', 'The soup is hot.'],
    ['cold', 'kalt', 'The milk is cold.'],
    ['nice', 'nett', 'Our teacher is nice.'],
  ]);
  T('adj', 'adj', 2, [
    ['angry', 'wütend', 'The boy is angry.'],
    ['ill', 'krank', 'My sister is ill today.'],
    ['young', 'jung', 'My aunt is young.'],
    ['long', 'lang', 'She has got long hair.'],
    ['short', 'kurz', 'The story is short.'],
    ['fast', 'schnell', 'A tiger is fast.'],
    ['slow', 'langsam', 'The snail is slow.'],
    ['funny', 'lustig', 'The film is funny.'],
    ['easy', 'leicht', 'The test is easy.'],
    ['beautiful', 'schön', 'London is a beautiful city.'],
  ]);
  T('adj', 'adj', 3, [
    ['difficult', 'schwierig', 'This question is difficult.'],
    ['strong', 'stark', 'The elephant is strong.'],
    ['clean', 'sauber', 'My room is clean.'],
    ['dirty', 'schmutzig', 'My shoes are dirty.'],
    ['cheap', 'billig', 'The apples are cheap.'],
    ['expensive', 'teuer', 'The bike is expensive.'],
    ['favourite', 'Lieblings-', 'Pizza is my favourite food.', null, { rev: 0 }],
  ]);

  /* ======================= Zahlen ======================= */
  T('num', 'num', 1, [
    ['one', 'eins', 'I have got one brother.', null],
    ['two', 'zwei', 'Two cats are on the sofa.', null],
    ['three', 'drei', 'I can see three birds.'],
    ['four', 'vier', 'The table has four legs.', null],
    ['five', 'fünf', 'My hand has five fingers.'],
    ['six', 'sechs', 'There are six eggs in the box.'],
    ['seven', 'sieben', 'A week has seven days.'],
    ['eight', 'acht', 'I am eight years old.', null],
    ['nine', 'neun', 'Nine children are in the room.'],
    ['ten', 'zehn', 'I can count to ten.'],
  ]);
  T('num', 'num', 2, [
    ['eleven', 'elf', 'A football team has eleven players.'],
    ['twelve', 'zwölf', 'There are twelve months in a year.'],
    ['twenty', 'zwanzig', 'We have twenty pupils in our class.'],
    ['hundred', 'hundert', 'A hundred is a big number.', null, { rev: 1 }],
  ]);

  /* ======================= Farben ======================= */
  const COL = (en, de, ex, hex) => [en, de, ex, null, { col: hex }];
  T('col', 'adj', 1, [
    COL('red', 'rot', 'The apple is red.', '#e03131'),
    COL('blue', 'blau', 'The sky is blue.', '#1c7ed6'),
    COL('green', 'grün', 'The frog is green.', '#2f9e44'),
    COL('yellow', 'gelb', 'The sun is yellow.', '#fcc419'),
    COL('black', 'schwarz', 'I have got a black cat.', '#212529'),
    COL('white', 'weiß', 'Snow is white.', '#f8f9fa'),
    COL('brown', 'braun', 'The bear is brown.', '#8b5a2b'),
    COL('pink', 'rosa', 'She has a pink bag.', '#ff8fb8'),
    COL('purple', 'lila', 'I like the purple dress.', '#8e44ad'),
    COL('grey', 'grau', 'The elephant is grey.', '#9aa0a6'),
  ]);
  ED.COLHOM = { blue: 'blew' };

  /* ======================= Familie und Freunde ======================= */
  T('fam', 'n', 1, [
    ['mother', 'Mutter', 'My mother is a doctor.', null, { syn: 'mother', grp: 'person' }],
    ['father', 'Vater', 'My father is in the garden.', null, { syn: 'father', grp: 'person' }],
    ['mum', 'Mama', 'My mum makes pizza.', null, { syn: 'mother', grp: 'person' }],
    ['dad', 'Papa', 'My dad can swim.', null, { syn: 'father', grp: 'person' }],
    ['brother', 'Bruder', 'My brother is six.', null, { grp: 'person' }],
    ['sister', 'Schwester', 'My sister likes dogs.', null, { grp: 'person' }],
    ['baby', 'Baby', 'The baby is asleep.', '👶', { grp: 'person' }],
    ['friend', 'Freund(in)', 'Ben is my friend.', null, { grp: 'person' }],
    ['boy', 'Junge', 'The boy has got a ball.', '👦', { grp: 'person' }],
    ['girl', 'Mädchen', 'The girl is reading.', '👧', { grp: 'person' }],
  ]);
  T('fam', 'n', 2, [
    ['grandma', 'Oma', 'My grandma lives in Munich.', null, { grp: 'person' }],
    ['grandpa', 'Opa', 'My grandpa has got a garden.', null, { grp: 'person' }],
    ['man', 'Mann', 'The man is in the car.', '👨', { pl: 'men', grp: 'person' }],
    ['woman', 'Frau', 'The woman is a teacher.', '👩', { pl: 'women', grp: 'person' }],
    ['child', 'Kind', 'The child is five years old.', null, { pl: 'children', grp: 'person' }],
    ['family', 'Familie', 'I have got a big family.', null, { grp: 'person' }],
  ]);
  T('fam', 'n', 3, [
    ['aunt', 'Tante', 'My aunt lives in London.', null, { grp: 'person' }],
    ['uncle', 'Onkel', 'My uncle has got a boat.', null, { grp: 'person' }],
  ]);
  T('fam', 'np', 3, [['parents', 'Eltern', 'My parents are at work.', null, { grp: 'person' }]]);

  /* ======================= Tiere ======================= */
  T('ani', 'n', 1, [
    ['dog', 'Hund', 'The dog is in the garden.', '🐶'],
    ['cat', 'Katze', 'The cat is on the sofa.', '🐱'],
    ['horse', 'Pferd', 'The horse is brown.', '🐴'],
    ['cow', 'Kuh', 'The cow likes grass.', '🐮'],
    ['pig', 'Schwein', 'The pig is pink.', '🐷'],
    ['sheep', 'Schaf', 'The sheep is white.', '🐑', { pl: 'sheep' }],
    ['duck', 'Ente', 'The duck is on the lake.', '🦆'],
    ['rabbit', 'Kaninchen', 'The rabbit eats a carrot.', '🐰'],
    ['frog', 'Frosch', 'The frog is green.', '🐸'],
    ['bear', 'Bär', 'The bear is big and brown.', '🐻'],
    ['elephant', 'Elefant', 'The elephant is grey.', '🐘'],
    ['lion', 'Löwe', 'The lion is strong.', '🦁'],
    ['monkey', 'Affe', 'The monkey likes bananas.', '🐵'],
    ['bird', 'Vogel', 'The bird is in the tree.'],
    ['fish', 'Fisch', 'My fish is red and white.', null, { pl: 'fish' }],
    ['mouse', 'Maus', 'The mouse is small.', null, { pl: 'mice' }],
    ['pet', 'Haustier', 'My pet is a hamster.'],
  ]);
  T('ani', 'n', 2, [
    ['tiger', 'Tiger', 'The tiger is fast.', '🐯'],
    ['giraffe', 'Giraffe', 'The giraffe has a long neck.', '🦒'],
    ['zebra', 'Zebra', 'The zebra is black and white.', '🦓'],
    ['penguin', 'Pinguin', 'The penguin cannot fly.', '🐧'],
    ['owl', 'Eule', 'The owl is awake at night.', '🦉'],
    ['spider', 'Spinne', 'The spider is on the wall.', '🕷️'],
    ['butterfly', 'Schmetterling', 'The butterfly is yellow.', '🦋', { pl: 'butterflies' }],
    ['bee', 'Biene', 'The bee likes flowers.', '🐝'],
    ['snake', 'Schlange', 'The snake is long.', '🐍'],
    ['hamster', 'Hamster', 'My hamster is small.', '🐹'],
    ['fox', 'Fuchs', 'The fox is red.', '🦊', { pl: 'foxes' }],
  ]);
  T('ani', 'n', 3, [
    ['whale', 'Wal', 'The whale is very big.', '🐳'],
    ['dolphin', 'Delfin', 'The dolphin can jump.', '🐬'],
    ['shark', 'Hai', 'The shark is in the sea.', '🦈'],
    ['parrot', 'Papagei', 'The parrot can talk.', '🦜'],
    ['crocodile', 'Krokodil', 'The crocodile has got big teeth.', '🐊'],
    ['kangaroo', 'Känguru', 'The kangaroo can jump.', '🦘', { pl: 'kangaroos' }],
    ['squirrel', 'Eichhörnchen', 'The squirrel is in the tree.'],
    ['hedgehog', 'Igel', 'The hedgehog is small.', '🦔'],
    ['goat', 'Ziege', 'The goat is on the hill.', '🐐'],
    ['octopus', 'Oktopus', 'The octopus lives in the sea.', '🐙', { pl: 'octopuses' }],
    ['snail', 'Schnecke', 'The snail is slow.', '🐌'],
    ['ant', 'Ameise', 'The ant is very small.', '🐜'],
  ]);

  /* ======================= Schule ======================= */
  T('school', 'n', 1, [
    ['school', 'Schule', 'I go to school.', '🏫'],
    ['teacher', 'Lehrer(in)', 'Our teacher is nice.', null, { grp: 'person' }],
    ['pupil', 'Schüler(in)', 'Every pupil has a book.', null, { grp: 'person' }],
    ['book', 'Buch', 'I read a book.', '📖'],
    ['pencil', 'Bleistift', 'I draw with a pencil.', '✏️'],
    ['pen', 'Kugelschreiber', 'I write with a pen.', '🖊️'],
    ['ruler', 'Lineal', 'I have got a ruler.', '📏'],
    ['bag', 'Tasche', 'My bag is red.'],
    ['chair', 'Stuhl', 'The chair is brown.', '🪑'],
    ['table', 'Tisch', 'The cup is on the table.'],
    ['picture', 'Bild', 'I like this picture.'],
  ]);
  T('school', 'n', 2, [
    ['classroom', 'Klassenzimmer', 'Our classroom is big.'],
    ['notebook', 'Heft', 'I write in my notebook.'],
    ['scissors', 'Schere', 'The scissors are on the desk.', '✂️', { pl: 'scissors', pos: 'np' }],
    ['schoolbag', 'Schulranzen', 'My schoolbag is blue.', '🎒'],
    ['pencil case', 'Federmäppchen', 'My pencil case is green.'],
    ['board', 'Tafel', 'The teacher writes on the board.'],
    ['computer', 'Computer', 'We have a computer in the classroom.'],
    ['lesson', 'Unterrichtsstunde', 'The lesson is fun.'],
    ['class', 'Klasse', 'I am in class four.', null, { pl: 'classes' }],
    ['playground', 'Spielplatz', 'We play on the playground.'],
    ['song', 'Lied', 'We sing a song.'],
    ['story', 'Geschichte', 'The story is long.', null, { pl: 'stories' }],
    ['word', 'Wort', 'This word is easy.'],
  ]);
  T('school', 'nu', 2, [
    ['paper', 'Papier', 'I need paper.'],
    ['homework', 'Hausaufgaben', 'I do my homework.'],
    ['glue', 'Klebstoff', 'I need glue.'],
  ]);
  T('school', 'n', 3, [
    ['Maths', 'Mathematik', 'I like Maths.', null, { cap: 1, pos: 'nu' }],
    ['English', 'Englisch', 'English is fun.', null, { cap: 1, pos: 'nu' }],
    ['Art', 'Kunst', 'We paint in Art.', null, { cap: 1, pos: 'nu' }],
    ['PE', 'Sport', 'We play games in PE.', null, { cap: 1, pos: 'nu' }],
  ]);
  T('verb', 'v', 1, [
    ['read', 'lesen', 'I read a book.'],
    ['write', 'schreiben', 'I write my name.'],
    ['draw', 'zeichnen', 'I draw a house.'],
    ['sing', 'singen', 'We sing a song.'],
    ['count', 'zählen', 'I can count to ten.'],
    ['listen', 'zuhören', 'Listen to the teacher.'],
    ['open', 'öffnen', 'Open your book, please.'],
    ['close', 'schließen', 'Close the door, please.'],
    ['sit', 'sitzen', 'Sit down, please.'],
    ['stand', 'stehen', 'Stand up, please.'],
    ['play', 'spielen', 'We play in the garden.'],
    ['help', 'helfen', 'I help my mum.'],
    ['ask', 'fragen', 'Ask the teacher.'],
    ['learn', 'lernen', 'We learn English.'],
  ]);

  /* ======================= Essen und Trinken ======================= */
  T('food', 'n', 1, [
    ['apple', 'Apfel', 'I eat an apple.', '🍎'],
    ['banana', 'Banane', 'The monkey eats a banana.', '🍌'],
    ['pear', 'Birne', 'This pear is sweet.', '🍐'],
    ['egg', 'Ei', 'I like an egg for breakfast.', '🥚'],
    ['pizza', 'Pizza', 'We eat pizza on Friday.', '🍕'],
    ['cake', 'Kuchen', 'The cake is for you.', '🍰'],
    ['sandwich', 'Sandwich', 'I have a sandwich for lunch.', '🥪', { pl: 'sandwiches' }],
    ['ice cream', 'Eis', 'I like ice cream.', '🍦', { pos: 'nu' }],
    ['strawberry', 'Erdbeere', 'The strawberry is red.', '🍓', { pl: 'strawberries' }],
    ['tomato', 'Tomate', 'A tomato is red.', '🍅', { pl: 'tomatoes' }],
    ['carrot', 'Karotte', 'The rabbit eats a carrot.', '🥕'],
    ['potato', 'Kartoffel', 'I like a baked potato.', '🥔', { pl: 'potatoes' }],
  ]);
  T('food', 'nu', 1, [
    ['bread', 'Brot', 'I eat bread for breakfast.'],
    ['milk', 'Milch', 'I drink milk.', '🥛'],
    ['water', 'Wasser', 'I drink water.'],
    ['cheese', 'Käse', 'I like cheese.', '🧀'],
    ['chocolate', 'Schokolade', 'I love chocolate.', '🍫'],
  ]);
  T('food', 'n', 2, [
    ['lemon', 'Zitrone', 'The lemon is yellow.', '🍋'],
    ['cucumber', 'Gurke', 'A cucumber is green.', '🥒'],
    ['hamburger', 'Hamburger', 'I eat a hamburger.', '🍔'],
    ['salad', 'Salat', 'We have a green salad.'],
    ['lemonade', 'Limonade', 'I drink lemonade.', null, { pos: 'nu' }],
    ['juice', 'Saft', 'I drink apple juice.', null, { pos: 'nu' }],
    ['breakfast', 'Frühstück', 'I have breakfast at seven.', null],
    ['lunch', 'Mittagessen', 'We have lunch at school.'],
    ['dinner', 'Abendessen', 'We have dinner at six.'],
  ]);
  T('food', 'np', 2, [['grapes', 'Weintrauben', 'I like grapes.', '🍇']]);
  T('food', 'nu', 3, [
    ['butter', 'Butter', 'I put butter on my bread.', '🧈'],
    ['honey', 'Honig', 'Bees make honey.', '🍯'],
    ['rice', 'Reis', 'We have rice for dinner.', '🍚'],
    ['spaghetti', 'Spaghetti', 'I like spaghetti.', '🍝'],
    ['soup', 'Suppe', 'The soup is hot.'],
    ['meat', 'Fleisch', 'I do not eat meat.', null],
    ['jam', 'Marmelade', 'I like jam on my bread.'],
  ]);
  T('food', 'n', 3, [['sausage', 'Wurst', 'He eats a sausage.']]);
  T('verb', 'v', 1, [['eat', 'essen', 'We eat lunch at school.'], ['drink', 'trinken', 'I drink water.']]);

  /* ======================= Kleidung ======================= */
  T('cloth', 'n', 1, [
    ['T-shirt', 'T-Shirt', 'I wear a T-shirt.', '👕', { cap: 1 }],
    ['dress', 'Kleid', 'She has a pink dress.', '👗', { pl: 'dresses' }],
    ['skirt', 'Rock', 'The skirt is blue.'],
    ['shirt', 'Hemd', 'He wears a white shirt.'],
    ['hat', 'Hut', 'The man has a funny hat.'],
    ['cap', 'Kappe', 'My cap is red.', '🧢'],
    ['coat', 'Mantel', 'It is cold. Put on your coat.', '🧥'],
    ['scarf', 'Schal', 'My scarf is long.', '🧣', { pl: 'scarves' }],
  ]);
  T('cloth', 'np', 1, [
    ['socks', 'Socken', 'My socks are white.', '🧦'],
    ['shoes', 'Schuhe', 'My shoes are new.'],
    ['trousers', 'Hose', 'My trousers are black.', null, { syn: 'hose' }],
    ['jeans', 'Jeans', 'I like my blue jeans.', null, { syn: 'hose' }],
    ['gloves', 'Handschuhe', 'It is cold. Wear your gloves.', '🧤'],
    ['glasses', 'Brille', 'My dad wears glasses.', '👓'],
    ['boots', 'Stiefel', 'I wear boots in the snow.'],
  ]);
  T('cloth', 'n', 3, [['umbrella', 'Regenschirm', 'Take your umbrella. It is raining.', '☂️', { grp: 'sky' }], ['ring', 'Ring', 'She has a gold ring.', '💍']]);
  T('verb', 'v', 2, [['wear', 'tragen', 'I wear a coat in winter.']]);

  /* ======================= Wetter und Natur ======================= */
  T('weather', 'nu', 1, [
    ['sun', 'Sonne', 'The sun is yellow.', '☀️'],
    ['rain', 'Regen', 'I do not like rain.', '🌧️', { grp: 'sky' }],
    ['snow', 'Schnee', 'Snow is white and cold.'],
    ['wind', 'Wind', 'The wind is strong today.'],
  ]);
  T('weather', 'n', 1, [
    ['cloud', 'Wolke', 'There is a grey cloud in the sky.', '☁️', { grp: 'sky' }],
    ['tree', 'Baum', 'The bird is in the tree.', '🌳'],
    ['flower', 'Blume', 'The flower is red.'],
    ['moon', 'Mond', 'The moon is round.', '🌙'],
    ['star', 'Stern', 'I can see a star.', '⭐'],
  ]);
  T('weather', 'adj', 2, [
    ['sunny', 'sonnig', 'It is sunny today.'],
    ['rainy', 'regnerisch', 'It is rainy today.'],
    ['cloudy', 'bewölkt', 'It is cloudy today.'],
    ['windy', 'windig', 'It is windy today.'],
    ['snowy', 'verschneit', 'The hill is snowy.'],
    ['warm', 'warm', 'The water is warm.'],
  ]);
  T('weather', 'n', 2, [
    ['weather', 'Wetter', 'The weather is nice today.', null, { pos: 'nu' }],
    ['rainbow', 'Regenbogen', 'I can see a rainbow.', '🌈'],
    ['snowman', 'Schneemann', 'We make a snowman.', '⛄'],
    ['mountain', 'Berg', 'The mountain is high.', '🏔️'],
    ['sea', 'Meer', 'The sea is blue.'],
    ['lake', 'See', 'We swim in the lake.'],
    ['river', 'Fluss', 'The river is long.'],
    ['forest', 'Wald', 'The fox lives in the forest.'],
    ['garden', 'Garten', 'We play in the garden.'],
  ]);

  /* ======================= Tage, Monate, Zeit ======================= */
  const CAP = { cap: 1 };
  T('time', 'prop', 1, [
    ['Monday', 'Montag', 'We have Maths on Monday.', null, CAP],
    ['Tuesday', 'Dienstag', 'I play football on Tuesday.', null, CAP],
    ['Wednesday', 'Mittwoch', 'Wednesday is the middle of the week.', null, CAP],
    ['Thursday', 'Donnerstag', 'We have Music on Thursday.', null, CAP],
    ['Friday', 'Freitag', 'We eat pizza on Friday.', null, CAP],
    ['Saturday', 'Samstag', 'I have no school on Saturday.', null, CAP],
    ['Sunday', 'Sonntag', 'We visit Grandma on Sunday.', null, CAP],
  ]);
  T('time', 'prop', 2, [
    ['January', 'Januar', 'January is cold.', null, CAP],
    ['February', 'Februar', 'February is the shortest month.', null, CAP],
    ['March', 'März', 'It is windy in March.', null, CAP],
    ['April', 'April', 'It rains a lot in April.', null, CAP],
    ['May', 'Mai', 'The flowers come in May.', null, CAP],
    ['June', 'Juni', 'We swim in June.', null, CAP],
    ['July', 'Juli', 'It is hot in July.', null, CAP],
    ['August', 'August', 'We have no school in August.', null, CAP],
    ['September', 'September', 'School starts in September.', null, CAP],
    ['October', 'Oktober', 'Halloween is in October.', null, CAP],
    ['November', 'November', 'It is foggy in November.', null, CAP],
    ['December', 'Dezember', 'Christmas is in December.', null, CAP],
  ]);
  T('time', 'nu', 2, [
    ['spring', 'Frühling', 'The flowers come in spring.'],
    ['summer', 'Sommer', 'We swim in summer.'],
    ['autumn', 'Herbst', 'The leaves are red in autumn.'],
    ['winter', 'Winter', 'It snows in winter.'],
  ]);
  T('time', 'n', 2, [
    ['day', 'Tag', 'A week has seven days.'],
    ['week', 'Woche', 'There are seven days in a week.', null],
    ['month', 'Monat', 'December is the last month.'],
    ['year', 'Jahr', 'A year has twelve months.'],
    ['morning', 'Morgen', 'I get up in the morning.'],
    ['afternoon', 'Nachmittag', 'We play in the afternoon.'],
    ['evening', 'Abend', 'We read in the evening.'],
    ['night', 'Nacht', 'The stars are out at night.'],
    ['weekend', 'Wochenende', 'We visit Grandma at the weekend.'],
    ['birthday', 'Geburtstag', 'My birthday is in May.'],
  ]);
  T('time', 'adv', 2, [
    ['today', 'heute', 'We have Art today.'],
    ['tomorrow', 'morgen', 'See you tomorrow.'],
    ['yesterday', 'gestern', 'It rained yesterday.'],
  ]);
  T('time', 'adv', 3, [
    ['always', 'immer', 'I always eat breakfast.'],
    ['never', 'nie', 'My dog never barks.'],
    ['often', 'oft', 'We often play football.'],
    ['sometimes', 'manchmal', 'We sometimes go to the park.'],
  ]);

  /* ======================= Freizeit und Sport ======================= */
  T('hobby', 'nu', 1, [
    ['football', 'Fußball', 'I play football with my friends.', '⚽'],
    ['basketball', 'Basketball', 'Basketball is fun.', '🏀'],
    ['tennis', 'Tennis', 'My mum plays tennis.', '🎾'],
    ['music', 'Musik', 'I like music.'],
  ]);
  T('hobby', 'n', 1, [
    ['bike', 'Fahrrad', 'I ride my bike to school.', '🚲'],
    ['game', 'Spiel', 'This game is fun.'],
    ['ball', 'Ball', 'Throw the ball to me.'],
    ['guitar', 'Gitarre', 'My brother plays the guitar.', '🎸'],
    ['piano', 'Klavier', 'She plays the piano.', '🎹'],
    ['drum', 'Trommel', 'He plays the drum.', '🥁'],
    ['violin', 'Geige', 'She plays the violin.', '🎻'],
    ['camera', 'Kamera', 'I take a photo with my camera.', '📷'],
    ['hobby', 'Hobby', 'My hobby is swimming.', null, { pl: 'hobbies' }],
    ['film', 'Film', 'We watch a film.'],
  ]);
  T('hobby', 'n', 2, [
    ['skateboard', 'Skateboard', 'He has a new skateboard.', '🛹'],
    ['TV', 'Fernseher', 'We watch TV in the evening.', '📺', { cap: 1 }],
    ['computer game', 'Computerspiel', 'He plays a computer game.'],
  ]);
  T('hobby', 'nu', 3, [
    ['swimming', 'Schwimmen', 'Swimming is my hobby.'],
    ['dancing', 'Tanzen', 'She likes dancing.'],
    ['reading', 'Lesen', 'My hobby is reading.'],
    ['drawing', 'Zeichnen', 'Drawing is fun.'],
  ]);
  T('verb', 'v', 2, [
    ['swim', 'schwimmen', 'I can swim.'],
    ['dance', 'tanzen', 'We dance at the party.'],
    ['run', 'rennen', 'The dog can run fast.'],
    ['jump', 'springen', 'The frog can jump.'],
    ['climb', 'klettern', 'The monkey can climb.'],
    ['walk', 'zu Fuß gehen', 'We walk to school.'],
    ['sleep', 'schlafen', 'The baby sleeps in the bed.'],
    ['cook', 'kochen', 'My dad can cook.'],
    ['paint', 'malen', 'We paint a picture.'],
    ['throw', 'werfen', 'Throw the ball to me.'],
    ['catch', 'fangen', 'I can catch the ball.'],
    ['make', 'machen', 'We make a cake.'],
  ]);

  /* ======================= Körper ======================= */
  T('body', 'n', 1, [
    ['head', 'Kopf', 'My head is warm.'],
    ['eye', 'Auge', 'I close my eye.', '👁️'],
    ['ear', 'Ohr', 'Touch your ear.', '👂'],
    ['nose', 'Nase', 'The elephant has a long nose.', '👃'],
    ['mouth', 'Mund', 'Open your mouth.', '👄', { grp: 'mund' }],
    ['hand', 'Hand', 'Give me your hand.', '🖐️'],
    ['foot', 'Fuß', 'My foot is cold.', '🦶', { pl: 'feet' }],
    ['leg', 'Bein', 'My leg is long.', '🦵'],
    ['arm', 'Arm', 'I have a strong arm.'],
    ['finger', 'Finger', 'Touch your nose with your finger.'],
    ['face', 'Gesicht', 'The clown has a funny face.'],
    ['tooth', 'Zahn', 'I have a loose tooth.', '🦷', { pl: 'teeth' }],
  ]);
  T('body', 'n', 2, [
    ['knee', 'Knie', 'My knee hurts.'],
    ['shoulder', 'Schulter', 'Touch your shoulder.'],
    ['toe', 'Zeh', 'My toe is cold.'],
    ['neck', 'Hals', 'The giraffe has a long neck.'],
    ['body', 'Körper', 'The body has a head and two arms.', null, { pl: 'bodies' }],
    ['tongue', 'Zunge', 'Show me your tongue.', '👅', { grp: 'mund' }],
  ]);
  T('body', 'nu', 2, [['hair', 'Haare', 'She has long brown hair.']]);

  /* ======================= Haus und Zimmer ======================= */
  T('house', 'n', 1, [
    ['house', 'Haus', 'We live in a big house.', '🏠', { pl: 'houses' }],
    ['room', 'Zimmer', 'My room is small.'],
    ['door', 'Tür', 'Close the door, please.', '🚪'],
    ['window', 'Fenster', 'Open the window, please.', '🪟'],
    ['bed', 'Bett', 'My bed is blue.', '🛏️'],
    ['sofa', 'Sofa', 'The cat is on the sofa.', '🛋️'],
    ['key', 'Schlüssel', 'I have got a key.', '🔑', { pl: 'keys' }],
  ]);
  T('house', 'n', 2, [
    ['kitchen', 'Küche', 'Mum is in the kitchen.'],
    ['bedroom', 'Schlafzimmer', 'My bedroom is upstairs.'],
    ['bathroom', 'Badezimmer', 'The bathroom is next to my bedroom.'],
    ['living room', 'Wohnzimmer', 'We watch TV in the living room.'],
    ['lamp', 'Lampe', 'The lamp is on the table.'],
    ['roof', 'Dach', 'The cat is on the roof.'],
  ]);
  T('house', 'n', 3, [
    ['cupboard', 'Schrank', 'The cups are in the cupboard.'],
    ['shelf', 'Regal', 'My books are on the shelf.', null, { pl: 'shelves' }],
    ['mirror', 'Spiegel', 'I look in the mirror.'],
    ['bath', 'Badewanne', 'The baby is in the bath.', '🛁'],
    ['shower', 'Dusche', 'I have a shower.', '🚿'],
    ['toilet', 'Toilette', 'The toilet is next to the kitchen.'],
  ]);
  T('house', 'np', 3, [['stairs', 'Treppe', 'My room is at the top of the stairs.']]);

  /* ======================= Stadt und Verkehr ======================= */
  T('town', 'n', 1, [
    ['town', 'Stadt', 'I live in a small town.'],
    ['street', 'Straße', 'The street is long.'],
    ['park', 'Park', 'We play in the park.'],
    ['shop', 'Geschäft', 'The shop is open.'],
    ['car', 'Auto', 'Dad has a red car.', '🚗', { grp: 'car' }],
    ['bus', 'Bus', 'The bus is late.', '🚌', { pl: 'buses' }],
    ['train', 'Zug', 'The train is fast.', '🚆'],
    ['plane', 'Flugzeug', 'The plane is in the sky.', '✈️'],
  ]);
  T('town', 'n', 2, [
    ['village', 'Dorf', 'My grandma lives in a village.'],
    ['supermarket', 'Supermarkt', 'We go to the supermarket.'],
    ['bakery', 'Bäckerei', 'The bakery sells bread.', null, { pl: 'bakeries' }],
    ['library', 'Bücherei', 'I read in the library.', null, { pl: 'libraries' }],
    ['cinema', 'Kino', 'We go to the cinema.'],
    ['zoo', 'Zoo', 'We see a lion at the zoo.'],
    ['museum', 'Museum', 'The museum is big.'],
    ['hospital', 'Krankenhaus', 'The doctor works at the hospital.', '🏥'],
    ['church', 'Kirche', 'The church is old.', '⛪', { pl: 'churches' }],
    ['station', 'Bahnhof', 'The train is at the station.'],
    ['bus stop', 'Bushaltestelle', 'The bus stop is near my school.'],
    ['taxi', 'Taxi', 'We take a taxi.', '🚕', { grp: 'car' }],
    ['ship', 'Schiff', 'The ship is big.', '🚢'],
    ['bridge', 'Brücke', 'The bridge is long.', '🌉'],
  ]);
  T('town', 'n', 3, [
    ['swimming pool', 'Schwimmbad', 'We swim in the swimming pool.'],
    ['post office', 'Post', 'The post office is next to the shop.'],
  ]);
  T('town', 'prep', 2, [
    ['in', 'in', 'The cat is in the box.'],
    ['on', 'auf', 'The book is on the table.'],
    ['under', 'unter', 'The ball is under the chair.'],
    ['behind', 'hinter', 'The dog is behind the door.'],
    ['next to', 'neben', 'The park is next to the school.'],
  ]);
  T('town', 'prep', 3, [
    ['between', 'zwischen', 'The shop is between the bakery and the library.'],
    ['in front of', 'vor', 'The bus is in front of the school.'],
    ['near', 'nahe bei', 'The zoo is near the station.'],
  ]);
  T('town', 'x', 3, [
    ['turn left', 'biege links ab', 'Turn left at the bakery.'],
    ['turn right', 'biege rechts ab', 'Turn right at the park.'],
    ['go straight on', 'gehe geradeaus', 'Go straight on to the bridge.'],
  ]);

  /* ======================= Einkaufen ======================= */
  T('shop', 'nu', 2, [
    ['money', 'Geld', 'I have got some money.'],
    ['shopping', 'Einkaufen', 'We do the shopping on Saturday.'],
  ]);
  T('shop', 'n', 2, [
    ['euro', 'Euro', 'The ice cream is two euros.'],
    ['price', 'Preis', 'The price is low.'],
    ['basket', 'Korb', 'The apples are in the basket.'],
    ['list', 'Liste', 'I have a shopping list.'],
    ['bottle', 'Flasche', 'I have a bottle of water.'],
  ]);
  T('shop', 'n', 3, [
    ['kilo', 'Kilo', 'I want a kilo of apples.'],
    ['litre', 'Liter', 'We drink a litre of milk.'],
    ['half', 'Hälfte', 'I want half of the cake.', null, { pl: 'halves' }],
    ['quarter', 'Viertel', 'I eat a quarter of the pizza.'],
  ]);
  T('verb', 'v', 2, [
    ['buy', 'kaufen', 'I want to buy a book.'],
    ['sell', 'verkaufen', 'The baker sells bread.'],
    ['want', 'wollen', 'I want an apple.'],
    ['like', 'mögen', 'I like cats.'],
    ['have', 'haben', 'I have a dog.'],
    ['live', 'wohnen', 'I live in Munich.'],
    ['go', 'gehen', 'We go to school.'],
    ['come', 'kommen', 'Come here, please.'],
    ['see', 'sehen', 'I can see a bird.'],
    ['hear', 'hören', 'I can hear music.'],
    ['speak', 'sprechen', 'I speak German.'],
    ['work', 'arbeiten', 'My dad works in a shop.'],
    ['wash', 'waschen', 'I wash my hands.'],
    ['give', 'geben', 'Give me the book, please.'],
  ]);

  /* ======================= Feste und Geburtstag ======================= */
  T('fest', 'n', 2, [
    ['party', 'Party', 'We have a party on Saturday.', null, { pl: 'parties' }],
    ['present', 'Geschenk', 'This is a present for you.', '🎁'],
    ['balloon', 'Luftballon', 'The balloon is red.', '🎈'],
    ['candle', 'Kerze', 'There is a candle on the cake.', '🕯️'],
    ['ghost', 'Gespenst', 'The ghost is white.', '👻'],
  ]);
  T('fest', 'n', 3, [
    ['Christmas tree', 'Weihnachtsbaum', 'The Christmas tree is green.', '🎄', { cap: 1 }],
    ['Father Christmas', 'Weihnachtsmann', 'Father Christmas has a red coat.', null, { cap: 1 }],
    ['invitation', 'Einladung', 'I have an invitation to a party.'],
    ['costume', 'Kostüm', 'She has a costume for Halloween.'],
    ['pumpkin', 'Kürbis', 'We make pumpkin soup.'],
  ]);
  T('fest', 'prop', 2, [
    ['Christmas', 'Weihnachten', 'We have a party at Christmas.', null, CAP],
    ['Easter', 'Ostern', 'We paint eggs at Easter.', null, CAP],
    ['Halloween', 'Halloween', 'We have a party at Halloween.', null, CAP],
  ]);

  /* ======================= Länder ======================= */
  T('land', 'prop', 2, [
    ['Germany', 'Deutschland', 'I live in Germany.', null, CAP],
    ['England', 'England', 'London is in England.', null, CAP],
    ['France', 'Frankreich', 'Paris is in France.', null, CAP],
    ['Spain', 'Spanien', 'Madrid is in Spain.', null, CAP],
    ['Italy', 'Italien', 'Rome is in Italy.', null, CAP],
    ['Austria', 'Österreich', 'Vienna is in Austria.', null, CAP],
  ]);
  T('land', 'prop', 3, [['London', 'London', 'London is a big city.', null, CAP]]);

  /* ======================= Ergänzungen (für Sätze, Dialoge und Texte) ======================= */
  T('ani', 'n', 1, [['animal', 'Tier', 'A dog is an animal.']]);
  T('house', 'n', 2, [['flat', 'Wohnung', 'We live in a small flat.'], ['box', 'Kiste', 'The toys are in the box.', null, { pl: 'boxes' }], ['home', 'Zuhause', 'I am at home.', null, { pos: 'nu' }]]);
  T('greet', 'n', 1, [['name', 'Name', 'My name is Tom.']]);
  T('col', 'n', 1, [['colour', 'Farbe', 'Red is my favourite colour.']]);
  T('adj', 'adj', 2, [['late', 'spät', 'I am late for school.', null, { rev: 0 }]]);
  T('adj', 'adv', 2, [['outside', 'draußen', 'We play outside.']]);
  T('shop', 'n', 2, [['doctor', 'Arzt', 'My aunt is a doctor.', null, { rev: 0 }]]);
  T('verb', 'v', 2, [['start', 'beginnen', 'School starts at eight.'], ['bring', 'mitbringen', 'I bring my lunch to school.'], ['take', 'nehmen', 'Take a pen.'],
    ['pay', 'bezahlen', 'Dad pays in the shop.'], ['say', 'sagen', 'Say hello to Anna.'], ['get up', 'aufstehen', 'I get up at seven.']]);

  /* ======================= Berufe und Wörter für die Rätsel und längeren Texte (Stufe 5 bis 8) ======================= */
  T('job', 'n', 2, [
    ['farmer', 'Landwirt', 'The farmer has got ten cows.'],
    ['baker', 'Bäcker', 'The baker makes good bread.'],
    ['nurse', 'Krankenpfleger', 'The nurse works in a hospital.'],
    ['pilot', 'Pilot', 'The pilot is in the plane.'],
    ['farm', 'Bauernhof', 'There are cows on the farm.'],
  ]);
  T('job', 'n', 3, [
    ['police officer', 'Polizist', 'The police officer helps us.'],
    ['firefighter', 'Feuerwehrmann', 'The firefighter has a big red car.'],
    ['vet', 'Tierarzt', 'The vet helps my dog.'],
    ['bus driver', 'Busfahrer', 'The bus driver says hello.'],
    ['singer', 'Sänger', 'The singer has got a new song.'],
    ['waiter', 'Kellner', 'The waiter brings the soup.'],
  ]);
  T('food', 'nu', 2, [['food', 'Essen', 'The food is good.']]);
  T('cloth', 'n', 3, [['uniform', 'Uniform', 'The pilot wears a uniform.']]);
  T('school', 'n', 2, [['question', 'Frage', 'That is a good question.'], ['answer', 'Antwort', 'The answer is easy.']]);
  T('weather', 'nu', 2, [['grass', 'Gras', 'The horse eats grass.']]);
  T('weather', 'n', 3, [['leaf', 'Blatt', 'There is a leaf on the grass.', null, { pl: 'leaves', rev: 0 }]]);
  T('town', 'n', 2, [['ticket', 'Fahrkarte', 'I have got a ticket for the train.', null, { rev: 0 }]]);
  T('shop', 'n', 2, [['thing', 'Ding', 'There are a lot of things in my bag.']]);
  T('adj', 'adj', 2, [['dark', 'dunkel', 'It is dark at night.'], ['wet', 'nass', 'My shoes are wet.'], ['early', 'früh', 'I get up early.']]);
  T('verb', 'v', 2, [['find', 'finden', 'I can’t find my pen.'], ['know', 'wissen', 'I know the answer.'], ['look', 'schauen', 'Look at the board, please.'], ['need', 'brauchen', 'I need a new ruler.'],
    ['wait', 'warten', 'We wait at the bus stop.']]);

  /* ======================= Index ======================= */
  ED.V = rows;
  ED.byEn = {};
  rows.forEach((w) => { ED.byEn[w.en] = w; });

  /** Gleich klingende Wörter (britisch): nie zwei aus einer Gruppe als Antworten einer Hörübung. Auch Wörter, die nicht im Wortschatz stehen (to, too, know …). */
  ED.HOM = [['one', 'won'], ['two', 'to', 'too'], ['four', 'for', 'fore'], ['eight', 'ate'], ['no', 'know'], ['bye', 'buy', 'by'], ['bear', 'bare'], ['bee', 'be'],
    ['pear', 'pair', 'pare'], ['meat', 'meet', 'mete'], ['sun', 'son'], ['night', 'knight'], ['week', 'weak'], ['blue', 'blew'], ['sea', 'see'], ['hear', 'here'],
    ['eye', 'I', 'aye'], ['write', 'right', 'rite'], ['tail', 'tale'], ['flower', 'flour'], ['wood', 'would'], ['read', 'red'], ['hi', 'high'], ['hole', 'whole'],
    ['whale', 'wail'], ['hair', 'hare'], ['die', 'dye'], ['mail', 'male'], ['pail', 'pale'], ['plane', 'plain'], ['road', 'rode'], ['rose', 'rows'], ['sail', 'sale'],
    ['steal', 'steel'], ['toe', 'tow'], ['waist', 'waste'], ['way', 'weigh'], ['wear', 'where', 'ware'], ['witch', 'which'], ['pain', 'pane'], ['peace', 'piece'], ['ring', 'wring'],
    ['dear', 'deer'], ['tea', 'tee'], ['our', 'hour'], ['knew', 'new', 'gnu'], ['not', 'knot'], ['nose', 'knows'], ['wait', 'weight'], ['you', 'ewe', 'yew'], ['by', 'bye', 'buy']];
  /** Wörter, die allein (ohne Satz) nicht eindeutig klingen: nie als einzelnes Hörwort */
  ED.HEAR_SKIP = ['read', 'close', 'live', 'wind', 'present', 'lead', 'tear', 'bow'];
  /** Gleichbedeutende Wörter (nie zusammen als Auswahl bei Übersetzung/Bild); zusätzlich zu den syn-Gruppen der Wörter */
  ED.SYN = [['mother', 'mum'], ['father', 'dad'], ['trousers', 'jeans'], ['bye', 'goodbye'], ['big', 'large'], ['small', 'little'], ['nice', 'kind'], ['fine', 'good', 'great'],
    ['dinner', 'supper'], ['film', 'movie'], ['bike', 'bicycle'], ['TV', 'television'], ['shop', 'store'], ['hello', 'hi'],
    ['nice', 'beautiful'], ['small', 'short'], ['go', 'walk'], ['draw', 'paint'], ['draw', 'drawing'], ['swim', 'swimming'], ['dance', 'dancing'], ['read', 'reading'], ['morning', 'tomorrow'],
    ['hear', 'listen'], ['speak', 'say'], ['big', 'strong'], ['good', 'nice'], ['fine', 'nice'], ['happy', 'funny'], ['ask', 'say'], ['pet', 'animal'], ['class', 'lesson'], ['picture', 'drawing'], ['see', 'look']];

  /* ======================= Namen und Satzbausteine für Lückensätze ======================= */
  ED.NAMES = { m: ['Tom', 'Ben', 'Max', 'Jack', 'Leo', 'Paul'], f: ['Anna', 'Lucy', 'Emma', 'Mia', 'Kate', 'Lily'] };
  /** Satzglieder-Vorrat (nur Wörter, die auch die unabhängige Prüfung kennt: tests/lib/en-regeln.js).
      subj: Personen (gender m/f/x, Zahl s/p), thing: Tiere und Dinge */
  ED.LEX = {
    /* Subjekte, die ein Mensch sein können */
    subjSg: [['my brother', 'm'], ['my sister', 'f'], ['my mum', 'f'], ['my dad', 'm'], ['my grandma', 'f'], ['my grandpa', 'm'], ['the boy', 'm'], ['the girl', 'f'], ['the teacher', 'x'], ['my friend', 'x']],
    subjPl: ['my friends', 'the children', 'the boys', 'the girls', 'my parents', 'the pupils'],
    animalSg: ['the dog', 'the cat', 'the rabbit', 'the horse', 'the bird', 'the pig'],
    animalPl: ['the dogs', 'the cats', 'the rabbits', 'the horses', 'the birds', 'the pigs'],
    /* Zustände: Mensch; Tier/Ding */
    predP: ['nine years old', 'ten years old', 'happy', 'tired', 'hungry', 'thirsty', 'funny', 'nice', 'in the garden', 'in the kitchen', 'at school', 'from Germany', 'in the park'],
    predA: ['big', 'small', 'brown', 'black', 'white', 'fast', 'slow', 'old', 'in the garden', 'on the sofa', 'under the tree', 'in the park', 'hungry', 'thirsty'],
    /* Tätigkeiten im Präsens: base, 3. Person, -ing, Ergänzung, für wen (p Mensch, a auch Tier). {poss}: my/your/his … passend zum Subjekt (en-tasks.js) */
    verbs: [
      ['play', 'plays', 'playing', 'football', 'p'], ['play', 'plays', 'playing', 'tennis', 'p'], ['play', 'plays', 'playing', 'the guitar', 'p'], ['play', 'plays', 'playing', 'the piano', 'p'],
      ['play', 'plays', 'playing', 'in the garden', 'a'], ['like', 'likes', 'liking', 'pizza', 'p'], ['like', 'likes', 'liking', 'music', 'p'], ['like', 'likes', 'liking', 'Maths', 'p'], ['like', 'likes', 'liking', 'milk', 'a'],
      ['eat', 'eats', 'eating', 'an apple', 'p'], ['eat', 'eats', 'eating', 'a banana', 'p'], ['eat', 'eats', 'eating', 'bread', 'a'], ['eat', 'eats', 'eating', 'an egg', 'p'],
      ['drink', 'drinks', 'drinking', 'milk', 'a'], ['drink', 'drinks', 'drinking', 'water', 'a'], ['drink', 'drinks', 'drinking', 'juice', 'p'],
      ['read', 'reads', 'reading', 'a book', 'p'], ['read', 'reads', 'reading', 'a story', 'p'], ['watch', 'watches', 'watching', 'TV', 'p'], ['watch', 'watches', 'watching', 'a film', 'p'],
      ['draw', 'draws', 'drawing', 'a picture', 'p'], ['sing', 'sings', 'singing', 'a song', 'p'], ['go', 'goes', 'going', 'to school', 'p'], ['go', 'goes', 'going', 'to the park', 'a'],
      ['help', 'helps', 'helping', '{poss} mum', 'p'], ['wash', 'washes', 'washing', '{poss} hands', 'p'], ['listen', 'listens', 'listening', 'to music', 'p'], ['run', 'runs', 'running', 'in the park', 'a'],
      ['sleep', 'sleeps', 'sleeping', 'on the sofa', 'a'], ['swim', 'swims', 'swimming', 'in the lake', 'a'], ['dance', 'dances', 'dancing', 'in the kitchen', 'p'], ['live', 'lives', 'living', 'in London', 'p'],
      ['have', 'has', 'having', 'breakfast', 'p'], ['have', 'has', 'having', 'lunch', 'p'],
    ],
    /* Nomen für a/an, Mehrzahl, some/any, there is/are (Quelle: Wortschatz; nur eindeutige Fälle) */
    nounsSg: ['apple', 'banana', 'egg', 'orange'].slice(0, 3).concat(['umbrella', 'ice cream', 'elephant', 'owl', 'ant', 'aunt', 'uncle', 'eye', 'ear', 'arm', 'dog', 'cat', 'book', 'pen', 'bag', 'chair', 'table',
      'house', 'bike', 'car', 'pencil', 'ruler', 'sandwich', 'tomato', 'horse', 'pig', 'bed', 'lamp', 'window', 'door', 'film', 'hamburger', 'hat', 'dress', 'T-shirt', 'train', 'bus', 'zoo', 'park']),
    mass: ['milk', 'water', 'bread', 'cheese', 'juice', 'butter', 'rice', 'money', 'paper', 'snow', 'rain', 'soup', 'jam'],
    /* nur Wörter ohne Portions- oder Sortenlesart („a milk“ = eine Portion Milch, „a cheese“ = eine Käsesorte): dort wäre auch „a“ vertretbar */
    /* Erwachsene: bekommen kein Alter („my grandma is nine years old“ wäre Unsinn) */
    adults: ['my mum', 'my dad', 'my grandma', 'my grandpa', 'the teacher', 'my parents'],
    massPure: ['money', 'snow', 'rain'],
    /* Zustandsverben: nie in der -ing-Form („I like pizza“, nicht „I am liking pizza“) */
    stative: ['like'],
    /* there is/are: was wo sein kann (Orte, Einzahl, Mehrzahl, nicht zählbar). Keine Körperteile, Menschen, Gebäude und Anlässe. */
    there: [
      [['on the table', 'in the kitchen'], ['apple', 'banana', 'egg', 'sandwich', 'tomato', 'hamburger'], ['apples', 'bananas', 'eggs', 'sandwiches', 'tomatoes', 'potatoes', 'strawberries', 'knives'],
        ['milk', 'water', 'bread', 'cheese', 'juice', 'butter', 'rice', 'soup', 'jam']],
      [['on the table', 'in my bag'], ['umbrella', 'book', 'pen', 'pencil', 'ruler', 'hat', 'T-shirt'], ['books', 'pens', 'keys', 'toys', 'watches'], ['money', 'paper']],
      [['in the garden', 'in the park', 'under the tree'], ['dog', 'cat', 'bike'], ['dogs', 'cats', 'butterflies', 'foxes', 'leaves'], []],
      [['on the farm'], ['horse', 'pig', 'dog', 'cat'], ['dogs', 'cats'], []],
      [['in the zoo'], ['elephant', 'owl'], ['foxes', 'butterflies'], []],
      [['in the kitchen'], ['table', 'chair', 'lamp', 'window', 'door'], ['shelves', 'boxes'], []],
      [['in the street'], ['car', 'bus', 'bike'], ['buses'], []],
      [['in the garden', 'in the park'], [], [], ['snow']],
    ],
    /* „have got“ und a/an: nicht mit Körperteilen, Orten und Dingen, die niemand besitzt („She has got an ear“) */
    notMine: ['eye', 'ear', 'arm', 'zoo', 'park', 'train', 'bus', 'window', 'door', 'elephant', 'ant'],
    /* Mehrzahl-Formen: (Einzahl → Mehrzahl); die Regel wird unabhängig in tests/lib/en-regeln.js geprüft */
    plurals: [['apple', 'apples'], ['banana', 'bananas'], ['dog', 'dogs'], ['cat', 'cats'], ['book', 'books'], ['pen', 'pens'], ['bag', 'bags'], ['egg', 'eggs'], ['box', 'boxes'], ['bus', 'buses'],
      ['dress', 'dresses'], ['sandwich', 'sandwiches'], ['watch', 'watches'], ['fox', 'foxes'], ['church', 'churches'], ['class', 'classes'], ['tomato', 'tomatoes'], ['potato', 'potatoes'],
      ['strawberry', 'strawberries'], ['baby', 'babies'], ['butterfly', 'butterflies'], ['story', 'stories'], ['library', 'libraries'], ['family', 'families'], ['party', 'parties'],
      ['man', 'men'], ['woman', 'women'], ['child', 'children'], ['foot', 'feet'], ['tooth', 'teeth'], ['mouse', 'mice'], ['sheep', 'sheep'], ['fish', 'fish'], ['knife', 'knives'],
      ['day', 'days'], ['key', 'keys'], ['boy', 'boys'], ['toy', 'toys'], ['zoo', 'zoos'], ['shelf', 'shelves'], ['leaf', 'leaves']],
  };

  /* ======================= Sätze (Hören, Diktat, Wörter ordnen) =======================
     [Englisch, Deutsch, Stufe]. Deutsch ist je Satz einmalig. Nur Wörter aus dem Wortschatz bzw. Funktionswörter (Lint). */
  ED.SENT = [
    ['I am ten.', 'Ich bin zehn.', 1], ['I like pizza.', 'Ich mag Pizza.', 1], ['He is my brother.', 'Er ist mein Bruder.', 1], ['She is happy.', 'Sie ist glücklich.', 1],
    ['The cat is black.', 'Die Katze ist schwarz.', 1], ['We have got a dog.', 'Wir haben einen Hund.', 1], ['I can swim.', 'Ich kann schwimmen.', 1], ['Tom plays football.', 'Tom spielt Fußball.', 1],
    ['The sun is yellow.', 'Die Sonne ist gelb.', 1], ['My bag is red.', 'Meine Tasche ist rot.', 1], ['I have got a pen.', 'Ich habe einen Stift.', 1], ['The dog is big.', 'Der Hund ist groß.', 1],
    ['My mum is nice.', 'Meine Mama ist nett.', 1], ['I eat an apple.', 'Ich esse einen Apfel.', 1], ['We like school.', 'Wir mögen die Schule.', 1], ['Anna reads a book.', 'Anna liest ein Buch.', 1],
    ['The bird can fly.', 'Der Vogel kann fliegen.', 2], ['My sister has got a cat.', 'Meine Schwester hat eine Katze.', 2], ['The girl drinks milk.', 'Das Mädchen trinkt Milch.', 2],
    ['We play in the garden.', 'Wir spielen im Garten.', 2], ['My dad is in the kitchen.', 'Mein Papa ist in der Küche.', 2], ['Ben has got a new bike.', 'Ben hat ein neues Fahrrad.', 2],
    ['I do not like fish.', 'Ich mag keinen Fisch.', 2], ['Lucy is nine years old.', 'Lucy ist neun Jahre alt.', 2], ['The teacher has got a red car.', 'Die Lehrerin hat ein rotes Auto.', 2],
    ['My friends like music.', 'Meine Freunde mögen Musik.', 2], ['The rabbit eats a carrot.', 'Das Kaninchen frisst eine Karotte.', 2], ['I go to school by bus.', 'Ich fahre mit dem Bus zur Schule.', 2],
    ['It is cold in winter.', 'Im Winter ist es kalt.', 2], ['Max cannot swim.', 'Max kann nicht schwimmen.', 2], ['The books are on the table.', 'Die Bücher liegen auf dem Tisch.', 2],
    ['Do you like chocolate?', 'Magst du Schokolade?', 2], ['Is your mum at home?', 'Ist deine Mama zu Hause?', 2], ['Can you help me, please?', 'Kannst du mir bitte helfen?', 2],
    ['What is your name?', 'Wie heißt du?', 2], ['How old are you?', 'Wie alt bist du?', 2], ['Where is my pencil case?', 'Wo ist mein Federmäppchen?', 2],
    ['My brother plays the guitar every day.', 'Mein Bruder spielt jeden Tag Gitarre.', 3], ['We have got two dogs and a cat.', 'Wir haben zwei Hunde und eine Katze.', 3],
    ['My birthday is in May.', 'Mein Geburtstag ist im Mai.', 3], ['There is a big tree in the park.', 'Im Park steht ein großer Baum.', 3], ['She does not like tomatoes.', 'Sie mag keine Tomaten.', 3],
    ['I get up at seven o’clock.', 'Ich stehe um sieben Uhr auf.', 3], ['The children are in the garden.', 'Die Kinder sind im Garten.', 3], ['Mum cooks dinner in the kitchen.', 'Mama kocht das Abendessen in der Küche.', 3],
    ['We have lunch at school.', 'Wir essen in der Schule zu Mittag.', 3], ['Do you want some juice?', 'Möchtest du etwas Saft?', 3], ['Where do you live?', 'Wo wohnst du?', 3],
    ['What time is it?', 'Wie spät ist es?', 3], ['How much is the apple?', 'Wie viel kostet der Apfel?', 3], ['Turn left at the school.', 'Biege an der Schule links ab.', 3],
    ['The cat is under the table.', 'Die Katze ist unter dem Tisch.', 3], ['My grandma lives in London.', 'Meine Oma wohnt in London.', 3], ['It is sunny today, so we play outside.', 'Heute ist es sonnig, also spielen wir draußen.', 4],
    ['On Saturday we go to the zoo.', 'Am Samstag gehen wir in den Zoo.', 4], ['My favourite colour is blue.', 'Meine Lieblingsfarbe ist Blau.', 4], ['I have a party on my birthday.', 'Ich habe an meinem Geburtstag eine Feier.', 4],
    ['The boys are playing football in the park.', 'Die Jungen spielen im Park Fußball.', 4], ['My mum is reading a story to my brother.', 'Meine Mama liest meinem Bruder eine Geschichte vor.', 4],
    ['There are three books and a pen on the table.', 'Auf dem Tisch liegen drei Bücher und ein Stift.', 4], ['Can I have a sandwich and some water, please?', 'Kann ich bitte ein Sandwich und etwas Wasser haben?', 4],
    ['In summer we swim in the lake.', 'Im Sommer schwimmen wir im See.', 4], ['The shop is next to the post office.', 'Das Geschäft ist neben der Post.', 4],
    ['The black cat sleeps on the sofa.', 'Die schwarze Katze schläft auf dem Sofa.', 3], ['My sister reads a book in the evening.', 'Meine Schwester liest abends ein Buch.', 3],
    ['There are five apples in the kitchen.', 'In der Küche sind fünf Äpfel.', 3], ['My friends play football after school.', 'Meine Freunde spielen nach der Schule Fußball.', 3],
    ['We do not go to school on Sunday.', 'Am Sonntag gehen wir nicht zur Schule.', 3], ['My dad is cooking dinner for us.', 'Mein Papa kocht gerade für uns das Abendessen.', 3],
    ['The children are swimming in the cold lake.', 'Die Kinder schwimmen im kalten See.', 4], ['My brother has got a new red bike.', 'Mein Bruder hat ein neues rotes Fahrrad.', 4],
    ['It is cold outside, so we drink hot milk.', 'Draußen ist es kalt, also trinken wir heiße Milch.', 4], ['On Monday my friend and I play tennis.', 'Am Montag spielen mein Freund und ich Tennis.', 4],
    ['Can you read the story to me, please?', 'Kannst du mir bitte die Geschichte vorlesen?', 4], ['My grandpa has got two horses and three pigs.', 'Mein Opa hat zwei Pferde und drei Schweine.', 4],
  ];

  /* ======================= Mini-Dialoge =======================
     x (Fragen und Situationen): Sätze, die ähnlich klingen, aber nicht passen – die Ablenker ab Stufe 5.
     QA: Frage-Typ (t), Frage, passende Antworten (a). Nur Antworten DESSELBEN Typs passen; bei Ja/Nein-Fragen passen
     ja- und nein-Antwort (Gegenantwort steht in ED.QA_NEG). Die Prüfung der Passung macht tests/lib/en-regeln.js unabhängig davon (eigene Muster). */
  ED.QA = [
    { t: 'how', lv: 1, q: 'How are you?', a: ['I am fine, thank you.', 'I am very well, thanks.', 'I am tired.', 'I am happy.'] },
    { t: 'name', lv: 1, q: 'What is your name?', a: ['My name is Anna.', 'My name is Tom.', 'My name is Lucy.', 'My name is Ben.'] },
    { t: 'age', lv: 1, q: 'How old are you?', a: ['I am ten years old.', 'I am nine years old.', 'I am eleven years old.', 'I am eight.'] },
    { t: 'from', lv: 2, q: 'Where are you from?', a: ['I am from Germany.', 'I am from London.', 'I am from Austria.', 'I am from Italy.'], x: ['I am in the kitchen.', 'I go to London by train.', 'I am nine years old.'] },
    { t: 'live', lv: 2, q: 'Where do you live?', a: ['I live in London.', 'I live in a big house.', 'I live in Berlin.', 'I live in a small flat.'], x: ['I like London.', 'I go to London by train.', 'I am ten years old.'] },
    { t: 'time', lv: 2, q: 'What time is it?', a: ['It is half past two.', 'It is five o’clock.', 'It is quarter past three.', 'It is quarter to six.'], x: ['It is Monday.', 'It is five euros.', 'I get up at seven o’clock.'] },
    { t: 'colour', lv: 1, q: 'What colour is your bag?', a: ['It is red.', 'It is blue.', 'It is green.', 'It is black.'] },
    { t: 'weather', lv: 2, q: 'What is the weather like?', a: ['It is sunny.', 'It is rainy.', 'It is cold.', 'It is windy.'], x: ['I like the sun.', 'It is Monday.', 'Yes, I like it.'] },
    { t: 'day', lv: 2, q: 'What day is it today?', a: ['It is Monday.', 'It is Friday.', 'It is Sunday.', 'It is Wednesday.'], x: ['It is five o’clock.', 'It is sunny.', 'It is in May.'] },
    { t: 'price', lv: 3, q: 'How much is the book?', a: ['It is five euros.', 'It is ten euros.', 'It is two euros.', 'It is three euros.'], x: ['I have got five euros.', 'There are five books.', 'It is five o’clock.'] },
    { t: 'many', lv: 3, q: 'How many dogs have you got?', a: ['I have got two dogs.', 'I have got one dog.', 'I have got three dogs.', 'I have got no dogs.'], x: ['They are two years old.', 'It is two euros.', 'Yes, I have.'] },
    { t: 'birthday', lv: 3, q: 'When is your birthday?', a: ['It is on the third of May.', 'It is on the first of June.', 'It is on the tenth of March.', 'It is on the fifth of July.'], x: ['It is a big party.', 'I am ten years old.', 'It is half past three.'] },
    { t: 'who', lv: 3, q: 'Who is that girl?', a: ['She is my sister.', 'She is my friend Lucy.'], x: ['She is ten years old.', 'She is in the garden.', 'Yes, she is.'] },
    { t: 'doing', lv: 4, q: 'What are you doing?', a: ['I am reading a book.', 'I am playing football.', 'I am drawing a picture.', 'I am listening to music.'], x: ['I do my homework every day.', 'I can play football.', 'I like books.'] },
    { t: 'fav', lv: 3, q: 'What is your favourite animal?', a: ['My favourite animal is the horse.', 'My favourite animal is the dog.', 'My favourite animal is the cat.', 'My favourite animal is the elephant.'], x: ['I have got a dog.', 'Yes, I like animals.', 'The horse is brown.'] },
    { t: 'request', lv: 2, q: 'Can I have an apple, please?', a: ['Here you are.'], x: ['You are welcome.', 'Yes, I can.', 'Thank you very much!'] },
    { t: 'thanks', lv: 1, q: 'Thank you!', a: ['You are welcome.'] },
    { t: 'sorry', lv: 2, q: 'Sorry, I am late.', a: ['That is all right.'], x: ['Yes, please.', 'Here you are.', 'I am fine, thank you.'] },
    { t: 'bday', lv: 1, q: 'Happy birthday!', a: ['Thank you!'] },
    { t: 'goschool', lv: 3, q: 'How do you go to school?', a: ['I go by bus.', 'I go by bike.', 'I walk to school.'], x: ['I go at half past seven.', 'I like my school.', 'Yes, I go to school.'] },
    { t: 'getup', lv: 3, q: 'When do you get up?', a: ['I get up at seven o’clock.', 'I get up at half past six.'], x: ['It is seven o’clock.', 'I go to bed at eight o’clock.', 'I get up and wash my face.'] },
    { t: 'whereis', lv: 3, q: 'Where is my schoolbag?', a: ['It is under the table.', 'It is behind the door.', 'It is on the chair.'], x: ['It is blue.', 'It is your schoolbag.', 'It is not very big.'] },
    { t: 'breakfast', lv: 4, q: 'What do you have for breakfast?', a: ['I have bread and milk.', 'I have an egg and some juice.'], x: ['I have breakfast at seven.', 'I have breakfast in the kitchen.', 'Yes, I do.'] },
    { t: 'weekend', lv: 4, q: 'What do you do at the weekend?', a: ['I play football with my friends.', 'I read books and sleep a lot.'], x: ['It is on Saturday.', 'Yes, I like the weekend.', 'I am in class four.'] },
    { t: 'inclass', lv: 4, q: 'How many children are in your class?', a: ['There are twenty children.', 'There are twelve boys and ten girls.'], x: ['They are ten years old.', 'My class is very nice.', 'I have got two children.'] },
    /* Ja/Nein-Fragen: Kurzantwort richtet sich nach Hilfsverb und Person */
    { t: 'yn-do-you', lv: 2, q: 'Do you like pizza?', a: ['Yes, I do.'], neg: ['No, I do not.', 'No, I don’t.'] },
    { t: 'yn-do-you', lv: 2, q: 'Do you like cats?', a: ['Yes, I do.'], neg: ['No, I do not.', 'No, I don’t.'] },
    { t: 'yn-can-you', lv: 2, q: 'Can you swim?', a: ['Yes, I can.'], neg: ['No, I cannot.', 'No, I can’t.'] },
    { t: 'yn-can-you', lv: 2, q: 'Can you play football?', a: ['Yes, I can.'], neg: ['No, I cannot.', 'No, I can’t.'] },
    { t: 'yn-is-it', lv: 2, q: 'Is it a dog?', a: ['Yes, it is.'], neg: ['No, it is not.', 'No, it isn’t.'] },
    { t: 'yn-is-he', lv: 3, q: 'Is he your brother?', a: ['Yes, he is.'], neg: ['No, he is not.', 'No, he isn’t.'] },
    { t: 'yn-is-she', lv: 3, q: 'Is she your teacher?', a: ['Yes, she is.'], neg: ['No, she is not.', 'No, she isn’t.'] },
    { t: 'yn-are-you', lv: 2, q: 'Are you hungry?', a: ['Yes, I am.'], neg: ['No, I am not.', 'No, I’m not.'] },
    { t: 'yn-have-you', lv: 3, q: 'Have you got a pet?', a: ['Yes, I have.'], neg: ['No, I have not.', 'No, I haven’t.'] },
    { t: 'yn-does-he', lv: 4, q: 'Does he like football?', a: ['Yes, he does.'], neg: ['No, he does not.', 'No, he doesn’t.'] },
    { t: 'yn-does-she', lv: 4, q: 'Does she play the piano?', a: ['Yes, she does.'], neg: ['No, she does not.', 'No, she doesn’t.'] },
    { t: 'yn-are-they', lv: 4, q: 'Are they your friends?', a: ['Yes, they are.'], neg: ['No, they are not.', 'No, they aren’t.'] },
    { t: 'yn-do-they', lv: 4, q: 'Do they live in London?', a: ['Yes, they do.'], neg: ['No, they do not.', 'No, they don’t.'] },
    { t: 'yn-has-he', lv: 4, q: 'Has he got a bike?', a: ['Yes, he has.'], neg: ['No, he has not.', 'No, he hasn’t.'] },
  ];

  /* Themen, die sich überschneiden (Haus, Schule, Stadt: Gebäude, Räume, Möbel): nie als „Gruppe“ und „Ausreißer“ derselben Aufgabe „Welches Wort passt nicht?“ */
  ED.ODD_OVERLAP = ['house', 'school', 'town'];
  /* Fragetypen, deren Antworten NICHT als Ablenker zusammenpassen (zweite vertretbare Antwort):
     Dank → „You are welcome.“ und „That is all right.“; Geburtstag → Datum, nicht Wochentag; Herkunft ↔ Wohnort; „Is it a dog?“ → auch „Yes, he/she is.“ (Haustier). */
  ED.QA_CONFLICT = [['thanks', 'sorry'], ['birthday', 'day'], ['from', 'live'], ['yn-is-it', 'yn-is-he'], ['yn-is-it', 'yn-is-she']];
  /* Sprechhandlungen, die sich zu „begrüßen“ überschneiden: nie zusammen in der Auswahl */
  ED.ACT_CLUSTER = [['greet', 'welcome', 'intro', 'askhow']];

  /* Situationen: [Situation (deutsch), passende Äußerung, Sprechhandlung]. Je Sprechhandlung genau eine Äußerung; x: ähnlich klingende Sätze, die etwas anderes bedeuten (Ablenker ab Stufe 5); Gruppen gleich zu behandelnder
     Handlungen stehen nie zusammen in der Auswahl (act ist die Gruppe). */
  ED.SIT = [
    { s: 'Du triffst morgens deine Lehrerin und grüßt sie.', u: 'Good morning!', act: 'greet', lv: 1 },
    { s: 'Du gehst abends ins Bett und sagst deiner Mama etwas.', u: 'Good night, Mum.', act: 'night', lv: 1 },
    { s: 'Du hast ein Geschenk bekommen und bedankst dich.', u: 'Thank you very much!', act: 'thanks', lv: 1 },
    { s: 'Du bist zu spät und entschuldigst dich.', u: 'Sorry, I am late.', act: 'sorry', lv: 1 },
    { s: 'Dein Freund hat Geburtstag. Du gratulierst ihm.', u: 'Happy birthday!', act: 'bday', lv: 1 },
    { s: 'Du verabschiedest dich von deiner Freundin.', u: 'Bye, see you tomorrow!', act: 'bye', lv: 1 },
    { s: 'Du möchtest wissen, wie spät es ist.', u: 'What time is it?', act: 'asktime', lv: 2, x: ['What day is it?', 'What do you do at this time?', 'When do you get up?'] },
    { s: 'Du möchtest wissen, was etwas kostet.', u: 'How much is it?', act: 'askprice', lv: 2, x: ['How many are there?', 'How big is it?', 'How old is it?'] },
    { s: 'Du möchtest einen Stift haben und fragst höflich.', u: 'Can I have a pencil, please?', act: 'request', lv: 2, x: ['Here is a pencil for you.', 'Do you like my pencil?', 'Is this your pencil?'] },
    { s: 'Du brauchst Hilfe und fragst höflich.', u: 'Can you help me, please?', act: 'askhelp', lv: 2, x: ['Can I help you?', 'You can help your mum.', 'Thank you for your help.'] },
    { s: 'Du lernst ein neues Kind kennen und fragst nach dem Namen.', u: 'What is your name?', act: 'askname', lv: 2, x: ['What is his name?', 'How are you?', 'What is that?'] },
    { s: 'Du stellst dich einem Kind vor.', u: 'Hello, I am Tom.', act: 'intro', lv: 2, x: ['Hello, are you Tom?', 'This is not Tom.', 'Where is Tom?'] },
    { s: 'Du heißt einen Gast in deiner Schule willkommen.', u: 'Welcome to our school!', act: 'welcome', lv: 3, x: ['You are welcome.', 'Our school is big.', 'I am late for school.'] },
    { s: 'Du lädst eine Freundin zu deiner Feier ein.', u: 'Come to my party, please!', act: 'invite', lv: 3, x: ['Welcome to my party!', 'Do you like parties?', 'Thank you for the party!'] },
    { s: 'Du möchtest wissen, wie es deinem Freund geht.', u: 'How are you?', act: 'askhow', lv: 3, x: ['How old are you?', 'Who are you?', 'Where are you?'] },
    { s: 'Du möchtest wissen, woher ein Kind kommt.', u: 'Where are you from?', act: 'askfrom', lv: 3, x: ['Where are you?', 'Where is it?', 'Who are you?'] },
    { s: 'Du möchtest wissen, wie alt ein Kind ist.', u: 'How old are you?', act: 'askage', lv: 3, x: ['How are you?', 'Who are you?', 'What is your name?'] },
    { s: 'Du reichst deiner Freundin im Laden etwas, das sie haben wollte.', u: 'Here you are.', act: 'give', lv: 3, x: ['Can I have it, please?', 'Give it to me, please.', 'Here I am.'] },
    { s: 'Jemand bedankt sich bei dir. Du antwortest.', u: 'You are welcome.', act: 'welcomeback', lv: 3, x: ['Welcome to our school!', 'Yes, please.', 'No, thank you.'] },
    { s: 'Du möchtest wissen, wann dein Freund Geburtstag hat.', u: 'When is your birthday?', act: 'askbday', lv: 4, x: ['How old are you?', 'When do you get up?', 'Happy birthday!'] },
    { s: 'Du hast etwas nicht verstanden und bittest um eine Wiederholung.', u: 'Can you say that again, please?', act: 'askagain', lv: 4, x: ['I can say that, too.', 'Say thank you, please.', 'Can you hear me?'] },
    { s: 'Du fragst jemanden nach dem Weg zum Bahnhof.', u: 'Where is the station, please?', act: 'askway', lv: 4, x: ['When does the train start?', 'Is this your train?', 'The station is old.'] },
    { s: 'Du möchtest im Laden eine Flasche Wasser kaufen.', u: 'I would like a bottle of water, please.', act: 'buy', lv: 4, x: ['I like water very much.', 'Is there water in the bottle?', 'I drink a lot of water.'] },
    { s: 'Dein Freund ist krank. Du wünschst ihm gute Besserung.', u: 'Get well soon!', act: 'getwell', lv: 4, x: ['See you soon!', 'You are ill.', 'Well done!'] },
    { s: 'Deine Freundin hat ein schönes Bild gemalt. Du lobst sie.', u: 'Well done! I like your picture.', act: 'praise', lv: 4, x: ['Can I have a picture, please?', 'Is that my picture?', 'I don’t like to paint.'] },
    { s: 'Jemand bietet dir Kuchen an. Du lehnst höflich ab.', u: 'No, thank you.', act: 'refuse', lv: 4, x: ['Yes, please.', 'Here you are.', 'You are welcome.'] },
    { s: 'Du stehst vor der Tür und fragst, ob du hereinkommen darfst.', u: 'Can I come in, please?', act: 'askin', lv: 4, x: ['Can you go out, please?', 'Come in, please.', 'You can come in now.'] },
    { s: 'Du möchtest wissen, was deine Freundin am liebsten isst.', u: 'What is your favourite food?', act: 'askfood', lv: 4, x: ['Do you want some food?', 'Is the food good?', 'What is for lunch?'] },
    { s: 'Dir ist kalt. Du bittest deinen Bruder, die Tür zu schließen.', u: 'Close the door, please.', act: 'askclose', lv: 4, x: ['Open the door, please.', 'The door is open.', 'Is that your door?'] },
  ];

  /* ======================= Rätsel-Tabelle (Tiere) =======================
     Eigenschaften: legs (Beinzahl), fly (kann fliegen), farm (Bauernhoftier), water (lebt im Wasser), grass (frisst Gras), big (1 größer als ein Hund, 0 nicht größer).
     null = unklar (je nach Sicht oder Tierart verschieden): etwa Affe (zwei oder vier Gliedmaßen zum Laufen), Pferd, Hund und Katze (Bauernhoftier?), Ente (auf dem Wasser oder an Land?).
     Solche Tiere dürfen nie Option eines Rätsels sein, dessen Hinweis genau diese Eigenschaft nennt (ridOf), und liefern selbst keinen Hinweis dazu.
     Für alle hier verzeichneten Tiere sind die übrigen Eigenschaften sicher festgelegt (geschlossene Welt). */
  ED.RID = {
    dog: { legs: 4, fly: 0, farm: null, water: 0, grass: null, big: 0 }, cat: { legs: 4, fly: 0, farm: null, water: 0, grass: null, big: 0 }, horse: { legs: 4, fly: 0, farm: null, water: 0, grass: 1, big: 1 },
    cow: { legs: 4, fly: 0, farm: 1, water: 0, grass: 1, big: 1 }, pig: { legs: 4, fly: 0, farm: 1, water: 0, grass: null, big: null }, duck: { legs: 2, fly: 1, farm: 1, water: null, grass: null, big: 0 },
    bird: { legs: 2, fly: 1, farm: 0, water: 0, grass: null, big: null }, fish: { legs: 0, fly: 0, farm: 0, water: 1, grass: null, big: null }, snake: { legs: 0, fly: 0, farm: 0, water: null, grass: 0, big: null },
    spider: { legs: 8, fly: 0, farm: 0, water: 0, grass: 0, big: 0 }, bee: { legs: 6, fly: 1, farm: 0, water: 0, grass: 0, big: 0 }, elephant: { legs: 4, fly: 0, farm: 0, water: 0, grass: 1, big: 1 },
    giraffe: { legs: 4, fly: 0, farm: 0, water: 0, grass: null, big: 1 }, penguin: { legs: 2, fly: 0, farm: 0, water: null, grass: 0, big: null }, frog: { legs: 4, fly: 0, farm: 0, water: null, grass: 0, big: 0 },
    monkey: { legs: null, fly: 0, farm: 0, water: 0, grass: null, big: null },
  };

  /* ======================= Rätsel über Tiere, Berufe, Orte und Dinge =======================
     art; t: Hinweise; a: Lösung; x: Ablenker mit der Nummer des Hinweises (0 = erster), der sie sicher ausschließt. Die Ablenker scheitern an mindestens zwei
     verschiedenen Hinweisen: Ein Satz allein genügt nicht. Tierlaute kommen nicht vor. */
  ED.RAET = [
    { id: 'owl', lv: 1, art: 'Tier', t: ['I can fly.', 'I sleep in the day.', 'At night I can see very well.', 'I eat mice.'], a: 'owl', x: [['cat', 0], ['parrot', 3], ['duck', 1]] },
    { id: 'penguin', lv: 1, art: 'Tier', t: ['I am a bird, but I cannot fly.', 'I am black and white.', 'I live near the sea.', 'I eat fish.'], a: 'penguin', x: [['parrot', 0], ['zebra', 3], ['duck', 0]] },
    { id: 'cow', lv: 1, art: 'Tier', t: ['I am bigger than a dog.', 'I live on a farm.', 'I eat grass.', 'You get milk from me.'], a: 'cow', x: [['horse', 3], ['duck', 0], ['elephant', 1]] },
    { id: 'bee', lv: 1, art: 'Tier', t: ['I am very small.', 'I have got six legs and I can fly.', 'I like flowers.', 'I make honey.'], a: 'bee', x: [['butterfly', 3], ['spider', 1], ['mouse', 1]] },
    { id: 'snail', lv: 1, art: 'Tier', t: ['I am small and very slow.', 'I have got no legs.', 'I eat salad in the garden.', 'My house is always on my back.'], a: 'snail', x: [['snake', 3], ['hedgehog', 1], ['frog', 1]] },
    { id: 'frog', lv: 1, art: 'Tier', t: ['I am smaller than a cat.', 'I can jump and I can swim.', 'I like lakes and rivers.', 'When I am a baby, I have got no legs.'], a: 'frog', x: [['duck', 3], ['cow', 0], ['fish', 1]] },
    { id: 'giraffe', lv: 1, art: 'Tier', t: ['I am bigger than a horse.', 'I eat leaves from the trees.', 'I have got four long legs.', 'My neck is very long, too.'], a: 'giraffe', x: [['elephant', 3], ['monkey', 0], ['cow', 3]] },
    { id: 'whale', lv: 2, art: 'Tier', t: ['I live in the sea, but I am not a fish.', 'I am bigger than a bus.', 'I swim from cold water to warm water every year.'], a: 'whale', x: [['shark', 0], ['dolphin', 1], ['penguin', 1]] },
    { id: 'spider', lv: 2, art: 'Tier', t: ['I am not a pet, but I often live in houses.', 'I have got more legs than a bee.', 'I catch flies for dinner.'], a: 'spider', x: [['hamster', 0], ['ant', 1], ['mouse', 1]] },
    { id: 'kangaroo', lv: 2, art: 'Tier', t: ['I can jump very well.', 'I eat grass and leaves.', 'My baby sits in a bag on my body.'], a: 'kangaroo', x: [['rabbit', 2], ['frog', 1], ['goat', 2]] },
    { id: 'baker', lv: 1, art: 'Beruf', t: ['I start work at three in the morning.', 'I work with milk, butter and eggs.', 'You can buy bread and cakes in my shop.'], a: 'baker', x: [['teacher', 0], ['bus driver', 1], ['farmer', 2]] },
    { id: 'doctor', lv: 1, art: 'Beruf', t: ['I work in a hospital.', 'Boys, girls, men and women come to me when they are ill.', 'I say, “Open your mouth, please.”'], a: 'doctor', x: [['vet', 1], ['teacher', 0], ['waiter', 0]] },
    { id: 'busdriver', lv: 1, art: 'Beruf', t: ['I work in the town.', 'I sit all day, but I see a lot of streets.', 'A lot of children go to school with me.', 'You can buy a ticket from me.'], a: 'bus driver', x: [['teacher', 1], ['police officer', 2], ['pilot', 3]] },
    { id: 'farmer', lv: 1, art: 'Beruf', t: ['I work outside in summer and in winter.', 'I get up early, at the weekend, too.', 'I have got cows and pigs.'], a: 'farmer', x: [['baker', 0], ['teacher', 1], ['vet', 2]] },
    { id: 'teacher', lv: 1, art: 'Beruf', t: ['I work with children.', 'I write on the board.', 'I ask a lot of questions, but I know the answers.'], a: 'teacher', x: [['nurse', 1], ['baker', 0], ['police officer', 1]] },
    { id: 'vet', lv: 2, art: 'Beruf', t: ['I often wear a white coat.', 'I see a lot of dogs, cats and hamsters every day.', 'I help them when they are ill.'], a: 'vet', x: [['doctor', 1], ['farmer', 0], ['baker', 2]] },
    { id: 'pilot', lv: 2, art: 'Beruf', t: ['I wear a uniform.', 'I work with a lot of people, but they sit behind me.', 'In the morning I am in London and in the evening I am in Spain.', 'I often see the clouds under me.'], a: 'pilot', x: [['bus driver', 3], ['police officer', 1], ['singer', 0]] },
    { id: 'firefighter', lv: 2, art: 'Beruf', t: ['I wear a uniform.', 'I often work at night.', 'My car is red and very big.', 'I always bring a lot of water.'], a: 'firefighter', x: [['police officer', 3], ['pilot', 2], ['baker', 0]] },
    { id: 'singer', lv: 2, art: 'Beruf', t: ['I often work in the evening.', 'I stand in front of a lot of people.', 'People buy my songs.'], a: 'singer', x: [['waiter', 2], ['pilot', 1], ['teacher', 2]] },
    { id: 'library', lv: 1, art: 'Ort', t: ['You can sit here and read.', 'Please do not speak.', 'You take things home, but you do not buy them.'], a: 'library', x: [['cinema', 0], ['supermarket', 2], ['museum', 2]] },
    { id: 'station', lv: 1, art: 'Ort', t: ['People come here with big bags.', 'They look at the clock and wait.', 'They have got tickets.', 'You can see a lot of trains here.'], a: 'station', x: [['cinema', 3], ['church', 2], ['hospital', 3]] },
    { id: 'hospital', lv: 1, art: 'Ort', t: ['There are a lot of beds here.', 'You are not happy when you sleep here.', 'Nurses and doctors work here.'], a: 'hospital', x: [['bedroom', 2], ['cinema', 0], ['supermarket', 0]] },
    { id: 'pool', lv: 1, art: 'Ort', t: ['There is a lot of water here, but there are no fish.', 'You pay before you swim.', 'In summer a lot of children come here.'], a: 'swimming pool', x: [['lake', 0], ['sea', 0], ['bathroom', 1]] },
    { id: 'zoo', lv: 1, art: 'Ort', t: ['You can see a lot of animals here.', 'Lions and penguins live here.', 'You buy a ticket at the door.'], a: 'zoo', x: [['farm', 1], ['forest', 2], ['cinema', 1]] },
    { id: 'cinema', lv: 2, art: 'Ort', t: ['You buy a ticket.', 'You sit in the dark.', 'You see a lot of people, but they are not in the room.'], a: 'cinema', x: [['museum', 1], ['station', 1], ['bedroom', 0]] },
    { id: 'bridge', lv: 2, art: 'Ort', t: ['I stand in the water, but I cannot swim.', 'Cars and people go over me.', 'Ships go under me.'], a: 'bridge', x: [['street', 0], ['station', 0], ['ship', 1]] },
    { id: 'umbrella', lv: 1, art: 'Ding', t: ['You open me, but I am not a door.', 'When it is sunny, I am at home.', 'With me your hair does not get wet.'], a: 'umbrella', x: [['book', 2], ['coat', 0], ['door', 0]] },
    { id: 'key', lv: 1, art: 'Ding', t: ['I am small, but I can open a house.', 'You often have me in your bag.', 'When you can’t find me, you can’t go in.'], a: 'key', x: [['door', 1], ['pencil', 0], ['ring', 0]] },
    { id: 'mirror', lv: 1, art: 'Ding', t: ['I am often in the bathroom.', 'You look at me in the morning.', 'When you are sad, I am sad, too.'], a: 'mirror', x: [['shower', 2], ['window', 2], ['board', 0]] },
    { id: 'candle', lv: 1, art: 'Ding', t: ['I am big when I am new and small when I am old.', 'You can see me on a birthday cake.', 'I don’t like wind and water.'], a: 'candle', x: [['balloon', 1], ['lamp', 0], ['present', 1]] },
    { id: 'snowman', lv: 1, art: 'Ding', t: ['I stand in the garden and wear a hat.', 'My nose is a carrot.', 'When it is warm, I go away.'], a: 'snowman', x: [['tree', 1], ['flower', 2], ['ghost', 1]] },
    { id: 'book', lv: 1, art: 'Ding', t: ['I have got a lot of words, but I can’t speak.', 'You can open and close me.', 'You find me in the library.'], a: 'book', x: [['song', 1], ['door', 0], ['board', 1]] },
    { id: 'scissors', lv: 2, art: 'Ding', t: ['I have got two legs, but I cannot walk.', 'You need me at school.', 'Paper does not like me.'], a: 'scissors', x: [['ruler', 0], ['trousers', 2], ['glue', 0]] },
    { id: 'glasses', lv: 2, art: 'Ding', t: ['I sit on your nose.', 'I have got two arms, but no hands.', 'Some people need me when they read.'], a: 'glasses', x: [['hat', 0], ['shirt', 0], ['book', 1]] },
    { id: 'bed', lv: 2, art: 'Ding', t: ['I have got four legs, but I cannot walk.', 'You see me every evening and every morning.', 'You close your eyes when you are with me.'], a: 'bed', x: [['table', 2], ['chair', 2], ['lamp', 0]] },
    { id: 'river', lv: 2, art: 'Ding', t: ['I am very long and I never sleep.', 'I can run, but I have got no legs.', 'Fish live in me.'], a: 'river', x: [['street', 2], ['lake', 1], ['train', 2]] },
    { id: 'rainbow', lv: 2, art: 'Ding', t: ['I have got a lot of colours.', 'You need sun and rain to see me.', 'You can’t catch me.'], a: 'rainbow', x: [['butterfly', 2], ['balloon', 1], ['snow', 0]] },
  ];

  /* ======================= Kurze Texte =======================
     Jede Frage: q, richtige Antwort (a), Ablenker (x), ev = wörtliches Zitat aus dem Text, das die Antwort belegt (Lint: Zitat muss im Text stehen).
     ev2: zweite Textstelle – erst beide Stellen zusammen ergeben die Antwort (Texte lv 5 und 6, 50 bis 80 Wörter, je drei Ablenker).
     tf: Aussage + Richtig/Falsch; bei „falsch“ widerspricht das Zitat der Aussage. */
  ED.TEXTS = [
    { id: 'tom', lv: 1, title: 'Tom', text: 'Hello! I am Tom. I am nine years old. I have got a dog. The dog is brown. I like my dog.',
      qs: [{ q: 'How old is Tom?', a: 'He is nine.', x: ['He is ten.', 'He is eight.'], ev: 'I am nine years old' },
        { q: 'What has Tom got?', a: 'A dog.', x: ['A cat.', 'A bird.'], ev: 'I have got a dog' },
        { tf: 'The dog is black.', ok: 0, ev: 'The dog is brown' }] },
    { id: 'anna', lv: 1, title: 'Anna', text: 'My name is Anna. I am in class four. I like Maths. I do not like Art. My teacher is Mrs Brown.',
      qs: [{ q: 'Which class is Anna in?', a: 'Class four.', x: ['Class three.', 'Class five.'], ev: 'I am in class four' },
        { q: 'Who is Mrs Brown?', a: 'The teacher.', x: ['The sister.', 'The friend.'], ev: 'My teacher is Mrs Brown' },
        { tf: 'Anna likes Maths.', ok: 1, ev: 'I like Maths' }] },
    { id: 'family', lv: 2, title: 'My family', text: 'This is my family. My dad is a teacher. My mum is a doctor. I have got one brother. His name is Ben. We have got a cat. It is white.',
      qs: [{ q: 'What does the dad do?', a: 'He is a teacher.', x: ['He is a doctor.', 'He is a baker.'], ev: 'My dad is a teacher' },
        { q: 'What is the brother’s name?', a: 'Ben.', x: ['Tom.', 'Max.'], ev: 'His name is Ben' },
        { tf: 'The cat is white.', ok: 1, ev: 'It is white' }] },
    { id: 'pet', lv: 2, title: 'Lucy’s rabbit', text: 'Lucy has got a rabbit. The rabbit is small and grey. It eats carrots and apples. It sleeps in a box in the garden.',
      qs: [{ q: 'What colour is the rabbit?', a: 'Grey.', x: ['White.', 'Brown.'], ev: 'small and grey' },
        { q: 'Where does the rabbit sleep?', a: 'In a box.', x: ['On the sofa.', 'In the kitchen.'], ev: 'It sleeps in a box in the garden' },
        { tf: 'The rabbit eats fish.', ok: 0, ev: 'It eats carrots and apples' }] },
    { id: 'school', lv: 3, title: 'My school day', text: 'I get up at seven o’clock. I go to school by bike. School starts at eight. We have Maths and English in the morning. We have lunch at one. After school I play football with my friends.',
      qs: [{ q: 'How does the child go to school?', a: 'By bike.', x: ['By bus.', 'By car.'], ev: 'I go to school by bike' },
        { q: 'When does school start?', a: 'At eight.', x: ['At seven.', 'At nine.'], ev: 'School starts at eight' },
        { q: 'What does the child do after school?', a: 'Plays football.', x: ['Reads a book.', 'Sleeps.'], ev: 'I play football with my friends' },
        { tf: 'They have lunch at one.', ok: 1, ev: 'We have lunch at one' }] },
    { id: 'birthday', lv: 3, title: 'A birthday party', text: 'Today is Max’s birthday. He is ten. There is a big cake with ten candles. His friends bring presents. They play games in the garden. Max is very happy.',
      qs: [{ q: 'How old is Max?', a: 'Ten.', x: ['Nine.', 'Eleven.'], ev: 'He is ten' },
        { q: 'How many candles are on the cake?', a: 'Ten.', x: ['Five.', 'Twelve.'], ev: 'ten candles' },
        { q: 'Where do the children play?', a: 'In the garden.', x: ['In the kitchen.', 'At school.'], ev: 'They play games in the garden' },
        { tf: 'Max is sad.', ok: 0, ev: 'Max is very happy' }] },
    { id: 'weather', lv: 3, title: 'Weather in London', text: 'It is Monday. It is rainy in London today. It is cold, too. Kate wears her coat and her boots. She takes her umbrella. On Tuesday it is sunny.',
      qs: [{ q: 'What is the weather like on Monday?', a: 'Rainy and cold.', x: ['Sunny and warm.', 'Windy and hot.'], ev: 'rainy in London today' },
        { q: 'What does Kate take?', a: 'Her umbrella.', x: ['Her bike.', 'Her hat.'], ev: 'She takes her umbrella' },
        { tf: 'It is sunny on Tuesday.', ok: 1, ev: 'On Tuesday it is sunny' }] },
    { id: 'shop', lv: 4, title: 'In the shop', text: 'Emma is in the shop with her dad. She wants some milk, two apples and a banana. The milk is one euro. The apples are two euros. The banana is one euro. Dad pays and Emma says, “Thank you!”',
      qs: [{ q: 'How many apples does Emma want?', a: 'Two.', x: ['One.', 'Three.'], ev: 'two apples' },
        { q: 'How much is the milk?', a: 'One euro.', x: ['Two euros.', 'Three euros.'], ev: 'The milk is one euro' },
        { q: 'Who pays?', a: 'Dad.', x: ['Emma.', 'The teacher.'], ev: 'Dad pays' },
        { tf: 'Emma is in the shop with her mum.', ok: 0, ev: 'with her dad' }] },
    { id: 'zoo', lv: 4, title: 'At the zoo', text: 'On Saturday Leo and his sister go to the zoo. They see a big elephant and a funny giraffe. The monkeys are funny. They eat bananas. In the evening, Leo is tired but happy.',
      qs: [{ q: 'When do they go to the zoo?', a: 'On Saturday.', x: ['On Sunday.', 'On Friday.'], ev: 'On Saturday' },
        { q: 'Which animals eat bananas?', a: 'The monkeys.', x: ['The elephants.', 'The giraffes.'], ev: 'The monkeys are funny. They eat bananas' },
        { tf: 'Leo goes to the zoo with his dog.', ok: 0, ev: 'Leo and his sister go to the zoo' }] },
    { id: 'mia', lv: 1, title: 'Mia', text: 'Hello! I am Mia. I am eight years old. I have got a cat. The cat is white. It likes milk.',
      qs: [{ q: 'How old is Mia?', a: 'She is eight.', x: ['She is nine.', 'She is seven.'], ev: 'I am eight years old' },
        { q: 'What colour is the cat?', a: 'White.', x: ['Black.', 'Grey.'], ev: 'The cat is white' },
        { tf: 'The cat likes milk.', ok: 1, ev: 'It likes milk' }] },
    { id: 'park', lv: 2, title: 'In the park', text: 'It is Sunday. Ben and his dad are in the park. Ben has got a red ball. They play football. A dog runs after the ball. Ben is happy.',
      qs: [{ q: 'Who is in the park with Ben?', a: 'His dad.', x: ['His mum.', 'His teacher.'], ev: 'Ben and his dad are in the park' },
        { q: 'What colour is the ball?', a: 'Red.', x: ['Blue.', 'Yellow.'], ev: 'a red ball' },
        { tf: 'A dog runs after the ball.', ok: 1, ev: 'A dog runs after the ball' }] },
    { id: 'lunch', lv: 3, title: 'Lunch time', text: 'At twelve o’clock the children have lunch. Ben has got a sandwich and an apple. Lily has got a pizza. She does not like apples. They drink water. After lunch they play in the garden.',
      qs: [{ q: 'What has Ben got?', a: 'A sandwich and an apple.', x: ['A pizza and an apple.', 'A sandwich and a banana.'], ev: 'Ben has got a sandwich and an apple' },
        { q: 'What do the children drink?', a: 'Water.', x: ['Milk.', 'Juice.'], ev: 'They drink water' },
        { tf: 'Lily likes apples.', ok: 0, ev: 'She does not like apples' }] },
    { id: 'party', lv: 4, title: 'A message', text: 'Hello Kate! Can you come to my party on Saturday? It is at three o’clock at my house. We have got a big cake and lots of games. Please bring a friend. Bye, Emma',
      qs: [{ q: 'When is the party?', a: 'On Saturday.', x: ['On Sunday.', 'On Friday.'], ev: 'party on Saturday' },
        { q: 'What time is the party?', a: 'At three o’clock.', x: ['At four o’clock.', 'At two o’clock.'], ev: 'at three o’clock' },
        { tf: 'The party is at Kate’s house.', ok: 0, ev: 'at my house' }] },
    { id: 'sport', lv: 4, title: 'Friday at school', text: 'On Friday we have PE at school. The weather is sunny and warm. Tom runs fast and he is second. Anna jumps well. In the evening the children are hungry and tired.',
      qs: [{ q: 'What is the weather like?', a: 'Sunny and warm.', x: ['Rainy and cold.', 'Windy and cold.'], ev: 'sunny and warm' },
        { q: 'Who jumps well?', a: 'Anna.', x: ['Tom.', 'The teacher.'], ev: 'Anna jumps well' },
        { tf: 'Tom is first.', ok: 0, ev: 'he is second' }] },
    { id: 'london', lv: 5, title: 'A day in London', text: 'On Friday our class goes to London. We take the train at eight o’clock. In the morning we go to a big museum and see old ships and planes. Then we have lunch in a park near the river. Ben has got only an apple, so Lily gives him half of her sandwich. In the afternoon it is rainy and we buy umbrellas. At six we are at home again. We are tired, but happy.',
      qs: [{ q: 'What does Ben have for lunch?', a: 'An apple and half a sandwich.', x: ['Just one apple.', 'A sandwich and a banana.', 'Two sandwiches.'], ev: 'Ben has got only an apple', ev2: 'Lily gives him half of her sandwich' },
        { q: 'Where are the children before lunch?', a: 'In a museum.', x: ['In a park.', 'On a ship.', 'In a shop.'], ev: 'In the morning we go to a big museum', ev2: 'Then we have lunch in a park' },
        { q: 'When are the children at home again?', a: 'At six.', x: ['At eight.', 'At four.', 'At seven.'], ev: 'At six we are at home again' },
        { tf: 'The children need umbrellas before lunch.', ok: 0, ev: 'Then we have lunch in a park', ev2: 'In the afternoon it is rainy and we buy umbrellas' }] },
    { id: 'pets', lv: 5, title: 'Three friends and their pets', text: 'Emma, Paul and Kate are friends. They have all got pets. Emma’s pet is small and brown. It eats carrots and lives in a box in the garden. Paul’s pet cannot walk, but it can swim very fast. Kate has got two cats. They sleep on her sofa every afternoon. On Saturday the three friends play at Kate’s house. Emma brings her pet, but Paul cannot bring his pet.',
      qs: [{ q: 'What pet has Paul got?', a: 'A fish.', x: ['A rabbit.', 'A cat.', 'A bird.'], ev: 'Paul’s pet cannot walk', ev2: 'it can swim very fast' },
        { q: 'What pet has Emma got?', a: 'A rabbit.', x: ['A fish.', 'A dog.', 'A cat.'], ev: 'Emma’s pet is small and brown', ev2: 'It eats carrots and lives in a box' },
        { q: 'Where do Kate’s pets sleep?', a: 'On the sofa.', x: ['In a box.', 'In the garden.', 'On the bed.'], ev: 'They sleep on her sofa every afternoon' },
        { tf: 'There are three pets at Kate’s house on Saturday.', ok: 1, ev: 'Kate has got two cats', ev2: 'Emma brings her pet, but Paul cannot bring his pet' }] },
    { id: 'leo', lv: 5, title: 'A message from Leo', text: 'Hello Jack, I am on a farm with my parents. The farm is near a lake, so I can swim every day. There are five horses and a lot of cows. In the morning I help the farmer. He is my uncle. I get up at six o’clock. That is very early for me! On Sunday we go home by train. Can you come to my house on Monday? I have got a present for you. Bye, Leo',
      qs: [{ q: 'Who does Leo help in the morning?', a: 'His uncle.', x: ['His dad.', 'His friend.', 'His teacher.'], ev: 'In the morning I help the farmer', ev2: 'He is my uncle' },
        { q: 'When can Jack get his present?', a: 'On Monday.', x: ['On Sunday.', 'On Saturday.', 'On Friday.'], ev: 'Can you come to my house on Monday', ev2: 'I have got a present for you' },
        { q: 'Where can Leo swim?', a: 'In a lake.', x: ['In the sea.', 'In a river.', 'In a swimming pool.'], ev: 'The farm is near a lake, so I can swim every day' },
        { tf: 'Leo is on the farm on Monday.', ok: 0, ev: 'On Sunday we go home by train', ev2: 'Can you come to my house on Monday' }] },
    { id: 'bags', lv: 5, title: 'Two blue bags', text: 'Max and his brother Tom have got blue schoolbags. On Tuesday morning Max opens the bag on the kitchen table. There is a Maths book and a banana in it. Max says, “I have no Maths today and I don’t like bananas. This is not my bag!” He takes the bag and runs to the bus stop. Tom is there. He opens the other bag and sees an English book and two sandwiches. “Sorry, Max!” he says.',
      qs: [{ q: 'What has Max got for lunch?', a: 'Two sandwiches.', x: ['A banana.', 'An apple.', 'Pizza.'], ev: 'This is not my bag', ev2: 'He opens the other bag and sees an English book and two sandwiches' },
        { q: 'Which lesson has Max got on Tuesday?', a: 'English.', x: ['Maths.', 'Art.', 'PE.'], ev: 'I have no Maths today', ev2: 'sees an English book' },
        { q: 'Where is Tom?', a: 'At the bus stop.', x: ['In the kitchen.', 'At school.', 'In the garden.'], ev: 'runs to the bus stop. Tom is there' },
        { tf: 'The banana is Tom’s lunch.', ok: 1, ev: 'There is a Maths book and a banana in it', ev2: 'This is not my bag' }] },
    { id: 'lily', lv: 6, title: 'Lily’s week', text: 'Lily has got a lot of hobbies. On Monday and Thursday she plays basketball. On Tuesday she has a piano lesson at half past three. After the lesson she goes to the library and takes home two or three books. On Wednesday her grandma comes and they make a cake. Friday is Lily’s favourite day. Then she goes swimming with her friend Anna. At the weekend she has no hobbies, so she sleeps a lot and reads long stories.',
      qs: [{ q: 'On which day does Lily go to the library?', a: 'On Tuesday.', x: ['On Monday.', 'On Wednesday.', 'On Friday.'], ev: 'On Tuesday she has a piano lesson', ev2: 'After the lesson she goes to the library' },
        { q: 'When does Lily read the books from the library?', a: 'At the weekend.', x: ['On Wednesday.', 'Before the piano lesson.', 'On Friday.'], ev: 'she goes to the library and takes home two or three books', ev2: 'At the weekend she has no hobbies, so she sleeps a lot and reads long stories' },
        { q: 'Who makes a cake with Lily?', a: 'Her grandma.', x: ['Her mum.', 'Anna.', 'Her teacher.'], ev: 'her grandma comes and they make a cake' },
        { tf: 'On Lily’s favourite day she plays the piano.', ok: 0, ev: 'On Tuesday she has a piano lesson', ev2: 'Friday is Lily’s favourite day' }] },
    { id: 'cake', lv: 6, title: 'A cake for Grandpa', text: 'It is Friday. Tomorrow is Grandpa’s birthday. Ben and Anna want to make a chocolate cake. They have got milk and butter at home, but they have got no eggs and no chocolate. In the supermarket the eggs are two euros and the chocolate is three euros. Ben wants to buy ice cream for four euros, too. But Anna says, “No, Grandpa wants candles on his cake.” So they buy candles for one euro and go home.',
      qs: [{ q: 'On which day is Grandpa’s birthday?', a: 'On Saturday.', x: ['On Friday.', 'On Sunday.', 'On Thursday.'], ev: 'It is Friday', ev2: 'Tomorrow is Grandpa’s birthday' },
        { q: 'How much money do Ben and Anna pay?', a: 'Six euros.', x: ['Five euros.', 'Nine euros.', 'Ten euros.'], ev: 'the eggs are two euros and the chocolate is three euros', ev2: 'they buy candles for one euro' },
        { q: 'Why do they go to the supermarket?', a: 'They need eggs and chocolate.', x: ['They need milk and butter.', 'They want to buy a cake.', 'They want to see Grandpa.'], ev: 'they have got no eggs and no chocolate' },
        { tf: 'Ben and Anna go home with ice cream.', ok: 0, ev: 'Ben wants to buy ice cream', ev2: 'So they buy candles for one euro and go home' }] },
    { id: 'zooplan', lv: 6, title: 'Welcome to our zoo!', text: 'Our zoo opens at nine o’clock and closes at six o’clock. In winter it closes at four o’clock. Men and women pay eight euros. Children pay four euros. You can see the elephants near the lake and the monkeys behind the big trees. The penguins eat at eleven o’clock. The elephants eat at two o’clock. You can have lunch in our garden. Please do not give the animals bread or cake!',
      qs: [{ q: 'How much do a dad and his child pay?', a: 'Twelve euros.', x: ['Eight euros.', 'Four euros.', 'Ten euros.'], ev: 'Men and women pay eight euros', ev2: 'Children pay four euros' },
        { q: 'When do the animals near the lake eat?', a: 'At two o’clock.', x: ['At eleven o’clock.', 'At nine o’clock.', 'At four o’clock.'], ev: 'You can see the elephants near the lake', ev2: 'The elephants eat at two o’clock' },
        { q: 'It is January. When does the zoo close?', a: 'At four o’clock.', x: ['At six o’clock.', 'At nine o’clock.', 'At two o’clock.'], ev: 'In winter it closes at four o’clock' },
        { tf: 'You can give your sandwich to the monkeys.', ok: 0, ev: 'Please do not give the animals bread or cake' }] },
    { id: 'newgirl', lv: 6, title: 'The new girl', text: 'There is a new girl in our class. Her name is Kate and she is ten years old. Her dad is from Spain and her mum is from England, so at home they speak English. Kate has got two brothers. One is seven and one is twelve. She likes animals, but her flat is too small for a pet. On Sunday we go to the park with my dog. Kate wants to play ball with him.',
      qs: [{ q: 'How old is Kate’s big brother?', a: 'Twelve.', x: ['Ten.', 'Seven.', 'Eleven.'], ev: 'she is ten years old', ev2: 'One is seven and one is twelve' },
        { q: 'When can Kate play with a dog?', a: 'On Sunday.', x: ['On Monday.', 'On Saturday.', 'On Friday.'], ev: 'On Sunday we go to the park with my dog', ev2: 'Kate wants to play ball with him' },
        { q: 'Why has Kate got no pet?', a: 'Her flat is too small.', x: ['She does not like animals.', 'Her mum does not like dogs.', 'Her brothers are too small.'], ev: 'her flat is too small for a pet' },
        { tf: 'Kate has got a brother and a sister.', ok: 0, ev: 'Kate has got two brothers' }] },
  ];

  /* ======================= Falsch geschriebene Formen (Ablenker für Rechtschreibung) =======================
     Erzeugt mit einem Hilfsskript (Vertauschen, Weglassen, Verdoppeln, Vokaltausch) und PRÜFUNG mit Hunspell (en_GB UND en_US): jede Form ist in beiden Wörterbüchern unbekannt
     und kein Wort des Wortschatzes. So ist die richtige Schreibweise die einzige existierende. */
  ED.MISS = {hello:['helo','helol','hlelo','hallo'],goodbye:['godbye','goodbbye','goodbyye','gooddbye'],bye:['byye','bya','byi','byo'],please:['pleasse','pllease','pelase','plaese'],sorry:['sorrie','sory','soryr','srory'],yes:['yse','yas','yis','yos'],welcome:['welccome','welcomme','wellcome','weclome'],happy:['happie','hapy','hapyp','hpapy'],sad:['sda','sed','sid','sud'],tired:['tirred','tierd','tirde','tered'],hungry:['hungrie','hunggry','hungrry','hunngry'],thirsty:['thirstie','thhirsty','thirrsty','thirssty'],fine:['finne','fien','fnie','fane'],good:['godo','gaod','geod','giod'],small:['smal','smmall','samll','smlal'],new:['nwe','naw','niw','nuw'],old:['olld','odl','ald','eld'],hot:['hto','het'],cold:['colld','codl','cald','celd'],nice:['nicce','ncie','niec','nace'],angry:['angrie','anggry','angrry','anngry'],ill:['oll','ull'],young:['yowng','younng','yonug','yougn'],long:['lonng','lnog','logn','lang'],short:['shhort','shorrt','shotr','shrot'],fast:['fasst','fsat','fost','fust'],slow:['sllow','slwo','solw','sliw'],funny:['funnie','funy','fnuny','funyn'],easy:['easie','eassy','eays','esay'],beautiful:['beautifful','beauttiful','baeutiful','beatuiful'],difficult:['dificult','difficcult','difficullt','dfificult'],strong:['stronng','strrong','sttrong','srtong'],clean:['cllean','celan','claen','clena'],dirty:['dirtie','dirrty','dirtty','diryt'],cheap:['chheap','cehap','chaep','chepa'],expensive:['expennsive','expensivve','expenssive','exppensive'],favourite:['favowrite','favouritte','favourrite','favvourite'],one:['onne','oen','ane','ene'],two:['twwo','twa','twe','twi'],three:['thre','thhree','thrree','trhee'],four:['fowr','foru','fuor','faur'],five:['fivve','fiev','fvie','feve'],six:['sxi','sox','sux'],seven:['sevven','seevn','sevne','sveen'],eight:['eigght','eighht','egiht','eigth'],nine:['ninne','nien','nnie','nane'],eleven:['elevven','elleven','eelven','eleevn'],twelve:['twellve','twelvve','twwelve','tewlve'],twenty:['twentie','twennty','twentty','twwenty'],hundred:['hunddred','hundrred','hunndred','hnudred'],red:['rde','rud'],blue:['bllue','bleu','bule','blae'],green:['gren','grreen','geren','grene'],yellow:['yelow','yellwo','yelolw','ylelow'],black:['blacck','bllack','balck','blakc'],white:['whhite','whitte','whiet','whtie'],brown:['browwn','brrown','borwn','bronw'],pink:['pinnk','pikn','pnik','pank'],purple:['purplle','purpple','purrple','pruple'],grey:['greie','grrey','gery','grye'],mother:['mothher','motther','mohter','motehr'],father:['fathher','fatther','fahter','fatehr'],mum:['mmu','mem','mim'],dad:['dda','ded','dod'],brother:['brothher','brotther','brrother','borther'],sister:['sisster','sistter','sisetr','sistre'],baby:['babie','babby','bayb','bbay'],friend:['friennd','frriend','firend','freind'],boy:['boie','byo','biy'],girl:['girrl','gilr','gril','garl'],grandma:['granddma','grandmma','granndma','grrandma'],grandpa:['granddpa','grandppa','granndpa','grrandpa'],man:['mna','mon'],woman:['womman','wmoan','woamn','womna'],child:['chhild','chilld','chidl','chlid'],family:['familie','familly','fammily','faimly'],aunt:['aunnt','anut','autn','aant'],uncle:['unccle','unclle','unncle','ucnle'],parents:['parennts','parentts','parrents','paernts'],cat:['cta','cet'],horse:['horrse','horsse','hores','hosre'],cow:['cwo','cew','ciw','cuw'],pig:['pgi','pag','pog'],sheep:['shep','shheep','sehep','shepe'],duck:['ducck','dcuk','dukc','dack'],rabbit:['rabit','rabbti','rabibt','rbabit'],frog:['frrog','forg','frgo','freg'],bear:['baer','bera','baar','beir'],elephant:['elefant','elephannt','elephhant','elepphant'],lion:['laon','leon','lian','liin'],monkey:['monkeie','monkkey','monnkey','mnokey'],bird:['birrd','bidr','brid','berd'],fish:['fissh','fihs','fsih','fash'],mouse:['mowse','mosue','muose','mause'],tiger:['tigger','tgier','tiegr','tigre'],giraffe:['girafe','girraffe','giarffe','girafef'],zebra:['zebbra','zebrra','zbera','zebar'],penguin:['pengguin','pennguin','pegnuin','pengiun'],owl:['owwl','olw','ewl','iwl'],spider:['spidder','sppider','sipder','spdier'],butterfly:['butterflie','buterfly','butterffly','butterflly'],bee:['bae','bea','bei','beo'],snake:['snakke','snnake','sanke','snaek'],hamster:['hammster','hamsster','hamstter','hamsetr'],fox:['fxo','fex','fux'],whale:['whalle','whhale','wahle','whael'],dolphin:['dolfin','dollphin','dolphhin','dolpphin'],shark:['sharrk','shhark','sahrk','shakr'],parrot:['parot','parort','parrto','prarot'],crocodile:['croccodile','crocoddile','crocodille','crrocodile'],kangaroo:['kangaro','kangarroo','kanggaroo','kanngaroo'],squirrel:['squirel','sqquirrel','sqiurrel','squirerl'],hedgehog:['heddgehog','hedgehhog','hedggehog','hdegehog'],goat:['gaot','gota','gaat','geat'],octopus:['occtopus','octoppus','octtopus','ocotpus'],snail:['snnail','sanil','snali','snial'],ant:['annt','atn','ent','ont'],school:['schol','scchool','schhool','scholo'],teacher:['teaccher','teachher','taecher','teacehr'],pupil:['puppil','ppuil','puipl','pupli'],book:['bok','boko','baok','beok'],pencil:['penccil','penncil','pecnil','pencli'],pen:['pne','pon'],ruler:['ruller','rluer','ruelr','rulre'],chair:['chhair','cahir','chari','chiar'],table:['tabble','tablle','tabel','talbe'],picture:['piccture','pictture','picturre','pciture'],classroom:['clasroom','classrom','classrroom','cllassroom'],notebook:['notebok','notebbook','nottebook','noetbook'],scissors:['scisors','sccissors','scissorrs','scisosrs'],schoolbag:['scholbag','scchoolbag','schhoolbag','schoolbbag'],board:['boarrd','baord','boadr','borad'],computer:['commputer','compputer','computter','cmoputer'],lesson:['leson','lesosn','lessno','lseson'],class:['clas','cllass','calss','clsas'],playground:['playgrownd','playgground','playgrounnd','playgrround'],song:['sonng','sogn','seng','sng'],story:['storie','storry','sttory','sotry'],word:['worrd','wodr','wrod','werd'],paper:['papper','paepr','papre','ppaer'],homework:['homeworrk','homewwork','hommework','hmoework'],glue:['gllue','gleu','gule','glae'],Maths:['Mathhs','Matths','Mahts','Matsh'],English:['Engglish','Englissh','Engllish','Ennglish'],Art:['Arrt','Atr','Ert','Irt'],read:['raed','reda','raad','reid'],write:['writte','wrrite','wirte','wriet'],draw:['drraw','darw','drwa','driw'],sing:['sinng','snig','seng','sig'],count:['cownt','counnt','conut','coutn'],listen:['lissten','listten','lisetn','listne'],open:['oppen','oepn','opne','apen'],close:['cllose','closse','cloes','clsoe'],sit:['sti','sut'],stand:['stannd','sttand','satnd','stadn'],play:['plaie','pllay','paly','plya'],help:['hellp','hepl','hlep','halp'],ask:['assk','aks','esk','isk'],learn:['learrn','laern','leanr','leran'],apple:['aple','applle','aplpe','appel'],banana:['bananna','bannana','baanna','banaan'],pear:['paer','pera','paar','peir'],egg:['agg','igg','ogg','ugg'],pizza:['piza','pizaz','pziza','pazza'],cake:['cakke','caek','ckae','caka'],sandwich:['sanddwich','sandwicch','sandwwich','sanndwich'],strawberry:['strawberrie','strawbery','strawbberry','strawwberry'],tomato:['tomatto','tommato','tmoato','toamto'],carrot:['carot','carort','carrto','crarot'],potato:['potatto','pottato','poatto','potaot'],bread:['brread','berad','braed','breda'],milk:['millk','mikl','mlik','malk'],water:['watter','waetr','watre','wtaer'],cheese:['chese','cheesse','chheese','cehese'],chocolate:['chhocolate','choccolate','chocolatte','chocollate'],lemon:['lemmon','lemno','leomn','lmeon'],cucumber:['cuccumber','cucumbber','cucummber','ccuumber'],hamburger:['hambburger','hamburgger','hamburrger','hammburger'],salad:['sallad','saald','salda','slaad'],lemonade:['lemmonade','lemonadde','lemonnade','lemnoade'],juice:['juicce','jiuce','jucie','juiec'],breakfast:['breakfasst','breakffast','breakkfast','brreakfast'],lunch:['luncch','lunnch','lnuch','lucnh'],dinner:['dinenr','dinnre','dniner','danner'],grapes:['grappes','grrapes','garpes','graeps'],butter:['buter','btuter','butetr','buttre'],honey:['honeie','honney','hnoey','hoeny'],rice:['ricce','rcie','riec','rece'],spaghetti:['spagheti','spagghetti','spaghhetti','sppaghetti'],soup:['sowp','sopu','suop','saup'],meat:['maet','maat','meit','meot'],jam:['jma','jem','jim','jom'],sausage:['sausagge','saussage','sasuage','sauasge'],eat:['aat','eet','eit','eot'],drink:['drinnk','drrink','dirnk','drikn'],dress:['dres','drress','derss','drses'],skirt:['skirrt','skkirt','sikrt','skitr'],shirt:['shhirt','shirrt','shitr','shrit'],hat:['hta','het'],cap:['cpa','cep','cip'],coat:['caot','cota','caat','ceat'],scarf:['scarrf','sccarf','sacrf','scafr'],socks:['soccks','sockks','scoks','socsk'],shoes:['shhoes','sheos','shose','sohes'],trousers:['trowsers','trouserrs','troussers','trrousers'],jeans:['jeanns','jaens','jeasn','jenas'],gloves:['glloves','glovves','gloevs','glovse'],glasses:['glases','gllasses','galsses','glasess'],boots:['bootts','botos','baots','beots'],umbrella:['umbrela','umbbrella','umbrrella','ummbrella'],ring:['rinng','rign','rnig','reng'],wear:['waer','wera','waar','weor'],sun:['snu','san'],rain:['rani','rian','raan','raen'],snow:['snnow','snwo','sonw','snaw'],wind:['winnd','widn','wnid','wond'],cloud:['clowd','clloud','clodu','cluod'],tree:['tre','trree','tere','trae'],flower:['fllower','flowwer','floewr','flowre'],moon:['mon','maon','meon','mion'],star:['sttar','satr','stra','ster'],sunny:['sunnie','suny','snuny','sunyn'],rainy:['rainie','rainny','raiyn','raniy'],cloudy:['clowdy','cloudie','clloudy','clouddy'],windy:['windie','winddy','winndy','widny'],snowy:['snowie','snnowy','snowwy','snoyw'],warm:['warrm','wamr','wram','werm'],weather:['weathher','weatther','waether','weahter'],rainbow:['rainbbow','rainnbow','raibnow','rainbwo'],snowman:['snnowman','snowmman','snowwman','snomwan'],mountain:['mowntain','mounntain','mounttain','monutain'],sea:['sae','saa','sei','seo'],lake:['lakke','laek','lkae','laka'],river:['rivver','rievr','rivre','rvier'],forest:['foresst','forrest','foerst','forets'],garden:['gardden','garrden','gadren','gardne'],Monday:['Mondaie','Mondday','Monnday','Mnoday'],Tuesday:['Tuesdaie','Tuesdday','Tuessday','Teusday'],Wednesday:['Wednesdaie','Weddnesday','Wednesdday','Wednessday'],Thursday:['Thursdaie','Thhursday','Thurrsday','Thursdday'],Friday:['Fridaie','Fridday','Frriday','Firday'],Saturday:['Saturdaie','Satturday','Saturdday','Saturrday'],Sunday:['Sundaie','Sundday','Sunnday','Snuday'],January:['Januarie','Jannuary','Januarry','Janaury'],February:['Februarie','Febbruary','Febrruary','Februarry'],March:['Marcch','Marrch','Macrh','Marhc'],April:['Appril','Aprril','Apirl','Aprli'],May:['Maie','Mya','Mey','Miy'],June:['Junne','Jnue','Juen','Jene'],July:['Jully','Jluy','Juyl','Jaly'],August:['Auggust','Augusst','Aguust','Augsut'],September:['Sepptember','Septembber','Septemmber','Septtember'],October:['Occtober','Octobber','Octtober','Ocotber'],November:['Novembber','Novemmber','Novvember','Noevmber'],December:['Deccember','Decembber','Decemmber','Dceember'],spring:['sppring','sprinng','sprring','spirng'],summer:['sumer','smumer','sumemr','summre'],autumn:['auttumn','autummn','atuumn','autmun'],winter:['winnter','wintter','winetr','wintre'],day:['daie','dya','dey','diy'],week:['wek','weke','waek','weik'],month:['monnth','montth','mnoth','monht'],year:['yaer','yera','yaar','yeer'],morning:['morninng','mornning','morrning','monring'],afternoon:['afternon','affternoon','afternnoon','afterrnoon'],evening:['eveninng','evenning','evvening','eevning'],night:['nigght','nighht','ngiht','nigth'],weekend:['wekend','weekennd','weekkend','weekedn'],birthday:['birthdaie','birrthday','birthdday','birthhday'],today:['todaie','todday','tdoay','todya'],tomorrow:['tomorow','tommorrow','tmoorrow','tomororw'],yesterday:['yesterdaie','yessterday','yesterdday','yesterrday'],always:['allways','alwayys','alwways','alawys'],never:['nevver','neevr','nevre','nveer'],often:['offten','oftten','ofetn','oftne'],sometimes:['sometimmes','somettimes','sommetimes','smoetimes'],football:['footbal','fotball','footbball','foottball'],basketball:['basketbal','basketbball','baskettball','baskketball'],tennis:['tenis','tenins','tennsi','tnenis'],music:['mussic','msuic','muisc','musci'],bike:['bikke','biek','bkie','beke'],game:['gamme','gaem','gmae','gama'],ball:['bal','blal','bll'],guitar:['guittar','giutar','guiatr','guitra'],piano:['pianno','paino','piaon','pinao'],drum:['drrum','drmu','durm','drem'],violin:['viollin','viloin','vioiln','violni'],camera:['camerra','cammera','caemra','camear'],hobby:['hobbie','hoby','hboby','hobyb'],film:['fillm','fiml','flim','falm'],skateboard:['skatebboard','skateboarrd','skatteboard','skkateboard'],swimming:['swiming','swimminng','swwimming','siwmming'],dancing:['danccing','dancinng','danncing','dacning'],reading:['readding','readinng','raeding','readign'],drawing:['drawinng','drawwing','drrawing','darwing'],swim:['swwim','siwm','swmi','swem'],dance:['dancce','dannce','dacne','danec'],run:['rnu','ren','rin','ron'],jump:['jummp','jmup','jupm','jamp'],climb:['climmb','cllimb','cilmb','clibm'],walk:['wallk','wakl','wlak','welk'],sleep:['slep','slleep','selep','slepe'],cook:['cok','coko','caok','ceok'],paint:['painnt','paitn','panit','piant'],throw:['thhrow','thrrow','thorw','thrwo'],catch:['catcch','cattch','cacth','cathc'],make:['makke','maek','mkae','maka'],head:['haed','heda','haad','heid'],eye:['eyye','eey','eya','eyi'],ear:['aar','eer','eir','eor'],nose:['nosse','nsoe','nase','nese'],mouth:['mowth','moutth','motuh','mouht'],hand:['hannd','hadn','hnad','hend'],foot:['fot','foto','faot','feot'],leg:['lge','lig'],arm:['arrm','amr','erm','irm'],finger:['fingger','finnger','figner','finegr'],face:['facce','faec','fcae','faca'],tooth:['toth','tootth','tooht','totoh'],knee:['kne','knnee','kene','knae'],shoulder:['showlder','shhoulder','shouldder','shoullder'],toe:['teo','tae','toa','toi'],neck:['necck','ncek','nekc','nack'],body:['bodie','boddy','bdoy','boyd'],tongue:['tonggue','tonngue','tnogue','tognue'],hair:['hari','hiar','haar','haer'],house:['howse','housse','hosue','houes'],room:['rom','romo','raom','reom'],door:['dor','doro','daor','deor'],window:['winddow','winndow','widnow','windwo'],sofa:['soffa','sfoa','soaf','safa'],key:['keie','kye','kay','kiy'],kitchen:['kitcchen','kitchhen','kittchen','kicthen'],bedroom:['bedrom','beddroom','bedrroom','bderoom'],bathroom:['bathrom','bathhroom','bathrroom','batthroom'],lamp:['lammp','lapm','lmap','lemp'],roof:['rof','rofo','raof','reof'],cupboard:['cupbboard','cupboarrd','cuppboard','cpuboard'],shelf:['shellf','shhelf','sehlf','shefl'],mirror:['miror','mirorr','mriror','marror'],bath:['batth','btah','beth','bith'],shower:['shhower','showwer','shoewr','showre'],toilet:['toillet','tiolet','toielt','toilte'],stairs:['stairrs','sttairs','satirs','staisr'],town:['towwn','tonw','twon','tawn'],street:['stret','strreet','sttreet','srteet'],park:['parrk','pakr','prak','pirk'],shop:['shhop','shpo','sohp','shap'],car:['cra','cer'],bus:['bsu','bas','bes','bos'],train:['trrain','tarin','trani','trian'],plane:['planne','pllane','palne','plaen'],village:['vilage','villagge','vilalge','villaeg'],supermarket:['supermarkket','supermarrket','supermmarket','superrmarket'],bakery:['bakerie','bakerry','bakkery','baekry'],library:['librarie','libbrary','librarry','librrary'],cinema:['cinemma','cinnema','cienma','cineam'],zoo:['zao','zeo','zio','zoa'],museum:['musseum','msueum','muesum','musemu'],hospital:['hospittal','hosppital','hosspital','hopsital'],church:['chhurch','churcch','churrch','chruch'],station:['stattion','sttation','sattion','staiton'],taxi:['taxxi','taix','txai','taxe'],ship:['shhip','shpi','sihp','shap'],bridge:['briddge','bridgge','brridge','birdge'],under:['undder','unnder','udner','undre'],behind:['behhind','behinnd','behidn','behnid'],between:['betwen','bettween','betwween','betewen'],near:['naer','nera','naar','neer'],money:['moneie','monney','mnoey','moeny'],shopping:['shoping','shhopping','shoppinng','shopipng'],euro:['eurro','eruo','euor','auro'],price:['pricce','prrice','pirce','prcie'],basket:['baskket','bassket','bakset','basekt'],list:['lisst','lits','lsit','lst'],bottle:['botle','bottlle','botlte','bottel'],kilo:['killo','kiol','klio','kalo'],litre:['litrre','littre','lirte','ltire'],half:['hallf','hafl','hlaf','helf'],quarter:['quarrter','quartter','qaurter','quaretr'],buy:['buie','byu','biy'],sell:['sel','slel','sall','soll'],want:['wannt','watn','wnat','wint'],like:['likke','liek','lkie','leke'],have:['havve','haev','hvae','hava'],live:['livve','liev','lvie','leve'],come:['comme','cmoe','coem','ceme'],see:['sae','sei','seo','seu'],hear:['haer','hera','haar','heer'],speak:['sppeak','sepak','spaek','speka'],work:['worrk','wokr','wrok','wark'],wash:['wassh','wahs','wsah','wesh'],give:['givve','giev','gvie','geve'],party:['partie','parrty','partty','paryt'],present:['presennt','pressent','prresent','persent'],balloon:['ballon','baloon','ballono','balolon'],candle:['canddle','candlle','canndle','cadnle'],ghost:['ghhost','ghosst','ghots','ghsot'],invitation:['innvitation','invitattion','invittation','invvitation'],costume:['cosstume','costtume','costumme','costmue'],pumpkin:['pummpkin','pumpkkin','pumppkin','pmupkin'],Christmas:['Chhristmas','Chrisstmas','Christmmas','Christtmas'],Easter:['Easster','Eastter','Easetr','Eastre'],Halloween:['Hallowen','Haloween','Hallowween','Halloewen'],Germany:['Germanie','Germanny','Germmany','Gerrmany'],England:['Enggland','Englannd','Englland','Enngland'],France:['Francce','Frannce','Frrance','Farnce'],Spain:['Sppain','Sapin','Spani','Spian'],Italy:['Italie','Itally','Ittaly','Iatly'],Austria:['Ausstria','Austrria','Austtria','Asutria'],London:['Londdon','Lonndon','Lnodon','Lodnon'],animal:['animmal','annimal','ainmal','aniaml'],flat:['fllat','falt','flta','flet'],box:['bxo','bax','bex','bix'],home:['homme','hmoe','hoem','hame'],name:['namme','naem','nmae','nama'],colour:['colowr','collour','cloour','coloru'],late:['laet','ltae','lata','lati'],outside:['owtside','outsidde','outsside','outtside'],doctor:['docctor','docttor','dcotor','docotr'],start:['starrt','sttart','satrt','statr'],bring:['brinng','brring','birng','brign'],take:['takke','taek','tkae','taka'],pay:['paie','pya','pey','piy'],say:['saie','sya','sey','siy']};

  /* ======================= Falsche Mehrzahlformen =======================
     Hilfsskript erzeugt Kandidaten (-s, -es, falsches -ies/-ves, Lautwechsel), Hunspell prüft: unbekannt in en_GB UND en_US. */
  ED.PLW = {apple:['applees','appleen','appleses'],banana:['bananaes','bananaen','bananases','bananaaes'],dog:['dogen','dogses','dogges'],cat:['cates','caten','catses','cattes'],book:['bookes','beek','booken','bookses'],pen:['penes','penen','penses','pennes'],bag:['bages','bagen','bagses','bagges'],egg:['egges','eggen','eggses'],box:['boxs','boxses','boxxes'],sandwich:['sandwichs','sandwichen','sandwichses','sandwichhes'],watch:['watchs','watchen','watchses','watchhes'],fox:['foxs','foxen','foxses','foxxes'],church:['churchs','churchen','churchses','churchhes'],tomato:['tomatos','tomatoen','tomatoses','tomatooes'],potato:['potatos','potatoen','potatoses','potatooes'],strawberry:['strawberrys','strawberryes','strawberryen','strawberryses'],baby:['babys','babyes','babyen','babyses'],butterfly:['butterflys','butterflyes','butterflyen','butterflyses'],story:['storys','storyes','storyen','storyses'],library:['librarys','libraryes','libraryen','libraryses'],family:['familys','familyes','familyen','familyses'],party:['partys','partyes','partyen','partyses'],man:['manen','mannes'],woman:['womans','womanes','womanen','womanses'],child:['childs','childes','childen','childses'],foot:['footes','footen','footses','foottes'],tooth:['tooths','toothes','toothen','toothses'],mouse:['mousees','mouseen','mouseses'],knife:['knifees','knifeen','knifeses'],day:['dayes','dayen','daies','dayses'],key:['keyes','keyen','keies','keyses'],boy:['boyes','boyen','boies','boyses'],toy:['toyes','toyen','toies','toyses'],zoo:['zooes','zooen','zooses'],shelf:['shelfs','shelfes','shelfen','shelfses'],leaf:['leafes','leafen','leafses','leaffes']};
  /** Wörter, aus deren Buchstaben ein anderes englisches Wort entsteht (Anagramm): nie als Buchstabenaufgabe */
  ED.ANA_BAD = ['please','tired','cold','nice','angry','clean','cheap','three','blue','green','white','sister','friend','grandma','aunt','parents','horse','bear','lion','zebra','snake','whale','parrot','goat','snail','teacher','table','board','song','glue','read','draw','sing','listen','open','learn','pear','bread','lemon','soup','meat','sausage','coat','boots','ring','wear','snow','cloud','moon','star','weather','lake','forest','garden','winter','year','night','today','never','game','film','throw','nose','finger','face','knee','room','door','kitchen','bedroom','lamp','shelf','bath','town','street','shop','plane','cinema','near','euro','list','litre','live','hear','speak','present','ghost','animal','name','late','outside','take','farmer','baker','nurse','singer','know','look','need','leaf','thing','early'];

  /* ======================= Sätze für „Wörter ordnen“ =======================
     Nur Sätze ohne bewegliche Teile (keine Orts- oder Zeitangabe, die auch woanders stehen könnte, kein „and“): eine Prüfung (tests/lib/en-regeln.js, alle Anordnungen durchprobiert) belegt,
     dass genau EINE Anordnung der Wörter einen gültigen Satz ergibt. [Englisch, Deutsch] */
  ED.ORD = [
    ['I like pizza.','Ich mag Pizza.'],
    ['He is my brother.','Er ist mein Bruder.'],
    ['She is happy.','Sie ist glücklich.'],
    ['The cat is black.','Die Katze ist schwarz.'],
    ['We have got a dog.','Wir haben einen Hund.'],
    ['I can swim.','Ich kann schwimmen.'],
    ['Tom plays football.','Tom spielt Fußball.'],
    ['The sun is yellow.','Die Sonne ist gelb.'],
    ['My bag is red.','Meine Tasche ist rot.'],
    ['I have got a pen.','Ich habe einen Stift.'],
    ['The dog is big.','Der Hund ist groß.'],
    ['My mum is nice.','Meine Mama ist nett.'],
    ['I eat an apple.','Ich esse einen Apfel.'],
    ['We like school.','Wir mögen die Schule.'],
    ['Anna reads a book.','Anna liest ein Buch.'],
    ['The girl drinks milk.','Das Mädchen trinkt Milch.'],
    ['Ben has got a new bike.','Ben hat ein neues Fahrrad.'],
    ['I do not like fish.','Ich mag keinen Fisch.'],
    ['Lucy is nine years old.','Lucy ist neun Jahre alt.'],
    ['My friends like music.','Meine Freunde mögen Musik.'],
    ['The rabbit eats a carrot.','Das Kaninchen frisst eine Karotte.'],
    ['Max cannot swim.','Max kann nicht schwimmen.'],
    ['Do you like chocolate?','Magst du Schokolade?'],
    ['She does not like tomatoes.','Sie mag keine Tomaten.'],
    ['Do you want some juice?','Möchtest du etwas Saft?'],
    ['I am happy.','Ich bin glücklich.'],
    ['Do you like music?','Magst du Musik?'],
    ['The boy drinks water.','Der Junge trinkt Wasser.'],
    ['She reads a story.','Sie liest eine Geschichte.'],
    ['We have got a house.','Wir haben ein Haus.'],
    ['They play tennis.','Sie spielen Tennis.'],
    ['He does not like milk.','Er mag keine Milch.'],
    ['Anna plays the piano.','Anna spielt Klavier.'],
    ['The horse is fast.','Das Pferd ist schnell.'],
    ['Have you got a pen?','Hast du einen Stift?'],
    ['My sister is nine years old.','Meine Schwester ist neun Jahre alt.'],
    ['The bird is small.','Der Vogel ist klein.'],
    ['Are you hungry?','Hast du Hunger?'],
    ['Tom has got a new bike.','Tom hat ein neues Fahrrad.'],
    ['The children like pizza.','Die Kinder mögen Pizza.'],
    ['Can you swim?','Kannst du schwimmen?'],
    ['Does she like cats?','Mag sie Katzen?'],
    /* sieben bis neun Wörter (Stufe 7 und 8) */
    ['Does your sister want to learn English?','Möchte deine Schwester Englisch lernen?'],
    ['My parents want to buy a computer.','Meine Eltern möchten einen Computer kaufen.'],
    ['What is the name of your school?','Wie ist der Name deiner Schule?'],
    ['Have you got a pet at home?','Hast du zu Hause ein Haustier?'],
    ['What do you do in the afternoon?','Was machst du am Nachmittag?'],
    ['I have got a lot of homework.','Ich habe viele Hausaufgaben auf.'],
    ['Can I have a bottle of lemonade?','Kann ich eine Flasche Limonade haben?'],
    ['Are you good at playing the piano?','Kannst du gut Klavier spielen?'],
    ['Why don’t you come to my party?','Warum kommst du nicht zu meiner Feier?'],
    ['What time do you go to bed?','Um wie viel Uhr gehst du ins Bett?'],
    ['How much are two bottles of milk?','Wie viel kosten zwei Flaschen Milch?'],
    ['Can you help me with my English homework?','Kannst du mir bei meinen Englisch-Hausaufgaben helfen?'],
    ['What do you want to buy in the shop?','Was möchtest du in dem Laden kaufen?'],
    ['My brother doesn’t want to go to bed.','Mein Bruder will nicht ins Bett gehen.'],
    ['There are two trees in front of our house.','Vor unserem Haus stehen zwei Bäume.'],
    ['Is there a swimming pool in your village?','Gibt es in deinem Dorf ein Schwimmbad?'],
    ['We have got a birthday present for Mia.','Wir haben ein Geburtstagsgeschenk für Mia.'],
    ['Why are you sitting in front of the computer?','Warum sitzt du vor dem Computer?'],
    ['Who wants to come to my birthday party?','Wer möchte zu meiner Geburtstagsfeier kommen?'],
    ['Why are you so tired in the morning?','Warum bist du am Morgen so müde?'],
    ['You have to turn left at the church.','Du musst an der Kirche links abbiegen.'],
    ['There are three bus stops in this street.','In dieser Straße gibt es drei Bushaltestellen.'],
    ['There are three bottles of milk on the table.','Auf dem Tisch stehen drei Flaschen Milch.'],
    ['Do you want to go to the cinema?','Möchtest du ins Kino gehen?'],
    ['What are you doing in front of the mirror?','Was machst du vor dem Spiegel?'],
    ['Would you like to come to my house?','Möchtest du zu mir nach Hause kommen?'],
    ['I would like to buy two kilos of potatoes.','Ich möchte zwei Kilo Kartoffeln kaufen.'],
    ['We don’t have to go to school tomorrow.','Wir müssen morgen nicht in die Schule gehen.'],
  ];
})();
