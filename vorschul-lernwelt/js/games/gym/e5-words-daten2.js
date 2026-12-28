/* ==========================================================================
   Station „Words“ (E5.1, Klasse 5): Wortschatz, Teil 2: Schule und Hobbys, Tiere und Länder, Kalender. Aufbau der Zeilen: siehe Kopf von
   e5-words-daten.js (vorher laden).
   ========================================================================== */
(function () {
  'use strict';
  const D = window.LT.gym.e5words.daten;
  const T = D.neu;

  /* ======================= Schule ======================= */
  T('schule', 'schule', 1, [
    ['teacher', 'Lehrer', 'Our [teacher] has got a guitar in the classroom.', 'Unser Lehrer hat eine Gitarre im Klassenzimmer.', { de2: ['Lehrerin'], h: ['This person helps you to learn new things at school.', ['pupil', 'class', 'board']] }],
    ['classroom', 'Klassenzimmer', 'There are twenty-eight chairs in our [classroom].', 'In unserem Klassenzimmer stehen achtundzwanzig Stühle.', { h: ['Your lessons are in this room.', ['schoolbag', 'pencil case', 'board']], falsch: { 'class room': 'Das Wort wird zusammengeschrieben.' } }],
    ['pencil', 'Bleistift', 'Can I borrow your [pencil], please?', 'Kann ich bitte deinen Bleistift ausleihen?', { bild: 'pencil', g: 'stift' }],
    ['pen', 'Kugelschreiber', 'Has anyone got a blue [pen]?', 'Hat jemand einen blauen Kugelschreiber?', { auch: ['biro', 'ballpoint pen', 'ballpoint'], de2: ['Stift', 'Kuli'], bild: 'pen', g: 'stift', legen: 0 }],
    ['ruler', 'Lineal', 'My [ruler] is thirty centimetres long.', 'Mein Lineal ist dreißig Zentimeter lang.', { bild: 'ruler', h: ['You draw a straight line with it.', ['board', 'question', 'schoolbag']] }],
    ['scissors', 'Schere', 'These [scissors] are for left-handed people.', 'Diese Schere ist für Linkshänder.', { art: 'p', bild: 'scissors', m: 'Mit sc am Anfang, ss in der Mitte und immer in der Mehrzahl.', h: ['You cut paper with these.', ['ruler', 'pencil', 'glue']], falsch: { scissor: 'Dieses Wort steht im Englischen immer in der Mehrzahl.' } }],
    ['schoolbag', 'Schulranzen', 'My [schoolbag] is very heavy today.', 'Mein Schulranzen ist heute sehr schwer.', { auch: ['school bag', 'satchel', 'rucksack', 'backpack'], bild: 'schoolbag', de2: ['Schultasche'], h: ['You carry your books in it.', ['pencil case', 'classroom', 'board']] }],
    ['pencil case', 'Federmäppchen', 'My [pencil case] is full of sweets.', 'Mein Federmäppchen ist voller Süßigkeiten.', { de2: ['Mäppchen'], h: ['You keep your pens and pencils in it.', ['classroom', 'homework', 'break']] }],
    ['book', 'Buch', 'This [book] is about a dog that can fly.', 'Dieses Buch handelt von einem Hund, der fliegen kann.', { bild: 'book', g: 'buch' }],
    ['board', 'Tafel', 'Please write the answer on the [board].', 'Schreib die Antwort bitte an die Tafel.', { auch: ['blackboard', 'whiteboard', 'chalkboard'], h: ['The teacher writes on it for the whole class.', ['pencil case', 'scissors', 'schoolbag']] }],
    ['homework', 'Hausaufgaben', 'I can’t come, I’ve got too much [homework].', 'Ich kann nicht kommen, ich habe zu viele Hausaufgaben auf.', { art: 'u', m: '„homework“ hat keine Mehrzahl: My homework is easy.', de2: ['Hausaufgabe'], h: ['You do this for school in the afternoon.', ['break', 'classroom', 'pupil']], falsch: { homeworks: '„homework“ hat keine Mehrzahl, also nie mit s.', housework: '„housework“ ist die Hausarbeit, also putzen und waschen.' } }],
    ['lesson', 'Unterrichtsstunde', 'The first [lesson] starts at half past eight.', 'Die erste Unterrichtsstunde beginnt um halb neun.', { auch: ['class', 'period'], de2: ['Stunde'], g: 'klasse', falsch: { hour: '„hour“ ist eine Stunde auf der Uhr. Für den Unterricht gibt es ein anderes Wort.' } }],
    ['pupil', 'Schüler', 'Every [pupil] has got a laptop.', 'Jeder Schüler hat einen Laptop.', { auch: ['student'], de2: ['Schülerin'], h: ['This boy or girl goes to school.', ['teacher', 'lesson', 'board']], falsch: { scholar: '„scholar“ ist ein Gelehrter, kein Schulkind.' } }],
    ['break', 'Pause', 'It’s raining, so we can’t play outside at [break].', 'Es regnet, deshalb können wir in der Pause nicht draußen spielen.', { auch: ['break time', 'breaktime', 'playtime', 'recess'], m: 'Mit ea: break. „to break“ heißt „zerbrechen“.', h: ['There are no lessons at this time. You can play.', ['homework', 'answer', 'classroom']], falsch: { pause: '„pause“ ist im Englischen die Pausentaste oder ein kurzes Innehalten.', brake: '„brake“ ist die Bremse. Es klingt gleich.' } }],
    ['question', 'Frage', 'Can I ask you a [question]?', 'Darf ich dir eine Frage stellen?', { h: ['It ends with this: ?', ['answer', 'break', 'word']] }],
    ['answer', 'Antwort', 'I know the [answer]!', 'Ich weiß die Antwort!', { m: 'Das w in „answer“ hört man nicht.' }],
    ['word', 'Wort', 'How do you spell this [word]?', 'Wie buchstabiert man dieses Wort?', { falsch: { world: '„world“ ist die Welt. Hier ist ein l zu viel.' } }],
    ['glue', 'Klebstoff', 'The [glue] is still wet.', 'Der Klebstoff ist noch nass.', { art: 'u', de2: ['Kleber'], nur: ['glue stick'], bild: 'glue', h: ['You can stick two pieces of paper together with it.', ['scissors', 'ruler', 'pencil']] }],
  ]);
  T('schule', 'schule', 2, [
    ['Maths', 'Mathe', 'We’ve got [Maths] first thing on Monday.', 'Am Montag haben wir gleich als Erstes Mathe.', { art: 'e', auch: ['math', 'mathematics'], de2: ['Mathematik'], g: 'fach', m: 'Britisch mit s: Maths. Amerikanisch: math.', h: ['In this subject you work with numbers.', ['History', 'German', 'French']] }],
    ['History', 'Geschichte (Schulfach)', 'In [History] we’re learning about the Romans.', 'In Geschichte lernen wir gerade etwas über die Römer.', { art: 'e', g: 'fach', h: ['In this subject you learn about people who lived a long time ago.', ['Science', 'Maths', 'French']], falsch: { story: '„story“ ist eine Geschichte zum Lesen oder Erzählen, kein Schulfach.' } }],
    ['Geography', 'Erdkunde', 'We draw a lot of maps in [Geography].', 'In Erdkunde zeichnen wir viele Karten.', { art: 'e', de2: ['Geographie', 'Geografie'], g: 'fach', m: 'Am Ende ph und y: Geography.', h: ['In this subject you learn about countries, rivers and mountains.', ['Maths', 'French', 'History']] }],
    ['PE', 'Sportunterricht', 'Don’t forget your trainers for [PE].', 'Vergiss deine Turnschuhe für den Sportunterricht nicht.', { art: 'e', auch: ['physical education', 'P.E.', 'gym class', 'gym'], de2: ['Sport'], g: 'fach', legen: 0, m: '„PE“ ist die Abkürzung für „physical education“.', falsch: { sport: 'Das Schulfach heißt in Großbritannien anders. Gesucht ist die Abkürzung mit zwei Buchstaben.', sports: 'Das Schulfach heißt in Großbritannien anders. Gesucht ist die Abkürzung mit zwei Buchstaben.' } }],
    ['Science', 'Naturwissenschaften', 'We do exciting experiments in [Science].', 'In Naturwissenschaften machen wir spannende Versuche.', { art: 'e', g: 'fach', m: 'Mit sc am Anfang und ie in der Mitte: Science.', h: ['In this subject you do experiments and learn about plants and animals.', ['German', 'French', 'History']] }],
    ['German', 'Deutsch', 'We write a lot of stories in [German].', 'In Deutsch schreiben wir viele Geschichten.', { art: 'e', g: 'fach', falsch: { germany: '„Germany“ ist das Land Deutschland.', dutch: '„Dutch“ ist Niederländisch, auch wenn es wie „Deutsch“ klingt.' } }],
    ['French', 'Französisch', 'My brother has got a [French] test tomorrow.', 'Mein Bruder hat morgen einen Französischtest.', { art: 'e', g: 'fach', falsch: { france: '„France“ ist das Land Frankreich.' } }],
    ['subject', 'Schulfach', 'What’s your favourite [subject]?', 'Was ist dein Lieblingsfach?', { auch: ['school subject'], de2: ['Fach'], h: ['Maths, German or History, for example.', ['timetable', 'mistake', 'folder']] }],
    ['timetable', 'Stundenplan', 'Our [timetable] is on the wall next to the door.', 'Unser Stundenplan hängt an der Wand neben der Tür.', { auch: ['schedule', 'class schedule'], m: 'time (Zeit) + table (Tabelle), ein Wort.', h: ['It shows you when your lessons are.', ['mistake', 'dictionary', 'rubber']] }],
    ['rubber', 'Radiergummi', 'Can I use your [rubber], please?', 'Kann ich bitte deinen Radiergummi benutzen?', { auch: ['eraser'], bild: 'rubber', de2: ['Radierer'], m: 'Britisch „rubber“, amerikanisch „eraser“.' }],
    ['exercise book', 'Schulheft', 'Write the new words in your [exercise book].', 'Schreib die neuen Wörter in dein Schulheft.', { auch: ['notebook', 'school exercise book'], de2: ['Heft'], g: 'buch', m: 'exercise (Übung) + book: zwei Wörter.' }],
    ['folder', 'Ordner', 'Keep your worksheets in this [folder].', 'Bewahre deine Arbeitsblätter in diesem Ordner auf.', { auch: ['binder', 'ring binder', 'file'], bild: 'folder', de2: ['Mappe'] }],
    ['gym', 'Turnhalle', 'PE is in the [gym] today.', 'Der Sportunterricht ist heute in der Turnhalle.', { auch: ['sports hall', 'gymnasium', 'school gym'], legen: 0, de2: ['Sporthalle'], h: ['You do sport in this big room at school.', ['library', 'playground', 'timetable']] }],
    ['playground', 'Schulhof', 'We meet in the [playground] after lunch.', 'Wir treffen uns nach dem Mittagessen auf dem Schulhof.', { auch: ['schoolyard', 'school yard', 'school playground'], de2: ['Pausenhof', 'Spielplatz'], m: 'Auch der Spielplatz heißt „playground“.' }],
    ['library', 'Bücherei', 'It’s very quiet in the [library].', 'In der Bücherei ist es sehr leise.', { de2: ['Bibliothek'], h: ['You can borrow books here.', ['gym', 'playground', 'timetable']], m: 'Mit br in der Mitte: li-bra-ry.' }],
    ['language', 'Sprache', 'Italian is a beautiful [language].', 'Italienisch ist eine schöne Sprache.', { m: 'Mit gu und age: language.', h: ['English, German or Spanish, for example.', ['subject', 'folder', 'playground']] }],
    ['mistake', 'Fehler', 'There’s only one [mistake] in your test.', 'In deinem Test ist nur ein Fehler.', { auch: ['error'], h: ['It is something wrong in your homework.', ['library', 'folder', 'rubber']] }],
  ]);
  T('schule', 'schule', 3, [
    ['pencil sharpener', 'Spitzer', 'My [pencil sharpener] is broken.', 'Mein Spitzer ist kaputt.', { auch: ['sharpener'], bild: 'sharpener', de2: ['Bleistiftspitzer', 'Anspitzer'], m: 'sharp heißt „spitz, scharf“.' }],
    ['calculator', 'Taschenrechner', 'You can’t use a [calculator] in this test.', 'In diesem Test darfst du keinen Taschenrechner benutzen.', { bild: 'calculator', auch: ['pocket calculator'], h: ['You use this machine when the numbers are too big.', ['dictionary', 'paintbrush', 'worksheet']] }],
    ['headteacher', 'Schulleiter', 'The [headteacher] knows everyone’s name.', 'Der Schulleiter kennt alle Namen.', { auch: ['head teacher', 'headmaster', 'principal', 'head'], nur: ['headmistress'], de2: ['Schulleiterin', 'Direktor', 'Rektor'], h: ['This person is the boss of a school.', ['calculator', 'canteen', 'report']] }],
    ['canteen', 'Mensa', 'We have lunch in the [canteen].', 'Wir essen in der Mensa zu Mittag.', { auch: ['cafeteria', 'dining hall', 'lunchroom', 'school canteen'], de2: ['Kantine'], h: ['You can eat lunch here at school.', ['worksheet', 'report', 'dictionary']] }],
    ['dictionary', 'Wörterbuch', 'Look up the word in a [dictionary].', 'Schlag das Wort in einem Wörterbuch nach.', { g: 'buch', h: ['It is a book that tells you what words mean.', ['calculator', 'worksheet', 'canteen']], m: 'Mit tion in der Mitte: dic-tion-ary.' }],
    ['worksheet', 'Arbeitsblatt', 'This [worksheet] has got questions on both sides.', 'Dieses Arbeitsblatt hat auf beiden Seiten Fragen.', { m: 'work (Arbeit) + sheet (Blatt), ein Wort.' }],
    ['report', 'Zeugnis', 'We get our [report] at the end of July.', 'Wir bekommen unser Zeugnis Ende Juli.', { auch: ['school report', 'report card'], h: ['It has got all your marks in it.', ['canteen', 'calculator', 'school trip']] }],
    ['school trip', 'Schulausflug', 'Our [school trip] to the castle is on Friday.', 'Unser Schulausflug zur Burg ist am Freitag.', { auch: ['class trip', 'field trip', 'school outing', 'school excursion'], de2: ['Klassenfahrt', 'Ausflug'], h: ['The whole class goes to a museum or a zoo for a day.', ['headteacher', 'worksheet', 'dictionary']] }],
    ['primary school', 'Grundschule', 'My sister is still at [primary school].', 'Meine Schwester geht noch in die Grundschule.', { auch: ['elementary school', 'grade school'], art: 'uk', m: 'Britisch „primary school“, amerikanisch „elementary school“.' }],
    ['paintbrush', 'Pinsel', 'Wash your [paintbrush] after the lesson.', 'Wasch nach der Stunde deinen Pinsel aus.', { auch: ['brush', 'paint brush'], bild: 'paintbrush', h: ['You use it in Art to put colour on paper.', ['calculator', 'headteacher', 'dictionary']] }],
  ]);

  /* ======================= Hobbys ======================= */
  T('schule', 'hobby', 1, [
    ['swimming', 'Schwimmen', '[Swimming] is my favourite sport.', 'Schwimmen ist mein Lieblingssport.', { art: 'u', m: 'Mit zwei m: swim, swimming.', falsch: { swim: '„swim“ heißt „schwimmen“ als Verb. Gesucht ist der Sport, mit ing am Ende.' } }],
    ['football', 'Fußball', 'We play [football] in the park every day.', 'Wir spielen jeden Tag im Park Fußball.', { auch: ['soccer'], bild: 'football', h: ['You play this game with eleven players in a team.', ['chess', 'reading', 'cooking']] }],
    ['music', 'Musik', 'This [music] is too loud!', 'Diese Musik ist zu laut!', { art: 'u' }],
    ['guitar', 'Gitarre', 'She plays the [guitar] in a band.', 'Sie spielt in einer Band Gitarre.', { bild: 'guitar', g: 'saite', m: 'Mit gui und nur einem t: guitar.', h: ['It has got six strings. You play music on it.', ['piano', 'bike', 'football']] }],
    ['bike', 'Fahrrad', 'My [bike] has got a flat tyre.', 'Mein Fahrrad hat einen Platten.', { auch: ['bicycle', 'cycle', 'push bike'], bild: 'bike', h: ['It has got two wheels but no engine.', ['guitar', 'game', 'piano']] }],
    ['game', 'Spiel', 'It’s only a [game]!', 'Es ist doch nur ein Spiel!', {}],
    ['dancing', 'Tanzen', '[Dancing] makes me happy.', 'Tanzen macht mich glücklich.', { art: 'u', falsch: { dance: '„dance“ ist der Tanz oder das Verb „tanzen“. Gesucht ist das Hobby, mit ing am Ende.' } }],
    ['piano', 'Klavier', 'There’s an old [piano] in the school hall.', 'In der Aula steht ein altes Klavier.', { bild: 'piano', h: ['This instrument has got black and white keys.', ['guitar', 'music', 'game']] }],
    ['reading', 'Lesen', 'I like [reading] under my blanket.', 'Ich lese gern unter meiner Decke.', { art: 'u', satz: ['to read'], falsch: { read: '„read“ ist das Verb „lesen“. Gesucht ist das Hobby, mit ing am Ende.' } }],
    ['singing', 'Singen', '[Singing] in the car is fun.', 'Singen im Auto macht Spaß.', { art: 'u', falsch: { sing: '„sing“ ist das Verb „singen“. Gesucht ist das Hobby, mit ing am Ende.' } }],
    ['cooking', 'Kochen', '[Cooking] with Grandad is always an adventure.', 'Kochen mit Opa ist immer ein Abenteuer.', { art: 'u', falsch: { cook: '„cook“ ist das Verb „kochen“ oder der Koch. Gesucht ist das Hobby, mit ing am Ende.' } }],
  ]);
  T('schule', 'hobby', 2, [
    ['drums', 'Schlagzeug', 'My neighbour plays the [drums] at night.', 'Mein Nachbar spielt nachts Schlagzeug.', { art: 'p', nur: ['drum kit', 'drum set'], bild: 'drums', h: ['You hit this instrument with two sticks.', ['violin', 'kite', 'chess']], falsch: { drum: '„drum“ ist nur eine einzelne Trommel.' } }],
    ['chess', 'Schach', 'My grandpa always wins at [chess].', 'Mein Opa gewinnt beim Schach immer.', { art: 'u', bild: 'chess', h: ['Two people play this quiet game. There are kings and queens.', ['fishing', 'skiing', 'table tennis']] }],
    ['kite', 'Drachen', 'The wind is perfect for my new [kite].', 'Der Wind ist perfekt für meinen neuen Drachen.', { bild: 'kite', h: ['It flies in the wind. You hold it by a string.', ['tent', 'violin', 'chess']], falsch: { dragon: '„dragon“ ist der Drache, der Feuer speit. Am Himmel an der Schnur fliegt ein anderer.' } }],
    ['skiing', 'Skifahren', '[Skiing] is difficult for beginners.', 'Skifahren ist für Anfänger schwierig.', { art: 'u', m: 'ski + ing: mit zwei i.' }],
    ['riding', 'Reiten', 'My sister goes [riding] twice a week.', 'Meine Schwester geht zweimal pro Woche zum Reiten.', { art: 'u', auch: ['horse riding', 'horse-riding', 'horseback riding'] }],
    ['cycling', 'Radfahren', '[Cycling] is good for you.', 'Radfahren tut dir gut.', { art: 'u', auch: ['biking', 'bike riding', 'riding a bike'], m: 'cycle + ing: das e fällt weg.' }],
    ['climbing', 'Klettern', 'There’s a wall for [climbing] in the gym.', 'In der Turnhalle gibt es eine Wand zum Klettern.', { art: 'u', m: 'Das b in „climbing“ hört man nicht.' }],
    ['fishing', 'Angeln', '[Fishing] is boring. We never catch anything!', 'Angeln ist langweilig. Wir fangen nie etwas!', { art: 'u', auch: ['angling'] }],
    ['painting', 'Malen', 'I like [painting] with my fingers.', 'Ich male gern mit den Fingern.', { art: 'u', satz: ['to paint'], g: 'malen', de2: ['Gemälde'] }],
    ['drawing', 'Zeichnen', 'He is good at [drawing] horses.', 'Er ist gut im Zeichnen von Pferden.', { art: 'u', g: 'malen', de2: ['Zeichnung'] }],
    ['baking', 'Backen', 'After [baking], the whole kitchen is white.', 'Nach dem Backen ist die ganze Küche weiß.', { art: 'u' }],
    ['camping', 'Zelten', 'We go [camping] near a lake every summer.', 'Wir gehen jeden Sommer an einem See zelten.', { art: 'u', de2: ['Campen'] }],
    ['tent', 'Zelt', 'There’s a spider in our [tent]!', 'In unserem Zelt ist eine Spinne!', { bild: 'tent', h: ['You sleep in it when you go camping.', ['kite', 'drums', 'violin']] }],
    ['table tennis', 'Tischtennis', 'We play [table tennis] in the garage.', 'Wir spielen in der Garage Tischtennis.', { art: 'u', auch: ['ping-pong', 'ping pong'], bild: 'tabletennis' }],
    ['board game', 'Brettspiel', 'Let’s play a [board game]. It’s raining.', 'Lass uns ein Brettspiel spielen. Es regnet.', { m: 'Mit oa: board (Brett). „bored“ heißt „gelangweilt“.' }],
    ['violin', 'Geige', 'A [violin] has got four strings.', 'Eine Geige hat vier Saiten.', { auch: ['fiddle'], de2: ['Violine'], bild: 'violin', g: 'saite' }],
    ['swimming pool', 'Schwimmbad', 'The [swimming pool] is closed on Mondays.', 'Das Schwimmbad ist montags geschlossen.', { auch: ['pool', 'swimming baths'], m: 'Mit zwei m und zwei Wörtern: swimming pool.' }],
  ]);
  T('schule', 'hobby', 3, [
    ['ice skating', 'Eislaufen', 'We go [ice skating] on the lake in January.', 'Im Januar gehen wir auf dem See eislaufen.', { art: 'u', auch: ['skating'], de2: ['Schlittschuhlaufen'] }],
    ['hiking', 'Wandern', '[Hiking] in the mountains makes me hungry.', 'Wandern in den Bergen macht mich hungrig.', { art: 'u', auch: ['walking', 'hill walking', 'trekking'], falsch: { wandering: '„wandering“ heißt „ziellos herumlaufen“.' } }],
    ['sailing', 'Segeln', 'You can’t go [sailing] without wind.', 'Ohne Wind kann man nicht segeln gehen.', { art: 'u' }],
    ['stamps', 'Briefmarken', 'My uncle collects [stamps] from all over the world.', 'Mein Onkel sammelt Briefmarken aus der ganzen Welt.', { art: 'p', nur: ['stamp'], auch: ['postage stamps'], h: ['You put one on a letter before you post it.', ['choirs', 'trumpets', 'jigsaws']] }],
    ['magic tricks', 'Zaubertricks', 'Leo practises [magic tricks] in front of the mirror.', 'Leo übt vor dem Spiegel Zaubertricks.', { art: 'p', auch: ['conjuring tricks'], nur: ['magic trick'] }],
    ['drama club', 'Theatergruppe', 'She’s a tree in the new play of our [drama club].', 'Sie ist ein Baum im neuen Stück unserer Theatergruppe.', { auch: ['drama group', 'theatre group', 'theater group', 'theatre club', 'theater club', 'acting group'], de2: ['Theater-AG'] }],
    ['trumpet', 'Trompete', 'He plays the [trumpet] in the garden every evening.', 'Er spielt jeden Abend im Garten Trompete.', { bild: 'trumpet', g: 'blas', h: ['It is a loud golden instrument.', ['recorder', 'jigsaw', 'choir']] }],
    ['recorder', 'Blockflöte', 'I can play three songs on the [recorder].', 'Ich kann drei Lieder auf der Blockflöte spielen.', { bild: 'recorder', g: 'blas', falsch: { flute: '„flute“ ist die Querflöte. Die Blockflöte heißt anders.' } }],
    ['jigsaw', 'Puzzle', 'This [jigsaw] has got a thousand pieces.', 'Dieses Puzzle hat tausend Teile.', { auch: ['jigsaw puzzle', 'puzzle'], h: ['It is a picture in many small pieces.', ['trumpet', 'choir', 'gymnastics']] }],
    ['gymnastics', 'Turnen', 'My best friend does [gymnastics] on Fridays.', 'Meine beste Freundin geht freitags zum Turnen.', { art: 'u', m: 'Mit y und s am Ende: gymnastics.' }],
    ['choir', 'Chor', 'Our [choir] has got sixty singers.', 'Unser Chor hat sechzig Sängerinnen und Sänger.', { auch: ['chorus'], m: 'Man schreibt choir, spricht es aber mit „kw“ am Anfang.', h: ['It is a group of people who sing together.', ['jigsaw', 'recorder', 'competition']] }],
    ['competition', 'Wettbewerb', 'Who is the winner of the [competition]?', 'Wer hat den Wettbewerb gewonnen?', { auch: ['contest'], m: 'Mit e in der Mitte: com-pe-ti-tion.', falsch: { concurrence: '„Konkurrenz“ heißt im Englischen nicht so. Denke an ein Wort, das mit com beginnt.' } }],
    ['helmet', 'Helm', 'Always wear a [helmet] when you ride your bike.', 'Trag beim Radfahren immer einen Helm.', { bild: 'helmet', auch: ['bike helmet'], de2: ['Fahrradhelm'], h: ['It keeps your head safe when you ride a bike.', ['recorder', 'jigsaw', 'competition']] }],
  ]);

  /* ======================= Tiere ======================= */
  T('welt', 'tiere', 1, [
    ['dog', 'Hund', 'Our [dog] is afraid of cats.', 'Unser Hund hat Angst vor Katzen.', { legen: 0, falsch: { hound: '„hound“ ist nur ein Jagdhund. Für alle Hunde gibt es ein kurzes Wort.' } }],
    ['horse', 'Pferd', 'The [horse] is eating my apple!', 'Das Pferd frisst meinen Apfel!', { h: ['You can ride this animal.', ['duck', 'mouse', 'frog']], falsch: { house: '„house“ ist das Haus. Das Pferd hat ein r.' } }],
    ['cow', 'Kuh', 'There’s a [cow] in the middle of the road.', 'Mitten auf der Straße steht eine Kuh.', { legen: 0, h: ['This animal gives us milk. It lives on a farm.', ['frog', 'mouse', 'snake']] }],
    ['sheep', 'Schaf', 'The [sheep] looks like a cloud with legs.', 'Das Schaf sieht aus wie eine Wolke mit Beinen.', { m: 'Einzahl und Mehrzahl sind gleich: one sheep, two sheep.', h: ['We get wool from this animal.', ['snake', 'frog', 'mouse']], falsch: { ship: '„ship“ ist das Schiff. Das Schaf hat ein doppeltes e.' } }],
    ['duck', 'Ente', 'A [duck] is crossing the street with her babies.', 'Eine Ente geht mit ihren Küken über die Straße.', { g: 'vogel' }],
    ['rabbit', 'Kaninchen', 'My [rabbit] can jump over a chair.', 'Mein Kaninchen kann über einen Stuhl springen.', { bild: 'rabbit', auch: ['bunny'], h: ['It has got long ears and loves carrots.', ['snake', 'duck', 'cow']] }],
    ['mouse', 'Maus', 'There’s a [mouse] in our kitchen.', 'In unserer Küche ist eine Maus.', { m: 'Mehrzahl: mice.' }],
    ['bird', 'Vogel', 'A little [bird] is singing in the tree.', 'Im Baum singt ein kleiner Vogel.', { g: 'vogel', h: ['It has got two wings and it can sing.', ['horse', 'sheep', 'frog']] }],
    ['frog', 'Frosch', 'This [frog] is smaller than my thumb.', 'Dieser Frosch ist kleiner als mein Daumen.', { h: ['It is green and lives near water. It can jump very well.', ['cow', 'bird', 'horse']] }],
    ['monkey', 'Affe', 'The [monkey] has got my banana!', 'Der Affe hat meine Banane!', { m: 'Mit ey am Ende. Mehrzahl: monkeys.' }],
    ['snake', 'Schlange', 'A [snake] smells with its tongue.', 'Eine Schlange riecht mit der Zunge.', { bild: 'snake', h: ['This animal is long and has got no legs.', ['monkey', 'duck', 'rabbit']] }],
    ['bee', 'Biene', 'A [bee] can carry a lot of pollen.', 'Eine Biene kann viel Pollen tragen.', { bild: 'bee', legen: 0, g: 'insekt', h: ['This insect makes honey.', ['duck', 'snake', 'horse']] }],
    ['bear', 'Bär', 'The [bear] sleeps all winter.', 'Der Bär schläft den ganzen Winter.', { falsch: { beer: '„beer“ ist das Bier. Der Bär schreibt sich mit ea.' } }],
    ['pet', 'Haustier', 'My [pet] has got eight legs. It’s a spider.', 'Mein Haustier hat acht Beine. Es ist eine Spinne.', { legen: 0 }],
    ['fish', 'Fisch', 'My [fish] is called Bubbles.', 'Mein Fisch heißt Bubbles.', { bild: 'fish' }],
  ]);
  T('welt', 'tiere', 2, [
    ['guinea pig', 'Meerschweinchen', 'My [guinea pig] loves cucumber.', 'Mein Meerschweinchen liebt Gurke.', { m: 'Zwei Wörter; das u hört man nicht: guinea pig.', h: ['It is a small pet. The second part of its name is a farm animal.', ['tortoise', 'parrot', 'goat']], falsch: { hamster: '„hamster“ ist der Hamster.' } }],
    ['budgie', 'Wellensittich', 'Our [budgie] can say “good morning”.', 'Unser Wellensittich kann „guten Morgen“ sagen.', { auch: ['budgerigar', 'parakeet'], g: 'vogel' }],
    ['tortoise', 'Schildkröte', 'My [tortoise] is older than my grandpa.', 'Meine Schildkröte ist älter als mein Opa.', { auch: ['turtle'], bild: 'tortoise', m: '„tortoise“ lebt an Land, „turtle“ im Wasser.', h: ['This slow animal carries its house on its back and has got four legs.', ['hedgehog', 'squirrel', 'seal']] }],
    ['parrot', 'Papagei', 'The [parrot] can say my name.', 'Der Papagei kann meinen Namen sagen.', { g: 'vogel', bild: 'parrot' }],
    ['goat', 'Ziege', 'The [goat] is eating Dad’s hat.', 'Die Ziege frisst Papas Hut.', { h: ['This farm animal has got horns and a beard.', ['pigeon', 'seal', 'tortoise']] }],
    ['hedgehog', 'Igel', 'There’s a [hedgehog] under the leaves.', 'Unter den Blättern sitzt ein Igel.', { bild: 'hedgehog', m: 'hedge (Hecke) + hog (Schwein): ein Heckenschwein.', h: ['It is small and brown and has got spikes on its back.', ['whale', 'goat', 'owl']], falsch: { eagle: '„eagle“ klingt wie „Igel“, ist aber der Adler.' } }],
    ['squirrel', 'Eichhörnchen', 'The [squirrel] can’t find its nuts.', 'Das Eichhörnchen findet seine Nüsse nicht.', { m: 'Mit qu, i und zwei r: squirrel.', h: ['It lives in trees, collects nuts and has got a big red or grey tail.', ['shark', 'tortoise', 'donkey']] }],
    ['owl', 'Eule', 'The [owl] sleeps in the day and flies at night.', 'Die Eule schläft am Tag und fliegt in der Nacht.', { bild: 'owl', legen: 0, g: 'vogel' }],
    ['bat', 'Fledermaus', 'A [bat] sleeps upside down.', 'Eine Fledermaus schläft kopfüber.', { bild: 'bat', legen: 0, h: ['It can fly, but it is not a bird. It comes out at night.', ['owl', 'pigeon', 'squirrel']], falsch: { bad: '„bad“ heißt „schlecht“. Am Ende steht ein t.' } }],
    ['butterfly', 'Schmetterling', 'There’s a yellow [butterfly] on your nose.', 'Auf deiner Nase sitzt ein gelber Schmetterling.', { bild: 'butterfly', g: 'insekt', m: 'butter + fly, ein Wort.' }],
    ['snail', 'Schnecke', 'A [snail] is eating our lettuce.', 'Eine Schnecke frisst unseren Kopfsalat.', { bild: 'snail', h: ['This very slow animal has got a house on its back and no legs.', ['butterfly', 'whale', 'squirrel']] }],
    ['whale', 'Wal', 'A blue [whale] is longer than two buses.', 'Ein Blauwal ist länger als zwei Busse.', { bild: 'whale', m: 'Mit wh am Anfang und e am Ende: whale.', h: ['It is the biggest animal in the sea.', ['shark', 'seal', 'donkey']] }],
    ['shark', 'Hai', 'This [shark] has got three hundred teeth.', 'Dieser Hai hat dreihundert Zähne.', { bild: 'shark' }],
    ['seal', 'Robbe', 'The [seal] is lying on the beach.', 'Die Robbe liegt am Strand.', { de2: ['Seehund'], m: 'Mit ea: seal.' }],
    ['donkey', 'Esel', 'The [donkey] doesn’t want to walk any more.', 'Der Esel will nicht mehr weitergehen.', { h: ['It looks like a small horse with very long ears.', ['whale', 'pigeon', 'hedgehog']] }],
    ['goose', 'Gans', 'Be careful, that [goose] bites!', 'Vorsicht, die Gans beißt!', { g: 'vogel', m: 'Mehrzahl: geese.' }],
    ['hen', 'Henne', 'Our [hen] lays one egg every day.', 'Unsere Henne legt jeden Tag ein Ei.', { auch: ['chicken'], de2: ['Huhn'], legen: 0, g: 'vogel' }],
    ['pigeon', 'Taube', 'A [pigeon] is sitting on the queen’s head.', 'Auf dem Kopf der Königin sitzt eine Taube.', { auch: ['dove'], g: 'vogel', m: 'Mit g und eon am Ende: pigeon.' }],
    ['fly', 'Fliege', 'Waiter, there’s a [fly] in my soup!', 'Herr Ober, da ist eine Fliege in meiner Suppe!', { legen: 0, g: 'insekt' }],
    ['tail', 'Schwanz', 'The cat has got a long [tail].', 'Die Katze hat einen langen Schwanz.', { m: 'Mit ai. „tale“ ist ein Märchen.', h: ['A happy dog moves this.', ['wing', 'paw', 'feather']], falsch: { tale: '„tale“ ist ein Märchen. Es klingt gleich.' } }],
    ['puppy', 'Welpe', 'The [puppy] is only six weeks old.', 'Der Welpe ist erst sechs Wochen alt.', { auch: ['pup'], h: ['It is a very young dog.', ['kitten', 'lamb', 'calf']] }],
  ]);
  T('welt', 'tiere', 3, [
    ['kitten', 'Kätzchen', 'The [kitten] is asleep in my shoe.', 'Das Kätzchen schläft in meinem Schuh.', { h: ['It is a very young cat.', ['puppy', 'lamb', 'ladybird']] }],
    ['ladybird', 'Marienkäfer', 'This [ladybird] has got seven black spots.', 'Dieser Marienkäfer hat sieben schwarze Punkte.', { auch: ['ladybug'], bild: 'ladybird', g: 'insekt', m: 'Britisch „ladybird“, amerikanisch „ladybug“.', h: ['This small red insect has got black spots.', ['jellyfish', 'lizard', 'ostrich']] }],
    ['jellyfish', 'Qualle', 'Don’t touch the [jellyfish]!', 'Fass die Qualle nicht an!', { bild: 'jellyfish', m: 'jelly (Wackelpudding) + fish.', h: ['It lives in the sea. It is soft and has got no bones.', ['lizard', 'mole', 'ladybird']] }],
    ['crab', 'Krebs', 'The [crab] walks sideways.', 'Der Krebs läuft seitwärts.', { bild: 'crab', de2: ['Krabbe'] }],
    ['lizard', 'Eidechse', 'A [lizard] can lose its tail.', 'Eine Eidechse kann ihren Schwanz verlieren.', { }],
    ['mole', 'Maulwurf', 'There’s a [mole] under our football pitch.', 'Unter unserem Fußballplatz lebt ein Maulwurf.', { h: ['It lives under the ground and can’t see well.', ['ostrich', 'jellyfish', 'eagle']] }],
    ['deer', 'Reh', 'A [deer] is standing between the trees.', 'Zwischen den Bäumen steht ein Reh.', { de2: ['Hirsch'], m: 'Einzahl und Mehrzahl sind gleich: one deer, two deer.', falsch: { dear: '„dear“ heißt „lieb“ (Dear Emma). Das Tier hat zwei e.' } }],
    ['ostrich', 'Strauß', 'An [ostrich] can’t fly, but it can run very fast.', 'Ein Strauß kann nicht fliegen, aber sehr schnell rennen.', { g: 'vogel', h: ['It is the biggest bird in the world.', ['eagle', 'mole', 'jellyfish']] }],
    ['eagle', 'Adler', 'The [eagle] is flying over the valley.', 'Der Adler fliegt über das Tal.', { g: 'vogel', m: '„eagle“ klingt wie „Igel“, ist aber der Adler.' }],
    ['caterpillar', 'Raupe', 'This [caterpillar] is going to be a butterfly.', 'Aus dieser Raupe wird ein Schmetterling.', { m: 'cater + pillar, mit zwei l.' }],
    ['paw', 'Pfote', 'The dog gives me his [paw].', 'Der Hund gibt mir die Pfote.', { h: ['It is the foot of a cat or a dog.', ['feather', 'cage', 'wing']], legen: 0 }],
    ['feather', 'Feder', 'I found a blue [feather] in the garden.', 'Ich habe im Garten eine blaue Feder gefunden.', { bild: 'feather', m: 'Mit ea wie in „weather“.', h: ['Every bird has got a lot of these.', ['paws', 'cages', 'moles']] }],
    ['wing', 'Flügel', 'The bird has got a broken [wing].', 'Der Vogel hat einen gebrochenen Flügel.', { h: ['Every bird has got two. It needs them to fly.', ['paws', 'tails', 'cages']] }],
    ['cage', 'Käfig', 'The hamster isn’t in its [cage]!', 'Der Hamster ist nicht in seinem Käfig!', { h: ['A hamster lives in it.', ['paw', 'feather', 'mole']] }],
  ]);

  /* ======================= Länder und Landkarte ======================= */
  T('welt', 'laender', 1, [
    ['Germany', 'Deutschland', 'We live in [Germany].', 'Wir wohnen in Deutschland.', { art: 'e', bild: 'f_de', g: 'land', falsch: { german: '„German“ ist „deutsch“ oder „der Deutsche“. Das Land endet auf y.' } }],
    ['England', 'England', 'London is the capital of [England].', 'London ist die Hauptstadt von England.', { art: 'e', bild: 'f_en', g: 'land' }],
    ['France', 'Frankreich', 'The Eiffel Tower is in [France].', 'Der Eiffelturm steht in Frankreich.', { art: 'e', bild: 'f_fr', g: 'land', falsch: { french: '„French“ ist die Sprache. Das Land heißt anders.' } }],
    ['Italy', 'Italien', 'We’re flying to [Italy] on Friday.', 'Am Freitag fliegen wir nach Italien.', { art: 'e', bild: 'f_it', g: 'land', falsch: { italian: '„Italian“ ist die Sprache. Das Land endet auf y.' } }],
    ['Spain', 'Spanien', 'It’s often very hot in [Spain].', 'In Spanien ist es oft sehr heiß.', { art: 'e', bild: 'f_es', g: 'land', falsch: { spanish: '„Spanish“ ist die Sprache. Das Land hat ein ai.' } }],
    ['Austria', 'Österreich', 'Vienna is the capital of [Austria].', 'Wien ist die Hauptstadt von Österreich.', { art: 'e', bild: 'f_at', g: 'land', falsch: { australia: '„Australia“ ist Australien, dort leben die Kängurus.' } }],
    ['island', 'Insel', 'There are no cars on this [island].', 'Auf dieser Insel gibt es keine Autos.', { m: 'Das s in „island“ hört man nicht.', h: ['There is water all around it.', ['city', 'country', 'flag']], falsch: { iceland: '„Iceland“ ist das Land mit den Vulkanen im Norden. Das gesuchte Wort hat ein s statt des c und danach kein e.' } }],
    ['country', 'Land', 'Which [country] would you like to visit?', 'Welches Land möchtest du gern besuchen?', { m: 'Mit ou: country. Mehrzahl: countries.', h: ['Italy, Spain or Poland, for example.', ['island', 'city', 'flag']] }],
    ['flag', 'Flagge', 'The [flag] is red and white.', 'Die Flagge ist rot und weiß.', { de2: ['Fahne'] }],
    ['city', 'Stadt', 'London is the biggest [city] in Britain.', 'London ist die größte Stadt Großbritanniens.', { nur: ['town'], de2: ['Großstadt'], m: 'Mit c am Anfang, gesprochen wie s. Mehrzahl: cities.' }],
  ]);
  T('welt', 'laender', 2, [
    ['Scotland', 'Schottland', 'In [Scotland] some men wear skirts called kilts.', 'In Schottland tragen manche Männer Röcke, die Kilts heißen.', { art: 'e', bild: 'f_sc', g: 'land', m: 'Vorne sc, dann nur ein t: Scotland.' }],
    ['Ireland', 'Irland', 'It rains a lot in [Ireland].', 'In Irland regnet es viel.', { art: 'e', bild: 'f_ie', g: 'land', falsch: { iceland: '„Iceland“ ist Island. Irland schreibt man mit r.', island: '„island“ ist eine Insel. Irland schreibt man mit re.' } }],
    ['Switzerland', 'Schweiz', 'The mountains in [Switzerland] are very high.', 'Die Berge in der Schweiz sind sehr hoch.', { art: 'e', bild: 'f_ch', g: 'land', m: 'Swit-zer-land: erst tz, dann er.', h: ['This country has got high mountains and is famous for chocolate and cheese.', ['Denmark', 'Ireland', 'Poland']], falsch: { sweden: '„Sweden“ ist Schweden.' } }],
    ['Poland', 'Polen', 'My friend Ola comes from [Poland].', 'Meine Freundin Ola kommt aus Polen.', { art: 'e', bild: 'f_pl', g: 'land', falsch: { polish: '„Polish“ ist die Sprache.' } }],
    ['Greece', 'Griechenland', 'There are lots of islands in [Greece].', 'In Griechenland gibt es viele Inseln.', { art: 'e', bild: 'f_gr', g: 'land', m: 'Mit doppeltem e und ce am Ende: Greece.', falsch: { greek: '„Greek“ ist die Sprache. Das Land endet auf ce.' } }],
    ['Turkey', 'Türkei', 'My grandparents live in [Turkey].', 'Meine Großeltern wohnen in der Türkei.', { art: 'e', auch: ['Türkiye', 'Turkiye'], bild: 'f_tr', g: 'land', falsch: { turkish: '„Turkish“ ist die Sprache.' } }],
    ['Belgium', 'Belgien', '[Belgium] is famous for its chocolate.', 'Belgien ist für seine Schokolade berühmt.', { art: 'e', bild: 'f_be', g: 'land' }],
    ['Denmark', 'Dänemark', 'My favourite toy bricks come from [Denmark].', 'Meine Lieblingsbausteine kommen aus Dänemark.', { art: 'e', bild: 'f_dk', g: 'land', falsch: { danish: '„Danish“ ist die Sprache.' } }],
    ['Sweden', 'Schweden', 'In [Sweden] the summer nights are very short.', 'In Schweden sind die Sommernächte sehr kurz.', { art: 'e', bild: 'f_se', g: 'land', falsch: { swedish: '„Swedish“ ist die Sprache.' } }],
    ['Norway', 'Norwegen', 'You can see whales in [Norway].', 'In Norwegen kann man Wale sehen.', { art: 'e', bild: 'f_no', g: 'land' }],
    ['Hungary', 'Ungarn', 'Budapest is the capital of [Hungary].', 'Budapest ist die Hauptstadt von Ungarn.', { art: 'e', bild: 'f_hu', g: 'land', falsch: { hungry: '„hungry“ heißt „hungrig“. Im Namen des Landes steckt noch ein a.' } }],
    ['capital', 'Hauptstadt', 'Paris is the [capital] of France.', 'Paris ist die Hauptstadt von Frankreich.', { auch: ['capital city'], h: ['Berlin, Paris or London, for example.', ['mountain', 'border', 'coast']] }],
    ['Spanish', 'Spanisch', 'In Mexico people speak [Spanish].', 'In Mexiko spricht man Spanisch.', { art: 'e', falsch: { spain: '„Spain“ ist das Land. Die Sprache endet auf ish.' } }],
    ['Italian', 'Italienisch', 'My grandma sings in [Italian].', 'Meine Oma singt auf Italienisch.', { art: 'e', falsch: { italy: '„Italy“ ist das Land. Die Sprache endet auf ian.' } }],
    ['map', 'Landkarte', 'I can’t find our village on the [map].', 'Ich finde unser Dorf auf der Landkarte nicht.', { legen: 0, de2: ['Karte', 'Stadtplan'], h: ['It shows you countries, cities and rivers.', ['border', 'capital', 'coast']], falsch: { card: '„card“ ist eine Spielkarte oder Postkarte. Zum Wegfinden braucht man ein anderes Wort.' } }],
    ['mountain', 'Berg', 'There’s snow on top of the [mountain].', 'Oben auf dem Berg liegt Schnee.', { m: 'Mit ou und ai: mountain.', h: ['It is very high. You can climb it.', ['coast', 'capital', 'map']] }],
    ['coast', 'Küste', 'We’re cycling along the [coast].', 'Wir radeln an der Küste entlang.', { m: 'Mit oa wie in „boat“.' }],
  ]);
  T('welt', 'laender', 3, [
    ['the Netherlands', 'Niederlande', 'People ride their bikes everywhere in [the Netherlands].', 'In den Niederlanden fahren die Leute überall mit dem Rad.', { art: 'e', auch: ['Holland'], nur: ['Netherlands'], bild: 'f_nl', g: 'land', m: 'Immer mit „the“ und mit s: the Netherlands.' }],
    ['the United States', 'Vereinigte Staaten', 'My pen friend lives in [the United States].', 'Mein Brieffreund lebt in den Vereinigten Staaten.', { art: 'e', auch: ['the USA', 'the US', 'the United States of America', 'America', 'the States'], nur: ['United States', 'USA', 'US', 'United States of America'], g: 'land', de2: ['USA'], m: 'Mit „the“, weil es mehrere Staaten sind.' }],
    ['the Czech Republic', 'Tschechien', '[The Czech Republic] is next to Bavaria.', 'Tschechien liegt neben Bayern.', { art: 'e', auch: ['Czechia'], nur: ['Czech Republic'], bild: 'f_cz', g: 'land', m: 'Czech beginnt mit Cz und endet auf ch.' }],
    ['Croatia', 'Kroatien', 'The sea in [Croatia] is warm and very clear.', 'Das Meer in Kroatien ist warm und sehr klar.', { art: 'e', g: 'land', m: 'Mit C und tia am Ende.' }],
    ['Bavaria', 'Bayern', 'Munich is in [Bavaria].', 'München liegt in Bayern.', { art: 'e', h: ['Munich and Nuremberg are in this part of Germany.', ['Croatia', 'Scotland', 'Europe']] }],
    ['Munich', 'München', 'The Olympic Park is in [Munich].', 'Der Olympiapark ist in München.', { art: 'e', m: 'Mit ich am Ende, gesprochen „ik“.' }],
    ['Europe', 'Europa', 'There are more than forty countries in [Europe].', 'In Europa gibt es mehr als vierzig Länder.', { art: 'e', m: 'Wie auf Deutsch mit Eu, aber mit e am Ende.' }],
    ['border', 'Grenze', 'There’s a bridge at the [border] between the two countries.', 'An der Grenze zwischen den beiden Ländern ist eine Brücke.', { auch: ['frontier'], h: ['One country ends here and the next one starts.', ['valley', 'passport', 'traveller']] }],
    ['valley', 'Tal', 'Our village is in a deep [valley].', 'Unser Dorf liegt in einem tiefen Tal.', { h: ['It is the low land between two mountains.', ['border', 'passport', 'desert']], m: 'Mit zwei l und ey. Mehrzahl: valleys.' }],
    ['passport', 'Reisepass', 'You need a [passport] for the United States.', 'Für die Vereinigten Staaten braucht man einen Reisepass.', { de2: ['Pass'], h: ['It has got your photo in it. You need it at the airport.', ['valley', 'border', 'desert']] }],
    ['desert', 'Wüste', 'A camel can live in the [desert].', 'Ein Kamel kann in der Wüste leben.', { m: 'Nur ein s: desert. „dessert“ ist der Nachtisch.', h: ['It is a very dry place with a lot of sand.', ['valley', 'passport', 'border']], falsch: { dessert: '„dessert“ ist der Nachtisch. Die Wüste hat nur ein s.' } }],
    ['Greek', 'Griechisch', 'We’re learning our first words in [Greek].', 'Wir lernen unsere ersten Wörter auf Griechisch.', { art: 'e', falsch: { greece: '„Greece“ ist das Land. Die Sprache endet auf k.' } }],
    ['Turkish', 'Türkisch', 'Can you say “hello” in [Turkish]?', 'Kannst du „hallo“ auf Türkisch sagen?', { art: 'e', falsch: { turkey: '„Turkey“ ist das Land. Die Sprache endet auf ish.' } }],
  ]);

  /* ======================= Kalender und Tageszeiten (Fertigkeit „Uhrzeit und Kalender“) ======================= */
  const TAGE = [['Monday', 'Montag', 'I’ve got football training on [Monday].', 'Am Montag habe ich Fußballtraining.'], ['Tuesday', 'Dienstag', 'The museum is closed this [Tuesday].', 'Diesen Dienstag ist das Museum geschlossen.'],
    ['Wednesday', 'Mittwoch', 'We’re visiting the library on [Wednesday].', 'Am Mittwoch besuchen wir die Bücherei.'], ['Thursday', 'Donnerstag', 'We’ve got a Maths test on [Thursday].', 'Am Donnerstag schreiben wir einen Mathetest.'],
    ['Friday', 'Freitag', 'We’re having fish on [Friday].', 'Am Freitag gibt es bei uns Fisch.'], ['Saturday', 'Samstag', 'I can sleep late on [Saturday].', 'Am Samstag kann ich lange schlafen.'], ['Sunday', 'Sonntag', 'We’re going to the zoo on [Sunday].', 'Am Sonntag gehen wir in den Zoo.']];
  const TM = { Tuesday: 'Mit ue: Tuesday.', Wednesday: 'Man hört das erste d nicht: Wed-nes-day.', Thursday: 'Mit Th und ur: Thursday.', Saturday: 'Mit ur: Saturday.' };
  D.tage = TAGE.map((z) => z[0]);
  T('zeit', 'tage', 1, TAGE.map((z) => [z[0], z[1], z[2], z[3], Object.assign({ art: 'e', gross: true }, TM[z[0]] ? { m: TM[z[0]] } : {}, z[0] === 'Tuesday' ? { falsch: { thursday: '„Thursday“ ist der Donnerstag.' } } : z[0] === 'Thursday' ? { falsch: { tuesday: '„Tuesday“ ist der Dienstag.' } } : z[0] === 'Saturday' ? { de2: ['Sonnabend'], falsch: { sunday: '„Sunday“ ist der Sonntag.' } } : {})]));
  const MONATE = [['January', 'Januar', 'It’s often very cold in [January].', 'Im Januar ist es oft sehr kalt.'], ['February', 'Februar', '[February] is the shortest month.', 'Der Februar ist der kürzeste Monat.'],
    ['March', 'März', 'The first flowers come out in [March].', 'Im März kommen die ersten Blumen heraus.'], ['April', 'April', 'The weather is crazy in [April].', 'Im April ist das Wetter verrückt.'], ['May', 'Mai', 'In Germany, Mother’s Day is in [May].', 'In Deutschland ist der Muttertag im Mai.'],
    ['June', 'Juni', 'The days are very long in [June].', 'Im Juni sind die Tage sehr lang.'], ['July', 'Juli', 'We get our school report in [July].', 'Im Juli bekommen wir unser Zeugnis.'], ['August', 'August', 'In [August] we go camping in Italy.', 'Im August zelten wir in Italien.'],
    ['September', 'September', 'School starts again in [September].', 'Im September fängt die Schule wieder an.'], ['October', 'Oktober', 'The leaves are red and yellow in [October].', 'Im Oktober sind die Blätter rot und gelb.'],
    ['November', 'November', 'It gets dark early in [November].', 'Im November wird es früh dunkel.'], ['December', 'Dezember', 'We bake biscuits in [December].', 'Im Dezember backen wir Kekse.']];
  const MM = { January: 'Mit uary am Ende: January.', February: 'Das erste r hört man kaum: Feb-ru-ary.', March: 'Mit ch am Ende, ohne ä.', May: 'Mit y, nicht mit i.', June: 'Mit e am Ende: June.', July: 'Mit y am Ende: July.', October: 'Mit c, nicht mit k.', December: 'Mit c, nicht mit z.' };
  D.monate = MONATE.map((z) => z[0]);
  T('zeit', 'monate', 1, MONATE.map((z) => [z[0], z[1], z[2], z[3], Object.assign({ art: 'e', gross: true }, MM[z[0]] ? { m: MM[z[0]] } : {}, z[0] === 'June' ? { falsch: { july: '„July“ ist der Juli.' } } : z[0] === 'July' ? { falsch: { june: '„June“ ist der Juni.' } } : {})]));
  T('zeit', 'zeitwort', 2, [
    ['spring', 'Frühling', 'The birds come back in [spring].', 'Im Frühling kommen die Vögel zurück.', { art: 'uk', auch: ['springtime'], de2: ['Frühjahr'], h: ['In this season the first flowers come out.', ['autumn', 'winter', 'summer']] }],
    ['summer', 'Sommer', 'In [summer] we swim in the lake.', 'Im Sommer schwimmen wir im See.', { art: 'uk', h: ['It is the hottest season.', ['winter', 'autumn', 'spring']] }],
    ['autumn', 'Herbst', 'The trees are beautiful in [autumn].', 'Im Herbst sind die Bäume wunderschön.', { art: 'uk', auch: ['fall'], m: 'Das n am Ende hört man nicht: autumn.', h: ['In this season the leaves fall from the trees.', ['spring', 'summer', 'winter']] }],
    ['week', 'Woche', 'There are seven days in a [week].', 'Eine Woche hat sieben Tage.', { falsch: { weak: '„weak“ heißt „schwach“. Es klingt gleich.' } }],
    ['month', 'Monat', 'February is the shortest [month].', 'Der Februar ist der kürzeste Monat.', { h: ['May or June, for example.', ['week', 'minute', 'season']], falsch: { moth: '„moth“ ist eine Motte. Es fehlt ein n.' } }],
    ['year', 'Jahr', 'There are twelve months in a [year].', 'Ein Jahr hat zwölf Monate.', {}],
    ['season', 'Jahreszeit', 'Winter is my favourite [season].', 'Der Winter ist meine liebste Jahreszeit.', { h: ['Spring, summer, autumn or winter.', ['month', 'weekend', 'birthday']] }],
    ['weekend', 'Wochenende', 'What are you doing at the [weekend]?', 'Was machst du am Wochenende?', { h: ['Saturday and Sunday.', ['month', 'season', 'midnight']] }],
    ['morning', 'Morgen', 'I’m always tired in the [morning].', 'Am Morgen bin ich immer müde.', { de2: ['Vormittag'], g: 'tageszeit' }],
    ['afternoon', 'Nachmittag', 'I do my homework in the [afternoon].', 'Am Nachmittag mache ich meine Hausaufgaben.', { g: 'tageszeit', h: ['This part of the day comes after lunch.', ['morning', 'midnight', 'night']], m: 'after (nach) + noon (Mittag), ein Wort.' }],
    ['evening', 'Abend', 'We play cards in the [evening].', 'Am Abend spielen wir Karten.', { g: 'tageszeit', h: ['This part of the day comes before the night.', ['morning', 'afternoon', 'noon']] }],
    ['midnight', 'Mitternacht', 'The ghost comes at [midnight].', 'Um Mitternacht kommt das Gespenst.', { art: 'u', h: ['It is twelve o’clock at night.', ['noon', 'morning', 'weekend']] }],
    ['tomorrow', 'morgen', 'See you [tomorrow]!', 'Bis morgen!', { art: 'x', g: 'tagewort', m: 'Ein m und zwei r: tomorrow.', falsch: { morning: '„morning“ ist der Morgen, also die Tageszeit.' } }],
    ['yesterday', 'gestern', 'It was my birthday [yesterday].', 'Gestern hatte ich Geburtstag.', { art: 'x', g: 'tagewort' }],
    ['birthday', 'Geburtstag', 'My [birthday] is on the first of April.', 'Mein Geburtstag ist am ersten April.', { h: ['On this day you are one year older.', ['weekend', 'season', 'evening']], m: 'Mit ir und th: birthday.' }],
    ['minute', 'Minute', 'The bus leaves in one [minute]!', 'Der Bus fährt in einer Minute ab!', { h: ['It has got sixty seconds.', ['hour', 'week', 'month']] }],
    ['hour', 'Stunde', 'The film is one [hour] long.', 'Der Film dauert eine Stunde.', { m: 'Das h hört man nicht, darum: an hour.', h: ['It has got sixty minutes.', ['week', 'minute', 'month']], falsch: { lesson: '„lesson“ ist die Unterrichtsstunde.', our: '„our“ heißt „unser“. Es klingt gleich, aber vorne fehlt ein h.' } }],
    ['Christmas', 'Weihnachten', 'We eat pancakes at [Christmas].', 'An Weihnachten essen wir Pfannkuchen.', { art: 'e', auch: ['Xmas'], m: 'Das t hört man nicht: Christ-mas.' }],
    ['Easter', 'Ostern', 'We’re visiting our cousins at [Easter].', 'An Ostern besuchen wir unsere Cousins.', { art: 'e', m: 'Mit Ea am Anfang: Easter.' }],
    ['New Year’s Eve', 'Silvester', 'We go to bed very late on [New Year’s Eve].', 'An Silvester gehen wir sehr spät ins Bett.', { art: 'e', h: ['It is the last day of the year.', ['Easter', 'Christmas', 'autumn']], falsch: { sylvester: 'Das ist im Englischen nur ein Vorname.', silvester: 'Das ist das deutsche Wort. Im Englischen ist es der Abend vor dem neuen Jahr.' } }],
  ]);

  /* ======================= Texte mit drei Lücken (Stufe 8) ======================= */
  D.text('schule', [
    ['museum', 'A great day', 'Our [school trip] to the museum is today! We are going there by bus. I have got a pen in my [pencil case], but I can’t find my [exercise book]. I need it because we have to write down some answers.', 'Taschenrechner'],
    ['kunst', 'In the Art lesson', 'We are making a poster. I cut out a picture with the [scissors] and Mia puts [glue] on the back of it. Then I take a [paintbrush] and paint a yellow sun next to it.', 'Radiergummi'],
    ['neu', 'The new girl', 'There is a new [pupil] in our class. Her name is Zofia. She can speak three [languages]. She helps me with my English [homework] every afternoon.', 'Schulleiter'],
    ['band', 'Our band', 'We have got a band. I play the [guitar]. It has got six strings. My sister hits the [drums] with her sticks. Nobody can hear Ben. He plays the [piano], but he only uses one finger.', 'Trompete'],
    ['rad', 'By the river', 'We are at the river today. Dad loves [fishing], but he never catches anything. I have got my new [kite], because it is very windy. Mum is putting up our [tent]. We are going to sleep in it tonight.', 'Schach'],
    ['schulhaus', 'My school', 'This is my school. You can borrow books in the [library]. We have PE in the [gym]. And you can get a hot lunch in the [canteen].', 'Zeugnis'],
    ['test', 'The test', 'Our Maths test is really difficult. I can’t use my [calculator]. I want to draw a line, but I haven’t got a [ruler]. The teacher says that there are ten [questions], but I can only see nine.', 'Pinsel'],
    ['winter', 'In the snow', 'In winter the lake is frozen, and we can go [ice skating] on it. My brother loves [skiing], because the mountains are near our house. When it is too cold, we stay at home and play a [board game].', 'Segeln'],
    ['wettbewerb', 'Sing!', 'Our [choir] has got twenty girls and five boys. We are in a big singing [competition] tomorrow. My [music] teacher is very nervous, but we are not.', 'Ordner'],
    ['montag', 'Monday', 'I don’t like Mondays. The first [lesson] starts at eight o’clock and it is [Maths]. I am not good with numbers. But at ten o’clock there is a [break], and we can play outside.', 'Wörterbuch'],
    ['sport', 'After school', 'My sister goes to the stables after school, because she loves [riding]. She always wears a [helmet] on her head. I go to the [swimming pool]. The water is warm there.', 'Puzzle'],
  ]);
  D.text('welt', [
    ['zoo', 'In the garden', 'There are many animals in our garden. A [hedgehog] with a thousand spikes sleeps under the leaves. A [snail] is slowly carrying its house across the path. And a [squirrel] is looking for nuts in the tree.', 'Qualle'],
    ['meer', 'By the sea', 'We are on a small [island]. There is water all around us. Yesterday I saw a [whale] from the boat. It was bigger than the boat! Be careful on the beach. A [crab] is sitting on your towel.', 'Ziege'],
    ['reise', 'A trip to Vienna', 'We are going to [Austria]. Its [capital] is Vienna. You can’t see any mountains in Vienna, but my dad wants to climb a high [mountain] near Innsbruck.', 'Insel'],
    ['bauernhof', 'On the farm', 'My uncle has got a farm. His [cow] gives a lot of milk. His [hen] lays an egg every morning. And his old [horse] likes to carry me across the fields.', 'Hai'],
    ['haustiere', 'My pets', 'I have got two pets. The [parrot] can say “good night”. He lives in a big [cage], but he can fly around my room in the evening. My [tortoise] is very slow. She is sixty years old.', 'Schmetterling'],
    ['karte', 'Where are we?', 'We are lost! Dad looks at the [map], but he can’t find our road. Are we in France or in [Spain]? The people here speak Spanish, so we are on the other side of the [border]!', 'Wüste'],
    ['nacht', 'Animals at night', 'It is dark. A brown [owl] is sitting on the roof. It turns its head and looks at me with its big eyes. A [bat] is flying around the lamp. It looks like a mouse with wings. A [mole] is digging a hole under our garden.', 'Ente'],
    ['jung', 'Animal babies', 'Our cat Molly has got a black and white [kitten]. Our dog Rex has got a brown [puppy]. They are playing with a big white [feather] from our goose.', 'Pfote'],
    ['klasse', 'Our class', 'The children in my class come from all over the world. Ola’s family is from Warsaw in [Poland]. Eleni’s family is from Athens in [Greece]. Emre’s grandparents live in Istanbul. That is the biggest city in [Turkey].', 'Schweiz'],
    ['sommer', 'A butterfly', 'Look at this green [caterpillar]! In a few weeks it will be a [butterfly]. It is sitting next to a small red [ladybird] with seven black spots.', 'Taube'],
    ['pass', 'At the airport', 'We are flying to New York today. My cousins live in [the United States]. At the airport a man looks at my [passport]. He looks at the photo and then at me. “Is this really you?” he asks. In New York we see a big [flag] with stars and stripes.', 'Tal'],
  ]);

  /* ======================= Wortnetze ======================= */
  D.netz('schule', [
    ['maeppchen', 1, 'in my pencil case', 'in meinem Federmäppchen', 'pencil, rubber, ruler, scissors, pen, pencil sharpener', 'library, board, tent, playground, homework, timetable'],
    ['faecher', 1, 'school subjects', 'Schulfächer', 'Maths, History, Geography, Science, German, French', 'break, folder, pupil, library, canteen, kite'],
    ['sport', 1, 'sports', 'Sportarten', 'swimming, football, skiing, riding, cycling, table tennis', 'reading, cooking, painting, baking, music, singing'],
    ['musik', 1, 'instruments', 'Instrumente', 'guitar, piano, violin, trumpet, recorder, drums', 'choir, kite, chess, stamps, jigsaw, tent'],
    ['leute', 1, 'people at school', 'Menschen in der Schule', 'teacher, pupil, headteacher, friend, classmate, caretaker', 'timetable, library, ruler, break, folder, worksheet'],
    ['orte', 1, 'places at school', 'Orte in der Schule', 'library, gym, canteen, classroom, playground, corridor', 'homework, calculator, pencil, mistake, report, lesson'],
    ['zuhause', 1, 'hobbies at home on a rainy day', 'Hobbys zu Hause bei Regen', 'reading, chess, baking, drawing, cooking, painting', 'sailing, hiking, camping, skiing, fishing, cycling'],
    ['ing', 1, 'We go …', 'Wir gehen … (mit „go“)', 'swimming, fishing, cycling, sailing, camping, riding', 'football, chess, music, homework, table tennis, piano'],
  ]);
  D.netz('welt', [
    ['bauernhof', 1, 'farm animals', 'Tiere auf dem Bauernhof', 'cow, sheep, goat, hen, goose, horse', 'whale, shark, monkey, jellyfish, seal, snake'],
    ['meer', 1, 'in the sea', 'im Meer', 'whale, shark, jellyfish, crab, seal, dolphin', 'squirrel, goat, hedgehog, donkey, ladybird, mole'],
    ['haustiere', 1, 'pets', 'Haustiere', 'dog, cat, guinea pig, budgie, rabbit, hamster', 'whale, bear, shark, eagle, mole, deer'],
    ['vogel', 1, 'birds', 'Vögel', 'owl, pigeon, parrot, goose, ostrich, eagle', 'bat, bee, butterfly, ladybird, fly, squirrel'],
    ['laender', 1, 'countries', 'Länder', 'Greece, Poland, Belgium, Hungary, Norway, Ireland', 'Munich, Europe, Bavaria, London, Spanish, Berlin'],
    ['sprachen', 1, 'languages', 'Sprachen', 'Spanish, Italian, Greek, Turkish, French, German', 'Spain, Italy, Greece, Turkey, France, Germany'],
    ['beine', 1, 'four legs', 'vier Beine', 'dog, lizard, tortoise, donkey, hedgehog, goat', 'snake, snail, spider, pigeon, whale, ladybird'],
    ['nachbarn', 1, 'next to Germany', 'Nachbarländer von Deutschland', 'France, Austria, Poland, Denmark, Belgium, Switzerland', 'Spain, Greece, Turkey, Norway, Italy, Ireland'],
  ]);
  D.ast('schule', [
    ['wo', 1, 'my day', 'mein Tag', [['subjects', 'Schulfächer', 'Maths, History, Science, Geography, French'], ['school things', 'Schulsachen', 'rubber, folder, ruler, pencil, glue'], ['hobbies', 'Hobbys', 'chess, riding, dancing, fishing, camping']]],
    ['verb', 1, 'free time', 'Freizeit', [['play', 'spielen', 'football, chess, the guitar, table tennis, the piano'], ['go', 'gehen', 'swimming, cycling, sailing, fishing, riding'], ['read', 'lesen', 'a book, a comic, a story']]],
    ['wetter', 1, 'hobbies', 'Hobbys', [['snow', 'Schnee', 'skiing, sledging, snowboarding'], ['water', 'Wasser', 'swimming, sailing, fishing, diving'], ['music', 'Musik', 'singing, dancing, playing the violin']]],
    ['schulhaus', 1, 'school', 'Schule', [['people', 'Menschen', 'teacher, pupil, headteacher, caretaker'], ['rooms', 'Räume', 'classroom, library, gym, canteen'], ['things', 'Gegenstände', 'dictionary, worksheet, calculator, pencil case']]],
  ]);
  D.ast('welt', [
    ['lebensraum', 1, 'animals', 'Tiere', [['sea', 'Meer', 'whale, shark, crab, jellyfish'], ['farm', 'Bauernhof', 'cow, hen, goat, sheep, donkey'], ['forest', 'Wald', 'deer, squirrel, owl, fox']]],
    ['laendersprachen', 1, 'around the world', 'rund um die Welt', [['countries', 'Länder', 'Spain, Greece, Turkey, France, Poland'], ['languages', 'Sprachen', 'Spanish, Greek, Turkish, French, English'], ['cities', 'Städte', 'Munich, Vienna, Rome, London, Berlin']]],
    ['koerperbau', 1, 'legs', 'Beine', [['no legs', 'keine Beine', 'snake, snail, whale, shark'], ['two legs', 'zwei Beine', 'pigeon, ostrich, goose, parrot, owl'], ['four legs', 'vier Beine', 'dog, lizard, hedgehog, donkey, goat']]],
    ['karte', 1, 'on the map', 'auf der Landkarte', [['countries', 'Länder', 'Hungary, Belgium, Austria, Denmark, Croatia'], ['water', 'Wasser', 'sea, river, lake'], ['landscape', 'Landschaft', 'mountain, valley, desert, forest']]],
  ]);
  D.netz('zeit', [
    ['tage', 1, 'days of the week', 'Wochentage', 'Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday', 'January, birthday, March, May, today, October'],
    ['monate', 1, 'months', 'Monate', 'January, March, June, July, August, October', 'Sunday, spring, Easter, Friday, Monday, winter'],
    ['jahreszeiten', 1, 'summer', 'Sommer', 'June, July, August, sunshine, hot, holidays', 'January, December, February, snow, Christmas, November'],
    ['tageszeiten', 1, 'times of the day', 'Tageszeiten', 'morning, afternoon, evening, noon, midnight, night', 'month, year, spring, birthday, season, Tuesday'],
  ]);

  Object.assign(D.glossar, {
    class: 'Klasse', classmate: 'Klassenkamerad', caretaker: 'Hausmeister', corridor: 'Gang', cat: 'Katze', hamster: 'Hamster', dolphin: 'Delfin', spider: 'Spinne', fox: 'Fuchs', eagle: 'Adler', lamb: 'Lamm', calf: 'Kalb', dragon: 'Drache aus dem Märchen',
    London: 'London', Berlin: 'Berlin', Vienna: 'Wien', Rome: 'Rom', English: 'Englisch', sea: 'Meer', river: 'Fluss', lake: 'See', forest: 'Wald', traveller: 'Reisender', story: 'Geschichte zum Erzählen', dessert: 'Nachtisch', Australia: 'Australien',
    'the guitar': 'Gitarre', 'the piano': 'Klavier', 'a book': 'ein Buch', 'a comic': 'ein Comic', 'a story': 'eine Geschichte', sledging: 'Schlittenfahren', snowboarding: 'Snowboarden', diving: 'Tauchen', 'playing the violin': 'Geige spielen',
    choirs: 'Chöre', trumpets: 'Trompeten', jigsaws: 'Puzzles', paws: 'Pfoten', cages: 'Käfige', moles: 'Maulwürfe', tails: 'Schwänze', languages: 'Sprachen', questions: 'Fragen',
    winter: 'Winter', noon: 'Mittag', night: 'Nacht', today: 'heute', sunshine: 'Sonnenschein', hot: 'heiß', holidays: 'Ferien', snow: 'Schnee', ice: 'Eis', day: 'Tag',
  });
})();
