/* ==========================================================================
   Station „Grammar Workshop“ (E5.2, Klasse 5): handgeschriebene Daten, Teil 2 (Verben, Satzbau, Verneinung und Befehle, Fragen).
   Schreibweise wie in e5-grammar-daten.js (vorher laden).

   Aus den vier Satzlisten (tun, sein, haben, koennen) baut e5-grammar-tasks.js Aussagen, Verneinungen, Fragen und Kurzantworten; alle
   zulässigen Wortstellungen, Lang- und Kurzformen entstehen dort aus den Satzteilen, nicht aus Listen.
   ========================================================================== */
(function () {
  'use strict';
  const D = window.LT.gym.e5grammar.daten;
  const zeilen = D.zeilen;

  /* Vollverben im simple present: Kennung | Subjekt | Pronomen (~ weitere) | Verb | Objekt | Ort | Zeit | Deutsch | Fragewörter für das Objekt | Merkmale
     Ort: „>“ davor = Ziel (darf nicht nach vorn). Objekt: „@“ davor = Person (who). Merkmale: f = Tatsache (nicht verneinen), k = Ort nicht mit „where“ erfragen,
     z = Zeit nicht erfragen */
  D.tun = zeilen(`
    drums|my sister|she|play|the drums||every evening|Meine Schwester spielt jeden Abend Schlagzeug.|What instrument
    rabbits|my brother|he|feed|the rabbits||before school|Mein Bruder füttert vor der Schule die Kaninchen.|What animals~Which animals
    science|Mr Hill|he|teach|science|at our school||Herr Hill unterrichtet an unserer Schule Naturwissenschaften.|What subject~Which subject
    park|we|we|play|football|in the park|after school|Wir spielen nach der Schule im Park Fußball.|What sport~What game~Which sport
    lunch|my friends|they|eat|their sandwiches|in the playground|at lunchtime|Meine Freunde essen in der Mittagspause auf dem Schulhof ihre Brote.
    village|my grandparents|they|live||in a small village||Meine Großeltern wohnen in einem kleinen Dorf.
    bike|Emma|she|ride|her bike|>to school|every day|Emma fährt jeden Tag mit dem Fahrrad zur Schule.
    stop|the bus|it|stop||outside our house|at half past seven|Der Bus hält um halb acht vor unserem Haus.
    repair|my uncle|he|repair|old bikes|in his garage|at the weekend|Mein Onkel repariert am Wochenende in seiner Garage alte Fahrräder.
    homework|I|I|do|my homework|at the kitchen table|before dinner|Ich mache vor dem Abendessen am Küchentisch meine Hausaufgaben.
    sand|the children|they|build|sandcastles|on the beach|every summer|Die Kinder bauen jeden Sommer am Strand Sandburgen.
    vet|my aunt|she|work||at an animal hospital|on Saturdays|Meine Tante arbeitet samstags in einer Tierklinik.
    owls|owls|they|sleep|||during the day|Eulen schlafen tagsüber.||f
    comics|Ben|he|read|comics|in bed|in the evening|Ben liest abends im Bett Comics.
    cartoons|my cousins|they|watch|cartoons||on Sunday mornings|Meine Cousins schauen sonntagmorgens Zeichentrickfilme.
    tomatoes|Mrs Patel|she|grow|tomatoes|on her balcony|in summer|Frau Patel zieht im Sommer auf ihrem Balkon Tomaten.|What vegetables
    lake|Lily and Max|they|swim||in the lake|in summer|Lily und Max schwimmen im Sommer im See.
    museum|the museum|it|open|||at ten o'clock|Das Museum öffnet um zehn Uhr.
    pancakes|my dad|he|make|pancakes|for us|on Sundays|Mein Papa macht sonntags Pfannkuchen für uns.||k
    tea|my mum|she|drink|green tea||after lunch|Meine Mama trinkt nach dem Mittagessen grünen Tee.
    catbed|our cat|it~she~he|sleep||on my bed|every night|Unsere Katze schläft jede Nacht auf meinem Bett.
    stickers|Tom|he|collect|football stickers|||Tom sammelt Fußballsticker.
    grandma|we|we|visit|@our grandma||every Sunday|Wir besuchen jeden Sonntag unsere Oma.
    stories|Mia|she|write|funny stories|||Mia schreibt lustige Geschichten.|What stories~What kind of stories
    postman|our dog|it~he~she|chase|@the postman|>down the street|every morning|Unser Hund jagt jeden Morgen den Briefträger die Straße hinunter.||kf
    dogpark|Jack|he|take|the dog|>to the park|after dinner|Jack geht nach dem Abendessen mit dem Hund in den Park.
    french|Zoe|she|study|French||on Tuesdays|Zoe lernt dienstags Französisch.|What language~Which language~What subject
    wash|Oliver|he|wash|his dad's car||on Saturdays|Oliver wäscht samstags das Auto seines Papas.
    violin|Grace|she|practise|the violin|in her room|every afternoon|Grace übt jeden Nachmittag in ihrem Zimmer Geige.|What instrument
    walk|Noah and Ella|they|walk||>to school|every morning|Noah und Ella gehen jeden Morgen zu Fuß zur Schule.
    market|we|we|buy|our bread|at the market|on Saturdays|Wir kaufen samstags unser Brot auf dem Markt.
    cake|my grandma|she|bake|a cake||every weekend|Meine Oma backt jedes Wochenende einen Kuchen.
    berries|the farmer|he~she~they|sell|fresh strawberries|at the market|in June|Der Bauer verkauft im Juni frische Erdbeeren auf dem Markt.
    bats|bats|they|hunt|insects||at night|Fledermäuse jagen nachts Insekten.|What animals|f
    skate|I|I|meet|@my friends|at the skate park|on Fridays|Ich treffe freitags meine Freunde im Skatepark.
    teeth|I|I|brush|my teeth||after breakfast|Ich putze mir nach dem Frühstück die Zähne.
    schoollunch|we|we|have|lunch|at school|at one o'clock|Wir essen um ein Uhr in der Schule zu Mittag.
    lessons|Lucy|she|have|piano lessons||on Thursdays|Lucy hat donnerstags Klavierunterricht.
    helmet|my cousin Tim|he|wear|a helmet|on his skateboard||Mein Cousin Tim trägt auf dem Skateboard einen Helm.||k
    train|the train|it|leave|||at six o'clock|Der Zug fährt um sechs Uhr ab.
    photos|the tourists|they|take|photos|in front of the castle|every day|Die Touristen machen jeden Tag vor dem Schloss Fotos.
    news|my parents|they|watch|the news|in the living room|in the evening|Meine Eltern schauen abends im Wohnzimmer die Nachrichten.
    kitchen|Harry|he|help|@his mum|in the kitchen|after dinner|Harry hilft seiner Mama nach dem Abendessen in der Küche.
    videos|my friends and I|we|make|funny videos||at the weekend|Meine Freunde und ich drehen am Wochenende lustige Videos.
    space|the astronauts|they|do|sport|on the space station|every day|Die Astronauten machen jeden Tag auf der Raumstation Sport.
    hedgehogs|hedgehogs|they|sleep|||in winter|Igel schlafen im Winter.||f
    catch|Leo|he|catch|the bus||at eight o'clock|Leo nimmt um acht Uhr den Bus.
    birds|Ruby|she|watch|the birds|from her window|every morning|Ruby beobachtet jeden Morgen von ihrem Fenster aus die Vögel.|What animals|k
    farmer|the farmer|he~she~they|get up|||at five o'clock|Der Bauer steht um fünf Uhr auf.
    seek|the twins|they|play|hide-and-seek|in the old barn|after lunch|Die Zwillinge spielen nach dem Mittagessen in der alten Scheune Verstecken.|What game~Which game
    pool|Max|he|go||>to the swimming pool|on Wednesdays|Max geht mittwochs ins Schwimmbad.
    tidy|Finn|he|tidy|his room||on Saturdays|Finn räumt samstags sein Zimmer auf.
    rugby|my cousins|they|play|rugby|at school|on Mondays|Meine Cousins spielen montags in der Schule Rugby.|What sport~What game~Which sport
    chess|Grandpa|he|play|chess|in the garden|on Sundays|Opa spielt sonntags im Garten Schach.|What game~Which game
    horses|Olivia|she|ride|horses|on her uncle's farm|in the holidays|Olivia reitet in den Ferien auf dem Bauernhof ihres Onkels.
    guitar|my cousin Jane|she|teach|guitar|at a music school|on Mondays|Meine Cousine Jane unterrichtet montags an einer Musikschule Gitarre.|What instrument
    choir|Adam|he|sing||in the school choir|on Fridays|Adam singt freitags im Schulchor.
    camp|we|we|sleep||in a tent|in the summer holidays|Wir schlafen in den Sommerferien in einem Zelt.
    fish|my grandpa|he|catch|fish|in the river|on Sundays|Mein Opa fängt sonntags im Fluss Fische.
    judo|Ella|she|do|judo|at the sports centre|on Thursdays|Ella macht donnerstags im Sportzentrum Judo.|What sport~Which sport
    snack|I|I|buy|a snack|at the station|on Fridays|Ich kaufe freitags am Bahnhof einen Snack.
    ghost|the ghost|it~he~she|dance||in the old tower|at midnight|Das Gespenst tanzt um Mitternacht im alten Turm.
    robot|the robot|it|clean|the windows||on Mondays|Der Roboter putzt montags die Fenster.
    mess|my little brother|he|hide|my shoes|in the bath|every week|Mein kleiner Bruder versteckt jede Woche meine Schuhe in der Badewanne.
    phone|Charlotte|she|phone|@her grandparents||every Sunday|Charlotte ruft jeden Sonntag ihre Großeltern an.
    parrot|the parrot|it~he~she|copy|@my dad||at breakfast|Der Papagei macht beim Frühstück meinen Papa nach.
    carry|Mr Jones|he|carry|heavy boxes|in his job||Herr Jones trägt bei seiner Arbeit schwere Kisten.||k
    ice|my friends|they|buy|ice cream|in the park|after school|Meine Freunde kaufen nach der Schule im Park Eis.
  `, ['id', 's', 'pr', 'v', 'o', 'p', 't', 'de', 'wo', 'm']);

  /* be: Kennung | Subjekt | Pronomen | Ergänzung | Zusatz | Deutsch | Fragewörter für die Ergänzung */
  D.sein = zeilen(`
    dentist|Emma|she|at the dentist's|this morning|Emma ist heute Morgen beim Zahnarzt.|Where
    closed|the museum|it|closed|on Mondays|Das Museum ist montags geschlossen.|
    sofa|my socks|they|under the sofa||Meine Socken sind unter dem Sofa.|Where
    pupils|the new pupils|they|very friendly||Die neuen Schüler sind sehr freundlich.|
    soup|the soup|it|too hot||Die Suppe ist zu heiß.|
    ready|we|we|ready for the show||Wir sind bereit für die Show.|
    market|my parents|they|at the supermarket||Meine Eltern sind im Supermarkt.|Where
    eleven|Ben|he|eleven years old||Ben ist elf Jahre alt.|How old
    price|the tickets|they|six pounds||Die Eintrittskarten kosten sechs Pfund.|How much
    party|the party|it|on Saturday||Die Party ist am Samstag.|When~What day
    birthday|Mia's birthday|it|in March||Mias Geburtstag ist im März.|When~What month
    film|the film|it|really funny||Der Film ist wirklich lustig.|
    ill|my brother|he|ill|today|Mein Bruder ist heute krank.|
    keys|the keys|they|in my pocket||Die Schlüssel sind in meiner Tasche.|Where
    tired|I|I|tired|this morning|Ich bin heute Morgen müde.|
    late|I|I|late for school|today|Ich bin heute zu spät dran für die Schule.|
    twins|Lucy and Finn|they|in the same class||Lucy und Finn sind in derselben Klasse.|
    concert|the concert|it|at seven o'clock||Das Konzert ist um sieben Uhr.|When~What time~At what time
    clown|my grandpa|he|a clown|in the circus|Mein Opa ist Clown im Zirkus.|
    shoes|these shoes|they|too small||Diese Schuhe sind zu klein.|
    cousin|my cousin Jane|she|a good swimmer||Meine Cousine Jane ist eine gute Schwimmerin.|
    pizza|the pizza|it|in the oven||Die Pizza ist im Ofen.|Where
    toilets|the toilets|they|behind the café||Die Toiletten sind hinter dem Café.|Where
    boat|our boat|it|yellow||Unser Boot ist gelb.|What colour
    eyes|Leo's eyes|they|green||Leos Augen sind grün.|What colour
    grandma|my grandma|she|seventy years old||Meine Oma ist siebzig Jahre alt.|How old
    hungry|the lions|they|hungry||Die Löwen sind hungrig.|
    excited|we|we|very excited|today|Wir sind heute sehr aufgeregt.|
    dad|my dad|he|in the bathroom||Mein Papa ist im Badezimmer.|Where
    game|this game|it|boring||Dieses Spiel ist langweilig.|
    kitten|the kittens|they|three weeks old||Die Kätzchen sind drei Wochen alt.|How old
    jacket|this jacket|it|forty pounds||Diese Jacke kostet vierzig Pfund.|How much
    test|the test|it|on Friday||Der Test ist am Freitag.|When~What day
    friends|my friends|they|at the cinema||Meine Freunde sind im Kino.|Where
    teacher|Ms Lee|she|our new teacher||Ms Lee ist unsere neue Lehrerin.|
    scared|the dogs|they|scared of the cat||Die Hunde haben Angst vor der Katze.|
  `, ['id', 's', 'pr', 'c', 'x', 'de', 'w']);

  /* have got: Kennung | Subjekt | Pronomen | Sache | Deutsch | How many: Zahl am Anfang der Sache */
  D.haben = zeilen(`
    skateboard|my brother|he|a new skateboard|Mein Bruder hat ein neues Skateboard.
    garden|we|we|a big garden|Wir haben einen großen Garten.
    hamsters|Emma|she|two hamsters|Emma hat zwei Hamster.|n
    cold|I|I|a cold|Ich habe eine Erkältung.
    farm|my grandparents|they|a farm|Meine Großeltern haben einen Bauernhof.
    tablet|Tom|he|a tablet|Tom hat ein Tablet.
    door|the house|it|a red door|Das Haus hat eine rote Tür.
    legs|spiders|they|eight legs|Spinnen haben acht Beine.|nf
    hair|Mia|she|long hair|Mia hat lange Haare.
    eyes|the twins|they|blue eyes|Die Zwillinge haben blaue Augen.
    motorbike|my aunt|she|a motorbike|Meine Tante hat ein Motorrad.
    tickets|my friends and I|we|tickets for the concert|Meine Freunde und ich haben Karten für das Konzert.
    arm|Jack|he|a broken arm|Jack hat einen gebrochenen Arm.
    pool|the hotel|it|a swimming pool|Das Hotel hat ein Schwimmbecken.
    arms|the robot|it|three arms|Der Roboter hat drei Arme.|n
    parrot|our neighbours|they|a noisy parrot|Unsere Nachbarn haben einen lauten Papagei.
    test|we|we|a test tomorrow|Wir haben morgen einen Test.
    idea|Olivia|she|a great idea|Olivia hat eine tolle Idee.
    neck|giraffes|they|a long neck|Giraffen haben einen langen Hals.|f
    surprise|my dad|he|a surprise for us|Mein Papa hat eine Überraschung für uns.
    lessons|I|I|six lessons today|Ich habe heute sechs Stunden.
    books|the library|it|two thousand books|Die Bücherei hat zweitausend Bücher.|n
    dogs|my cousins|they|three dogs|Meine Cousins haben drei Hunde.|n
    beard|Mr Fox|he|a long beard|Mr Fox hat einen langen Bart.
    cinema|our town|it|a cinema|Unsere Stadt hat ein Kino.
    phone|Lily|she|an old phone|Lily hat ein altes Handy.
    kite|the children|they|a huge kite|Die Kinder haben einen riesigen Drachen.
    teeth|the dragon|it~he~she|sharp teeth|Der Drache hat scharfe Zähne.
    brothers|Zoe|she|four brothers|Zoe hat vier Brüder.|n
    treasure|the pirates|they|a treasure map|Die Piraten haben eine Schatzkarte.
  `, ['id', 's', 'pr', 'o', 'de', 'm']);

  /* can: Kennung | Subjekt | Pronomen | Verb | Rest | Deutsch | f = Tatsache */
  D.koennen = zeilen(`
    shoes|my little sister|she|tie|her shoes|Meine kleine Schwester kann sich die Schuhe binden.
    penguins|penguins|they|swim|very fast|Pinguine können sehr schnell schwimmen.|f
    juggle|I|I|juggle|three balls|Ich kann mit drei Bällen jonglieren.
    hands|Leo|he|stand|on his hands|Leo kann auf den Händen stehen.
    sea|we|we|see|the sea from our window|Wir können von unserem Fenster aus das Meer sehen.
    tractor|my grandma|she|drive|a tractor|Meine Oma kann Traktor fahren.
    parrots|parrots|they|copy|voices|Papageien können Stimmen nachmachen.|f
    guitar|Ella|she|play|the guitar|Ella kann Gitarre spielen.
    cook|my dad|he|cook|Indian food|Mein Papa kann indisch kochen.
    polish|the twins|they|speak|Polish|Die Zwillinge können Polnisch sprechen.
    kangaroos|kangaroos|they|jump|very far|Kängurus können sehr weit springen.|f
    doors|our dog|it~he~she|open|doors|Unser Hund kann Türen öffnen.
    breath|Ben|he|hold|his breath for a minute|Ben kann eine Minute lang die Luft anhalten.
    monsters|Mia|she|draw|funny monsters|Mia kann lustige Monster zeichnen.
    count|I|I|count|to twenty in Spanish|Ich kann auf Spanisch bis zwanzig zählen.
    cats|cats|they|see|well in the dark|Katzen können im Dunkeln gut sehen.|f
    chess|the robot|it|play|chess|Der Roboter kann Schach spielen.
    bikes|my cousins|they|repair|bikes|Meine Cousins können Fahrräder reparieren.
    whistle|Tom|he|whistle|very loudly|Tom kann sehr laut pfeifen.
    horse|Zoe|she|ride|a horse|Zoe kann reiten.
    skate|my friends and I|we|skate|backwards|Meine Freunde und ich können rückwärts skaten.
    fix|Mrs Green|she|fix|computers|Frau Green kann Computer reparieren.
    dance|my grandparents|they|dance|the tango|Meine Großeltern können Tango tanzen.
    babywords|the baby|it~he~she|say|two words|Das Baby kann zwei Wörter sagen.
    carry|Oliver|he|carry|three chairs|Oliver kann drei Stühle tragen.
    climb|the monkey|it~he~she|climb|this tree|Der Affe kann auf diesen Baum klettern.
    bake|Lily|she|bake|bread|Lily kann Brot backen.
    secret|we|we|keep|a secret|Wir können ein Geheimnis für uns behalten.
    song|the pupils|they|sing|the song in English|Die Schüler können das Lied auf Englisch singen.
    magic|my uncle|he|do|magic tricks|Mein Onkel kann zaubern.
  `, ['id', 's', 'pr', 'v', 'rest', 'de', 'm']);

  /* ich habe Hunger → I'm hungry: Satz | Lösung | Deutsch der Stelle */
  D.seinHaben = zeilen(`
    I ___ hungry. Is there any pizza?|am|Ich habe Hunger.
    My sister ___ ten years old.|is|Meine Schwester ist zehn Jahre alt.
    We ___ very thirsty. Can we have some water?|are|Wir haben großen Durst.
    You ___ right! London is bigger than Berlin.|are|Du hast recht!
    My little brother ___ afraid of dogs.|is|Mein kleiner Bruder hat Angst vor Hunden.
    I ___ cold. Can you close the window?|am|Mir ist kalt.
    They ___ in a hurry. Their train leaves at six.|are|Sie haben es eilig.
    You ___ lucky! There's one ticket left.|are|Du hast Glück!
    The players ___ thirsty after the match.|are|Die Spieler haben nach dem Spiel Durst.
    The dog ___ hungry. Please feed it.|is|Der Hund hat Hunger.
    My brother ___ a cold. He's in bed.|has got|Mein Bruder hat eine Erkältung.
    I ___ a headache.|have got|Ich habe Kopfschmerzen.
    We ___ a new teacher this year.|have got|Wir haben dieses Jahr eine neue Lehrerin.
    Zoe ___ a twin sister.|has got|Zoe hat eine Zwillingsschwester.
    I ___ eleven years old.|am|Ich bin elf Jahre alt.
    Tom and Ella ___ scared of spiders.|are|Tom und Ella haben Angst vor Spinnen.
    Our neighbours ___ a black cat.|have got|Unsere Nachbarn haben eine schwarze Katze.
    My uncle ___ a very long beard.|has got|Mein Onkel hat einen sehr langen Bart.
    My answer ___ wrong. Can you help me?|is|Meine Antwort ist falsch.
    We ___ late. The film starts in a minute!|are|Wir sind spät dran.
  `, ['satz', 'a', 'de']);

  /* can oder can't: Satz | Lösung */
  D.canCant = zeilen(`
    My brother is only one year old. He ___ read.|can't
    Penguins are birds, but they ___ fly.|can't
    Lily speaks Spanish. She ___ help us with this letter from Spain.|can
    It's too dark. I ___ see anything.|can't
    Emma has got a broken leg. She ___ play football today.|can't
    My grandma is a great cook. She ___ make fantastic pies.|can
    The box is too heavy. I ___ carry it.|can't
    Ben is very strong. He ___ carry two big suitcases.|can
    The music is too loud. I ___ hear you!|can't
    Dolphins are very clever. They ___ learn lots of tricks.|can
    I've got my glasses now. I ___ read the sign.|can
    The shop is closed. We ___ buy any milk.|can't
    My cousin is a very good swimmer. He ___ swim two kilometres.|can
    Ostriches are big birds. They ___ fly, but they are very fast.|can't
    Sorry, I'm ill. I ___ come to your party.|can't
    Tom's bike is broken. He ___ ride to school today.|can't
    The sky is clear tonight. You ___ see lots of stars.|can
    My dad ___ sing at all. It sounds terrible!|can't
    I've got two tickets for the zoo. You ___ come with me!|can
    We're at the top of the tower. We ___ see the whole city.|can
    This robot is amazing. It ___ play chess.|can
    There's no internet here. I ___ send the photo.|can't
    Zoe is lost. She ___ find the station.|can't
    This is the wrong key. I ___ open the door.|can't
    Jack knows a lot about computers. He ___ repair your laptop.|can
    The baby is very small. She ___ walk.|can't
  `, ['satz', 'a']);

  /* must, mustn't, needn't: Satz | Lösung */
  D.muss = zeilen(`
    The floor is wet. You ___ run here!|mustn't
    Shh! You ___ shout in the library.|mustn't
    This is a secret. You ___ tell anybody!|mustn't
    These berries are dangerous. You ___ eat them!|mustn't
    The traffic light is red. You ___ cross the road.|mustn't
    You ___ feed these monkeys. Bread makes them ill.|mustn't
    The baby is asleep. You ___ wake her up.|mustn't
    You ___ touch the oven. It's very hot!|mustn't
    This is a test. You ___ look at Emma's answers!|mustn't
    There's a shark in the water! You ___ swim here.|mustn't
    You ___ be late. The train doesn't wait!|mustn't
    You ___ pull the cat's tail. That hurts!|mustn't
    You ___ play with matches. It's too dangerous.|mustn't
    It's Sunday. You ___ get up early.|needn't
    It's warm outside. You ___ wear a coat.|needn't
    We've got lots of time. We ___ hurry.|needn't
    The museum is free today. We ___ buy tickets.|needn't
    Dinner is ready. You ___ cook tonight.|needn't
    The shop is only five minutes away. We ___ take the bus.|needn't
    There are sandwiches for everybody. You ___ bring any food.|needn't
    I know the way. You ___ look at the map.|needn't
    It's raining. You ___ water the plants today.|needn't
    This window is already clean. You ___ clean it again.|needn't
    Dad can take us by car. We ___ walk.|needn't
    You ___ learn the whole text. The first part is enough.|needn't
    I've got two pens. You ___ bring one.|needn't
    The bus leaves in two minutes. We ___ run!|must
    You look terrible. You ___ see a doctor.|must
    Your hands are dirty. You ___ wash them before dinner.|must
    The dog is very hungry. We ___ feed him now.|must
    It's very cold outside. You ___ wear a warm coat.|must
    There's no milk. We ___ buy some.|must
    The test is tomorrow. I ___ study today.|must
    In Britain you ___ drive on the left.|must
    Riding is fun, but you ___ wear a helmet.|must
    Your room is a mess! You ___ tidy it.|must
    It's Mum's birthday tomorrow. We ___ make a cake!|must
    This is a hospital. You ___ be quiet here.|must
  `, ['satz', 'a']);

  /* Regel umformen: Satz | was zu tun ist | Hilfsverb */
  D.mussUm = zeilen(`
    Do your homework!|do your homework|must
    Tidy your room!|tidy your room|must
    Wash your hands!|wash your hands|must
    Wear a helmet!|wear a helmet|must
    Be quiet in the library!|be quiet in the library|must
    Feed the cat!|feed the cat|must
    Close the gate!|close the gate|must
    Listen to your teacher!|listen to your teacher|must
    Show your ticket!|show your ticket|must
    Turn off your phone!|turn off your phone|must
    Bring your swimming things!|bring your swimming things|must
    Go to bed now!|go to bed now|must
    Don't touch the paintings!|touch the paintings|mustn't
    Don't feed the ducks!|feed the ducks|mustn't
    Don't run in the corridor!|run in the corridor|mustn't
    Don't swim in this river!|swim in this river|mustn't
    Don't be late!|be late|mustn't
    Don't open this door!|open this door|mustn't
    Don't eat in the classroom!|eat in the classroom|mustn't
    Don't tell anybody!|tell anybody|mustn't
    Don't play on the road!|play on the road|mustn't
    Don't sit on this bench!|sit on this bench|mustn't
    Don't climb the wall!|climb the wall|mustn't
    Don't walk on the ice!|walk on the ice|mustn't
    It isn't necessary to wait for me.|wait for me|needn't
    It isn't necessary to bring any food.|bring any food|needn't
    It isn't necessary to get up early.|get up early|needn't
    It isn't necessary to pay today.|pay today|needn't
    It isn't necessary to take the bus.|take the bus|needn't
    It isn't necessary to book a table.|book a table|needn't
    It isn't necessary to wear a uniform.|wear a uniform|needn't
    It isn't necessary to print the ticket.|print the ticket|needn't
    It isn't necessary to do the last exercise.|do the last exercise|needn't
    It isn't necessary to wash the car.|wash the car|needn't
    It isn't necessary to help me.|help me|needn't
    It isn't necessary to answer all the questions.|answer all the questions|needn't
  `, ['satz', 'rest', 'a']);

  /* anderes Subjekt: Satz | neues Subjekt | Lösung (Langform) */
  D.subjektTausch = zeilen(`
    I've got a cold and I'm in bed.|my brother|My brother has got a cold and he is in bed.
    We are hungry, but we haven't got any food.|Emma|Emma is hungry, but she has not got any food.
    I can ride a horse, but I haven't got a helmet.|Tom|Tom can ride a horse, but he has not got a helmet.
    He is ill and he can't come.|my parents|My parents are ill and they can not come.
    She has got a dog and she is very happy.|we|We have got a dog and we are very happy.
    I'm eleven and I've got two sisters.|Leo|Leo is eleven and he has got two sisters.
    They are tired, but they can't sleep.|Mia|Mia is tired, but she can not sleep.
    He has got a map, but he can't read it.|the pirates|The pirates have got a map, but they can not read it.
    You are late and you must hurry.|I|I am late and I must hurry.
    We've got a big house, but we haven't got a garden.|my uncle|My uncle has got a big house, but he has not got a garden.
    I'm new here and I haven't got any friends.|Lily|Lily is new here and she has not got any friends.
    He is at home, but he hasn't got a key.|my sisters|My sisters are at home, but they have not got a key.
    We've got a test and we are nervous.|Adam|Adam has got a test and he is nervous.
    I can't sleep because I'm so excited.|Zoe|Zoe can not sleep because she is so excited.
    She is a pilot and she has got a small plane.|my uncle|My uncle is a pilot and he has got a small plane.
  `, ['satz', 's', 'a']);

  /* Kurze Texte zum Ausfüllen: {Hinweis=gültig~gültig} */
  D.verbText = `
    My cousin Zoe {be=is~'s} twelve. She {have got=has got~has~'s got} a horse.
    I {be=am~'m} hungry, but I {have got (not)=haven't got~have not got~have no~do not have~don't have} any money.
    My parents {be=are} from Italy. They {can=can} make great pizza.
    Look at Leo! He {be=is~'s} on the roof, and he {can (not)=can't~cannot~can not} come down.
    We {have got=have got~have~'ve got} two cats. They {be=are~'re} very lazy.
    Our new teacher {be=is~'s} very nice. She {have got=has got~has~'s got} a pet snake!
    Ella {be (not)=isn't~is not~'s not} at school today. She {have got=has got~has~'s got} a cold.
    You {can (not)=can't~cannot~can not} use this computer. It {be=is~'s} broken.
    The children {be=are} tired, but they {can (not)=can't~cannot~can not} sleep.
    My brother {have got (not)=hasn't got~has not got~has no~does not have~doesn't have} a bike, but he {can=can} skate really well.
    I {be (not)=am not~'m not} good at tennis, but I {can=can} swim very fast.
    Ben and Lucy {have got=have got~have} a new game. It {be=is~'s} really exciting.
    Penguins {be=are} birds, but they {can (not)=can't~cannot~can not} fly.
    The old house {have got=has got~has} twelve rooms, but it {have got (not)=hasn't got~has not got~has no~does not have~doesn't have} a kitchen.
    My sister and I {be=are} twins. We {have got=have got~have~'ve got} the same birthday, of course!
    These shoes {be=are} great, but I {have got (not)=haven't got~have not got~do not have~don't have} enough money.
    Uncle Pete {be=is~'s} a pilot. He {can=can} fly very big planes.
    It {be (not)=isn't~is not~'s not} warm today. You {must=must} wear a jacket.
    The lions {be=are} asleep now. We {must (not)=mustn't~must not} wake them up.
    I {be=am~'m} sorry, but I {can (not)=can't~cannot~can not} find your pen.
    Grace {have got=has got~has~'s got} a great voice. She {can=can} sing in four languages.
    My grandparents {have got=have got~have} a small boat. It {be=is~'s} blue and white.
    The shops {be (not)=aren't~are not} open today, so we {can (not)=can't~cannot~can not} buy any bread.
    Adam {be=is~'s} at the station. He {have got=has got~has~'s got} two big bags.
    We {be=are~'re} in Scotland. We {can=can} see the sea from our hotel.
    You {must (not)=mustn't~must not} give the dog any chocolate. It {be=is~'s} bad for dogs.
    My friends {have got=have got~have} a tree house. It {have got=has got~has~'s got} a red door.
    This phone {be=is~'s} very old. It {have got (not)=hasn't got~has not got~has no~does not have~doesn't have} a camera.
    I {have got=have got~have~'ve got} a dog. He {be=is~'s} black and he {can=can} open doors.
    Snakes {have got (not)=haven't got~have not got~have no~do not have~don't have} legs, but they {be=are~'re} very quick.
    Max {be=is~'s} ten. He {have got=has got~has~'s got} three sisters, but he {have got (not)=hasn't got~has not got~has no~does not have~doesn't have} a brother.
    The film {be=is~'s} three hours long. We {must=must} be at home at nine, so we {can (not)=can't~cannot~can not} see the end.
  `.trim().split('\n').map((z) => ({ text: z.trim() }));

  /* ======================= Satzbau ======================= */
  /* Häufigkeitswort: Satz mit * an der üblichen Stelle | Wort */
  D.haeufig = zeilen(`
    My dad * sings in the shower.|always
    I * forget my keys.|often
    Lily is * late for school.|never
    We * eat fish on Fridays.|usually
    My sister * plays computer games.|sometimes
    The shops are * open on Sundays.|usually
    Our cat * sleeps on the piano.|often
    I am * tired on Monday mornings.|always
    My grandparents * send me postcards.|sometimes
    Ben * drinks coffee.|never
    The bus is * full in the morning.|always
    Emma * walks to school.|usually
    My friends * help me with my homework.|often
    You are * so funny!|always
    Vampires * eat garlic.|never
    We are * at home in the evening.|usually
    Tom * finds money in the street.|sometimes
    Our teacher is * angry.|sometimes
    My uncle * tells the same joke.|always
    The robot * makes mistakes.|never
    I * listen to music in bed.|often
    Zoe is * hungry after school.|always
    They * go to the cinema.|sometimes
    Mr Hill * wears funny ties.|often
    The water is * cold in Scotland.|often
    My brother * tidies his room.|never
    We * have pancakes on Sundays.|always
    It is * hot in the desert.|always
    Leo * does his homework on the bus.|sometimes
    The lift is * broken.|often
    My aunt * watches TV.|never
    I * brush my teeth before bed.|always
    The children are * noisy.|usually
    Jack * plays chess with his grandpa.|often
    Mia * leaves her bag at school.|sometimes
    My parents are * at work on Sundays.|never
    Olivia * reads in the bath.|usually
    The sky is * pink in the evening.|sometimes
  `, ['satz', 'adv']);

  /* sieben und mehr Bausteine: Subjekt | Häufigkeitswort | Verb | Objekt | Ort | Zeit | Deutsch */
  D.langsatz = zeilen(`
    my brother|always|does|his homework|in the kitchen|after lunch|Mein Bruder macht seine Hausaufgaben nach dem Mittagessen immer in der Küche.
    we|often|play|tennis|in the park|at the weekend|Wir spielen am Wochenende oft Tennis im Park.
    Emma|usually|meets|her friends|at the pool|on Fridays|Emma trifft ihre Freunde freitags meistens im Schwimmbad.
    my parents|never|watch|TV|in bed|at night|Meine Eltern schauen nachts nie im Bett fern.
    I|sometimes|eat|my sandwich|on the bus|in the morning|Ich esse mein Brot morgens manchmal im Bus.
    our cat|always|catches|mice|in the garden|at night|Unsere Katze fängt nachts immer Mäuse im Garten.
    Tom|often|takes|photos|at the zoo|in the holidays|Tom macht in den Ferien oft Fotos im Zoo.
    the teacher|usually|drinks|tea|in the classroom|before the lesson|Der Lehrer trinkt vor der Stunde meistens Tee im Klassenzimmer.
    my cousins|sometimes|build|a tent|in the living room|on Sundays|Meine Cousins bauen sonntags manchmal ein Zelt im Wohnzimmer auf.
    Lily|never|leaves|her English book|at home|on Mondays|Lily lässt montags nie ihr Englischbuch zu Hause.
    the children|always|feed|the ducks|on the lake|after school|Die Kinder füttern nach der Schule immer die Enten auf dem See.
    Grandpa|usually|reads|the newspaper|in the garden|after breakfast|Opa liest nach dem Frühstück meistens die Zeitung im Garten.
    Zoe|often|writes|funny stories|in her room|in the evening|Zoe schreibt abends oft lustige Geschichten in ihrem Zimmer.
    we|always|buy|ice cream|at the station|on Saturdays|Wir kaufen samstags immer Eis am Bahnhof.
    the ghost|sometimes|plays|the piano|in the old tower|at midnight|Das Gespenst spielt um Mitternacht manchmal Klavier im alten Turm.
    my aunt|usually|sells|cakes|at the market|in summer|Meine Tante verkauft im Sommer meistens Kuchen auf dem Markt.
    Leo|never|wears|a jacket|in the playground|in winter|Leo trägt im Winter nie eine Jacke auf dem Schulhof.
    I|often|do|sport|at school|in the afternoon|Ich mache nachmittags oft Sport in der Schule.
    the pirates|always|hide|their gold|on this island|in spring|Die Piraten verstecken im Frühling immer ihr Gold auf dieser Insel.
    my sister|sometimes|has|breakfast|in the bath|at the weekend|Meine Schwester frühstückt am Wochenende manchmal in der Badewanne.
    Mrs Patel|usually|teaches|maths|in room ten|on Tuesdays|Frau Patel unterrichtet dienstags meistens Mathe in Raum zehn.
    they|never|play|football|on the beach|in July|Sie spielen im Juli nie Fußball am Strand.
    Max|often|sees|foxes|near his house|at night|Max sieht nachts oft Füchse in der Nähe seines Hauses.
    our dog|always|finds|old bones|in the park|in autumn|Unser Hund findet im Herbst immer alte Knochen im Park.
    the band|usually|plays|two songs|on the big stage|at the end|Die Band spielt am Ende meistens zwei Lieder auf der großen Bühne.
    Ella|sometimes|draws|pictures|at the kitchen table|after dinner|Ella malt nach dem Abendessen manchmal Bilder am Küchentisch.
    my friends|often|have|lunch|in the playground|in summer|Meine Freunde essen im Sommer oft auf dem Schulhof zu Mittag.
    Mr Jones|never|has|coffee|in his office|after lunch|Herr Jones trinkt nach dem Mittagessen nie Kaffee in seinem Büro.
    Jack|always|loses|his gloves|at school|in winter|Jack verliert im Winter immer seine Handschuhe in der Schule.
    we|usually|make|a snowman|in front of the house|in January|Wir bauen im Januar meistens einen Schneemann vor dem Haus.
    the penguins|always|get|fresh fish|at the zoo|in the morning|Die Pinguine bekommen im Zoo morgens immer frischen Fisch.
  `, ['s', 'adv', 'v', 'o', 'p', 't', 'de']);

  /* zwei Sätze verbinden: Hauptsatz (Bausteine /) | Bindewort | zweiter Satz (Bausteine /) | Deutsch */
  D.verbinden = zeilen(`
    I/can't/come|because|I/am/ill|Ich kann nicht kommen, weil ich krank bin.
    we/play/inside|when|it/rains|Wir spielen drinnen, wenn es regnet.
    Tom/is/happy|because|he/has got/a new bike|Tom ist glücklich, weil er ein neues Fahrrad hat.
    my sister/sings|when|she/is/in the shower|Meine Schwester singt, wenn sie in der Dusche ist.
    I/like/Mia|because|she/is/always funny|Ich mag Mia, weil sie immer lustig ist.
    we/can't/go/out|because|the door/is/locked|Wir können nicht hinausgehen, weil die Tür abgeschlossen ist.
    the dog/hides|when|it/hears/thunder|Der Hund versteckt sich, wenn er Donner hört.
    Emma/is/tired|because|she/gets up/very early|Emma ist müde, weil sie sehr früh aufsteht.
    I/wear/a helmet|when|I/ride/my bike|Ich trage einen Helm, wenn ich Fahrrad fahre.
    Ben/can't/see/well|because|he/hasn't got/his glasses|Ben kann nicht gut sehen, weil er seine Brille nicht hat.
    my grandma/smiles|when|we/visit/her|Meine Oma lächelt, wenn wir sie besuchen.
    we/must/hurry|because|the bus/leaves/at ten|Wir müssen uns beeilen, weil der Bus um zehn abfährt.
    the baby/cries|when|it/is/hungry|Das Baby weint, wenn es Hunger hat.
    Lucy/learns/Spanish|because|her grandparents/live/in Spain|Lucy lernt Spanisch, weil ihre Großeltern in Spanien wohnen.
    I/drink/hot chocolate|when|I/am/cold|Ich trinke heiße Schokolade, wenn mir kalt ist.
    the children/are/quiet|because|the baby/is/asleep|Die Kinder sind leise, weil das Baby schläft.
    my dad/shouts|when|his team/scores/a goal|Mein Papa schreit, wenn seine Mannschaft ein Tor schießt.
    Leo/is/sad|because|he/can't/find/his cat|Leo ist traurig, weil er seine Katze nicht finden kann.
    we/swim/in the lake|when|the weather/is/hot|Wir schwimmen im See, wenn das Wetter heiß ist.
    Olivia/needs/a new phone|because|her old phone/is/broken|Olivia braucht ein neues Handy, weil ihr altes Handy kaputt ist.
    the lights/go on|when|somebody/opens/the door|Die Lichter gehen an, wenn jemand die Tür öffnet.
    I/don't like/this film|because|it/is/too long|Ich mag diesen Film nicht, weil er zu lang ist.
    our parrot/laughs|when|Grandpa/tells/a joke|Unser Papagei lacht, wenn Opa einen Witz erzählt.
    Max/is/nervous|because|he/has got/a test|Max ist nervös, weil er einen Test hat.
    I/think|that|this book/is/great|Ich finde, dass dieses Buch toll ist.
    we/know|that|you/are/right|Wir wissen, dass du recht hast.
    Zoe/hopes|that|her team/wins/the match|Zoe hofft, dass ihre Mannschaft das Spiel gewinnt.
    my mum/says|that|dinner/is/ready|Meine Mama sagt, dass das Essen fertig ist.
    I/don't think|that|he/speaks/English|Ich glaube nicht, dass er Englisch spricht.
    everybody/knows|that|elephants/are/clever|Jeder weiß, dass Elefanten klug sind.
    the pirates/believe|that|the gold/is/on this island|Die Piraten glauben, dass das Gold auf dieser Insel ist.
    I/am/happy|that|you/can/come/to my party|Ich freue mich, dass du zu meiner Party kommen kannst.
    I/like/tennis|but|my brother/likes/football|Ich mag Tennis, aber mein Bruder mag Fußball.
    it/is/cold|so|we/need/our jackets|Es ist kalt, also brauchen wir unsere Jacken.
    the shop/is/closed|so|we/can't/buy/any milk|Der Laden ist geschlossen, also können wir keine Milch kaufen.
    the car/is/old|but|it/is/very fast|Das Auto ist alt, aber es ist sehr schnell.
  `, ['h', 'k', 'n', 'de']);

  /* ======================= Befehle ======================= */
  /* Befehl | Deutsch | - = auf Englisch und Deutsch nicht verneinen, sonst: verneinter deutscher Befehl */
  D.befehle = zeilen(`
    open the window|Öffne das Fenster!|Öffne das Fenster nicht!
    close the door|Schließe die Tür!|Schließe die Tür nicht!
    be quiet|Sei still!|
    be late||Komm nicht zu spät!
    be afraid||Hab keine Angst!
    be careful|Sei vorsichtig!|
    be nice to your sister|Sei nett zu deiner Schwester!|
    be silly||Sei nicht albern!
    look at the picture|Schau das Bild an!|
    look down||Schau nicht nach unten!
    listen to me|Hör mir zu!|
    run in the corridor||Renn nicht im Flur!
    eat your vegetables|Iss dein Gemüse!|
    eat my chocolate||Iss meine Schokolade nicht auf!
    touch this button||Fass diesen Knopf nicht an!
    feed the monkeys||Füttere die Affen nicht!
    wash your hands|Wasch dir die Hände!|
    wake the baby up||Weck das Baby nicht auf!
    turn left at the station|Bieg am Bahnhof links ab!|
    turn off the light|Mach das Licht aus!|Mach das Licht nicht aus!
    tell him my secret||Verrate ihm mein Geheimnis nicht!
    write your name here|Schreib deinen Namen hierhin!|
    write on the wall||Schreib nicht an die Wand!
    give me the ball|Gib mir den Ball!|Gib mir nicht den Ball!
    wait for us|Warte auf uns!|Warte nicht auf uns!
    sit on this chair|Setz dich auf diesen Stuhl!|Setz dich nicht auf diesen Stuhl!
    put on your jacket|Zieh deine Jacke an!|
    cry||Weine nicht!
    worry||Mach dir keine Sorgen!
    forget your lunch box||Vergiss deine Brotdose nicht!
    come in|Komm herein!|Komm nicht herein!
    do your homework|Mach deine Hausaufgaben!|
    do that||Tu das nicht!
    take an umbrella|Nimm einen Regenschirm mit!|
    follow that car|Folge dem Auto dort!|
    shout at me||Schrei mich nicht an!
  `, ['en', 'de', 'nein']);

  /* ======================= Fragen ======================= */
  /* Frage | Antwort | Fragewort | andere Fragewörter, die nicht passen | Art der Antwort */
  D.fragewort = zeilen(`
    ___ is your birthday?|In March.|When|Where,Who,What|zeit
    ___ do you live?|In Oxford.|Where|When,Who,How|ort
    ___ is that boy over there?|He's my cousin Finn.|Who|Whose,When,What|person
    ___ are you late?|Because the bus was late.|Why|Where,Who,When|grund
    ___ is this jacket?|It's twenty pounds.|How much|How many,How old,What|preis
    ___ sisters have you got?|Three.|How many|How much,Who,How old|zahl
    ___ do you go to school?|By bike.|How|When,Why,Where|art
    ___ is your grandma?|She's sixty-eight.|How old|How many,How long,Who|alter
    ___ is in this box?|My old toys.|What|Who,Where,When|sache
    ___ cap is this?|It's Ben's.|Whose|Who,Who's,Where|besitz
    ___ colour is your bike?|It's red and black.|What|How,Where,Who|farbe
    ___ does the film start?|At half past seven.|What time|Where,How long,How many|uhr
    ___ are my glasses?|On your head!|Where|When,Who,What|ort
    ___ is your favourite singer?|I like Ella Green.|Who|Whose,Where,When|person
    ___ is the baby crying?|Because he's hungry.|Why|Who,What,Where|grund
    ___ do you have for breakfast?|Toast and an apple.|What|Who,Where,When|sache
    ___ books are these?|They're Lily's.|Whose|Who,Who's,Where|besitz
    ___ are the tickets?|They're five pounds each.|How much|How many,How old,What|preis
    ___ people are there in your team?|Eleven.|How many|How much,Who,How old|zahl
    ___ is your cousin's name?|Charlotte.|What|How,Where,When|name
    ___ is the museum open?|From ten to five.|When|Where,Who,Whose|zeit
    ___ is your cat?|He's four.|How old|How many,How much,Who|alter
    ___ can I buy a map?|At the station.|Where|When,Who,What|ort
    ___ is your phone number?|It's 0791 442.|What|Who,Where,How|name
    ___ wants a biscuit?|Me!|Who|Whose,What,When|person
    ___ do you like Fridays?|Because we have PE.|Why|Where,Who,What|grund
    ___ do your parents get to work?|By train.|How|Why,When,Where|art
    ___ dog is this?|It's our neighbour's.|Whose|Who,Who's,Where|besitz
    ___ milk do we need?|Two bottles.|How much|How many,How old,Whose|menge
    ___ do you play tennis?|On Wednesdays.|When|Where,Who,Why|zeit
    ___ do you get up?|At a quarter to seven.|What time|Where,Who,How many|uhr
    ___ is under the bed?|A big spider!|What|Whose,Where,When|sache
    ___ does your uncle work?|At a hospital.|Where|When,Who,Why|ort
    ___ is the toilet, please?|Upstairs, on the left.|Where|When,What,Who|ort
    ___ legs has an insect got?|Six.|How many|How much,How old,Whose|zahl
    ___ do you spell your name?|M, A, X.|How|Who,Where,When|art
    ___ are you wearing sunglasses?|Because the sun is so bright.|Why|Who,Where,When|grund
    ___ shoes are these?|They're Grandpa's.|Whose|Who,Who's,Where|besitz
    ___ is the bag in the window?|It's fifteen pounds.|How much|How many,How old,Who|preis
    ___ teaches you English?|Ms Lee.|Who|Whose,Where,When|person
  `, ['frage', 'antwort', 'a', 'andere', 'art']);
})();
