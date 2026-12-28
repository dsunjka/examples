/* ==========================================================================
   Station „Time Machine 5“ (E5.3, Klasse 5): ganze Sätze und kleine Texte. Alles selbst geschrieben, britisches Englisch.
   Prüfung und Gegenlesen: node tests/lint-e5-time.js [--zeigen=3]
   ========================================================================== */
(function () {
  'use strict';
  const D = window.LT.gym.e5time.daten;
  const zeilen = (text) => text.trim().split('\n').map((z) => z.trim()).filter(Boolean);
  /** Wer ist gemeint? 'The cat~it' → { t, pr, p }; ohne ~ steht die Person in D.personen */
  const P = { I: 1, you: 2, he: 3, she: 3, it: 3, we: 4, they: 6 };
  const person = (s) => {
    const [t, pr] = s.split('~');
    if (pr) return { t, pr, p: P[pr] };
    const x = D.personen.find((y) => y.t === t);
    if (!x) throw new Error('Person fehlt: ' + s);
    return { t, pr: x.pr, p: x.p };
  };

  /* Immer so (simple present): Wer | Verb | Rest | deutsch */
  D.fakten = zeilen(`
A koala~it|sleep|about twenty hours a day|schlafen
The Earth~it|go|round the Sun|go round = kreisen um
The Moon~it|go|round the Earth|go round = kreisen um
A snail~it|carry|its house on its back|tragen
A spider~it|catch|flies in its web|fangen
A kangaroo~it|carry|its baby in a pouch|tragen
An owl~it|hunt|at night|jagen
A bat~it|hunt|insects in the dark|jagen
A giraffe~it|eat|leaves from tall trees|fressen
A polar bear~it|live|in the Arctic|leben
A woodpecker~it|make|holes in trees|machen
Water~it|freeze|at zero degrees|gefrieren
Water~it|boil|at a hundred degrees|kochen, sieden
The sun~it|rise|in the east|aufgehen
The sun~it|set|in the west|untergehen
A frog~it|catch|insects with its long tongue|fangen
A squirrel~it|hide|nuts for the winter|verstecken
A cat~it|wash|its face with its paws|waschen
A mole~it|dig|tunnels under the ground|graben
A parrot~it|copy|other sounds|nachmachen
A chameleon~it|change|its colour|ändern
A dolphin~it|breathe|air|atmen
A hedgehog~it|sleep|all winter|schlafen
A plane~it|cross|the Atlantic in about eight hours|überqueren
The River Thames~it|flow|through London|fließen
The big bell in London~it|ring|every hour|läuten
Bees~they|make|honey|machen, herstellen
Penguins~they|live|in cold and warm places|leben
Penguins~they|eat|fish|fressen
Elephants~they|use|their trunks to drink|benutzen
Bats~they|sleep|upside down|schlafen
Many birds~they|fly|to warm countries in autumn|fliegen
Camels~they|carry|heavy bags through the desert|tragen
Many children in England~they|wear|school uniforms|tragen
Children in Britain~they|open|their presents on Christmas Day|öffnen
Baby kangaroos~they|stay|in the pouch for months|bleiben
Ants~they|work|in big teams|arbeiten
`).map((z) => { const [s, v, r, de] = z.split('|'); return { id: s + ' ' + v + ' ' + r, s: person(s), v, r, de }; });

  /* Gestern und früher: Wer | Verb | Rest | Zeit | Fragewort (gehört zum Teil in [ ]) */
  D.gestern = zeilen(`
Olivia|become|the captain of our team|last year
My cousins|become|good friends with a farmer|last summer
The concert~it|begin|ten minutes late|last night
The match~it|begin|at three o'clock|last Saturday
Harry|break|[his arm]|last winter|What
Zoe and Ben|break|[a window]|yesterday|What
Zoe|bring|[her hamster] to school|last week|What
My grandma|bring|[a chocolate cake] to the party|last Sunday|What
My brother and I|build|a tree house in the garden|last summer
My sisters|build|[a huge snowman]|last winter|What
Jack|buy|[a funny hat] at the market|last Saturday|What
My parents|buy|[a new tent]|two weeks ago|What
My uncle|catch|[a big fish]|last weekend|What
Ruby|catch|[the ball] with one hand|yesterday|What
Priya|choose|[the red helmet]|yesterday|What
The girls~they|choose|[a crazy name] for their band|last week|What
My cousins|come|to our house|last Sunday
The bus~it|come|twenty minutes late|yesterday
The tickets~they|cost|two pounds|last year
My new trainers~they|cost|ten pounds in the sale|last week
Amir|cut|[the pizza] into eight pieces|last night|What
My dad|cut|his finger in the kitchen|yesterday
Emma|do|[her homework] on the bus|yesterday|What
The twins|do|a handstand in the living room|last night
Leo|draw|[a picture of a dragon]|yesterday|What
The children~they|draw|[a big map] on the playground|last week|What
The cat~it|drink|[my milk]|yesterday|What
The twins|drink|[four glasses of lemonade]|last Saturday|What
My mum|drive|us to the airport|last night
My grandparents|drive|[to Italy] in an old van|last summer|Where
The dog~it|eat|[my sandwich]|yesterday|What
My cousins|eat|[pizza] on the beach|last night|What
Ben|fall|into the pond|last weekend
A big tree~it|fall|on the road|last night
Zoe|feed|[the goats] at the farm|last Sunday|What
My sister|feed|[a baby monkey] at the zoo|last summer|What
Emma|feel|sick on the bus|yesterday
Ruby|feel|very nervous before the show|last night
The two cats~they|fight|in the garden|last night
The two teams~they|fight|for every ball|last Saturday
Amir|find|[a gold coin] on the beach|last summer|What
The police~they|find|the thief in a cupboard|last week
My parents|fly|[to New York]|last year|Where
A parrot~it|fly|into our classroom|last Tuesday
Jack|forget|[his lunch box]|yesterday|What
My dad|forget|my birthday|last year
Olivia|get|[a new bike] for her birthday|last month|What
Leo|get|[three letters from Canada]|last week|What
My grandpa|give|Ben [an old watch]|last Christmas|What
Mrs Taylor|give|us a lot of homework|yesterday
The twins|go|[to the seaside]|last summer|Where
Harry|go|[to the dentist]|two days ago|Where
My sunflower~it|grow|very fast|last summer
My brother|grow|five centimetres|last year
Priya|have|[a strange dream]|last night|What
Our neighbours|have|a picnic by the river|last Sunday
Leo|hear|[a strange noise] in the attic|last night|What
The children~they|hear|[an owl]|two nights ago|What
The pirates~they|hide|[the gold] in a cave|three hundred years ago|What
Ben|hide|[behind the sofa]|yesterday|Where
The ball~it|hit|the teacher's car|yesterday
Zoe|hit|the ball over the fence|last Saturday
Ruby|hold|[a snake] at the zoo|last week|What
My dad|hold|the ladder for an hour|yesterday
Harry|hurt|[his knee]|last Saturday|What
Amir|hurt|his hand in the PE lesson|yesterday
My aunt|keep|[chickens] in her garden|last year|What
Jack|keep|[a frog] in the bath|last weekend|What
Priya|know|all the answers in the quiz|yesterday
Leo|know|the answer to the last question|last Friday
The train~it|leave|ten minutes early|yesterday
Emma|leave|[her jacket] on the bus|last Friday|What
Leo|lose|[his front door key]|yesterday|What
My sisters|lose|the tennis match|last Saturday
Ruby|make|[a necklace] for her mum|last weekend|What
The boys~they|make|a terrible mess in the kitchen|yesterday
Zoe|meet|[a famous singer] in London|last month|Who
The twins|meet|[their new teacher]|last Monday|Who
My dad|pay|for the tickets|last night
Harry|pay|ten pounds for an old game|last week
Ben|put|[salt] in his tea|yesterday|What
My mum|put|the presents [under the bed]|last Christmas|Where
Priya|read|[a whole book]|yesterday|What
Mr Green|read|[a ghost story] to the class|last Friday|What
Olivia|ride|[a camel] in Egypt|last year|What
The twins|ride|their bikes to the beach|last Sunday
The phone~it|ring|in the middle of the night|two days ago
The bell~it|ring|five minutes early|yesterday
A fox~it|run|across the playground|last Tuesday
Amir|run|five kilometres|last weekend
The parrot~it|say|[a very bad word]|yesterday|What
Jack|say|sorry to his sister|last night
My cousins|see|[dolphins] from the boat|last summer|What
Emma|see|[a hedgehog] in the garden|last night|What
Harry|sell|[his old toys] at the market|last Sunday|What
The girls~they|sell|fifty cakes at the school fair|last week
Zoe|send|[a postcard] to her grandma|last summer|What
My cousins|send|us [a parcel] from Australia|last month|What
The children~they|sing|[a funny song] at the concert|last Friday|What
My dad|sing|very loudly in the car|yesterday
A big bird~it|sit|[on our roof]|yesterday|Where
My parents|sit|[in the front row]|last night|Where
The twins|sleep|[in a tree house]|last Saturday|Where
My grandpa|sleep|during the film|last night
Ruby|speak|to a real astronaut|last month
Leo|speak|English for a whole day|last Monday
Emma|spend|all her pocket money on sweets|last week
My cousins|spend|a week in Wales|last summer
My parents|stand|in the rain for an hour|yesterday
A deer~it|stand|in the middle of the road|two days ago
A seagull~it|steal|[my ice cream]|last summer|What
The thieves~they|steal|[a painting] from the museum|last month|What
Olivia|swim|with dolphins|last summer
The dog~it|swim|across the river|yesterday
Ben|take|[the wrong bag] to school|yesterday|What
My mum|take|two hundred photos|last summer
My grandma|teach|Emma [a card trick]|last weekend|What
Mrs Taylor|teach|us [an Irish dance]|last week|What
Jack|tell|[a scary story] by the campfire|last night|What
My uncle|tell|us [a very long joke]|yesterday|What
Ruby|think|about the test all day|yesterday
Leo|think|of a good plan|last night
Zoe|throw|[a snowball] at her brother|last winter|What
Harry|throw|[a water balloon] over the wall|yesterday|What
Amir|understand|every word of the film|last night
My brother|understand|the maths homework|yesterday
The baby~it|wake|up at five o'clock|yesterday
My sister|wake|up very early|last Sunday
Leo|wear|[a pirate costume] to the party|last Saturday|What
Mr Green|wear|[two different socks]|yesterday|What
Emma|win|[a gold medal]|last month|What
My cousins|win|the chess tournament|last year
Priya|write|[a poem about rain]|last week|What
My grandparents|write|us [a long letter]|last month|What
Harry|learn|[ten magic tricks]|last summer|What
My brother|learn|to swim|when he was four
Zoe|dream|about a talking horse|last night
Ben|dream|about a house of chocolate|two nights ago
My dad|burn|[the toast]|yesterday|What
Ruby|burn|her tongue on the hot soup|last night
Amir|spell|every word correctly|yesterday
Priya|spell|my name with two Ls|last week
The kitchen~it|smell|of fish|last night
My socks~they|smell|terrible|last weekend
The dog~it|bark|at the postman|yesterday
Harry|drop|[a plate]|last night|What
The old car~it|stop|in the middle of the road|yesterday
The baby~it|cry|for two hours|last night
Olivia|score|three goals|last Saturday
Jack|slip|on a banana skin|last Tuesday
The plane~it|land|two hours late|last night
Our cat~it|chase|a big dog|yesterday
Zoe|invite|[twenty people] to her party|last month|Who
Priya|solve|[the puzzle] in two minutes|yesterday|What
The magician~he|disappear|in a cloud of smoke|last night
Ruby|fix|[the old radio]|last weekend|What
Amir|miss|[the bus]|yesterday|What
The children~they|clap|for ten minutes|last night
It~it|rain|all day|last Sunday
My cousins|stay|[in a castle]|last summer|Where
Emma|discover|[a secret door]|last week|What
Ben|open|the wrong present|last Christmas
The ship~it|arrive|in Liverpool|a week ago
Harry|scream|during the film|last night
My grandpa|cross|the Atlantic by ship|fifty years ago
My sister|copy|[my dance]|last weekend|What
The boys~they|explore|[an old cave]|last summer|What
Leo|lock|[the door]|ten minutes ago|What
The rabbit~it|hop|across the kitchen|yesterday
Our neighbours|move|[to Cardiff]|last month|Where
The twins|whisper|during the whole lesson|yesterday
My grandparents|enjoy|the concert|last weekend
Zoe|study|[the map] for a long time|yesterday|What
`).map((z) => { const [s, v, r, zeit, w] = z.split('|'); return { id: s + ' ' + v + ' ' + r, s: person(s), v, r: r.replace(/[[\]]/g, ''), ziel: w ? /\[([^\]]+)\]/.exec(r)[1] : null, zeit, w: w || null }; });

  /* was oder were: Wer | Rest | Zeit | deutsch (nur, wenn nötig). There: es zählt, was danach steht. */
  D.war = zeilen(`
I~I|at the dentist's|yesterday
The film~it|really funny|last night
We~we|in Wales|last summer
My shoes~they|full of sand|yesterday
The shops~they|closed|last Sunday
Emma~she|ill|last week
Harry and Leo~they|late for school|two days ago
The water~it|very cold|yesterday
My grandparents~they|on a boat|last weekend
The maths test~it|easy|last Friday
The sandwiches~they|delicious|yesterday
Zoe~she|on TV|last night
You~you|in my team|last year
The streets~they|empty|last night
My hands~they|as cold as ice|yesterday
It~it|foggy|yesterday morning
The pirates~they|very rich|three hundred years ago
Jack~he|the winner|last Saturday
We~we|tired after the trip|last night
The music~it|too loud|last night
My cousins~they|at my party|last month
The ice cream~it|free|last Sunday
Olivia's boots~they|under the sofa|yesterday
I~I|very small|six years ago
Priya~she|in hospital|last month
The lions~they|asleep|an hour ago
The museum~it|open|last Monday
Ben and I~we|in the same class|last year
My dad~he|angry|last night
The roads~they|icy|last winter
The cake~it|in the fridge|an hour ago
The soup~it|too hot|yesterday
Mr Green~he|a clown at the school party|last Friday
The penguins~they|hungry|an hour ago
You~you|so brave|yesterday
The bus~it|full|yesterday morning
My brother and I~we|alone at home|last night
The questions~they|very hard|last Friday
Our dog~it|under the bed|last night
The strawberries~they|cheap|last week
There~3|a spider in my shoe|yesterday
There~6|two rainbows|last Sunday
There~3|a power cut|last night
There~6|hundreds of people at the concert|last night
There~3|a fox in our garden|two days ago
There~6|three ducks on the road|yesterday
`).map((z) => { const [s, r, zeit] = z.split('|'), [t, pr] = s.split('~'); return { id: s + ' ' + r, s: /\d/.test(pr) ? { t, pr: null, p: Number(pr) } : { t, pr, p: P[pr] }, da: t === 'There', r, zeit }; });

  /* Verben ohne Verlaufsform: Satz davor | Wer | Verb | Rest | Satz danach */
  D.zustand = zeilen(`
Look at Jack's new bike!|I~I|like|it a lot|
I'm so thirsty!|I~I|need|a glass of water right now|
Let's ask Emma!|She~she|know|the answer|
It's very hot today.|We~we|want|an ice cream now|
|My dad~he|need|his glasses right now|He can't read the menu.
Speak slowly, please.|My grandma~she|understand|a little English, but not much|
Whose jacket is this?|It~it|belong|to Olivia|
Jack isn't happy.|He~he|hate|rain|
Why is the baby crying?|She~she|want|her teddy|
Hi, Ben!|I~I|remember|you from the summer camp|
|The word “poison”~it|mean|“Gift” in German|
|We~we|have|two cats and a rabbit at the moment|
|My brother~he|have|a cold at the moment|He's in bed.
|These trainers~they|cost|thirty pounds at the moment|That's cheap!
Don't worry.|I~I|believe|you|
Coffee for Mum? No,|she~she|prefer|tea|
|The twins~they|need|some help right now|They can't open the door.
Listen to Zoe!|She~she|know|the whole song|
Do you see the man with the dog?|I~I|know|him|He's our neighbour.
Be quiet, please!|The children~they|want|to sleep now|
Can you say that again?|I~I|not understand|you|
Where is my pen?|I~I|need|it now|
|Leo~he|love|dinosaurs|He has fifty dinosaur books.
Whose keys are these?|They~they|belong|to our teacher|
|This old coin~it|cost|a hundred pounds|That's too much!
|Ruby~she|have|a new phone now|Here's her number.
No fish for me, please.|I~I|hate|fish|
|My parents~they|love|this song|Look, they're dancing!
Can Harry come with us?|He~he|want|to see the castle, too|
|I~I|not remember|her name at the moment|Is it Sarah?
|Amir~he|prefer|the window seat|Can he sit there?
|My brother~he|not believe|me|But it's true!
|The dog~it|want|to go out now|It's at the door.
|You~you|need|a coat now|It's snowing.
We can go home.|I~I|remember|the way now|
`).map((z) => { const [vor, s, v, r, nach] = z.split('|'), neg = v.startsWith('not '), [t, pr] = s.split('~'); return { id: s + ' ' + v + ' ' + r, vor, s: { t, pr, p: P[pr] }, v: v.replace('not ', ''), neg, r, nach: nach || '' }; });

  /* Sonst so, gerade jetzt anders: Personen | Verb, Rest | Verb, Rest (Wer usually …, but right now …) */
  D.kontrast = zeilen(`
k|walk|to school|sit|on the bus
k|wear|trainers|wear|wellies
k|eat|cereal for breakfast|eat|cold pizza
k|read|comics|read|a very thick book
k|do|{his} homework after school|play|computer games
k|play|outside after lunch|play|a board game in the kitchen
*|drink|tea in the morning|drink|hot chocolate
e|cycle|to work|drive|the car
*|watch|TV in the evening|dance|in the living room
*|go|to bed at ten|look|at the stars
k|sit|in the front row|sit|at the back
*|cook|pasta on Fridays|try|a new recipe
*|sing|in the shower|sing|on a big stage
k|speak|German at home|speak|English on the phone
*|listen|to pop music|listen|to an opera
k|swim|in the pool|swim|in the sea
*|sleep|in a bed|sleep|in a tent
*|buy|bread at the supermarket|bake|bread at home
*|take|photos of animals|take|a photo of a sandwich
k|play|the violin|play|the drums
k|draw|horses|draw|a green monster
*|run|in the park|run|on the beach
k|tidy|{his} {room|rooms} on Saturdays|lie|on the sofa
k|write|emails|write|a real letter
*|have|lunch at home|have|a picnic in the park
*|laugh|a lot|cry|
e|work|at the weekend|relax|on the beach
*|travel|by train|travel|by plane
*|feed|the cat in the evening|feed|a baby elephant
k|help|in the kitchen|hide|in the garden
*|make|sandwiches for lunch|make|a huge salad
k|ride|{his} {bike|bikes}|ride|{a pony|ponies}
k|wait|for the bus|run|to school
*|carry|{a small bag|small bags}|carry|{a heavy suitcase|heavy suitcases}
k|study|after lunch|chat|with a friend
*|jog|in the sunshine|jog|in the rain
*|drink|water with {his} lunch|drink|lemonade
`).map((z) => {
    const teile = []; let tief = 0, cur = '';
    for (const c of z) { if (c === '{') tief++; if (c === '}') tief--; if (c === '|' && !tief) { teile.push(cur); cur = ''; } else cur += c; }
    teile.push(cur);
    const [g, v1, r1, v2, r2] = teile;
    return { id: `${v1} ${r1} ${v2} ${r2}`, g, v1, r1, v2, r2 };
  });

  /* ---------------- Kleine Texte ----------------
     {Verb Zeit Person} = Verb, das eine Lücke sein kann. Zeit: pres, prog, past. Person 1 bis 6. n = verneint.
     Alle Verben eines Textes stehen auch einzeln eindeutig in ihrer Zeit. */
  const text = (id, titel, t) => ({ id, titel, t: t.trim() });
  /* Nur simple past, vor allem unregelmäßige Verben */
  D.geschichten = [
    text('key', 'The lost key', `Last Friday Jack {lose past 3} his key. He {think past 3} hard and then he {run past 3} back to school. He {find past 3} the key under his chair, but the last bus {leave past 3} without him. So he {ring past 3} his mum. She {come past 3} by bike and {bring past 3} an umbrella, but no car!`),
    text('zoo', 'A day at the zoo', `Last Sunday we {go past 4} to the zoo. We {see past 4} a baby elephant and my sister {feed past 3} the goats. Then a monkey {steal past 3} my dad's hat. The monkey {put past 3} it on and {give past 3} us a big smile. My dad {buy past 3} a new hat in the zoo shop. It {cost past 3} fifteen pounds!`),
    text('camp', 'The noise in the night', `Last summer Ben and Leo {sleep past 6} in a tent. In the middle of the night they {hear past 6} a strange noise. Ben {take past 3} his torch and Leo {hold past 3} his breath. They {feel past 6} very brave and {go past 6} outside. A hedgehog {sit past 3} in front of the tent. Then it {eat past 3} their last biscuit.`),
    text('party', 'Two left shoes', `Last night Mr Green {go past 3} to a party. He {wear past 3} his best suit, but he {forget past 3} his glasses. So he {put past 3} on two left shoes. At the party everybody {see past 3} his feet. Mr Green {say past 3}: “This is the new fashion!” The next day ten people {come past 6} to work in two left shoes.`),
    text('pirate', 'The pirate map', `Three hundred years ago a pirate {hide past 3} his gold on an island. He {draw past 3} a map and {write past 3} a secret word on it. Then he {fall past 3} asleep and the wind {take past 3} the map away. The pirate never {find past 3} it again. Last year my aunt {catch past 3} a fish and {find past 3} an old map in it!`),
    text('match', 'The big match', `Last Saturday our team {have past 3} a big match. It {begin past 3} at ten o'clock. Ruby {run past 3} very fast, but she {fall past 3} and {hurt past 3} her knee. In the last minute Zoe {get past 3} the ball. She {hit past 3} it with her head and we {win past 4} the match!`),
    text('cake', 'The birthday cake', `Yesterday the twins {make past 6} a cake for their mum. They {read past 6} the recipe, but they {forget past 6} the sugar and {put past 6} in salt. Their mum {eat past 3} a big piece. She {drink past 3} three glasses of water and {say past 3}: “Thank you, it's very special!” Then the twins {buy past 6} a cake at the baker's.`),
    text('snow', 'A snowy day', `Last January Emma {wake past 3} up and {see past 3} snow. She {eat past 3} her breakfast very fast and {go past 3} outside. Her grandpa {bring past 3} his old skis. They {build past 6} a snow dragon, and the dragon {wear past 3} Grandpa's hat. In the afternoon Emma {drink past 3} hot chocolate and {tell past 3} her mum everything.`),
    text('parrot', 'The clever parrot', `Two weeks ago a parrot {fly past 3} into our kitchen. It {sit past 3} on the table and {speak past 3} English. It {know past 3} the word “hungry”, so we {give past 4} it an apple. The next day the parrot {sing past 3} a song from TV. Then we {understand past 4}: it {come past 3} from the TV shop!`),
    text('london', 'Our trip to London', `Last month my class {go past 3} to London. We {leave past 4} at six and {sleep past 4} on the bus. In London we {ride past 4} on a red double-decker and I {take past 1} a lot of photos. Then our teacher {lose past 3} the tickets for the museum. A friendly guard {find past 3} them and {give past 3} them back. We {spend past 4} three hours with the dinosaurs.`),
    text('castle', 'The ghost of the castle', `Last weekend Priya and her brother {sleep past 6} in an old castle. At midnight they {hear past 6} the clock. A white figure {stand past 3} in the doorway and {speak past 3} very quietly. Priya {throw past 3} her pillow at it. “Ouch!” {say past 3} the ghost. It {be past 3} their dad in his white pyjamas. He only {want past 3} a glass of water.`),
    text('swim', 'The river race', `Last summer Amir {swim past 3} in a river race for the first time. He {feel past 3} nervous and he {begin past 3} very slowly. Then he {see past 3} a big dog behind him. The dog {think past 3} it was a game. Amir {swim past 3} faster and faster, and he {win past 3} the race. The dog {come past 3} second and {get past 3} a medal, too.`),
  ];
  /* simple past: regelmäßige Verben und was, were */
  D.berichte = [
    text('rain', 'A rainy Saturday', `Last Saturday it {rain past 3} all day. My cousins {be past 6} at our house. We {play past 4} hide-and-seek, and Ben {disappear past 3}. We {look past 4} for him everywhere. We {be past 4} worried. After an hour we {open past 4} the wardrobe, and there he {be past 3}, fast asleep.`),
    text('robot', 'My first robot', `Last month my sister and I {plan past 4} a robot. We {collect past 4} old boxes and {borrow past 4} Dad's tools. We {work past 4} for three days. The robot's eyes {be past 6} two red lights. On Sunday we {press past 4} the button. The robot {dance past 3} for one minute, then it {stop past 3}. We {be past 4} very proud.`),
    text('trip', 'The school trip', `Last Tuesday our class {visit past 3} an old castle. The bus {be past 3} half an hour late. We {walk past 4} up a hill and I {drop past 1} my lunch box. The sandwiches {roll past 6} down the hill. A dog {follow past 3} them. The dog {be past 3} very happy, but I {be past 1} hungry.`),
    text('band', 'The school concert', `Last night our band {play past 3} at the school concert. We {be past 4} very nervous. Harry {start past 3} too early, and Zoe {drop past 3} her drumstick. She {laugh past 3} and {use past 3} a wooden spoon. The people {like past 6} it and {clap past 6} for ten minutes. It {be past 3} our best concert.`),
    text('dog', 'Rocky and the postman', `Yesterday a new postman {knock past 3} on our door. Our dog Rocky {bark past 3} and {jump past 3} up. The letters {be past 6} everywhere. I {help past 1} the postman and {carry past 1} the letters into the house. The postman {smile past 3}. He {be past 3} not afraid of dogs. He {hug past 3} Rocky and Rocky {lick past 3} his face.`),
    text('picnic', 'The ant picnic', `Last weekend we {invite past 4} our neighbours to a picnic. The weather {be past 3} sunny. My dad {carry past 3} a heavy basket to the lake. Then a hundred ants {arrive past 6}. They {like past 6} our cake very much. We {try past 4} to stop them, but the ants {be past 6} faster. In the end we {order past 4} pizza.`),
    text('train', 'The wrong train', `Two weeks ago my grandparents {travel past 6} to Bath. They {be past 6} early, and they {chat past 6} and {laugh past 6} a lot. Then the train {stop past 3} in Bristol. It {be past 3} the wrong train! My grandparents {stay past 6} in Bristol for the weekend and {visit past 6} an old ship. It {be past 3} a great mistake.`),
    text('star', 'A film star for a day', `Last Monday a famous film star {visit past 3} our school. She {talk past 3} about her job and {answer past 3} all our questions. Then the lights {be past 6} suddenly off. Everybody {scream past 3}. The film star {laugh past 3} and {open past 3} her bag. There {be past 3} a torch in it. She {finish past 3} her talk in the dark.`),
    text('garden', 'The giant pumpkin', `Last spring Olivia {plant past 3} a pumpkin in the garden. She {water past 3} it every day and {talk past 3} to it. In October the pumpkin {be past 3} as big as a sofa. Four men {carry past 6} it to the market. They {be past 6} very tired. Olivia {cook past 3} soup for the whole street. All the plates {be past 6} orange.`),
    text('music', 'Grandpa on the skateboard', `Last Sunday my grandpa {borrow past 3} my skateboard. “I {skate past 1} every day in 1970,” he said. He {jump past 3} on the board and {roll past 3} down the street. Our neighbours {watch past 6} him. Grandpa {turn past 3} around, {hop past 3} over a bag and {land past 3} on his feet. I {be past 1} speechless.`),
  ];
  /* Alle drei Zeiten. Bei Gewohnheiten zeigt der Satz selbst, dass sie heute noch gelten. */
  D.gemischt = [
    text('scotland', 'A postcard from Scotland', `Hi Zoe,\nGreetings from Scotland! We {arrive past 4} here last Saturday. Yesterday I {see past 1} a real castle. At the moment my dad {make prog 3} tea and I {sit prog 1} by the campfire. My dad loves tea and {drink pres 3} six cups every day. I {like pres 1 n} tea, but I love the campfire!\nSee you soon,\nEmma`),
    text('dogs', 'Our new dog', `We've got a new dog. His name is Biscuit. We {find past 4} him in the park two weeks ago. Biscuit is funny: he often {bark pres 3} at the TV and he {like pres 3 n} cats. Last night he {eat past 3} my left shoe. It's very quiet right now. Oh no! Look! He {run prog 3} into the garden with my right shoe!`),
    text('sport', 'Live from the stadium', `Hello from the stadium! It {rain prog 3} at the moment, but the fans {sing prog 6}. Listen! Our star today is Ruby Hill. She is twelve and she {train pres 3} five times a week. Last year she {win past 3} the race. Two days ago she {hurt past 3} her foot, but she's here now. Look! She {wave prog 3} to the fans.`),
    text('uncle', 'My uncle the baker', `My uncle is a baker. He {get pres 3} up at three o'clock every morning, so he {go pres 3} to bed at eight. He {watch pres 3 n} films in the evening, because he's too tired. Yesterday was his birthday. I {give past 1} him a big alarm clock and he {laugh past 3} a lot. It's ten o'clock now and he {sleep prog 3} on our sofa.`),
    text('detective', 'Detective Fox', `Detective Fox is on the phone: “I'm in the garden of the museum. Someone {steal past 3} a painting last night. The guard {hear past 3 n} anything. He is a strange man: he {listen pres 3} to loud music every night. Wait! A man {climb prog 3} over the wall right now. He {carry prog 3} a big bag. Yes, I {know pres 1} that man: he's the guard!”`),
    text('newhome', 'News from my new home', `Hi Leo,\nWe {move past 4} to Cardiff three weeks ago. I {like pres 1} my new school, but the lessons {start pres 6} at half past eight, and that's early! Yesterday I {meet past 1} a boy with a pet snake. At the moment my mum {paint prog 3} my room green and my brother {help prog 3 n}, of course.\nBye,\nAmir`),
    text('camp', 'A call from summer camp', `Hi Mum! Camp is great. We {swim pres 4} in the lake every morning before breakfast, and the food is good. Last night we {tell past 4} ghost stories, and Harry {scream past 3}. I {sleep past 1 n} very much, so I'm tired today. The others {play prog 6} volleyball at the moment. Listen! They {call prog 6} me. Bye!`),
    text('time', 'The time traveller', `Dear diary,\nMy time machine is ready. I {build past 1} it last winter. Yesterday I {travel past 1} to the year 1600 and I {meet past 1} a queen. She {like past 3 n} my trainers. I'm back at home now, and I {write prog 1} this in my bed. My cat {sleep prog 3} on the time machine at the moment. Oh dear! She often {press pres 3} buttons.`),
    text('band', 'Interview with a singer', `“Welcome, Zoe! You're eleven and you {sing pres 2} in a band every weekend.” – “Yes, and I usually {play pres 1} the drums. We practise a lot: we {meet pres 4} every Friday. Last month we {record past 4} our first song. My brother {play pres 3 n} an instrument, but he helps us. Look, he {carry prog 3} my drums right now! Last week he {drop past 3} them.”`),
    text('farm', 'A week on the farm', `Hi Grandma,\nI'm on a farm this week. The farmer {get pres 3} up at five every day, but I usually {get pres 1} up at eight. Yesterday I {feed past 1} the pigs and I {fall past 1} into the mud. My sister {take past 3} a photo, of course. She {show prog 3} it to the farmer at the moment. Listen! They {laugh prog 6} at me.\nLove, Ben`),
  ];
  const LUECKE = /\{(\w+) (pres|prog|past) (\d)( n)?\}/g;
  D.stuecke = (t) => { const out = []; let last = 0, m; LUECKE.lastIndex = 0; while ((m = LUECKE.exec(t))) { out.push(t.slice(last, m.index), { v: m[1], z: m[2], p: Number(m[3]), neg: !!m[4] }); last = m.index + m[0].length; } out.push(t.slice(last)); return out; };
})();
