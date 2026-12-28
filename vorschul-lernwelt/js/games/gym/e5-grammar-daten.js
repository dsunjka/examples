/* ==========================================================================
   Station „Grammar Workshop“ (E5.2, Klasse 5): handgeschriebene Daten, Teil 1 (Nomen, Artikel, Genitiv, Pronomen, Mengen).
   Teil 2 (Verben, Satzbau, Verneinung, Fragen): e5-grammar-daten2.js. Britisches Englisch, etwa A1, eigene Sätze.

   Schreibweise: eine Zeile je Eintrag, Felder mit | getrennt. ___ = Lücke, [ … ] = markierte Stelle, {…} = Lösung einer Lücke,
   / trennt Bausteine, ~ trennt weitere gültige Lösungen. Die erste Spalte (oder der ganze Satz) ist zugleich die Kennung des Eintrags
   für die Wiederholung am Folgetag: Zeilen dürfen dazukommen, vorhandene sollten ihren Wortlaut behalten.
   ========================================================================== */
(function () {
  'use strict';
  const G = (window.LT.gym = window.LT.gym || {});
  const D = {};
  const zeilen = (text, felder) => text.trim().split('\n').map((z) => {
    const w = z.trim().split('|').map((x) => x.trim()), o = {};
    felder.forEach((f, i) => { o[f] = w[i] || ''; });
    return o;
  });
  D.zeilen = zeilen;

  /* ======================= Nomen ======================= */
  /* art: s (nur -s), ys (Selbstlaut + y), os (o + s), es (Zischlaut oder o + es), ies (y → ies), ves (f/fe → ves), un (unregelmäßig), gl (gleich) */
  D.nomen = zeilen(`
    cat|cats|Katze|s
    dog|dogs|Hund|s
    book|books|Buch|s
    pencil|pencils|Bleistift|s
    apple|apples|Apfel|s
    friend|friends|Freund oder Freundin|s
    tree|trees|Baum|s
    flower|flowers|Blume|s
    horse|horses|Pferd|s
    bike|bikes|Fahrrad|s
    shoe|shoes|Schuh|s
    jacket|jackets|Jacke|s
    spider|spiders|Spinne|s
    sock|socks|Socke|s
    cousin|cousins|Cousin oder Cousine|s
    ticket|tickets|Eintrittskarte|s
    bottle|bottles|Flasche|s
    guitar|guitars|Gitarre|s
    rabbit|rabbits|Kaninchen|s
    window|windows|Fenster|s
    rocket|rockets|Rakete|s
    pirate|pirates|Pirat|s
    dragon|dragons|Drache|s
    robot|robots|Roboter|s
    boy|boys|Junge|ys
    toy|toys|Spielzeug|ys
    key|keys|Schlüssel|ys
    day|days|Tag|ys
    monkey|monkeys|Affe|ys
    holiday|holidays|Ferientag|ys
    birthday|birthdays|Geburtstag|ys
    donkey|donkeys|Esel|ys
    photo|photos|Foto|os
    piano|pianos|Klavier|os
    video|videos|Video|os
    kangaroo|kangaroos|Känguru|os
    zoo|zoos|Zoo|os
    hippo|hippos|Nilpferd|os
    box|boxes|Kiste|es
    bus|buses|Bus|es
    dress|dresses|Kleid|es
    glass|glasses|Glas|es
    watch|watches|Armbanduhr|es
    sandwich|sandwiches|belegtes Brot|es
    brush|brushes|Pinsel, Bürste|es
    fox|foxes|Fuchs|es
    beach|beaches|Strand|es
    dish|dishes|Gericht (Essen)|es
    bench|benches|Bank (zum Sitzen)|es
    match|matches|Spiel (Sport)|es
    peach|peaches|Pfirsich|es
    witch|witches|Hexe|es
    tomato|tomatoes|Tomate|es
    potato|potatoes|Kartoffel|es
    hero|heroes|Held|es
    baby|babies|Baby|ies
    party|parties|Party|ies
    story|stories|Geschichte|ies
    city|cities|große Stadt|ies
    family|families|Familie|ies
    hobby|hobbies|Hobby|ies
    strawberry|strawberries|Erdbeere|ies
    cherry|cherries|Kirsche|ies
    country|countries|Land (Staat)|ies
    pony|ponies|Pony|ies
    butterfly|butterflies|Schmetterling|ies
    puppy|puppies|Welpe|ies
    library|libraries|Bücherei|ies
    spy|spies|Spion|ies
    knife|knives|Messer|ves
    wolf|wolves|Wolf|ves
    leaf|leaves|Blatt (am Baum)|ves
    shelf|shelves|Regal|ves
    loaf|loaves|Brotlaib|ves
    thief|thieves|Dieb|ves
    half|halves|Hälfte|ves
    life|lives|Leben|ves
    wife|wives|Ehefrau|ves
    child|children|Kind|un
    man|men|Mann|un
    woman|women|Frau|un
    foot|feet|Fuß|un
    tooth|teeth|Zahn|un
    mouse|mice|Maus|un
    goose|geese|Gans|un
    snowman|snowmen|Schneemann|un
    policeman|policemen|Polizist|un
    sheep|sheep|Schaf|gl
  `, ['sg', 'pl', 'de', 'art']);

  /* Sätze, in denen ein Signal (Zahl, many, these, are …) den Plural verlangt: Einzahl | Satz mit Lücke */
  D.pluralsaetze = zeilen(`
    child|Twenty-five ___ are waiting for the school bus.
    man|Two ___ are carrying a huge piano up the stairs.
    woman|Three ___ in our family play football.
    foot|Both my ___ are cold and wet.
    tooth|Some sharks have got hundreds of ___.
    mouse|Two little ___ live behind our fridge.
    goose|Six angry ___ are running after the postman.
    sheep|There are about fifty ___ on my uncle's farm.
    snowman|There are three ___ in our garden today.
    policeman|Two ___ are standing outside the bank.
    knife|Be careful, these ___ are very sharp!
    wolf|At night we can hear some ___ in the forest.
    leaf|In autumn the ground is full of yellow ___.
    shelf|All the ___ in the library are full.
    loaf|We need two ___ of bread for the picnic.
    thief|The two ___ are hiding in an old boat.
    half|Cut the apple into two ___.
    life|People say that cats have got nine ___.
    wife|In this story the king has got six ___.
    box|Can you carry these ___ upstairs, please?
    bus|Lots of red ___ drive through London.
    dress|My cousin has got three new ___ for the summer.
    glass|Please put six ___ on the table.
    watch|My grandpa has got seven old ___.
    sandwich|I'm so hungry! I can eat five ___.
    brush|A painter needs lots of different ___.
    fox|Three young ___ are playing behind the shed.
    beach|There are some beautiful ___ in Cornwall.
    dish|The restaurant has got ten different ___ on the menu.
    bench|All the ___ in the park are wet.
    match|Our team has got two ___ this weekend.
    peach|Can I have two of those ___, please?
    tomato|You need four ___ for this soup.
    potato|We need a big bag of ___ for the chips.
    hero|These firefighters are real ___.
    witch|The three ___ in the story have got a flying cat.
    baby|Four ___ are sleeping in this room, so please be quiet.
    party|I'm invited to two ___ on Saturday!
    story|My grandma knows hundreds of spooky ___.
    city|London and Manchester are big ___ in England.
    family|Two new ___ are moving into our street.
    hobby|Swimming and reading are my favourite ___.
    strawberry|There are only three ___ left in the bowl.
    cherry|These ___ are very sweet.
    country|My dad wants to visit fifty ___.
    pony|The two brown ___ are very friendly.
    butterfly|Look, there are lots of ___ on the flowers!
    puppy|Our dog has got five ___.
    library|There are three ___ in our town.
    spy|The two ___ are wearing black hats and sunglasses.
    boy|Ten ___ and twelve girls are in my class.
    toy|These ___ are for my little cousin.
    key|Where are my ___?
    day|There are seven ___ in a week.
    monkey|Those ___ are throwing bananas at each other!
    donkey|There are six ___ on the beach in Blackpool.
    photo|I've got more than a thousand ___ on my phone.
    piano|There are two old ___ in the music room.
    video|My cousins make funny ___ about their dog.
    kangaroo|There are more ___ than people in Australia.
    hippo|Two ___ are sleeping in the river.
    rabbit|My neighbours have got five ___.
    horse|All the ___ on the farm have got names.
    spider|There are eleven ___ in our cellar.
  `, ['sg', 'satz']);

  /* a oder an: Satz | Lösung | Grund (v Selbstlaut, k Mitlaut, j „ju“, h stummes h, l lautes h, w „w“-Laut) | Wort danach */
  D.aan = zeilen(`
    There's ___ owl in our garden.|an|v|owl
    I need ___ umbrella. It's raining.|an|v|umbrella
    Do you want ___ egg for breakfast?|an|v|egg
    My little cousin wants ___ elephant for her birthday.|an|v|elephant
    Can I have ___ ice cream, please?|an|v|ice
    My aunt lives on ___ island in Scotland.|an|v|island
    Help! There's ___ insect in my juice!|an|v|insect
    My brother is eating ___ orange.|an|v|orange
    Wow, that's ___ octopus!|an|v|octopus
    It's ___ old castle with dark rooms.|an|v|old
    That's ___ easy question.|an|v|easy
    This is ___ interesting book about pirates.|an|v|interesting
    Lily is wearing ___ orange scarf.|an|v|orange
    Listen, I've got ___ idea!|an|v|idea
    Oliver is wearing ___ ugly mask.|an|v|ugly
    The film is about ___ hour long.|an|h|hour
    The train is half ___ hour late.|an|h|hour
    Thank you. That's ___ honest answer.|an|h|honest
    I'm writing ___ email to my grandpa.|an|v|email
    There's ___ empty bottle under the table.|an|v|empty
    We've got ___ English test tomorrow.|an|v|English
    Is that ___ alien or a boy in a green mask?|an|v|alien
    My sister is ___ amazing singer.|an|v|amazing
    In this story there's ___ angry giant.|an|v|angry
    My dad tells ___ awful joke every day.|an|v|awful
    We wear ___ uniform at school.|a|j|uniform
    My little sister is drawing ___ unicorn.|a|j|unicorn
    Is there ___ university in your town?|a|j|university
    That's ___ useful app for homework.|a|j|useful
    Spain is ___ European country.|a|j|European
    Look, there's ___ UFO in the sky!|a|j|UFO
    I've got ___ used bike, but it's great.|a|j|used
    My aunt has got ___ one-eyed cat.|a|w|one-eyed
    I need ___ new umbrella for my holiday.|a|k|new
    There's ___ big apple tree in our garden.|a|k|big
    It's ___ hot evening. Let's go swimming!|a|l|hot
    We live in ___ house with a blue door.|a|l|house
    I'd like ___ boiled egg, please.|a|k|boiled
    Look, that's ___ young elephant!|a|k|young
    There's ___ huge insect on your back!|a|l|huge
    This is ___ difficult exercise.|a|k|difficult
    My cousin is watching ___ horror film.|a|l|horror
    We're writing ___ long email to our teacher.|a|k|long
    Leo has got ___ yellow umbrella.|a|k|yellow
    My grandpa is telling ___ funny old story.|a|k|funny
  `, ['satz', 'a', 'grund', 'wort']);

  /* Wortgruppen zum Sortieren: a oder an */
  D.gruppenA = 'big elephant|new idea|uniform|unicorn|university|useful tip|used car|European city|one-pound coin|hot oven|house|horse|happy owl|green apple|yellow egg|short email|quiet uncle|young artist|bad idea|wild animal|clever octopus|small island|huge ice cream|red umbrella|difficult exercise'.split('|');
  D.gruppenAn = 'elephant|idea|egg|hour|honest boy|apple|owl|uncle|artist|animal|octopus|island|ice cream|umbrella|exercise book|old house|empty box|ugly hat|easy test|orange bike|English teacher|interesting story|angry horse|amazing trick|unusual name|American football|onion'.split('|');

  /* a, an, the oder kein Artikel (–): Satz | Lösung | Grund */
  D.artikel = zeilen(`
    My mum is ___ doctor.|a|beruf
    Is your uncle ___ pilot?|a|beruf
    Lily wants to be ___ engineer.|an|beruf
    Mr Brown is ___ bus driver.|a|beruf
    My aunt is ___ actor.|an|beruf
    Ella's dad is ___ firefighter.|a|beruf
    I've got a hamster and a rabbit. ___ hamster is called Pip.|the|zweit
    There's a castle and a church in our town. ___ castle is 800 years old.|the|zweit
    Tom has got a blue bag and a red bag. ___ red bag is for sports.|the|zweit
    I'm reading a book about a girl and a wolf. ___ wolf can talk.|the|zweit
    There's a bird in the kitchen! Open the window, please. ___ bird can't get out.|the|zweit
    There's a cake and a pizza in the kitchen. ___ cake is for Grandma.|the|zweit
    ___ sun is very hot today. Put on a hat!|the|einmalig
    Look at ___ moon! It's so big tonight.|the|einmalig
    The blue whale is the biggest animal in ___ world.|the|einmalig
    Who is ___ tallest person in your family?|the|einmalig
    I always read a comic in ___ evening.|the|tageszeit
    We usually have cornflakes in ___ morning.|the|tageszeit
    My sister does her homework in ___ afternoon.|the|tageszeit
    It's cold and dark outside at ___ night.|–|nacht
    Owls hunt at ___ night.|–|nacht
    We play ___ football every Tuesday.|–|sport
    Emma and Jack play ___ tennis in the park.|–|sport
    My cousins play ___ basketball after school.|–|sport
    What do you usually have for ___ breakfast?|–|essen
    We have ___ lunch at half past twelve.|–|essen
    What's for ___ dinner tonight?|–|essen
    Ben goes to school by ___ bike.|–|verkehr
    We always go to London by ___ train.|–|verkehr
    My parents go to work by ___ car.|–|verkehr
    It's nine o'clock. Time to go to ___ bed!|–|ausdruck
    Is your sister at ___ home?|–|ausdruck
    My favourite subject is ___ maths.|–|fach
    My cousin speaks ___ Spanish and English.|–|sprache
    My birthday is in ___ April.|–|monat
    We don't go to school on ___ Saturdays.|–|tag
    We have PE twice ___ week.|a|pro
    I brush my teeth three times ___ day.|a|pro
    My aunt visits us once ___ month.|a|pro
    The bus comes four times ___ hour.|an|pro
    What ___ lovely surprise!|a|ausruf
    What ___ awful noise!|an|ausruf
    What ___ great idea!|a|ausruf
    I can't play today. I've got ___ headache.|a|krank
  `, ['satz', 'a', 'grund']);

  /* Sätze zum Umformen in den Plural: Nomen | Muster (d the…, t this…, g there is…, k I can see…) | Rest */
  D.umPlural = zeilen(`
    child|d|very tired
    knife|d|very sharp
    baby|d|hungry
    mouse|d|under the sofa
    leaf|d|red and yellow
    box|d|empty
    pony|d|in the field
    thief|d|behind the door
    sandwich|d|on the kitchen table
    spy|d|on the roof
    butterfly|d|really beautiful
    man|d|in the boat
    wolf|t|very old
    peach|t|sweet
    story|t|really scary
    dress|t|too long
    bench|t|wet
    piano|t|very expensive
    monkey|t|very funny
    shelf|t|full
    glass|t|dirty
    tomato|t|green
    strawberry|t|for you
    puppy|t|so cute
    goose|g|on the road
    snowman|g|in front of the school
    sheep|g|in our garden
    bus|g|at the bus stop
    beach|g|near our hotel
    city|g|on this map
    potato|g|on the floor
    key|g|under the mat
    loaf|g|on the shelf
    library|g|in our town
    policeman|g|at the front door
    donkey|g|on the farm
    fox|k|behind the tree
    woman|k|on the bridge
    witch|k|in the picture
    brush|k|next to the sink
    kangaroo|k|in the photo
    photo|k|on the wall
    watch|k|in the shop window
    boy|k|on the ice
  `, ['sg', 'muster', 'rest']);

  /* ======================= Genitiv ======================= */
  /* Besitzer | Sache | Rest des Satzes | Deutsch | Art (1 einer, m mehrere auf -s, u unregelmäßiger Plural, z Name auf -s) | Umformen: Artikel der Sache (a, an, pl, –) */
  D.besitz = zeilen(`
    Tom|skateboard|is broken|Toms Skateboard ist kaputt.|1|a
    Emma|cat|hates water|Emmas Katze hasst Wasser.|1|a
    my sister|room|is always tidy|Das Zimmer meiner Schwester ist immer ordentlich.|1|
    my brother|guitar|is very loud|Die Gitarre meines Bruders ist sehr laut.|1|a
    our teacher|handwriting|is hard to read|Die Handschrift unseres Lehrers ist schwer zu lesen.|1|
    the dog|basket|is under the stairs|Der Korb des Hundes steht unter der Treppe.|1|a
    my uncle|farm|is near the sea|Der Bauernhof meines Onkels liegt in der Nähe des Meeres.|1|a
    Mia|birthday|is in July|Mias Geburtstag ist im Juli.|1|
    the king|crown|is made of gold|Die Krone des Königs ist aus Gold.|1|a
    my mum|car|is very old|Das Auto meiner Mama ist sehr alt.|1|a
    Ben|phone|is in the fridge|Bens Handy liegt im Kühlschrank.|1|a
    the witch|hat|is purple|Der Hut der Hexe ist lila.|1|a
    my aunt|dog|can open doors|Der Hund meiner Tante kann Türen öffnen.|1|a
    Grandpa|jokes|are really bad|Opas Witze sind wirklich schlecht.|1|
    the baby|toys|are everywhere|Die Spielsachen des Babys liegen überall herum.|1|
    Lily|mum|is a pilot|Lilys Mama ist Pilotin.|1|
    my cousin|scooter|is new|Der Roller meines Cousins ist neu.|1|a
    the robot|left arm|is missing|Der linke Arm des Roboters fehlt.|1|
    our neighbour|parrot|sings all day|Der Papagei unseres Nachbarn singt den ganzen Tag.|1|a
    the pirate|map|is wet|Die Karte des Piraten ist nass.|1|a
    Leo|feet|smell terrible|Leos Füße stinken furchtbar.|1|
    the queen|favourite colour|is green|Die Lieblingsfarbe der Königin ist Grün.|1|
    my parents|bedroom|is upstairs|Das Schlafzimmer meiner Eltern ist oben.|m|
    my sisters|room|is very noisy|Das Zimmer meiner Schwestern ist sehr laut.|m|
    the girls|changing room|is on the left|Die Umkleide der Mädchen ist links.|m|
    my grandparents|house|has got a red roof|Das Haus meiner Großeltern hat ein rotes Dach.|m|a
    the twins|birthday|is on Sunday|Der Geburtstag der Zwillinge ist am Sonntag.|m|
    our neighbours|garden|is full of flowers|Der Garten unserer Nachbarn ist voller Blumen.|m|a
    the boys|shoes|are muddy|Die Schuhe der Jungen sind voller Schlamm.|m|
    my friends|parents|are very nice|Die Eltern meiner Freunde sind sehr nett.|m|
    the pirates|ship|is in the harbour|Das Schiff der Piraten liegt im Hafen.|m|a
    my cousins|tree house|has got a slide|Das Baumhaus meiner Cousins hat eine Rutsche.|m|a
    the rabbits|food|is in the shed|Das Futter der Kaninchen ist im Schuppen.|m|
    the players|bus|is late|Der Bus der Spieler hat Verspätung.|m|a
    the witches|cat|can fly|Die Katze der Hexen kann fliegen.|m|a
    my brothers|bikes|are in the garage|Die Fahrräder meiner Brüder stehen in der Garage.|m|pl
    the elephants|ears|are huge|Die Ohren der Elefanten sind riesig.|m|
    my aunts|names|are Kate and Jane|Die Namen meiner Tanten sind Kate und Jane.|m|
    the firefighters|helmets|are yellow|Die Helme der Feuerwehrleute sind gelb.|m|pl
    the children|playground|is behind the school|Der Spielplatz der Kinder liegt hinter der Schule.|u|
    the children|paintings|are on the wall|Die Bilder der Kinder hängen an der Wand.|u|
    the children|favourite game|is hide-and-seek|Das Lieblingsspiel der Kinder ist Verstecken.|u|
    the children|bikes|are wet|Die Fahrräder der Kinder sind nass.|u|pl
    the men|boat|is very small|Das Boot der Männer ist sehr klein.|u|a
    the men|jackets|are too warm|Die Jacken der Männer sind zu warm.|u|pl
    the women|coach|is from Spain|Die Trainerin der Frauen kommt aus Spanien.|u|a
    the women|hats|are very colourful|Die Hüte der Frauen sind sehr bunt.|u|pl
    the women|race|starts at two o'clock|Das Rennen der Frauen beginnt um zwei Uhr.|u|
    the mice|nest|is behind the wall|Das Nest der Mäuse ist hinter der Wand.|u|a
    the policemen|car|is outside the bank|Das Auto der Polizisten steht vor der Bank.|u|a
    the snowmen|noses|are carrots|Die Nasen der Schneemänner sind Karotten.|u|
    James|dog|is called Biscuit|Der Hund von James heißt Biscuit.|z|a
    Chris|brother|is in my class|Der Bruder von Chris geht in meine Klasse.|z|a
    Lucas|jacket|is blue|Die Jacke von Lucas ist blau.|z|a
    Mr Jones|car|is very fast|Das Auto von Mr Jones ist sehr schnell.|z|a
  `, ['wer', 'was', 'rest', 'de', 'art', 'um']);

  /* of: Teil 1 | Teil 2 | Satz mit § | Deutsch | Art (m Menge, s Sache) */
  D.of = zeilen(`
    a cup|tea|Can I have §, please?|eine Tasse Tee|m
    a glass|water|Can I have §, please?|ein Glas Wasser|m
    a bottle|lemonade|We need § for the picnic.|eine Flasche Limonade|m
    a piece|cake|Would you like §?|ein Stück Kuchen|m
    a bar|chocolate|There's § in my pocket.|eine Tafel Schokolade|m
    a packet|crisps|I'm eating §.|eine Tüte Chips|m
    a bowl|soup|Grandpa would like §.|eine Schüssel Suppe|m
    a kilo|apples|I'd like §, please.|ein Kilo Äpfel|m
    a box|eggs|Please buy §.|eine Schachtel Eier|m
    a bag|sweets|Zoe has got §.|eine Tüte Süßigkeiten|m
    a jar|honey|The bear wants §.|ein Glas Honig|m
    a tin|tomatoes|You need § for this soup.|eine Dose Tomaten|m
    a group|tourists|There's § in front of the castle.|eine Gruppe Touristen|m
    a pair|socks|I need § for football.|ein Paar Socken|m
    a sheet|paper|Have you got § for me?|ein Blatt Papier|m
    a basket|strawberries|My aunt is carrying §.|ein Korb Erdbeeren|m
    a loaf|bread|Please get § from the shop.|ein Laib Brot|m
    the end|the film|§ is very sad.|das Ende des Films|s
    the top|the mountain|We are on § now.|der Gipfel des Berges|s
    the name|the street|What is §?|der Name der Straße|s
    the middle|the night|I often wake up in §.|die Mitte der Nacht|s
    the capital|Scotland|Edinburgh is §.|die Hauptstadt von Schottland|s
    the beginning|the story|I like §.|der Anfang der Geschichte|s
    the colour|the sea|I love §.|die Farbe des Meeres|s
    the bottom|the lake|There's an old boat at §.|der Grund des Sees|s
    the edge|the forest|Our house is at §.|der Rand des Waldes|s
    the title|the book|What's §?|der Titel des Buches|s
    the first day|the holidays|Today is §!|der erste Tag der Ferien|s
    the back|the bus|I always sit at §.|der hintere Teil des Busses|s
    a picture|a horse|I'm drawing §.|ein Bild von einem Pferd|s
    the roof|the school|There's a ball on §.|das Dach der Schule|s
    the taste|fresh strawberries|I love §.|der Geschmack von frischen Erdbeeren|s
    the other side|the street|The bank is on §.|die andere Seite der Straße|s
    the king|the jungle|The lion is §.|der König des Dschungels|s
  `, ['kopf', 'rest', 'satz', 'de', 'art']);

  /* falscher Apostroph im einfachen Plural: Satz mit § | Plural */
  D.apostroph = zeilen(`
    My neighbour has got two §.|cats
    These § are too small for me.|shoes
    We've got three § in our garage.|bikes
    There are a lot of § in this box.|toys
    My § live in Leeds.|cousins
    The § are playing in the garden.|boys
    Can I have two §, please?|apples
    All my § are at the party.|friends
    Those § are beautiful.|flowers
    We haven't got any § for the concert.|tickets
    There are five § in the tree.|birds
    I always write long § to my grandma.|emails
  `, ['satz', 'pl']);

  /* ======================= Pronomen ======================= */
  D.subjekt = zeilen(`
    [My mum] is a nurse.|She
    [My parents] are at work.|They
    [Mr Brown] has got a red sports car.|He
    [The kitchen] is very small.|It
    [Emma and I] are in the same class.|We
    [You and your brother] can come with us.|You
    [Mrs Green] teaches music.|She
    [My uncle] drives a lorry.|He
    [The strawberries] are delicious.|They
    [The film] starts at eight.|It
    [Ben and Mia] play tennis together.|They
    [My friends and I] love skateboarding.|We
    [The scissors] are on the table.|They
    [My grandma] plays computer games.|She
    [The boys] are hungry.|They
    [This book] is really exciting.|It
    [The weather] is awful today.|It
    [Your trousers] are dirty.|They
    [My homework] is really easy today.|It
    [Lily's brother] is seven.|He
    [Tom's sister] speaks French.|She
    [My dad and I] go fishing on Sundays.|We
    [You and Leo] are in my team.|You
    [The girl in the red coat] is my cousin.|She
    [The boy with the big rucksack] is new.|He
    [Dad's keys] are in the car.|They
    [The old bridge] is closed.|It
    [My jeans] are too short.|They
    [The information on this sign] is wrong.|It
    [The king] is looking for his crown.|He
    [The sun] is very hot today.|It
    [The moon] looks huge tonight.|It
    [Your new jacket] looks great.|It
    [London] is a very big city.|It
    [My mum and her sister] talk for hours.|They
    [My brothers] share a room.|They
    [Grandpa] sleeps in front of the TV.|He
    [The queen in the story] has got a pet dragon.|She
    [My sister and I] look very similar.|We
    [Swimming] is my favourite sport.|It
    [The people next door] are very friendly.|They
    [The spoon] is in the wrong drawer.|It
    [My new shoes] hurt.|They
    [The cupboard] is empty.|It
    [You and your friends] are too loud.|You
  `, ['satz', 'a']);

  /* this/that/these/those ohne Bild: here und over there machen es eindeutig */
  D.zeigen = zeilen(`
    ___ shoes here are too small for me.|These
    ___ mountain over there is Ben Nevis.|That
    Look at ___ monkeys over there!|those
    ___ cake here is for you.|This
    Who is ___ man over there?|that
    ___ biscuits here are for the party.|These
    Can you see ___ lights over there?|those
    ___ house over there is 200 years old.|That
    ___ letter here in my hand is from Canada.|This
    ___ socks here on my feet are wet.|These
    ___ girls over there are my cousins.|Those
    Is ___ bike over there new?|that
    Come and smell ___ flowers here!|these
    ___ clouds over there look dangerous.|Those
    ___ seat here next to me is free.|This
    Whose dog is ___ over there?|that
  `, ['satz', 'a']);

  D.objekt = zeilen(`
    [Mia] is new here. Let's talk to ___.|her
    [Your shoes] are dirty. Please clean ___.|them
    [Grandpa] is in hospital. We're visiting ___ today.|him
    Where is [my key]? I can't find ___.|it
    [We] are lost. Can you help ___, please?|us
    [I] can't reach the biscuits. Can you help ___?|me
    [You] are a great singer! Everybody loves ___.|you
    [The twins] are in the garden. Can you see ___?|them
    [Mr Hill] is a great teacher. We all like ___.|him
    [My aunt] lives by the sea. I'm staying with ___ this week.|her
    [The spider] is on your head! Don't touch ___!|it
    [Tom and I] are at the cinema. Come and meet ___!|us
    [The strawberries] look good. Can I try ___?|them
    [My sister] is asleep. Don't wake ___ up!|her
    [My brother] is cooking. Let's help ___.|him
    [This song] is great. Listen to ___!|it
    [My parents] don't like loud music. It drives ___ mad.|them
    [I] love chocolate. This cake is perfect for ___!|me
    [You and Leo] are late. We're waiting for ___.|you
    [The boys] are hungry. Give ___ some pizza.|them
    [Ms Lee] speaks very fast. I can't understand ___.|her
    [The homework] is hard. I can't do ___.|it
    [Emma and I] have got a new game. Play it with ___!|us
    [Uncle Pete] lives in Canada. We phone ___ every Sunday.|him
    [My scissors] are gone! Have you got ___?|them
    [Lucy] is at the door. Can you let ___ in?|her
    [These jeans] are too small. I can't wear ___.|them
    [We] are going to the zoo. Do you want to come with ___?|us
    [Your brother] is very funny. I really like ___.|him
    [The money] is on the table. Please count ___.|it
    [The king] is very old. Nobody listens to ___.|him
    [I] have got the tickets. Just follow ___!|me
    [You] look tired. Can I make ___ a cup of tea?|you
    [Grandma] is on the phone. Do you want to talk to ___?|her
    [The glasses] are dirty. Can you wash ___?|them
    [The window] is open. Can you close ___, please?|it
  `, ['satz', 'a']);

  D.besitzer = zeilen(`
    [I] love ___ new bike.|my
    [We] are proud of ___ team.|our
    [Emma] is looking for ___ glasses.|her
    [Tom] is feeding ___ fish.|his
    [The twins] are celebrating ___ birthday.|their
    [You] can bring ___ dog.|your
    [The cat] is washing ___ paws.|its
    This is [Mrs Green]. ___ husband is a chef.|Her
    This is [Mr Green]. ___ wife is a pilot.|His
    [My parents] love ___ old car.|their
    [The bird] is feeding ___ babies.|its
    [Ben] likes ___ sister's friends.|his
    [Lily] plays chess with ___ grandpa.|her
    [Oliver] is writing to ___ aunt.|his
    [My brother and I] share ___ room.|our
    [The children] are putting on ___ coats.|their
    [You and Mia] must tidy ___ desks.|your
    [The tree] is losing ___ leaves.|its
    [I] can't find ___ phone.|my
    [Grandma] is showing ___ grandson a magic trick.|her
    [Grandpa] is teaching ___ granddaughter chess.|his
    [The school] has got ___ own swimming pool.|its
    [The pirates] are counting ___ gold.|their
    [The witch] is talking to ___ cat.|her
    [The king] is looking for ___ crown.|his
    [We] are packing ___ bags.|our
    [My neighbours] are painting ___ house.|their
    [London] is famous for ___ red buses.|its
    [My sister] is on ___ way home.|her
    [Jack] is brushing ___ teeth.|his
    [I] always do ___ homework in the kitchen.|my
    [The players] are listening to ___ coach.|their
    [Zoe] is wearing ___ brother's jumper.|her
    [Adam] is wearing ___ mum's hat.|his
    [The book] is old, but ___ pictures are beautiful.|its
    [You] must wash ___ hands.|your
    [We] love ___ grandma's stories.|our
    [The snake] is hiding under ___ favourite stone.|its
    [My cousins] are waiting for ___ bus.|their
  `, ['satz', 'a']);

  /* Bausteine (/ getrennt, Satzzeichen am Ende) | überzähliger Baustein | Deutsch | weitere gültige Sätze (~ getrennt) */
  D.pronBau = zeilen(`
    can you/help/us/with/our homework?|we|Kannst du uns bei unseren Hausaufgaben helfen?|
    his sister/plays/with/him/every day.|he|Seine Schwester spielt jeden Tag mit ihm.|every day his sister plays with him
    my parents/love/their/new flat.|they|Meine Eltern lieben ihre neue Wohnung.|
    she/never/gives/me/her ball.|I|Sie gibt mir nie ihren Ball.|
    we/can't/find/our/tickets.|us|Wir können unsere Eintrittskarten nicht finden.|
    this present/is/for/her.|she|Dieses Geschenk ist für sie.|
    these photos/are/for/them.|they|Diese Fotos sind für sie (mehrere Personen).|
    do/you/know/his/brother?|him|Kennst du seinen Bruder?|
    the dog/is playing/with/its/ball.|it's|Der Hund spielt mit seinem Ball.|
    those shoes/are/too big/for/me.|I|Die Schuhe da drüben sind zu groß für mich.|
    I/like/her,/but/she/doesn't like/me.|my|Ich mag sie, aber sie mag mich nicht.|she doesn't like me but I like her
    he/is waiting/for/us/outside.|we|Er wartet draußen auf uns.|he is waiting outside for us
    please/give/them/their/books.|they|Gib ihnen bitte ihre Bücher.|give them their books please
    is/this/your/pencil case?|you|Ist das dein Federmäppchen?|
    these/are/my/best friends.|this|Das sind meine besten Freunde.|
    this/is/our/new car.|us|Das ist unser neues Auto.|
    her/grandpa/tells/them/funny stories.|she|Ihr Opa erzählt ihnen lustige Geschichten.|
    my brother/is playing/with/his/friends.|him|Mein Bruder spielt gerade mit seinen Freunden.|
    their/garden/is/behind/the school.|they|Ihr Garten liegt hinter der Schule.|
    can/I/sit/next to/you?|your|Kann ich neben dir sitzen?|
    you/must/listen/to me/now.|my|Du musst mir jetzt zuhören.|now you must listen to me~you must now listen to me
    we/are inviting/him/to/our/party.|he|Wir laden ihn zu unserer Party ein.|
    she/is showing/them/her/new bike.|they|Sie zeigt ihnen gerade ihr neues Fahrrad.|
    those/mountains/are/very high.|that|Die Berge da drüben sind sehr hoch.|
    my aunt/lives/with/her/two cats.|his|Meine Tante lebt mit ihren zwei Katzen zusammen.|
    Lucy/is phoning/her/dad.|she|Lucy ruft gerade ihren Papa an.|
    our/teacher/knows/all/our/names.|us|Unsere Lehrerin kennt alle unsere Namen.|
    the robot/is looking/for/its/arm.|it's|Der Roboter sucht seinen Arm.|
    you and your brother/can/stay/with/us.|we|Du und dein Bruder, ihr könnt bei uns bleiben.|
    are/these/your/gloves?|this|Sind das deine Handschuhe?|
    he/looks/like/his/father.|him|Er sieht aus wie sein Vater.|
    they/always/bring/their/own snacks.|they're|Sie bringen immer ihre eigenen Snacks mit.|
    I/am making/them/a cake.|they|Ich backe ihnen gerade einen Kuchen.|
    that/dog/over there/is/very loud.|those|Der Hund da drüben ist sehr laut.|
    can/you/see/that/ship/over there?|these|Kannst du das Schiff da drüben sehen?|
  `, ['bau', 'extra', 'de', 'auch']);

  /* Alle Lücken gehören zu der markierten Person oder Sache */
  D.pronText = `
    [My grandparents] live in Leeds. I often visit {them} and help in {their} garden.
    [Ella] is my best friend. {She} is eleven and {her} dog is called Rocky.
    [Ben] is ill. {He} is in bed and I'm taking {him} some soup.
    [Mr Fox] is our new teacher. {He} is very funny and we all like {him}.
    [That poor bird] can't fly. {It} is sitting on the ground and {its} wing is broken.
    [My brothers] love football. {They} play every day, but I never play with {them}.
    [My mum] works at night. {She} sleeps in the morning, so don't wake {her} up.
    [Your shoes] aren't here. {They} are in the car. Do you need {them}?
    [My sister and I] love camping. {We} always sleep in {our} own tent.
    [Tom] can't find {his} phone. Can you help {him}?
    [I] have got a problem. {My} computer is broken. Can you help {me}?
    [You] look cold. Put on {your} jacket and I can make {you} some tea.
    [The twins] have got a party today. {Their} friends are giving {them} lots of presents.
    [My aunt] is a vet. {She} loves animals and {her} house is full of cats.
    [Leo] is very tall. {His} feet are huge and nobody can beat {him} at basketball.
    [We] are on holiday. {Our} hotel is great. Come and visit {us}!
    [This game] is great. {It} is easy to learn and everybody loves {it}.
    [Mrs Patel] is looking for {her} cat. Let's help {her}!
    [The pirates] are on an island. {They} are looking for {their} treasure.
    [Uncle Joe] lives in America. {He} phones us every Sunday and we send {him} photos.
    [My neighbours] are very nice. {Their} house is next to ours and I often visit {them}.
    [The school] is very old. {It} is 150 years old and {its} library is famous.
    [Ruby] has got a new scooter. {She} rides it every day and {her} brother wants one, too.
    [My dad] loves cooking. {His} curry is amazing, and we all help {him} in the kitchen.
    [I] am so happy! {My} parents are giving {me} a guitar.
    [You] are a great friend. I like {you} and {your} crazy ideas.
    [We] have got a match today. {Our} team is really good. Come and watch {us}!
    [Emma and Jack] are at the station. {They} are waiting for {their} cousin.
    [The old car] is in the garage. {It} is fifty years old, but Dad loves {it}.
    [Grandma] is learning English. {Her} teacher gives {her} a lot of homework.
    [Adam] is a new pupil. {He} is from Berlin and this is {his} first day here.
    [These biscuits] are fantastic! {They} are from my grandma. Try {them}!
    [Lucy and I] have got a band. {We} play every Friday and {our} songs are great.
    [Zoe] is on {her} way to school. Can you see {her}?
    [The king] is angry. Somebody has got {his} crown and nobody can help {him}.
    [My parents] don't like TV. {They} read a lot and {their} books are everywhere.
  `.trim().split('\n').map((z) => ({ text: z.trim() }));

  /* this/these im Satz falsch: Satz mit § | richtig (~ auch) | falsch */
  D.zeigeFehler = zeilen(`
    § shoes are too small for me.|these~those|this
    § books are from the library.|these~those|this
    § children are in my class.|these~those|this
    Whose gloves are §?|these~those|this
    § biscuits are delicious.|these~those|that
    § photo is really funny.|this~that|these
    § girl is my best friend.|this~that|those
    § mice are very quick.|these~those|this
    Is § bag heavy?|this~that|these
    § people are waiting for the bus.|these~those|this
    § trousers are too long.|these~those|this
    § exercise is easy.|this~that|these
  `, ['satz', 'a', 'f']);

  /* beide markierten Stellen durch Pronomen ersetzen: Satz | Lösung */
  D.ersetzen = zeilen(`
    [Tom] helps [his sister].|He helps her.
    [My aunt] is phoning [my parents].|She is phoning them.
    [The boys] can't find [the key].|They can't find it.
    [Emma and I] love [this song].|We love it.
    [My dad] is waiting for [you and Mia].|He is waiting for you.
    [Mrs Hill] often helps [my friends and me].|She often helps us.
    [My grandma] makes [the best cakes].|She makes them.
    [Ben] is drawing [a funny monster].|He is drawing it.
    [The girls] are looking for [Mr Brown].|They are looking for him.
    [The film] is about [two sisters].|It is about them.
    [My uncle] repairs [old radios].|He repairs them.
    [Lily] is visiting [her grandfather].|She is visiting him.
    [Your socks] are under [the sofa].|They are under it.
    [The children] are feeding [the ducks].|They are feeding them.
    [My sister] never listens to [my dad and me].|She never listens to us.
    [Jack] can see [the moon].|He can see it.
    [The scissors] are next to [the lamp].|They are next to it.
    [My friends and I] often meet [Zoe] at the pool.|We often meet her at the pool.
    [The witch] gives [the prince] a magic apple.|She gives him a magic apple.
    [My cousins] send [my sister and me] postcards.|They send us postcards.
    [My mum] is reading [the letter].|She is reading it.
    [Oliver] doesn't like [spiders].|He doesn't like them.
    [The king] loves [the queen].|He loves her.
    [Grandpa] is teaching [Leo] chess.|He is teaching him chess.
    [This cake] is for [Ms Lee].|It is for her.
    [These flowers] are for [my mum].|They are for her.
    [Ruby and Max] know [all the answers].|They know them.
    [The book] is about [a brave girl].|It is about her.
    [My parents] want to buy [the old house].|They want to buy it.
    [Grace] lives near [my best friend and me].|She lives near us.
    [Mr Fox] is talking to [the new boy].|He is talking to him.
    [Adam] always forgets [his lunch box].|He always forgets it.
    [The trousers] are too long for [Ben].|They are too long for him.
    [My brother] is afraid of [big dogs].|He is afraid of them.
    [Olivia] is sitting between [Tom and Jack].|She is sitting between them.
    [The weather] is too cold for [my grandparents].|It is too cold for them.
    [The homework] is too hard for [Emma].|It is too hard for her.
    [Harry] is carrying [the heavy bags].|He is carrying them.
    [The players] are thanking [their fans].|They are thanking them.
    [Lucy and I] are waiting for [the bus].|We are waiting for it.
    [This message] is from [Uncle Pete].|It is from him.
  `, ['satz', 'a']);

  /* ======================= Mengen ======================= */
  D.zaehlbar = 'apples|eggs|friends|biscuits|books|chairs|coins|hours|lessons|pencils|people|children|tickets|sandwiches|bananas|carrots|questions|games|stamps|shirts|mice|bottles|suitcases|songs'.split('|');
  D.unzaehlbar = 'milk|water|bread|cheese|butter|money|time|homework|sugar|juice|rice|music|information|luggage|honey|salt|snow|traffic|flour|furniture|air|rain'.split('|');
  /* deutsche Falle: im Deutschen mit Plural (Geld und Gepäck gehören nicht dazu, die zählt man auch im Deutschen nicht) */
  D.falle = { bread: 'zwei Brote', homework: 'die Hausaufgaben', information: 'die Informationen', furniture: 'die Möbel' };

  /* Deutsch nur bei Verneinungen: Im Fehlersatz wäre sonst auch any (gar kein) richtig */
  D.vielfrage = zeilen(`
    How ___ eggs do we need for the cake?|many|eggs
    How ___ milk is there in the fridge?|much|milk
    How ___ money have you got?|much|money
    How ___ people live in your house?|many|people
    How ___ time have we got before the film?|much|time
    How ___ lessons have you got on Fridays?|many|lessons
    How ___ sugar do you take in your tea?|much|sugar
    How ___ homework have you got today?|much|homework
    How ___ legs has a spider got?|many|legs
    How ___ water do camels drink?|much|water
    How ___ children are there in your class?|many|children
    How ___ cheese do you want on your pizza?|much|cheese
    How ___ hours do you sleep?|many|hours
    How ___ snow is there in the mountains?|much|snow
    How ___ sisters has Ben got?|many|sisters
    How ___ teeth has a shark got?|many|teeth
    How ___ rice do we need for six people?|much|rice
    How ___ times a week do you play football?|many|times
    How ___ information can you find about owls?|much|information
    How ___ juice is there in the bottle?|much|juice
    How ___ sandwiches can you eat?|many|sandwiches
    How ___ butter do we need?|much|butter
    How ___ mice can you see in the picture?|many|mice
    We haven't got ___ time. Hurry up!|much|time|Wir haben nicht viel Zeit. Beeil dich!
    There aren't ___ buses on Sundays.|many|buses|Sonntags fahren nicht viele Busse.
    I haven't got ___ friends in this town.|many|friends|Ich habe in dieser Stadt nicht viele Freunde.
    There isn't ___ bread left.|much|bread|Es ist nicht mehr viel Brot da.
    My dad doesn't drink ___ coffee.|much|coffee|Mein Papa trinkt nicht viel Kaffee.
    There aren't ___ good films on TV tonight.|many|films|Heute Abend kommen nicht viele gute Filme im Fernsehen.
    Olivia doesn't eat ___ meat.|much|meat|Olivia isst nicht viel Fleisch.
    There isn't ___ space in my room.|much|space|In meinem Zimmer ist nicht viel Platz.
    We don't know ___ people here.|many|people|Wir kennen hier nicht viele Leute.
    I haven't got ___ luggage, just one small bag.|much|luggage|Ich habe nicht viel Gepäck, nur eine kleine Tasche.
    There aren't ___ chairs in this room.|many|chairs|In diesem Raum sind nicht viele Stühle.
    My uncle doesn't get ___ letters.|many|letters|Mein Onkel bekommt nicht viele Briefe.
    There isn't ___ traffic in our village.|much|traffic|In unserem Dorf ist nicht viel Verkehr.
    This plant doesn't need ___ water.|much|water|Diese Pflanze braucht nicht viel Wasser.
    There aren't ___ women in this team.|many|women|In dieser Mannschaft sind nicht viele Frauen.
  `, ['satz', 'a', 'wort', 'de']);

  /* some/any: Satz | Lösung | Grund (j bejaht, n verneint, a Angebot oder Bitte, f Frage) | andere Antworten | Deutsch */
  D.someany = zeilen(`
    There are ___ biscuits in the tin.|some|j|any,much|In der Dose sind ein paar Kekse.
    I've got ___ good news for you!|some|j|any,many|Ich habe gute Nachrichten für dich!
    We need ___ flour for the pancakes.|some|j|any,many|Wir brauchen etwas Mehl für die Pfannkuchen.
    There's ___ juice in the blue bottle.|some|j|any,many|In der blauen Flasche ist etwas Saft.
    My brother has got ___ old comics.|some|j|any,much|Mein Bruder hat ein paar alte Comics.
    I'm buying ___ apples for the horses.|some|j|any,much|Ich kaufe gerade ein paar Äpfel für die Pferde.
    There are ___ ducks on the lake.|some|j|any,much|Auf dem See sind ein paar Enten.
    Ella is putting ___ honey in her tea.|some|j|any,many|Ella gibt gerade etwas Honig in ihren Tee.
    I can see ___ footprints in the snow.|some|j|any,much|Ich sehe ein paar Fußspuren im Schnee.
    We haven't got ___ milk.|any|n|some,no|Wir haben keine Milch.
    There isn't ___ snow this winter.|any|n|some,no|Diesen Winter gibt es keinen Schnee.
    I haven't got ___ brothers.|any|n|some,no|Ich habe keine Brüder.
    There aren't ___ lions in Scotland.|any|n|some,no|In Schottland gibt es keine Löwen.
    We don't need ___ help, thank you.|any|n|some,no|Wir brauchen keine Hilfe, danke.
    My phone hasn't got ___ games.|any|n|some,no|Mein Handy hat keine Spiele.
    There isn't ___ butter on my bread!|any|n|some,no|Auf meinem Brot ist keine Butter!
    Leo hasn't got ___ clean socks.|any|n|some,no|Leo hat keine sauberen Socken.
    I can't find ___ red pencils.|any|n|some,no|Ich kann keine roten Stifte finden.
    There aren't ___ shops in this village.|any|n|some,no|In diesem Dorf gibt es keine Geschäfte.
    My little sister doesn't eat ___ vegetables.|any|n|some,no|Meine kleine Schwester isst kein Gemüse.
    We can't see ___ stars tonight.|any|n|some,no|Heute Nacht können wir keine Sterne sehen.
    I don't have ___ homework today.|any|n|some,no|Ich habe heute keine Hausaufgaben auf.
    Would you like ___ cheese on your bread?|some|a|a,many|Möchtest du etwas Käse auf dein Brot?
    Can I have ___ glue, please?|some|a|a,many|Kann ich bitte etwas Kleber haben?
    Would you like ___ chips with your burger?|some|a|a,much|Möchtest du Pommes zu deinem Burger?
    Can we have ___ more bread, please?|some|a|a,many|Können wir bitte noch etwas Brot haben?
    Would you like ___ help with your homework?|some|a|a,many|Möchtest du Hilfe bei deinen Hausaufgaben?
    Can I have ___ stickers for my album, please?|some|a|a,much|Kann ich bitte ein paar Sticker für mein Album haben?
    Have you got ___ pets?|any|f|a,much|Hast du Haustiere?
    Are there ___ questions?|any|f|a,much|Gibt es Fragen?
    Is there ___ butter in the fridge?|any|f|a,many|Ist Butter im Kühlschrank?
    Have you got ___ brothers or sisters?|any|f|a,much|Hast du Geschwister?
    Are there ___ good beaches near here?|any|f|a,much|Gibt es hier in der Nähe gute Strände?
    Do you know ___ English songs?|any|f|a,much|Kennst du englische Lieder?
    Is there ___ snow in London today?|any|f|a,many|Liegt heute in London Schnee?
    Has Zoe got ___ money?|any|f|a,many|Hat Zoe Geld?
  `, ['satz', 'a', 'grund', 'andere', 'de']);

  /* Bausteine | überzählig | Deutsch | auch richtig */
  D.mengeBau = zeilen(`
    there/is/some/juice/in the fridge.|many|Im Kühlschrank ist etwas Saft.|in the fridge there is some juice
    there/are/some/ducks/on the lake.|much|Auf dem See sind ein paar Enten.|on the lake there are some ducks
    we/haven't got/any/bread.|no|Wir haben kein Brot.|
    how/many/pets/have/you/got?|much|Wie viele Haustiere hast du?|
    how/much/money/have/you/got?|many|Wie viel Geld hast du?|
    there/are/a lot of/tourists/in London.|much|In London sind viele Touristen.|in London there are a lot of tourists
    there/isn't/much/snow/this year.|many|Dieses Jahr liegt nicht viel Schnee.|this year there isn't much snow
    there/aren't/many/shops/in our village.|much|In unserem Dorf gibt es nicht viele Geschäfte.|in our village there aren't many shops
    can/I/have/some/paper,/please?|many|Kann ich bitte etwas Papier haben?|please can I have some paper~can I please have some paper
    would/you/like/some/bread?|a|Möchtest du etwas Brot?|
    we/need/a lot of/eggs/for the cake.|much|Wir brauchen viele Eier für den Kuchen.|for the cake we need a lot of eggs
    my sister/has got/lots of/friends.|much|Meine Schwester hat viele Freunde.|
    I/can't/see/any/stars.|no|Ich kann keine Sterne sehen.|
    there/is/no/milk/in the bottle.|any|In der Flasche ist keine Milch.|in the bottle there is no milk
    how/much/homework/have/you/got/today?|many|Wie viele Hausaufgaben hast du heute auf?|
    are/there/any/good films/on TV?|much|Kommen gute Filme im Fernsehen?|
    there/is/a lot of/traffic/today.|many|Heute ist viel Verkehr.|today there is a lot of traffic
    my dad/doesn't drink/much/coffee.|many|Mein Papa trinkt nicht viel Kaffee.|
    how/many/lessons/have/we/got/on Monday?|much|Wie viele Stunden haben wir am Montag?|on Monday how many lessons have we got
    there/are/no/sweets/in the box.|any|In der Schachtel sind keine Süßigkeiten.|in the box there are no sweets
    there/isn't/any/sugar/in my tea.|no|In meinem Tee ist kein Zucker.|in my tea there isn't any sugar
    I/have got/some/questions.|much|Ich habe ein paar Fragen.|
    how/many/hours/are/there/in a week?|much|Wie viele Stunden hat eine Woche?|
    we/don't know/many/people/here.|much|Wir kennen hier nicht viele Leute.|here we don't know many people
    how/much/water/is/there/in the pool?|many|Wie viel Wasser ist im Schwimmbecken?|
    Emma/is buying/some/bananas.|much|Emma kauft gerade ein paar Bananen.|
    there/are/lots of/books/on my desk.|much|Auf meinem Schreibtisch liegen viele Bücher.|on my desk there are lots of books
    our school/hasn't got/any/computers.|no|Unsere Schule hat keine Computer.|
    how/many/people/are/there/in your family?|much|Wie viele Leute sind in deiner Familie?|
    I/haven't got/much/time/today.|many|Ich habe heute nicht viel Zeit.|today I haven't got much time
    my uncle/has got/a lot of/cows.|much|Mein Onkel hat viele Kühe.|
    there/is/some/cheese/on the table.|many|Auf dem Tisch liegt etwas Käse.|on the table there is some cheese
  `, ['bau', 'extra', 'de', 'auch']);

  /* something, anybody, nobody …: Satz | Lösung | falsche */
  D.irgendwas = zeilen(`
    There's ___ at the door. I think it's the postman.|somebody|anybody,something
    It's too dark. I can't see ___.|anything|nothing,something
    The box is empty. There's ___ in it.|nothing|anything,something
    It's very quiet in here. ___ is talking.|Nobody|Anybody,Somebody
    I'm hungry. I need ___ to eat.|something|anything,somebody
    The street is empty. There isn't ___ there.|anybody|nobody,somebody
    Look! ___ is swimming in the lake. Who is it?|Somebody|Anybody,Something
    I'm not hungry. I don't want ___ to eat.|anything|nothing,something
    Shh! I can hear ___. What's that noise?|something|anything,somebody
    Everybody is on holiday. There's ___ at school.|nobody|anybody,somebody
    My pocket is empty. I haven't got ___ in it.|anything|nothing,something
    What's this? There's ___ under my bed!|something|anything,somebody
    The house is dark. ___ is at home.|Nobody|Anybody,Somebody
    I don't know ___ at this party. Let's go home.|anybody|nobody,somebody
    There's ___ in my shoe. Is it a stone?|something|anything,somebody
    That's a secret. Don't tell ___!|anybody|nobody,somebody
    ___ is singing in the shower. I think it's Dad.|Somebody|Anybody,Something
    What a boring day! There's ___ to do.|nothing|anything,somebody
    I've got ___ for you. It's a birthday present!|something|anything,somebody
    This exercise is too hard. ___ in my class can do it.|Nobody|Anybody,Something
    There's ___ in the garden. She's wearing a red coat.|somebody|anybody,something
    My bag is empty. There isn't ___ in it.|anything|nothing,something
    The shop is closed. There isn't ___ in it.|anybody|nobody,somebody
    You're ill. You must drink ___ hot.|something|anything,somebody
    Your answer is wrong, but it's OK. ___ is perfect.|Nobody|Anybody,Something
    The baby is asleep. Don't say ___!|anything|nothing,something
    ___ has got my pen. Is it you, Leo?|Somebody|Anybody,Something
    I can't hear ___. The music is too loud.|anything|nothing,something
    The fridge is empty. There's ___ for dinner.|nothing|anything,somebody
    Grandpa is alone today. There isn't ___ with him.|anybody|nobody,somebody
    I've got a problem. Can ___ help me, please?|somebody|nobody,something
    There's ___ on your nose. I think it's chocolate.|something|anything,somebody
  `, ['satz', 'a', 'andere']);

  /* selbst tippen: Satz mit Lücke | deutsches Wort dafür | gültig (~ getrennt) | Grund | Nomen, wenn es nicht direkt hinter der Lücke steht */
  D.mengeTippen = zeilen(`
    How ___ biscuits are there in the tin?|viele|many|fz
    How ___ sugar is there in this drink?|viel|much|fu
    How ___ languages can your mum speak?|viele|many|fz
    How ___ time do we need?|viel|much|fu
    How ___ goals has your team got?|viele|many|fz
    How ___ water do you drink every day?|viel|much|fu
    How ___ pages has this book got?|viele|many|fz
    How ___ money is in your piggy bank?|viel|much|fu
    How ___ feet has a snail got?|viele|many|fz
    How ___ bread do we need for the weekend?|viel|much|fu
    There are ___ people at the beach today.|viele|many~a lot of~lots of|jz
    My cousin has got ___ trophies on his shelf.|viele|many~a lot of~lots of|jz
    ___ children walk to school in England.|viele|many~a lot of~lots of|jz
    There are ___ old castles in Wales.|viele|many~a lot of~lots of|jz|castles
    We haven't got ___ time.|viel|much~a lot of~lots of|nu
    There isn't ___ cheese on this pizza.|viel|much~a lot of~lots of|nu
    There aren't ___ trees in our street.|viele|many~a lot of~lots of|nz
    I don't know ___ card games.|viele|many~a lot of~lots of|nz|card games
    My sister doesn't eat ___ fruit.|viel|much~a lot of~lots of|nu
    Our car doesn't need ___ petrol.|viel|much~a lot of~lots of|nu
    I've got ___ stamps from Australia.|ein paar|some~a few|sz
    There are ___ eggs in the fridge.|ein paar|some~a few|sz
    My aunt is planting ___ flowers.|ein paar|some~a few|sz
    There's ___ soup for you on the table.|etwas|some~a little~a bit of|su
    I need ___ glue for this poster.|etwas|some~a little~a bit of|su
    Can I have ___ milk, please?|etwas|some~a little~a bit of|su
    We haven't got ___ eggs.|keine|any|kn
    There isn't ___ water in the bottle.|kein|any|kn
    Zoe hasn't got ___ pets.|keine|any|kn
    I don't need ___ help.|keine|any|kn
    There aren't ___ sharks in this lake.|keine|any|kn
    My grandpa doesn't drink ___ coffee.|keinen|any|kn
    There's ___ milk in this cup.|keine|no|kj
    There are ___ crocodiles in England, only in the zoo.|keine|no|kj
    We've got ___ homework today. Hooray!|keine|no|kj
    I've got ___ idea!|keine|no|kj
  `, ['satz', 'cue', 'a', 'grund', 'nomen']);

  /* zählbar gemacht, was nicht zählbar ist: Satz mit § | richtig | falsch */
  D.mengeNomen = zeilen(`
    I need some § about London.|information|informations
    We've got a lot of § today.|homework|homeworks
    How much § have you got?|luggage|luggages
    There's a lot of § in this film.|music|musics
    My aunt always gives me good §.|advice|advices
    There's some new § in the living room.|furniture|furnitures
    Do you want some § with your soup?|bread|breads
    There's too much § in this street.|traffic|traffics
    We haven't got much § for the bus.|money|moneys
  `, ['satz', 'a', 'f']);

  /* umformen: Art (t there is/are, h have got, v anderes Verb) | Anfang oder Verb | Nomen | Rest | Zahl für „How many“ */
  D.mengeUm = zeilen(`
    t||eggs|in the fridge|ten
    t||milk|in the jug|
    t||mice|in the cellar|three
    t||children|in the pool|twelve
    t||cheese|on the table|
    t||boats|on the river|five
    t||snow|on the roof|
    t||penguins|in this zoo|thirty
    t||bread|in the cupboard|
    t||books|under your bed|six
    t||chairs|in the garden|eight
    t||water|in the bucket|
    t||dinosaurs|in the museum|four
    t||sugar|in this tea|
    t||pupils|in the playground|ninety
    h|we|cheese||
    h|I|cousins||seven
    h|my brother|money||
    h|Emma|comics||forty
    h|our neighbours|horses||two
    h|my grandparents|chickens||eleven
    h|I|homework||
    h|Leo|stamps||two hundred
    h|the pirates|gold||
    h|my aunt|cats||nine
    h|we|luggage||
    h|this town|bridges||three
    h|Zoe|hamsters||four
    v|I need|help||
    v|we want|juice||
    v|my sister eats|vegetables||
    v|they buy|bread|on Mondays|
    v|Ben needs|new shoes||
    v|I know|Spanish songs||
    v|Grandma drinks|coffee|in the evening|
    v|the children want|biscuits||
  `, ['art', 'wer', 'was', 'rest', 'zahl']);
  D.mengeUm.forEach((e) => { e.id = [e.art, e.wer, e.was].join(':'); });

  G.e5grammar = { daten: D };
})();
