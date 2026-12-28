/* ==========================================================================
   Station „Words“ (E5.1, Klasse 5): Wortverbindungen, falsche Freunde, Mehrzahl, Schreibfallen, gleich klingende Wörter. Alles selbst geschrieben.

   PAAR (Zeile): [Verb, Rest, Deutsch, Satz mit [Verbform] {Rest}, Satz auf Deutsch, drei falsche Verben, Optionen]
     Optionen: auch  andere richtige Verben (Grundform)       rests andere richtige Schreibungen des Rests
               ganz  andere richtige ganze Wendungen (Grundform)      satz  weitere Wendungen, die nur in den Beispielsatz passen (Tabelle NUR_IM_SATZ)
               statt  das typisch falsche Verb in der Form des Satzes (Stufe 8: Fehler finden)
               form  weitere richtige Verbformen im Satz      m      Merksatz    nie  richtig, aber missverständlich: { verb: Erklärung }
   FALSCHER FREUND: { fr, heisst, de, en, s1, d1, s2, d2, auch }: fr sieht aus wie das deutsche Wort de, heißt aber „heisst“; de heißt en.
   ========================================================================== */
(function () {
  'use strict';
  const D = window.LT.gym.e5words.daten;

  /* ======================= Wortverbindungen ======================= */
  D.paare = [];
  const P = (verb, zeilen) => zeilen.forEach((z) => D.paare.push(Object.assign({ id: verb + ' ' + z[0], verb, rest: z[0], de: z[1], ex: z[2], exDe: z[3], no: z[4].split(', ') }, z[5] || {})));
  P('do', [
    ['homework', 'Hausaufgaben machen', 'I [do] {my homework} before dinner.', 'Ich mache meine Hausaufgaben vor dem Abendessen.', 'make, take, play', { statt: 'make', m: 'Aufgaben und Pflichten: meistens „do“.' }],
    ['the shopping', 'den Einkauf erledigen', 'Dad [does] {the shopping} on Saturdays.', 'Papa erledigt samstags den Einkauf.', 'make, play, take', { statt: 'makes', ganz: ['go shopping'], m: '„do the shopping“ heißt Lebensmittel einkaufen, „go shopping“ bummeln gehen.' }],
    ['the washing-up', 'das Geschirr spülen', 'My brother never [does] {the washing-up}.', 'Mein Bruder spült nie das Geschirr.', 'take, play, go', { rests: ['the washing up', 'the dishes'], ganz: ['wash the dishes', 'wash up'], m: 'Arbeiten im Haushalt: meistens „do“.' }],
    ['judo', 'Judo machen', 'We [do] {judo} every Thursday.', 'Wir machen jeden Donnerstag Judo.', 'make, go, play', { statt: 'make', auch: ['practise', 'practice'], form: ['have', 'have got'], m: 'Kampfsport und Turnen: do. Ballspiele: play. Sportarten mit ing: go.' }],
    ['an experiment', 'ein Experiment machen', 'Today we’re [doing] {an experiment} with eggs.', 'Heute machen wir ein Experiment mit Eiern.', 'taking, playing, going', { auch: ['carry out', 'conduct', 'perform', 'run'], m: 'In der Schule „macht“ man vieles mit „do“.' }],
    ['your best', 'sein Bestes geben', 'Don’t worry, just [do] {your best}!', 'Keine Sorge, gib einfach dein Bestes!', 'make, have, say', { statt: 'make', auch: ['try', 'give'], m: 'Sein Bestes „tun“: do your best.' }],
  ]);
  P('make', [
    ['a mistake', 'einen Fehler machen', 'I often [make] {the same mistake}.', 'Ich mache oft den gleichen Fehler.', 'do, take, have', { statt: 'do', m: 'Es entsteht etwas (auch ein Fehler): make.' }],
    ['breakfast', 'Frühstück machen', 'On Sundays Dad [makes] {breakfast} for us.', 'Sonntags macht Papa für uns Frühstück.', 'go, take, play', { auch: ['prepare', 'cook', 'get', 'fix'], nie: { do: '„do breakfast“ hört man manchmal in der Umgangssprache. Lerne das übliche Verb für „zubereiten“.' }, m: 'Essen zubereiten: make.' }],
    ['your bed', 'das Bett machen', 'I [make] {my bed} every morning.', 'Ich mache jeden Morgen mein Bett.', 'do, take, go', { statt: 'do', rests: ['the bed'], m: 'Ausnahme im Haushalt: das Bett „macht“ man mit „make“.' }],
    ['friends', 'Freunde finden', 'It’s easy to [make] {friends} at the summer camp.', 'Im Sommerlager ist es leicht, Freunde zu finden.', 'do, take, have', { auch: ['find'], rests: ['new friends'], m: 'Im Englischen „macht“ man Freunde: make friends.' }],
    ['a noise', 'Lärm machen', 'Don’t [make] {a noise}, the baby is asleep!', 'Mach keinen Lärm, das Baby schläft!', 'do, take, have', { statt: 'do', rests: ['noise', 'any noise'], m: 'Es entsteht etwas, das man hört: make.' }],
    ['a cake', 'einen Kuchen backen', 'Let’s [make] {a cake} for Mum!', 'Lass uns einen Kuchen für Mama backen!', 'go, take, play', { auch: ['bake'], nie: { do: '„do a cake“ hört man manchmal in der Umgangssprache. Lerne das übliche Verb für „zubereiten“.' }, m: 'Kuchen: make oder bake.' }],
    ['a wish', 'sich etwas wünschen', 'Close your eyes and [make] {a wish}!', 'Mach die Augen zu und wünsch dir etwas!', 'do, play, take', { ganz: ['wish for something'], m: 'Ein Wunsch entsteht: make a wish.' }],
    ['fun of him', 'sich über ihn lustig machen', 'Please don’t [make] {fun of him}.', 'Bitte mach dich nicht über ihn lustig.', 'do, take, have', { statt: 'have', ganz: ['laugh at him', 'tease him', 'mock him'], m: '„make fun of“ heißt auslachen, „have fun“ heißt Spaß haben.' }],
  ]);
  P('take', [
    ['photos', 'Fotos machen', 'My aunt [takes] {photos} of clouds.', 'Meine Tante macht Fotos von Wolken.', 'makes, does, gives', { statt: 'makes', nie: { shoot: '„shoot photos“ sagen Profis. Im Alltag gibt es ein anderes Verb.' }, rests: ['pictures', 'a photo', 'photographs'], m: 'Fotos „nimmt“ man im Englischen: take photos.' }],
    ['the bus', 'den Bus nehmen', 'We [take] {the bus} to school.', 'Wir nehmen den Bus zur Schule.', 'drive, make, do', { statt: 'drive', auch: ['catch', 'get', 'ride'], ganz: ['go by bus', 'travel by bus'], m: '„drive the bus“ macht nur die Busfahrerin selbst.' }],
    ['the dog for a walk', 'mit dem Hund spazieren gehen', 'I [take] {the dog for a walk} after school.', 'Ich gehe nach der Schule mit dem Hund spazieren.', 'go, make, do', { statt: 'go', ganz: ['walk the dog', 'go for a walk with the dog'], m: 'Den Hund „nimmt“ man auf einen Spaziergang mit.' }],
    ['a break', 'eine Pause machen', 'I’m tired. Let’s [take] {a break}!', 'Ich bin müde. Lass uns eine Pause machen!', 'make, do, give', { statt: 'make', auch: ['have'], m: 'Eine Pause „nimmt“ oder „hat“ man: take a break, have a break.' }],
    ['care of the rabbits', 'sich um die Kaninchen kümmern', 'I [take] {care of the rabbits} at the weekend.', 'Am Wochenende kümmere ich mich um die Kaninchen.', 'make, do, have', { ganz: ['look after the rabbits', 'care for the rabbits'], m: 'take care of = look after = sich kümmern um.' }],
    ['your time', 'sich Zeit lassen', '[Take] {your time}, we’re early.', 'Lass dir Zeit, wir sind früh dran.', 'Let, Make, Do', { statt: 'Let', m: 'Man „nimmt“ sich die Zeit: take your time.' }],
    ['off your shoes', 'die Schuhe ausziehen', 'Please [take] {off your shoes} at the door.', 'Bitte zieh an der Tür deine Schuhe aus.', 'put, make, do', { rests: ['your shoes off'], ganz: ['remove your shoes'], nie: { pull: '„pull off“ heißt mit Kraft abziehen. Üblich ist hier ein anderes Verb.', kick: '„kick off“ heißt wegschleudern.' }, m: 'take off = ausziehen, put on = anziehen.' }],
  ]);
  P('have', [
    ['breakfast', 'frühstücken', 'We always [have] {breakfast} at seven.', 'Wir frühstücken immer um sieben.', 'do, make, take', { nie: { make: '„make breakfast“ heißt „Frühstück zubereiten“. Hier geht es um das Essen.' }, auch: ['eat'], m: 'Mahlzeiten „hat“ man: have breakfast, have lunch, have dinner.' }],
    ['a shower', 'duschen', 'I [have] {a shower} every evening.', 'Ich dusche jeden Abend.', 'make, do, go', { auch: ['take'], ganz: ['shower'], m: 'have a shower (britisch), take a shower (amerikanisch).' }],
    ['fun', 'Spaß haben', 'Goodbye, and [have] {fun} at the party!', 'Tschüs, und hab Spaß auf der Party!', 'make, do, take', { statt: 'make', ganz: ['enjoy yourself', 'have a good time', 'have a great time'], m: 'Spaß „hat“ man auch im Englischen: have fun.' }],
    ['a party', 'eine Party feiern', 'We’re [having] {a party} on Saturday.', 'Am Samstag feiern wir eine Party.', 'making, doing, taking', { statt: 'making', auch: ['throw', 'give', 'hold', 'host'], m: 'Eine Party „hat“ man: have a party.' }],
    ['a look', 'mal schauen', 'Can I [have] {a look} at your photos?', 'Kann ich mal deine Fotos anschauen?', 'make, do, go', { auch: ['take'], m: 'have a look oder take a look.' }],
    ['a cold', 'erkältet sein', 'Ben can’t sing today. He [has] {a cold}.', 'Ben kann heute nicht singen. Er ist erkältet.', 'is, makes, does', { statt: 'is', form: ['has got', '’s got'], m: 'Man „hat“ eine Erkältung: have a cold.' }],
    ['a picnic', 'ein Picknick machen', 'In summer we often [have] {a picnic} by the river.', 'Im Sommer machen wir oft ein Picknick am Fluss.', 'do, play, take', { auch: ['go for', 'go on'], ganz: ['go picnicking'], nie: { make: '„make a picnic“ heißt das Essen dafür zubereiten. Hier geht es um das Picknick selbst.' }, m: 'Mahlzeiten „hat“ man, auch ein Picknick.' }],
  ]);
  P('go', [
    ['swimming', 'schwimmen gehen', 'On Fridays we [go] {swimming}.', 'Freitags gehen wir schwimmen.', 'make, do, play', { ganz: ['go for a swim'], m: 'Sportarten mit ing: go swimming, go skiing, go fishing.' }],
    ['to bed', 'ins Bett gehen', 'My little sister [goes] {to bed} at seven.', 'Meine kleine Schwester geht um sieben ins Bett.', 'makes, does, takes', { auch: ['get'], m: 'Ohne „the“: go to bed.' }],
    ['for a walk', 'spazieren gehen', 'Grandpa [goes] {for a walk} every evening.', 'Opa geht jeden Abend spazieren.', 'makes, does, plays', { statt: 'makes', ganz: ['take a walk', 'go walking', 'have a walk', 'go for a stroll'], m: 'go for a walk = spazieren gehen.' }],
    ['on holiday', 'in den Urlaub fahren', 'We [go] {on holiday} in August.', 'Wir fahren im August in den Urlaub.', 'drive, make, do', { statt: 'drive', rests: ['on vacation'], ganz: ['go away on holiday'], m: 'Für „fahren“ ohne eigenes Lenkrad nimmt man „go“.' }],
    ['by train', 'mit dem Zug fahren', 'We always [go] to Italy {by train}.', 'Wir fahren immer mit dem Zug nach Italien.', 'drive, make, do', { statt: 'drive', auch: ['travel'], ganz: ['take the train'], m: 'Mit „drive“ sitzt man selbst am Steuer. Als Fahrgast: go by train.' }],
    ['home', 'nach Hause gehen', 'It’s late. Let’s [go] {home}!', 'Es ist spät. Lass uns nach Hause gehen!', 'make, do, take', { auch: ['walk', 'get'], ganz: ['head home', 'go back home'], m: 'Ohne „to“: go home.' }],
    ['shopping', 'einkaufen gehen', 'On Saturdays we often [go] {shopping} in town.', 'Samstags gehen wir oft in der Stadt einkaufen.', 'make, take, play', { ganz: ['do the shopping'], m: 'Wie beim Sport mit ing: go shopping.' }],
  ]);
  P('play', [
    ['the piano', 'Klavier spielen', 'My cousin [plays] {the piano} really well.', 'Mein Cousin spielt wirklich gut Klavier.', 'does, makes, goes', { rests: ['piano'], m: 'Instrumente mit „the“: play the piano. Ballspiele ohne: play football.' }],
    ['cards', 'Karten spielen', 'On rainy days we [play] {cards}.', 'An Regentagen spielen wir Karten.', 'do, take, go', { m: 'Spiele aller Art: play.' }],
    ['tricks on me', 'mir Streiche spielen', 'My sister always [plays] {tricks on me}.', 'Meine Schwester spielt mir immer Streiche.', 'does, takes, goes', { statt: 'does', rests: ['a trick on me', 'pranks on me', 'jokes on me'], m: 'Streiche „spielt“ man auch im Englischen, und zwar „on“ jemanden.' }],
    ['football', 'Fußball spielen', 'Do you want to [play] {football} with us?', 'Willst du mit uns Fußball spielen?', 'do, make, go', { rests: ['soccer'], m: 'Ballspiele ohne „the“: play football.' }],
    ['hide-and-seek', 'Verstecken spielen', 'Let’s [play] {hide-and-seek} in the garden!', 'Lass uns im Garten Verstecken spielen!', 'do, make, go', { rests: ['hide and go seek'], m: 'hide = verstecken, seek = suchen.' }],
  ]);
  P('ride', [
    ['a bike', 'Fahrrad fahren', 'I [ride] {my bike} to school.', 'Ich fahre mit dem Fahrrad zur Schule.', 'drive, make, do', { statt: 'drive', rests: ['a bicycle'], ganz: ['cycle', 'go by bike'], m: 'Was man zwischen den Beinen hat, „reitet“ man: ride a bike, ride a horse.' }],
    ['a horse', 'auf einem Pferd reiten', 'She can [ride] {a horse} without a saddle.', 'Sie kann ohne Sattel auf einem Pferd reiten.', 'drive, make, play', { rests: ['horses'], ganz: ['ride on a horse'], m: 'ride a horse, ride a bike, aber drive a car.' }],
  ]);
  P('drive', [
    ['a car', 'Auto fahren', 'In Britain you can [drive] {a car} when you’re seventeen.', 'In Großbritannien darf man mit siebzehn Auto fahren.', 'ride, make, do', { statt: 'ride', rests: ['cars'], m: 'Am Steuer sitzen: drive. Auf Rad oder Pferd sitzen: ride.' }],
  ]);
  P('watch', [
    ['TV', 'fernsehen', 'We never [watch] {TV} in the morning.', 'Morgens sehen wir nie fern.', 'look, see, hear', { statt: 'look', rests: ['television', 'telly', 'the television', 'the TV', 'the telly'], m: 'Bewegten Bildern folgen: watch.' }],
    ['a film', 'einen Film anschauen', 'Do you want to [watch] {a film} tonight?', 'Willst du heute Abend einen Film anschauen?', 'look, hear, do', { statt: 'look', auch: ['see'], rests: ['a movie'], m: 'watch a film (zu Hause), see a film (im Kino).' }],
  ]);
  P('listen', [
    ['to music', 'Musik hören', 'I always [listen] {to music} on the bus.', 'Im Bus höre ich immer Musik.', 'hear, watch, look', { statt: 'hear', m: 'Absichtlich zuhören: listen, und immer mit „to“.' }],
  ]);
  P('get', [
    ['up', 'aufstehen', 'I [get] {up} at half past six.', 'Ich stehe um halb sieben auf.', 'go, make, do', { nie: { stand: '„stand up“ heißt „vom Stuhl aufstehen“. Aus dem Bett steht man mit einem anderen Verb auf.', wake: '„wake up“ heißt „aufwachen“.' }, ganz: ['get out of bed'], m: 'Morgens aus dem Bett: get up. Vom Stuhl: stand up.' }],
    ['dressed', 'sich anziehen', 'He [gets] {dressed} in two minutes.', 'Er zieht sich in zwei Minuten an.', 'makes, does, puts', { statt: 'makes', m: 'get dressed = sich anziehen, put on a coat = einen Mantel anziehen.' }],
    ['on the bus', 'in den Bus einsteigen', 'We always [get] {on the bus} at the church.', 'Wir steigen immer an der Kirche in den Bus ein.', 'do, make, take', { rests: ['onto the bus'], ganz: ['board the bus', 'step onto the bus'], auch: ['jump', 'hop', 'step', 'climb'], m: 'get on the bus = einsteigen, get off the bus = aussteigen.' }],
    ['ready for school', 'sich für die Schule fertig machen', 'I [get] {ready for school} at seven.', 'Um sieben mache ich mich für die Schule fertig.', 'make, do, take', { statt: 'make', ganz: ['get yourself ready for school', 'prepare for school'], m: 'Sich fertig machen: get ready.' }],
  ]);
  P('put', [
    ['on your coat', 'den Mantel anziehen', 'It’s cold. [Put] {on your coat}!', 'Es ist kalt. Zieh deinen Mantel an!', 'Take, Make, Do', { rests: ['your coat on'], nie: { pull: '„pull on“ geht nur, wenn man kräftig zieht. Üblich ist ein anderes Verb.', wear: '„wear“ heißt „anhaben“, der Mantel ist dann schon an.' }, m: 'put on = anziehen, take off = ausziehen.' }],
  ]);
  P('tell', [
    ['a story', 'eine Geschichte erzählen', 'Grandma [tells] {us a story} every evening.', 'Oma erzählt uns jeden Abend eine Geschichte.', 'says, speaks, talks', { statt: 'says', rests: ['a tale'], m: 'Jemandem etwas erzählen: tell. Etwas sagen: say.' }],
    ['a joke', 'einen Witz erzählen', 'Our teacher [tells] {a joke} every Friday.', 'Unser Lehrer erzählt jeden Freitag einen Witz.', 'says, speaks, does', { statt: 'says', nie: { crack: '„crack a joke“ gibt es wirklich, aber hier ist das einfachere Verb gesucht.' }, m: 'Witze und Geschichten: tell.' }],
    ['the time', 'die Uhr lesen', 'My little brother can already [tell] {the time}.', 'Mein kleiner Bruder kann schon die Uhr lesen.', 'say, speak, look', { auch: ['read'], rests: ['time'], ganz: ['read the clock', 'read a clock'], m: 'Die Uhr „erzählt“: tell the time.' }],
    ['the truth', 'die Wahrheit sagen', 'Please [tell] {me the truth}!', 'Bitte sag mir die Wahrheit!', 'say, speak, talk', { statt: 'say', m: 'tell the truth, tell a lie: immer mit „tell“.' }],
  ]);
  P('say', [
    ['hello', 'hallo sagen', 'He never [says] {hello} to me.', 'Er sagt nie hallo zu mir.', 'tells, speaks, talks', { statt: 'tells', rests: ['hi'], m: 'Einzelne Wörter sagen: say hello, say goodbye, say sorry.' }],
    ['sorry', 'sich entschuldigen', 'You broke the vase. Now [say] {sorry}!', 'Du hast die Vase zerbrochen. Jetzt entschuldige dich!', 'tell, speak, make', { statt: 'tell', ganz: ['apologise', 'apologize'], m: 'Einzelne Wörter sagen: say sorry.' }],
  ]);
  P('ask', [
    ['a question', 'eine Frage stellen', 'Can I [ask] {a question}?', 'Darf ich eine Frage stellen?', 'make, do, say', { statt: 'make', auch: ['pose'], m: 'Eine Frage „fragt“ man: ask a question.' }],
  ]);
  P('brush', [
    ['your teeth', 'die Zähne putzen', 'I [brush] {my teeth} twice a day.', 'Ich putze mir zweimal am Tag die Zähne.', 'make, do, paint', { auch: ['clean'], m: 'brush = mit der Bürste putzen; clean geht auch.' }],
  ]);
  P('tidy', [
    ['your room', 'dein Zimmer aufräumen', 'I [tidy] {my room} every Saturday.', 'Ich räume jeden Samstag mein Zimmer auf.', 'make, put, lay', { auch: ['tidy up', 'clean', 'clean up'], ganz: ['tidy your room up'], m: 'tidy oder tidy up = aufräumen, clean = putzen.' }],
  ]);
  P('lay', [
    ['the table', 'den Tisch decken', 'Can you [lay] {the table}, please?', 'Kannst du bitte den Tisch decken?', 'cover, make, do', { statt: 'cover', auch: ['set'], m: 'Britisch lay the table, amerikanisch set the table.' }],
  ]);
  P('feed', [
    ['the cat', 'die Katze füttern', 'Who can [feed] {the cat} when we’re away?', 'Wer kann die Katze füttern, wenn wir weg sind?', 'eat, make, take', { statt: 'eat', m: 'feed = füttern, food = Futter, Essen.' }],
  ]);
  P('turn', [
    ['on the light', 'das Licht einschalten', 'It’s dark. Can you [turn] {on the light}, please?', 'Es ist dunkel. Kannst du bitte das Licht einschalten?', 'make, do, take', { statt: 'make', auch: ['switch', 'put'], rests: ['the light on', 'on the lights', 'the lights on'], m: 'turn on oder switch on = einschalten.' }],
    ['off the TV', 'den Fernseher ausschalten', 'Please [turn] {off the TV} and come to dinner.', 'Schalte bitte den Fernseher aus und komm zum Essen.', 'make, do, put', { statt: 'make', auch: ['switch'], rests: ['the TV off', 'off the television', 'the television off', 'off the telly', 'the telly off'], m: 'turn off oder switch off = ausschalten.' }],
  ]);
  P('look', [
    ['for my glasses', 'meine Brille suchen', 'I’m [looking] {for my glasses} again.', 'Ich suche schon wieder meine Brille.', 'seeing, watching, asking', { statt: 'watching', auch: ['search', 'hunt'], m: 'look for = suchen, look at = anschauen, look after = aufpassen auf.' }],
    ['after my hamster', 'auf meinen Hamster aufpassen', 'Can you [look] {after my hamster} in the holidays?', 'Kannst du in den Ferien auf meinen Hamster aufpassen?', 'see, watch, take', { ganz: ['take care of my hamster', 'care for my hamster'], m: 'look after = aufpassen auf, sich kümmern um.' }],
    ['at this photo', 'dieses Foto anschauen', '[Look] {at this photo}! Is that you?', 'Schau dir dieses Foto an! Bist du das?', 'See, Watch, Listen', { statt: 'Watch', auch: ['have a look', 'take a look'], m: 'Bilder, die stehen: look at. Bilder, die laufen: watch.' }],
  ]);
  P('wait', [
    ['for the bus', 'auf den Bus warten', 'We’re [waiting] {for the bus} in the rain.', 'Wir warten im Regen auf den Bus.', 'staying, looking, asking', { rests: ['for our bus'], m: 'warten auf = wait for, nicht „wait on“.' }],
  ]);
  P('spend', [
    ['money', 'Geld ausgeben', 'He [spends] {all his money} on comics.', 'Er gibt sein ganzes Geld für Comics aus.', 'gives, makes, does', { statt: 'gives', nie: { spent: '„spent“ ist die Vergangenheit.' }, m: 'Geld ausgeben und Zeit verbringen: spend.' }],
  ]);
  P('meet', [
    ['friends', 'Freunde treffen', 'After school I [meet] {my friends} in the park.', 'Nach der Schule treffe ich meine Freunde im Park.', 'make, do, look', { auch: ['see', 'meet up with', 'meet with'], m: 'Mit ee: meet. „meat“ ist Fleisch.' }],
  ]);
  P('learn', [
    ['by heart', 'auswendig lernen', 'We have to [learn] this poem {by heart}.', 'Wir müssen dieses Gedicht auswendig lernen.', 'teach, take, make', { nie: { know: '„know by heart“ heißt „auswendig können“. Hier geht es erst ums Lernen.' }, ganz: ['memorise', 'memorize'], m: 'Auswendig heißt „mit dem Herzen“: by heart.' }],
  ]);
  P('keep', [
    ['a secret', 'ein Geheimnis für sich behalten', 'Can you [keep] {a secret}?', 'Kannst du ein Geheimnis für dich behalten?', 'make, stay, do', { statt: 'stay', nie: { hold: '„hold“ heißt „in der Hand halten“. Ein Geheimnis behält man mit einem anderen Verb.' }, m: 'keep = behalten.' }],
  ]);
  P('pay', [
    ['attention', 'gut aufpassen', '[Pay] {attention}, please! This is important.', 'Passt bitte gut auf! Das ist wichtig.', 'Give, Make, Do', { statt: 'Make', m: 'Aufmerksamkeit „zahlt“ man: pay attention.' }],
  ]);
  P('catch', [
    ['a cold', 'sich erkälten', 'Wear a scarf or you’ll [catch] {a cold}!', 'Zieh einen Schal an, sonst erkältest du dich!', 'make, take, do', { statt: 'make', auch: ['get'], m: 'Eine Erkältung „fängt“ man sich ein: catch a cold.' }],
  ]);
  P('send', [
    ['a message', 'eine Nachricht schicken', 'I [send] {my grandma a message} every day.', 'Ich schicke meiner Oma jeden Tag eine Nachricht.', 'make, do, speak', { auch: ['write'], rests: ['a text', 'a text message'], m: 'send = schicken.' }],
  ]);
  P('cross', [
    ['the road', 'über die Straße gehen', 'Look left and right before you [cross] {the road}.', 'Schau nach links und rechts, bevor du über die Straße gehst.', 'make, take, do', { rests: ['the street'], ganz: ['go across the road', 'go over the road', 'walk across the road', 'cross over the road', 'go across the street', 'walk across the street'], m: 'cross (Kreuz): Man kreuzt die Straße.' }],
  ]);
  /* NUR_IM_SATZ: weitere richtige Wendungen für die Lücke des Beispielsatzes, genau in der Form des Satzes (Stufe 8: ganze Wendung schreiben) */
  const oma = ['grandma', 'grandmother', 'granny', 'gran', 'nan'], omaSatz = [];
  oma.forEach((o) => { ['send', 'write'].forEach((v) => ['a message', 'a text', 'a text message'].forEach((w) => omaSatz.push(`${v} my ${o} ${w}`, `${v} ${w} to my ${o}`))); omaSatz.push(`text my ${o}`, `message my ${o}`); });
  Object.entries({
    'do homework': ['do homework', 'do all my homework'],
    'do the shopping': ['does our shopping', 'does the food shopping', 'does the grocery shopping', 'goes grocery shopping', 'goes food shopping'],
    'do judo': ['go to judo', 'have judo lessons'],
    'do your best': ['do the best you can', 'give it your best'],
    'make a mistake': ['make the same mistakes', 'make the same error', 'make the same errors'],
    'make breakfast': ['makes our breakfast', 'makes the breakfast', 'prepares our breakfast', 'prepares the breakfast', 'cooks our breakfast', 'cooks the breakfast'],
    'make your bed': ['make the bed'],
    'make a noise': ['make so much noise', 'make too much noise', 'make a sound', 'be noisy', 'be loud', 'be so loud', 'be so noisy'],
    'make friends': ['make some friends', 'make some new friends'],
    'take photos': ['takes some photos', 'takes some pictures'],
    'take the bus': ['take a bus'],
    'take the dog for a walk': ['take my dog for a walk', 'take our dog for a walk', 'walk my dog', 'walk our dog', 'go for a walk with my dog', 'go for a walk with our dog', 'go walking with the dog', 'go walking with my dog', 'take the dog for walks', 'take the dog out for a walk', 'take the dog out'],
    'take a break': ['take a rest', 'have a rest'],
    'take care of the rabbits': ['take care of our rabbits', 'take care of my rabbits', 'look after our rabbits', 'look after my rabbits'],
    'have breakfast': ['have our breakfast', 'eat our breakfast'],
    'have fun': ['have a nice time', 'have lots of fun', 'have a lot of fun', 'have a wonderful time'],
    'have a look': ['look', 'have a quick look', 'take a quick look'],
    'have a cold': ['has caught a cold'],
    'have a picnic': ['have picnics', 'go for picnics', 'go on picnics'],
    'go for a walk': ['goes for walks', 'goes on a walk', 'goes out for a walk'],
    'go shopping': ['do our shopping'],
    'play cards': ['play some cards', 'play card games'],
    'ride a bike': ['ride a bike', 'ride the bike', 'ride my bicycle', 'ride a bicycle', 'cycle', 'bike', 'go by bike', 'travel by bike', 'go on my bike', 'take my bike'],
    'drive a car': ['drive'],
    'listen to music': ['listen to some music', 'listen to my music'],
    'get dressed': ['gets himself dressed', 'dresses', 'dresses himself', 'puts on his clothes', 'puts his clothes on'],
    'get ready for school': ['get myself ready for school'],
    'tell a story': ['tells us stories', 'tells us a tale', 'tells a story to us'],
    'tell a joke': ['tells us a joke'],
    'tell the truth': ['be honest with me'],
    'say sorry': ['say you’re sorry', 'say you are sorry', 'say that you’re sorry', 'say that you are sorry'],
    'ask a question': ['ask you a question'],
    'tidy your room': ['tidy my room up', 'clean my room up'],
    'feed the cat': ['feed our cat', 'feed my cat'],
    'look for my glasses': ['trying to find my glasses'],
    'look after my hamster': ['watch my hamster', 'mind my hamster', 'babysit my hamster'],
    'look at this photo': ['Look at this picture', 'Have a look at this picture', 'Take a look at this picture'],
    'spend money': ['spends all of his money'],
    'keep a secret': ['keep secrets'],
    'pay attention': ['Pay close attention', 'Listen carefully', 'Listen'],
    'catch a cold': ['catch cold'],
    'send a message': omaSatz,
  }).forEach(([id, l]) => { D.paare.find((p) => p.id === id).satz = l; });
  /** Netze: Verb in der Mitte; nein: passt mit diesem Verb nicht */
  D.netz('paare', [
    ['do', 1, 'do …', 'mit „do“', 'homework, the shopping, judo, the washing-up, an experiment, your best', 'a mistake, football, a photo, a party, friends, a wish'],
    ['make', 1, 'make …', 'mit „make“', 'a mistake, breakfast, your bed, friends, a noise, a wish', 'homework, judo, the bus, swimming, shopping, the piano'],
    ['take', 1, 'take …', 'mit „take“', 'a photo, the bus, a break, the dog for a walk, your time, care of the rabbits', 'homework, a mistake, football, a noise, friends, a wish'],
    ['have', 1, 'have …', 'mit „have“', 'breakfast, a shower, fun, a party, a picnic, a cold', 'to bed, for a walk, home, on holiday, to music, by train'],
    ['go', 1, 'go …', 'mit „go“', 'swimming, shopping, to bed, home, by train, on holiday', 'football, homework, the piano, a mistake, TV, a shower'],
    ['play', 1, 'play …', 'mit „play“', 'football, the piano, cards, hide-and-seek, chess, the guitar', 'swimming, judo, homework, TV, a bike, skiing'],
    ['ride', 1, 'ride …', 'mit „ride“', 'a bike, a horse, a pony, a camel, a donkey, a scooter', 'a car, football, TV, homework, the piano, a lorry'],
    ['tell', 1, 'tell …', 'mit „tell“', 'a story, a joke, the time, the truth, a lie, me your name', 'hello, sorry, goodbye, English, homework, to music'],
  ]);
  D.ast('paare', [
    ['domake', 1, 'do, make or take?', 'do, make oder take?', [['do', 'machen, tun', 'homework, the shopping, judo, the washing-up, your best'], ['make', 'herstellen', 'a mistake, your bed, friends, a noise, a wish'], ['take', 'nehmen', 'the bus, your time, the dog for a walk, a photo']]],
    ['goplay', 1, 'go, play or do?', 'go, play oder do?', [['go', 'gehen, fahren', 'swimming, skiing, home, to bed, on holiday'], ['play', 'spielen', 'football, cards, the piano, chess, hide-and-seek'], ['do', 'machen, tun', 'judo, homework, the washing-up, an experiment']]],
    ['havego', 1, 'have, go or tell?', 'have, go oder tell?', [['have', 'haben', 'breakfast, fun, a shower, a picnic, a party, a cold'], ['go', 'gehen, fahren', 'to bed, by train, home, on holiday, for a walk'], ['tell', 'erzählen, sagen', 'us a story, the truth, me your name']]],
    ['saylook', 1, 'say, tell or listen?', 'say, tell oder listen?', [['say', 'sagen', 'hello, sorry, goodbye, thank you'], ['tell', 'erzählen', 'a story, a joke, the truth'], ['listen', 'zuhören', 'to music, to the teacher, to this song']]],
  ]);
  Object.assign(D.glossar, {
    'a photo': 'ein Foto', chess: 'Schach', skiing: 'Skifahren', 'a pony': 'ein Pony', 'a camel': 'ein Kamel', 'a donkey': 'ein Esel', 'a scooter': 'ein Roller', 'a lorry': 'ein Lastwagen', 'a lie': 'eine Lüge', 'me your name': 'mir deinen Namen', 'us a story': 'uns eine Geschichte', 'for a walk': 'spazieren', goodbye: 'auf Wiedersehen',
    'a bike': 'ein Fahrrad', 'a horse': 'ein Pferd', 'a car': 'ein Auto', TV: 'Fernsehen', 'a film': 'ein Film', 'thank you': 'danke', 'to the teacher': 'dem Lehrer', 'to this song': 'diesem Lied', 'the dog for a walk': 'mit dem Hund spazieren', hello: 'hallo', sorry: 'Entschuldigung',
    'a mistake': 'ein Fehler', 'a party': 'eine Party', 'a wish': 'ein Wunsch', judo: 'Judo', 'the shopping': 'der Einkauf', 'the washing-up': 'der Abwasch', 'an experiment': 'ein Experiment', 'your best': 'dein Bestes', 'your bed': 'dein Bett', 'a noise': 'Lärm', 'the bus': 'der Bus',
    'a break': 'eine Pause', 'your time': 'deine Zeit', 'care of the rabbits': 'Pflege der Kaninchen', 'a shower': 'eine Dusche', fun: 'Spaß', 'a picnic': 'ein Picknick', 'a cold': 'eine Erkältung', shopping: 'Einkaufen', 'to bed': 'ins Bett', home: 'nach Hause', 'by train': 'mit dem Zug', 'on holiday': 'in den Urlaub',
    cards: 'Karten', 'hide-and-seek': 'Verstecken', 'a joke': 'ein Witz', 'the time': 'die Uhrzeit', 'the truth': 'die Wahrheit', 'to music': 'Musik',
  });

  /* ======================= Falsche Freunde ======================= */
  D.falsche = [];
  const F = (zeilen) => zeilen.forEach((z) => D.falsche.push(Object.assign({ id: 'ff:' + z[0], fr: z[0], heisst: z[1], s1: z[2], d1: z[3], de: z[4], en: z[5], s2: z[6], d2: z[7], no: z[8].split(', ') }, z[9] || {})));
  F([
    // fr, heißt, Satz mit [fr], Deutsch, sieht aus wie, richtig, Satz mit [en], Deutsch, zwei weitere deutsche Ablenker
    ['become', 'werden', 'I want to [become] a vet.', 'Ich möchte Tierarzt werden.', 'bekommen', 'get', 'I always [get] money from my grandparents at Christmas.', 'Ich bekomme an Weihnachten immer Geld von meinen Großeltern.', 'kommen, besuchen', { auch: ['receive'], enNo: ['give', 'come'] }],
    ['gift', 'Geschenk', 'This ring is a [gift] from my aunt.', 'Dieser Ring ist ein Geschenk von meiner Tante.', 'Gift', 'poison', 'Be careful, there’s [poison] in this bottle!', 'Vorsicht, in dieser Flasche ist Gift!', 'Brief, Medizin', { enNo: ['water', 'medicine'] }],
    ['chef', 'Koch', 'The [chef] puts too much salt in the soup.', 'Der Koch tut zu viel Salz in die Suppe.', 'Chef', 'boss', 'My mum’s [boss] is very friendly.', 'Der Chef meiner Mama ist sehr freundlich.', 'Kellner, Gast', { auch: ['manager'], enNo: ['waiter', 'guest'] }],
    ['handy', 'praktisch', 'This little torch is really [handy].', 'Diese kleine Taschenlampe ist wirklich praktisch.', 'Handy', 'mobile phone', 'My [mobile phone] is broken, so I can’t call you.', 'Mein Handy ist kaputt, deshalb kann ich dich nicht anrufen.', 'schwer, teuer', { auch: ['mobile', 'phone', 'cell phone', 'cellphone', 'smartphone'], enNo: ['hand', 'camera'] }],
    ['also', 'auch', 'My sister [also] plays the drums.', 'Meine Schwester spielt auch Schlagzeug.', 'also', 'so', 'It’s raining, [so] we’re staying at home.', 'Es regnet, also bleiben wir zu Hause.', 'nie, oft', { auch: ['therefore'], enNo: ['but', 'because'], kurz: 1 }],
    ['who', 'wer', '[Who] is that man with the big hat?', 'Wer ist der Mann mit dem großen Hut?', 'wo', 'where', '[Where] are my glasses?', 'Wo ist meine Brille?', 'wie, wann', { enNo: ['when', 'how'] }],
    ['kind', 'nett', 'The old lady next door is very [kind].', 'Die alte Dame nebenan ist sehr nett.', 'Kind', 'child', 'This [child] can already read.', 'Dieses Kind kann schon lesen.', 'jung, reich', { auch: ['kid'], enNo: ['parent', 'adult'] }],
    ['fast', 'schnell', 'Cheetahs are very [fast].', 'Geparden sind sehr schnell.', 'fast', 'almost', 'Dinner is [almost] ready.', 'Das Essen ist fast fertig.', 'langsam, stark', { auch: ['nearly'], enNo: ['always', 'never'] }],
    ['bald', 'kahl', 'My uncle is [bald], so he wears a hat in the sun.', 'Mein Onkel ist kahl, deshalb trägt er in der Sonne einen Hut.', 'bald', 'soon', 'Christmas is coming [soon]!', 'Bald kommt Weihnachten!', 'blond, dick', { enNo: ['now', 'late'] }],
    ['spend', 'ausgeben', 'I [spend] a lot of money on books.', 'Ich gebe viel Geld für Bücher aus.', 'spenden', 'donate', 'We [donate] our old toys to the hospital.', 'Wir spenden unser altes Spielzeug dem Krankenhaus.', 'sparen, zählen', { auch: ['give'], enNo: ['sell', 'buy'] }],
    ['sea', 'Meer', 'The [sea] is cold in Scotland, even in summer.', 'Das Meer ist in Schottland sogar im Sommer kalt.', 'See', 'lake', 'There are big fish in this [lake].', 'In diesem See gibt es große Fische.', 'Berg, Fluss', { enNo: ['river', 'island'] }],
    ['wand', 'Zauberstab', 'The witch can’t find her [wand].', 'Die Hexe findet ihren Zauberstab nicht.', 'Wand', 'wall', 'There’s a spider on the [wall].', 'An der Wand sitzt eine Spinne.', 'Besen, Kessel', { enNo: ['floor', 'window'] }],
    ['rock', 'Felsen', 'There’s a seal on the [rock].', 'Auf dem Felsen liegt eine Robbe.', 'Rock', 'skirt', 'She’s wearing a yellow [skirt].', 'Sie trägt einen gelben Rock.', 'Strand, Boot', { enNo: ['shirt', 'dress'] }],
    ['brief', 'kurz', 'The film was boring, but very [brief].', 'Der Film war langweilig, aber sehr kurz.', 'Brief', 'letter', 'There’s a [letter] for you on the table.', 'Auf dem Tisch liegt ein Brief für dich.', 'lang, lustig', { enNo: ['envelope', 'stamp'] }],
    ['hut', 'Hütte', 'We’re sleeping in a little [hut] in the mountains.', 'Wir übernachten in einer kleinen Hütte in den Bergen.', 'Hut', 'hat', 'My grandpa never goes out without his [hat].', 'Mein Opa geht nie ohne seinen Hut aus dem Haus.', 'Höhle, Zelt', { enNo: ['coat', 'scarf'], kurz: 1 }],
    ['note', 'Notiz', 'There’s a [note] on the fridge: “Please buy milk!”', 'Am Kühlschrank hängt eine Notiz: „Bitte Milch kaufen!“', 'Note', 'mark', 'I’ve got a very good [mark] in History.', 'Ich habe in Geschichte eine sehr gute Note.', 'Lampe, Tasse', { auch: ['grade'], enNo: ['test', 'lesson'] }],
    ['menu', 'Speisekarte', 'Can we see the [menu], please?', 'Können wir bitte die Speisekarte sehen?', 'Menü', null, null, null, 'Rechnung, Küche'],
    ['map', 'Landkarte', 'Look, this is a [map] of Ireland.', 'Schau, das ist eine Landkarte von Irland.', 'Mappe', 'folder', 'My worksheets are in the red [folder].', 'Meine Arbeitsblätter sind in der roten Mappe.', 'Buch, Fahne', { auch: ['file', 'binder', 'ring binder'], enNo: ['timetable', 'card'] }],
    ['billion', 'Milliarde', 'There are more than a [billion] people in India.', 'In Indien leben mehr als eine Milliarde Menschen.', 'Billion', null, null, null, 'Million, Tausend'],
    ['gymnasium', 'Turnhalle', 'We play basketball in the [gymnasium].', 'Wir spielen in der Turnhalle Basketball.', 'Gymnasium', 'grammar school', 'My brother goes to a [grammar school].', 'Mein Bruder geht auf ein Gymnasium.', 'Grundschule, Mensa', { auch: ['secondary school', 'high school'], enNo: ['primary school', 'gym'] }],
    ['warehouse', 'Lagerhalle', 'The [warehouse] is full of boxes.', 'Die Lagerhalle ist voller Kisten.', 'Warenhaus', 'department store', 'There’s a big [department store] in our town.', 'In unserer Stadt gibt es ein großes Warenhaus.', 'Garage, Kirche', { enNo: ['post office', 'library'] }],
    ['photograph', 'Foto', 'This is an old [photograph] of my grandma.', 'Das ist ein altes Foto von meiner Oma.', 'Fotograf', 'photographer', 'The [photographer] is standing on a chair.', 'Der Fotograf steht auf einem Stuhl.', 'Kleid, Buch', { enNo: ['photo', 'camera'] }],
    ['mist', 'Nebel', 'I can’t see the castle because of the [mist].', 'Wegen des Nebels sehe ich die Burg nicht.', 'Mist', null, null, null, 'Regen, Baum'],
    ['tag', 'Etikett', 'The [tag] says that this T-shirt is ten pounds.', 'Auf dem Etikett steht, dass dieses T-Shirt zehn Pfund kostet.', 'Tag', 'day', 'What a beautiful [day]!', 'Was für ein schöner Tag!', 'Knopf, Verkäufer', { enNo: ['week', 'night'], kurz: 1 }],
    ['stool', 'Hocker', 'Stand on the [stool], then you can reach the shelf.', 'Stell dich auf den Hocker, dann kommst du an das Regal.', 'Stuhl', 'chair', 'This [chair] has only got three legs!', 'Dieser Stuhl hat nur drei Beine!', 'Teppich, Tisch', { enNo: ['table', 'desk'] }],
    ['wink', 'zwinkern', 'When Grandpa is joking, he [winks] at me.', 'Wenn Opa Spaß macht, zwinkert er mir zu.', 'winken', 'wave', 'We always [wave] when the train leaves.', 'Wir winken immer, wenn der Zug abfährt.', 'lächeln, pfeifen', { enNo: ['smile', 'shout'] }],
    ['brave', 'mutig', 'The [brave] girl jumps into the cold water.', 'Das mutige Mädchen springt ins kalte Wasser.', 'brav', 'good', 'Be [good] when Grandma is here!', 'Sei brav, wenn Oma da ist!', 'müde, traurig', { auch: ['well-behaved', 'well behaved'], enNo: ['bad', 'loud'] }],
    ['mean', 'bedeuten', 'What does this word [mean]?', 'Was bedeutet dieses Wort?', 'meinen', 'think', 'What do you [think]? Is this hat too big?', 'Was meinst du? Ist dieser Hut zu groß?', 'schreiben, sagen', { enNo: ['say', 'ask'] }],
    ['will', 'werden', 'Tomorrow it [will] rain.', 'Morgen wird es regnen.', 'wollen', 'want', 'I [want] a dog, but my parents say no.', 'Ich will einen Hund, aber meine Eltern sagen nein.', 'können, müssen', { enNo: ['can', 'must'] }],
    ['boot', 'Stiefel', 'There’s a mouse in my left [boot]!', 'In meinem linken Stiefel sitzt eine Maus!', 'Boot', 'boat', 'We’re crossing the lake in a small [boat].', 'Wir fahren in einem kleinen Boot über den See.', 'Bett, Tasche', { enNo: ['ship', 'bridge'] }],
    ['fabric', 'Stoff', 'The [fabric] of this dress is very soft.', 'Der Stoff dieses Kleides ist sehr weich.', 'Fabrik', 'factory', 'My mum works in a big [factory].', 'Meine Mama arbeitet in einer großen Fabrik.', 'Farbe, Preis', { auch: ['plant'], enNo: ['farm', 'shop'] }],
    ['art', 'Kunst', 'There’s a lot of modern [art] in this museum.', 'In diesem Museum gibt es viel moderne Kunst.', 'Art', 'kind', 'What [kind] of music do you like?', 'Welche Art von Musik magst du?', 'Musik, Möbel', { auch: ['sort', 'type'], enNo: ['name', 'song'] }],
    ['rat', 'Ratte', 'There’s a [rat] under the bridge.', 'Unter der Brücke ist eine Ratte.', 'Rat', 'advice', 'Can you give me some [advice]?', 'Kannst du mir einen Rat geben?', 'Ente, Katze', { enNo: ['money', 'food'] }],
    ['floor', 'Fußboden', 'The baby is playing on the [floor].', 'Das Baby spielt auf dem Fußboden.', 'Flur', 'hall', 'Our coats are in the [hall].', 'Unsere Mäntel sind im Flur.', 'Sofa, Balkon', { auch: ['hallway', 'corridor'], enNo: ['kitchen', 'roof'] }],
    ['hose', 'Gartenschlauch', 'Grandpa waters the flowers with a [hose].', 'Opa gießt die Blumen mit einem Gartenschlauch.', 'Hose', 'trousers', 'My [trousers] are too long.', 'Meine Hose ist zu lang.', 'Eimer, Regenschirm', { auch: ['pants'], enNo: ['shoes', 'sleeves'] }],
    ['bad', 'schlecht', 'The weather is really [bad] today.', 'Das Wetter ist heute wirklich schlecht.', 'Bad', 'bathroom', 'The [bathroom] is next to the kitchen.', 'Das Bad ist neben der Küche.', 'warm, windig', { enNo: ['bedroom', 'garden'] }],
    ['still', 'immer noch', 'It’s ten o’clock and my brother is [still] asleep.', 'Es ist zehn Uhr, und mein Bruder schläft immer noch.', 'still', 'quiet', 'Please be [quiet]! The baby is asleep.', 'Sei bitte still! Das Baby schläft.', 'schon, nie', { auch: ['silent'], enNo: ['loud', 'quick'] }],
    ['herd', 'Herde', 'There’s a [herd] of cows on the road.', 'Auf der Straße steht eine Herde Kühe.', 'Herd', 'cooker', 'The soup is on the [cooker].', 'Die Suppe steht auf dem Herd.', 'Hirte, Zaun', { auch: ['stove', 'hob'], enNo: ['cupboard', 'fridge'] }],
    ['sensible', 'vernünftig', 'Be [sensible] and wear a helmet!', 'Sei vernünftig und setz einen Helm auf!', 'sensibel', null, null, null, 'schnell, fröhlich'],
    ['novel', 'Roman', 'This [novel] has got six hundred pages.', 'Dieser Roman hat sechshundert Seiten.', 'Novelle', null, null, null, 'Lied, Gedicht'],
  ]);

  /* ======================= Leicht zu verwechseln: [richtig], falsches Wort ======================= */
  D.wechsel = [
    ['You’re so [lucky]! You always win.', 'Du hast so ein Glück! Du gewinnst immer.', 'happy', '„lucky“ = Glück haben, „happy“ = froh sein.'],
    ['I’m [happy] because we’ve got a new puppy.', 'Ich bin glücklich, weil wir einen neuen Welpen haben.', 'lucky', '„happy“ = froh sein, „lucky“ = Glück haben.', ['glad']],
    ['My grandma [teaches] me French.', 'Meine Oma bringt mir Französisch bei.', 'learns', '„teach“ = jemandem etwas beibringen, „learn“ = selbst lernen.'],
    ['We [learn] ten new words every day.', 'Wir lernen jeden Tag zehn neue Wörter.', 'teach', '„learn“ = selbst lernen, „teach“ = anderen etwas beibringen.'],
    ['Can I [borrow] your ruler?', 'Kann ich mir dein Lineal ausleihen?', 'lend', '„borrow“ = sich etwas leihen, „lend“ = jemandem etwas leihen.'],
    ['Can you [lend] me your ruler?', 'Kannst du mir dein Lineal leihen?', 'borrow', '„lend“ = jemandem etwas leihen, „borrow“ = sich etwas leihen.'],
    ['Please [say] that again.', 'Sag das bitte noch einmal.', 'tell', '„say something“, aber „tell somebody something“.'],
    ['[Tell] me about your holiday!', 'Erzähl mir von deinem Urlaub!', 'Say', 'Nach „tell“ steht gleich die Person: tell me.'],
    ['[Listen]! I can hear a wolf.', 'Hör mal! Ich höre einen Wolf.', 'Hear', '„listen“ = absichtlich zuhören, „hear“ = etwas hören, ob man will oder nicht.'],
    ['Camping with you is always [fun].', 'Zelten mit dir macht immer Spaß.', 'funny', '„fun“ = es macht Spaß, „funny“ = man muss lachen.'],
    ['This joke is really [funny].', 'Dieser Witz ist wirklich lustig.', 'fun', '„funny“ = lustig, man muss lachen. „fun“ = Spaß.', ['amusing', 'hilarious']],
    ['My brother is very [tall].', 'Mein Bruder ist sehr groß.', 'long', 'Menschen, Bäume und Häuser sind „tall“, Straßen und Haare „long“.', ['big']],
    ['This river is a hundred miles [long].', 'Dieser Fluss ist hundert Meilen lang.', 'tall', '„long“ = lang, „tall“ = hoch, groß gewachsen.'],
    ['Come on, let’s go [home]!', 'Komm, lass uns nach Hause gehen!', 'house', '„home“ = das Zuhause, „house“ = das Gebäude.'],
    ['An elephant is bigger [than] a horse.', 'Ein Elefant ist größer als ein Pferd.', 'then', '„than“ = als (beim Vergleichen), „then“ = dann.'],
    ['First we eat, and [then] we play.', 'Erst essen wir, und dann spielen wir.', 'than', '„then“ = dann, „than“ = als (beim Vergleichen).'],
    ['It’s only one [hour] to London by train.', 'Mit dem Zug ist es nur eine Stunde bis London.', 'lesson', '„hour“ = 60 Minuten, „lesson“ = Unterrichtsstunde.'],
    ['This elephant is very [heavy].', 'Dieser Elefant ist sehr schwer.', 'difficult', '„heavy“ = schwer beim Tragen, „difficult“ = schwierig.'],
    ['This Maths exercise is too [difficult] for me.', 'Diese Matheaufgabe ist mir zu schwer.', 'heavy', '„difficult“ = schwierig, „heavy“ = schwer beim Tragen.', ['hard', 'tricky']],
  ].map((z) => ({ id: 'vw:' + z[0], ex: z[0], exDe: z[1], statt: z[2], m: z[3], auch: z[4] || [] }));

  /* ======================= Gleich klingende Wörter: [richtig], die anderen, Merksatz ======================= */
  const HM = {
    there: '„there“ = dort, es gibt. „their“ = ihr, ihre (von ihnen). „they’re“ = they are.',
    its: '„its“ = sein, ihr (gehört dem Tier oder Ding). „it’s“ = it is.',
    your: '„your“ = dein, euer. „you’re“ = you are.',
    to: '„to“ = zu, nach. „too“ = zu (viel), auch. „two“ = 2.',
    wear: '„wear“ = tragen, anhaben. „where“ = wo.',
    hear: '„hear“ = hören (da steckt „ear“, das Ohr, drin). „here“ = hier.',
    know: '„know“ = wissen, kennen. „no“ = nein, kein.',
    buy: '„buy“ = kaufen. „by“ = mit, bei, von. „bye“ = tschüs.',
    sun: '„sun“ = Sonne. „son“ = Sohn.',
    write: '„write“ = schreiben. „right“ = rechts, richtig.',
    meet: '„meet“ = treffen. „meat“ = Fleisch.',
    see: '„see“ = sehen. „sea“ = Meer.',
    four: '„four“ = 4. „for“ = für.',
    week: '„week“ = Woche. „weak“ = schwach.',
    our: '„our“ = unser. „hour“ = Stunde.',
    whose: '„whose“ = wessen. „who’s“ = who is.',
    piece: '„piece“ = Stück. „peace“ = Frieden.',
    pair: '„pair“ = Paar. „pear“ = Birne.',
    flower: '„flower“ = Blume. „flour“ = Mehl.',
    eye: '„eye“ = Auge. „I“ = ich.',
    tail: '„tail“ = Schwanz. „tale“ = Märchen.',
    ate: '„eight“ = 8. „ate“ = aß (Vergangenheit von „eat“).',
    won: '„one“ = 1. „won“ = gewann (Vergangenheit von „win“).',
    wood: '„wood“ = Holz. „would“ = würde.',
  };
  D.gleich = [
    ['The twins love [their] new dog.', 'Die Zwillinge lieben ihren neuen Hund.', 'there, they’re', 'there'],
    ['[There] is a bear in the garden!', 'Da ist ein Bär im Garten!', 'Their, They’re', 'there'],
    ['[They’re] always late.', 'Sie kommen immer zu spät.', 'Their, There', 'there'],
    ['The dog is eating [its] dinner.', 'Der Hund frisst sein Abendessen.', 'it’s', 'its'],
    ['Take a jacket. [It’s] cold outside.', 'Nimm eine Jacke mit. Es ist kalt draußen.', 'Its', 'its'],
    ['Is this [your] bag?', 'Ist das deine Tasche?', 'you’re', 'your'],
    ['[You’re] my best friend.', 'Du bist meine beste Freundin.', 'Your', 'your'],
    ['This soup is [too] hot.', 'Diese Suppe ist zu heiß.', 'to, two', 'to'],
    ['I’ve got [two] brothers and a sister.', 'Ich habe zwei Brüder und eine Schwester.', 'to, too', 'to'],
    ['We’re going [to] the cinema tonight.', 'Wir gehen heute Abend ins Kino.', 'too, two', 'to'],
    ['[Where] is my key?', 'Wo ist mein Schlüssel?', 'Wear', 'wear'],
    ['What do you [wear] at school?', 'Was trägst du in der Schule?', 'where', 'wear'],
    ['Come [here], please!', 'Komm bitte hierher!', 'hear', 'hear'],
    ['The music is too loud. I can’t [hear] you.', 'Die Musik ist zu laut. Ich kann dich nicht hören.', 'here', 'hear'],
    ['I don’t [know] the answer.', 'Ich weiß die Antwort nicht.', 'no', 'know'],
    ['There’s [no] milk in the fridge.', 'Im Kühlschrank ist keine Milch.', 'know', 'know'],
    ['I want to [buy] a new ball.', 'Ich möchte einen neuen Ball kaufen.', 'by, bye', 'buy'],
    ['We go to school [by] bus.', 'Wir fahren mit dem Bus zur Schule.', 'buy, bye', 'buy'],
    ['Mr Hill is here with his [son].', 'Mr Hill ist mit seinem Sohn hier.', 'sun', 'sun'],
    ['The [sun] is really hot today.', 'Die Sonne ist heute wirklich heiß.', 'son', 'sun'],
    ['Turn [right] at the church.', 'Biege an der Kirche rechts ab.', 'write', 'write'],
    ['Please [write] your name on the paper.', 'Schreib bitte deinen Namen auf das Blatt.', 'right', 'write'],
    ['Let’s [meet] at the station.', 'Treffen wir uns am Bahnhof!', 'meat', 'meet'],
    ['My cousin doesn’t eat [meat].', 'Mein Cousin isst kein Fleisch.', 'meet', 'meet'],
    ['I can [see] a ship.', 'Ich kann ein Schiff sehen.', 'sea', 'see'],
    ['There are dolphins in the [sea].', 'Im Meer gibt es Delfine.', 'see', 'see'],
    ['This letter is [for] you.', 'Dieser Brief ist für dich.', 'four', 'four'],
    ['A chair has got [four] legs.', 'Ein Stuhl hat vier Beine.', 'for', 'four'],
    ['There are seven days in a [week].', 'Eine Woche hat sieben Tage.', 'weak', 'week'],
    ['I’m ill and I feel very [weak].', 'Ich bin krank und fühle mich sehr schwach.', 'week', 'week'],
    ['This is [our] new house.', 'Das ist unser neues Haus.', 'hour', 'our'],
    ['The film is one [hour] long.', 'Der Film dauert eine Stunde.', 'our', 'our'],
    ['[Whose] jacket is this?', 'Wessen Jacke ist das?', 'Who’s', 'whose'],
    ['[Who’s] that boy over there?', 'Wer ist der Junge da drüben?', 'Whose', 'whose'],
    ['Can I have a [piece] of cake?', 'Kann ich ein Stück Kuchen haben?', 'peace', 'piece'],
    ['I need a new [pair] of shoes.', 'Ich brauche ein neues Paar Schuhe.', 'pear', 'pair'],
    ['This [pear] is green and sweet.', 'Diese Birne ist grün und süß.', 'pair', 'pair'],
    ['There’s a bee on this [flower].', 'Auf dieser Blume sitzt eine Biene.', 'flour', 'flower'],
    ['You need [flour], eggs and milk for pancakes.', 'Für Pfannkuchen braucht man Mehl, Eier und Milch.', 'flower', 'flower'],
    ['I’ve got something in my [eye].', 'Ich habe etwas im Auge.', 'I', 'eye'],
    ['The cat is playing with its [tail].', 'Die Katze spielt mit ihrem Schwanz.', 'tale', 'tail'],
    ['School starts at [eight] o’clock.', 'Die Schule beginnt um acht Uhr.', 'ate', 'ate'],
    ['There’s only [one] biscuit left.', 'Es ist nur noch ein Keks übrig.', 'won', 'won'],
    ['This table is made of [wood].', 'Dieser Tisch ist aus Holz.', 'would', 'wood'],
  ].map((z) => ({ id: 'gl:' + z[0], ex: z[0], exDe: z[1], no: z[2].split(', '), m: HM[z[3]] }));

  /* ======================= Mehrzahl: [Einzahl, Mehrzahl, Deutsch, weitere gültige] nach Regeln ======================= */
  D.mehrRegel = {
    irr: 'Diese Mehrzahl ist unregelmäßig. Man muss sie auswendig lernen.',
    gleich: 'Bei diesem Tier sind Einzahl und Mehrzahl gleich.',
    ves: 'Aus f oder fe wird in der Mehrzahl ves.',
    ies: 'Vor dem y steht ein Mitlaut: Aus y wird ies.',
    ys: 'Vor dem y steht ein Selbstlaut (a, e, o): Es kommt nur ein s dazu.',
    es: 'Nach einem Zischlaut (s, ss, x, ch, sh) hängt man „es“ an.',
    oes: 'Bei diesem Wort auf o hängt man „es“ an.',
    os: 'Bei diesem Wort auf o hängt man nur s an.',
    s: 'Hier kommt ganz normal nur ein s dazu. Nicht jedes f wird zu v.',
  };
  D.mehrzahl = [];
  const M = (regel, zeilen) => zeilen.forEach((z) => D.mehrzahl.push({ id: 'mz:' + z[0], en: z[0], pl: z[1], de: z[2], auch: z[3] || [], regel }));
  M('irr', [['man', 'men', 'Mann'], ['woman', 'women', 'Frau'], ['child', 'children', 'Kind'], ['foot', 'feet', 'Fuß'], ['tooth', 'teeth', 'Zahn'], ['goose', 'geese', 'Gans'], ['mouse', 'mice', 'Maus'], ['snowman', 'snowmen', 'Schneemann'], ['policeman', 'policemen', 'Polizist'], ['grandchild', 'grandchildren', 'Enkelkind']]);
  M('gleich', [['sheep', 'sheep', 'Schaf'], ['deer', 'deer', 'Reh'], ['fish', 'fish', 'Fisch', ['fishes']]]);
  M('ves', [['knife', 'knives', 'Messer'], ['shelf', 'shelves', 'Regal'], ['leaf', 'leaves', 'Blatt am Baum'], ['wolf', 'wolves', 'Wolf'], ['half', 'halves', 'Hälfte'], ['wife', 'wives', 'Ehefrau'], ['thief', 'thieves', 'Dieb'], ['scarf', 'scarves', 'Schal', ['scarfs']], ['calf', 'calves', 'Kalb'], ['loaf', 'loaves', 'Brotlaib'], ['life', 'lives', 'Leben']]);
  M('ies', [['baby', 'babies', 'Baby'], ['hobby', 'hobbies', 'Hobby'], ['country', 'countries', 'Land'], ['city', 'cities', 'Stadt'], ['family', 'families', 'Familie'], ['story', 'stories', 'Geschichte'], ['party', 'parties', 'Party'], ['strawberry', 'strawberries', 'Erdbeere'], ['cherry', 'cherries', 'Kirsche'], ['butterfly', 'butterflies', 'Schmetterling'], ['puppy', 'puppies', 'Welpe'], ['library', 'libraries', 'Bücherei'], ['dictionary', 'dictionaries', 'Wörterbuch'], ['diary', 'diaries', 'Tagebuch'], ['fairy', 'fairies', 'Fee'], ['lady', 'ladies', 'Dame']]);
  M('ys', [['boy', 'boys', 'Junge'], ['key', 'keys', 'Schlüssel'], ['day', 'days', 'Tag'], ['monkey', 'monkeys', 'Affe'], ['toy', 'toys', 'Spielzeug'], ['donkey', 'donkeys', 'Esel'], ['birthday', 'birthdays', 'Geburtstag'], ['valley', 'valleys', 'Tal']]);
  M('es', [['bus', 'buses', 'Bus', ['busses']], ['box', 'boxes', 'Schachtel'], ['class', 'classes', 'Klasse'], ['glass', 'glasses', 'Glas'], ['dress', 'dresses', 'Kleid'], ['sandwich', 'sandwiches', 'Sandwich'], ['watch', 'watches', 'Armbanduhr'], ['brush', 'brushes', 'Bürste'], ['dish', 'dishes', 'Gericht'], ['peach', 'peaches', 'Pfirsich'], ['fox', 'foxes', 'Fuchs'], ['church', 'churches', 'Kirche'], ['match', 'matches', 'Streichholz'], ['address', 'addresses', 'Adresse'], ['witch', 'witches', 'Hexe'], ['bench', 'benches', 'Sitzbank']]);
  M('oes', [['potato', 'potatoes', 'Kartoffel'], ['tomato', 'tomatoes', 'Tomate'], ['hero', 'heroes', 'Held']]);
  M('os', [['photo', 'photos', 'Foto'], ['piano', 'pianos', 'Klavier'], ['kilo', 'kilos', 'Kilo'], ['radio', 'radios', 'Radio'], ['kangaroo', 'kangaroos', 'Känguru'], ['zoo', 'zoos', 'Zoo']]);
  M('s', [['roof', 'roofs', 'Dach'], ['chef', 'chefs', 'Koch'], ['giraffe', 'giraffes', 'Giraffe'], ['cliff', 'cliffs', 'Klippe']]);
  /** Sätze mit falscher Mehrzahl (Stufe 8) */
  D.mehrFehler = [
    ['There are three {mouses} in the kitchen!', 'mouse', 'In der Küche sind drei Mäuse!'], ['My {foots} are cold.', 'foot', 'Meine Füße sind kalt.'], ['All the {childs} are playing outside.', 'child', 'Alle Kinder spielen draußen.'],
    ['Brush your {tooths} before you go to bed!', 'tooth', 'Putz dir die Zähne, bevor du ins Bett gehst!'], ['The two {womans} are singing a song.', 'woman', 'Die beiden Frauen singen ein Lied.'], ['There are five {sheeps} in our garden.', 'sheep', 'In unserem Garten stehen fünf Schafe.'],
    ['Put the {knifes} next to the plates, please.', 'knife', 'Leg bitte die Messer neben die Teller.'], ['My {hobbys} are chess and judo.', 'hobby', 'Meine Hobbys sind Schach und Judo.'], ['I can hear {wolfs} in the forest.', 'wolf', 'Ich höre Wölfe im Wald.'],
    ['We need six {tomatos} for the soup.', 'tomato', 'Für die Suppe brauchen wir sechs Tomaten.'], ['The {leafs} are red and yellow in autumn.', 'leaf', 'Im Herbst sind die Blätter rot und gelb.'], ['Both {babys} are asleep.', 'baby', 'Beide Babys schlafen.'],
    ['There are ten {boxs} in the attic.', 'box', 'Auf dem Dachboden stehen zehn Schachteln.'], ['The {monkies} are sitting in the tree.', 'monkey', 'Die Affen sitzen im Baum.'], ['Three {mans} are standing on the roof.', 'man', 'Drei Männer stehen auf dem Dach.'],
    ['These {photoes} of you are really funny.', 'photo', 'Diese Fotos von dir sind wirklich lustig.'], ['How many {countrys} are there in Europe?', 'country', 'Wie viele Länder gibt es in Europa?'], ['There are two {buss} in front of the school.', 'bus', 'Vor der Schule stehen zwei Busse.'],
  ].map((z) => ({ id: 'mf:' + z[1], ex: z[0], sg: z[1], exDe: z[2] }));

  /* ======================= Schreibfallen: [richtig, Deutsch, falsche Schreibungen, Merksatz, Satz, Satz auf Deutsch] ======================= */
  D.schreib = [
    ['friend', 'Freund', 'freind, frend, frind', 'Am Ende steckt „end“: fri-end.', 'My best [friend] is called Paul.', 'Mein bester Freund heißt Paul.', ['mate']],
    ['because', 'weil', 'becouse, becaus, beacause', 'be + cause: mit au und e am Ende.', 'I’m tired [because] it’s very late.', 'Ich bin müde, weil es sehr spät ist.'],
    ['beautiful', 'schön', 'beatiful, beautifull, beautyful', 'Vorne beau, dann ti, am Ende nur ein l.', 'What a [beautiful] picture!', 'Was für ein schönes Bild!', ['lovely', 'nice', 'pretty', 'wonderful']],
    ['Wednesday', 'Mittwoch', 'Wensday, Wednsday, Wedensday', 'Man hört das erste d nicht: Wed-nes-day.', 'We’ve got PE on [Wednesday].', 'Am Mittwoch haben wir Sport.'],
    ['February', 'Februar', 'Febuary, Februery, Febuery', 'Nach dem b kommt ein r: Feb-ru-ary.', 'My birthday is in [February].', 'Ich habe im Februar Geburtstag.'],
    ['tomorrow', 'morgen', 'tommorow, tomorow, tommorrow', 'Ein m, zwei r.', 'The test is [tomorrow].', 'Der Test ist morgen.'],
    ['eight', 'acht', 'eigth, eigt, aight', 'Erst g, dann h, dann t: ei-ght.', 'A spider has got [eight] legs.', 'Eine Spinne hat acht Beine.'],
    ['autumn', 'Herbst', 'autum, autunm, automn', 'Am Ende mn, das n hört man nicht.', 'The leaves fall in [autumn].', 'Im Herbst fallen die Blätter.', ['fall']],
    ['island', 'Insel', 'iland, ailand, ighland', 'Mit einem s, das man nicht hört.', 'Ireland is a green [island].', 'Irland ist eine grüne Insel.'],
    ['knife', 'Messer', 'nife, knief, knaif', 'Mit einem k, das man nicht hört.', 'This [knife] is very sharp.', 'Dieses Messer ist sehr scharf.'],
    ['library', 'Bücherei', 'libary, librery, libarry', 'Nach dem b kommt ein r: li-bra-ry.', 'The [library] is closed today.', 'Die Bücherei ist heute geschlossen.'],
    ['neighbour', 'Nachbar', 'neigbour, naighbour, nieghbour', 'Mit eigh wie in „eight“.', 'Our [neighbour] has got a parrot.', 'Unser Nachbar hat einen Papagei.', ['neighbor']],
    ['colour', 'Farbe', 'coulor, collour, culour', 'Erst o, am Ende our.', 'What’s your favourite [colour]?', 'Was ist deine Lieblingsfarbe?', ['color']],
    ['vegetable', 'Gemüse', 'vegtable, vegetabel, vegitable', 'In der Mitte ge, am Ende table.', 'Which [vegetable] is green and long?', 'Welches Gemüse ist grün und lang?', ['veg']],
    ['restaurant', 'Restaurant', 'restaurent, resturant, restorant', 'Mit au in der Mitte und ant am Ende.', 'The [restaurant] is next to the cinema.', 'Das Restaurant ist neben dem Kino.'],
    ['biscuit', 'Keks', 'biscit, biskuit, bisquit', 'Mit c und ui: bis-cuit.', 'Can I have a [biscuit]?', 'Kann ich einen Keks haben?', ['cookie']],
    ['guitar', 'Gitarre', 'gitar, guitarre, guittar', 'Mit gui und nur einem t.', 'My uncle plays the [guitar].', 'Mein Onkel spielt Gitarre.'],
    ['castle', 'Burg', 'castel, cassle, kastle', 'Mit einem t, das man nicht hört.', 'There’s a ghost in this [castle].', 'In dieser Burg gibt es ein Gespenst.'],
    ['thumb', 'Daumen', 'thum, thumm, tumb', 'Am Ende ein b, das man nicht hört.', 'I can’t write. My [thumb] hurts.', 'Ich kann nicht schreiben. Mein Daumen tut weh.'],
    ['breakfast', 'Frühstück', 'breakfeast, brekfast, breakfirst', 'break + fast.', 'I have cereal for [breakfast].', 'Zum Frühstück esse ich Frühstücksflocken.', ['brekkie']],
    ['favourite', 'Lieblings-', 'favourit, favorit, favrite', 'Mit our in der Mitte und e am Ende.', 'Blue is my [favourite] colour.', 'Blau ist meine Lieblingsfarbe.', ['favorite']],
    ['different', 'verschieden', 'diffrent, diferent, differend', 'Zwei f, dann erent.', 'My socks have got two [different] colours.', 'Meine Socken haben zwei verschiedene Farben.'],
    ['interesting', 'interessant', 'intresting, interresting, interessting', 'inter + est + ing, alles mit einem r und einem s.', 'This book is very [interesting].', 'Dieses Buch ist sehr interessant.'],
    ['really', 'wirklich', 'realy, reely, realley', 'real + ly, also zwei l.', 'This film is [really] funny.', 'Dieser Film ist wirklich lustig.', ['very']],
    ['swimming', 'Schwimmen', 'swiming, swimmin, swimmeing', 'Kurzer Selbstlaut: Das m wird verdoppelt.', 'I love [swimming] in the sea.', 'Ich liebe das Schwimmen im Meer.', ['to swim'], { swim: 'Hier braucht das Wort noch die Endung ing.' }],
    ['running', 'Laufen', 'runing, runnig, runneing', 'Kurzer Selbstlaut: Das n wird verdoppelt.', '[Running] makes me hungry.', 'Laufen macht mich hungrig.', ['jogging'], { run: 'Hier braucht das Wort noch die Endung ing.' }],
    ['writing', 'Schreiben', 'writting, writeing, riting', 'write ohne e + ing, nur ein t.', 'I like [writing] stories.', 'Ich schreibe gern Geschichten.', ['to write'], { write: 'Hier braucht das Wort noch die Endung ing.' }],
    ['people', 'Leute', 'peaple, peopel, poeple', 'Mit eo in der Mitte und le am Ende.', 'There are a lot of [people] on the bus.', 'Im Bus sind viele Leute.'],
    ['school', 'Schule', 'shool, scool, schoole', 'Mit sch wie auf Deutsch, dann oo.', 'Our [school] is very old.', 'Unsere Schule ist sehr alt.'],
    ['daughter', 'Tochter', 'doughter, daugther, dauther', 'Mit au, dann gh und t: daugh-ter.', 'Mrs Lee has got a [daughter] and a son.', 'Mrs Lee hat eine Tochter und einen Sohn.'],
    ['answer', 'Antwort', 'anser, awnser, answear', 'Mit einem w, das man nicht hört.', 'This is the right [answer].', 'Das ist die richtige Antwort.'],
    ['question', 'Frage', 'qestion, quesstion, queschion', 'qu, dann es und tion.', 'That’s a good [question]!', 'Das ist eine gute Frage!'],
    ['language', 'Sprache', 'langauge, languge, lenguage', 'lan + gu + age.', 'French is a beautiful [language].', 'Französisch ist eine schöne Sprache.'],
    ['mountain', 'Berg', 'mountin, mauntain, moutain', 'Mit ou und ai: moun-tain.', 'Our house is near a [mountain].', 'Unser Haus steht in der Nähe eines Berges.'],
    ['sandwich', 'Sandwich', 'sandwitch, sandwhich, sendwich', 'sand + wich, ohne t.', 'I’ve got a cheese [sandwich] in my bag.', 'Ich habe ein Käsesandwich in meiner Tasche.'],
    ['chocolate', 'Schokolade', 'choclate, chocolade, shocolate', 'Mit ch am Anfang und te am Ende.', 'I love hot [chocolate].', 'Ich liebe heiße Schokolade.'],
    ['birthday', 'Geburtstag', 'birtday, birthsday, burthday', 'birth + day.', 'Happy [birthday], Tom!', 'Alles Gute zum Geburtstag, Tom!'],
    ['forty', 'vierzig', 'fourty, fourthy, forthy', 'four und fourteen mit u, aber forty ohne u.', 'My mum is [forty] years old.', 'Meine Mama ist vierzig Jahre alt.'],
    ['fifteen', 'fünfzehn', 'fiveteen, fifeteen, fiveten', 'Aus five wird fif.', 'I need [fifteen] minutes.', 'Ich brauche fünfzehn Minuten.'],
    ['ninth', 'neunter', 'nineth, nineht, ninthe', 'Bei nine fällt das e weg.', 'September is the [ninth] month.', 'Der September ist der neunte Monat.'],
    ['twelfth', 'zwölfter', 'twelvth, twelth, twelveth', 'Aus ve wird f: twelve, twelfth.', 'December is the [twelfth] month.', 'Der Dezember ist der zwölfte Monat.'],
    ['listen', 'zuhören', 'lissen, lisen, listin', 'Mit einem t, das man nicht hört.', 'Please [listen] to me!', 'Bitte hör mir zu!'],
    ['clothes', 'Kleidung', 'cloths, clothers, cloathes', 'Mit th und es am Ende.', 'I need new [clothes].', 'Ich brauche neue Kleidung.', ['clothing'], { cloth: '„cloth“ ist Stoff oder ein Tuch.' }],
    ['grandfather', 'Großvater', 'grandfarther, granfather, grandfater', 'grand mit d, dann father.', 'My [grandfather] was a sailor.', 'Mein Großvater war Matrose.', ['grandpa', 'grandad', 'granddad']],
    ['bicycle', 'Fahrrad', 'bycicle, bicicle, bycycle', 'Erst i, dann y: bi-cy-cle.', 'This [bicycle] is too small for me.', 'Dieses Fahrrad ist zu klein für mich.', ['bike']],
  ].map((z) => ({ id: 'sf:' + z[0], en: z[0], de: z[1], falsche: z[2].split(', '), m: z[3], ex: z[4], exDe: z[5], auch: z[6] || [], falsch: z[7] || {} }));
})();
