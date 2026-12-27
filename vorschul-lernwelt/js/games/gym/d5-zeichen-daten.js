/* ==========================================================================
   Station „Zeichen-Setzer“ (D5.4, Klasse 5): Sätze und Texte. Alles von Hand geschrieben, eigene Beispiele.
   Erzeuger und Prüfung der Antworten: d5-zeichen-tasks.js. Unabhängige Prüfung dieser Daten: tests/lib/d5-zeichen-regeln.js.

   SCHREIBWEISE: Die Daten sind immer die RICHTIGEN Sätze mit allen Zeichen; die App nimmt Zeichen heraus. Zusätze:
     ,a ,n ,g   Grund eines Kommas (nur in mix, mixrede, texte, redetexte): a Aufzählung, n Haupt- und Nebensatz, g Gegensatz (aber, sondern …)
     ^Wort      dieses Wort ist auch mitten im Satz groß (Nomen, Name): bei Texten ohne Großschreibung am Satzanfang bleibt es groß
     S|V|R      Hauptsatz: Subjekt, konjugiertes Verb, Rest (für die Umstellung nach einem vorangestellten Nebensatz)

   NUR HINTEN ANFÜGEN, nie dazwischen einfügen oder umordnen: Fehlaufgaben merken sich die Nummer des Eintrags für den nächsten Tag.
   AUSWAHL: nur Sätze mit genau einer vertretbaren Zeichensetzung. Weggelassen sind freigestellte Kommas (zwei ganze Hauptsätze mit „und“,
   Infinitivgruppen außer beim Sinnunterschied), nicht eindeutig gleichrangige Adjektive, ruhige Aufforderungen (Punkt oder Ausrufezeichen)
   und Ausrufe in Form eines Aussagesatzes. Bei zwei Nebensätzen mit „und“ kann der zweite nie als Hauptsatz gelesen werden („… und mein Hals so
   stark schmerzt“), nach einer Rede folgt nie ein Satz, der auch gesprochen sein könnte (bei zweisatz sagt die Frage: Beide Sätze werden gesprochen), und ohne Großschreibung passt das letzte Satzglied
   nie an den Anfang des nächsten Satzes.
   ========================================================================== */
(function () {
  'use strict';
  const G = (window.LT.gym = window.LT.gym || {});
  const D = (G.zeichenDaten = {});

  /* ======================= Satzschlusszeichen: einzelne Sätze ======================= */
  D.satz = {
    /* Aussagesätze */
    a: [
      'Der Zug nach Passau fährt um acht Uhr ab.', 'Unsere Klasse besucht morgen das Planetarium.', 'Im Herbst sammeln die Eichhörnchen Vorräte.',
      'Der Blauwal ist das größte Tier der Erde.', 'Jana übt jeden Nachmittag Klarinette.', 'Am Wochenende bleibt die Bücherei geschlossen.',
      'Mein Onkel repariert alte Fahrräder.', 'In der Wüste wird es nachts sehr kalt.', 'Die Theatergruppe probt heute in der Aula.',
      'Im Keller stehen noch drei leere Kisten.', 'Fledermäuse schlafen mit dem Kopf nach unten.', 'Nach der sechsten Stunde fährt kein Bus mehr.',
      'Der Mond hat kein eigenes Licht.', 'Emil hat gestern sein erstes Tor geschossen.', 'Auf dem Dachboden liegt ein alter Globus.',
      'Die Ausstellung endet am dritten März.', 'Mein Großvater war früher Lokführer.', 'Aus Kakaobohnen wird Schokolade hergestellt.',
      'Im Sommer zelten wir an einem kleinen See.', 'Die Donau mündet ins Schwarze Meer.', 'Kolibris können in der Luft stehen bleiben.',
      'Unser Nachbar züchtet seltene Hühner.', 'Zum Frühstück gab es Rührei mit Schnittlauch.', 'Der Schlüssel liegt unter der Fußmatte.',
      'Meine Cousine wohnt seit einem Jahr in Regensburg.', 'Spinnen haben acht Beine.', 'Das Hallenbad öffnet dienstags erst am Nachmittag.',
      'Vor dem Rathaus steht ein alter Brunnen.', 'In der Pause spielen wir Tischtennis.', 'Auf der Insel gibt es keine Autos.',
      'Der Hausmeister wechselt die Glühbirne aus.', 'Nele schreibt seit zwei Jahren Tagebuch.', 'Die Alpen sind ein Hochgebirge.',
      'Zwei Schüler verteilen die neuen Hefte.', 'Mein Wecker klingelt jeden Morgen um sechs Uhr.', 'Der Film dauert ungefähr neunzig Minuten.',
      'Honigbienen leben in einem Volk zusammen.', 'Hinter der Schule beginnt ein kleiner Wald.', 'Die neue Schwimmlehrerin heißt Frau Aydin.',
      'Im Museum hängt eine Karte aus dem Mittelalter.',
    ],
    /* Fragesätze mit Fragewort */
    w: [
      'Wann beginnt das Konzert?', 'Wie viele Planeten hat unser Sonnensystem?', 'Wo hast du dein Fahrrad abgestellt?', 'Wer hat die Fenster offen gelassen?',
      'Warum fliegen Zugvögel nach Süden?', 'Welches Buch liest du gerade?', 'Wohin führt dieser Weg?', 'Woher kommt das seltsame Geräusch?',
      'Wem gehört der rote Rucksack?', 'Was machst du am Samstag?', 'Wie alt wird eine Schildkröte?', 'Wie lange dauert die Fahrt nach Nürnberg?',
      'Welche Farbe hat euer neues Auto?', 'Warum ist der Himmel blau?', 'Wen hast du zu deiner Feier eingeladen?', 'Wie heißt die Hauptstadt von Portugal?',
      'Wo leben Pinguine?', 'Wann wurde die Burg gebaut?', 'Wofür brauchst du so viel Klebeband?', 'Was frisst ein Igel am liebsten?',
    ],
    /* Fragesätze ohne Fragewort */
    e: [
      'Hast du schon einmal eine Sternschnuppe gesehen?', 'Kannst du mir deinen Zirkel leihen?', 'Kommt ihr heute mit ins Freibad?', 'Gehört diese Jacke dir?',
      'Spielt dein Bruder auch Schach?', 'Habt ihr den Weg sofort gefunden?', 'Wohnen in dem alten Turm wirklich Eulen?', 'Darf ich dein Referat vorher lesen?',
      'Ist der Zoo auch im Winter geöffnet?', 'Fährt dieser Bus zum Bahnhof?', 'Möchtest du noch ein Stück Kuchen?', 'Hat jemand meine Brille gesehen?',
      'Können Elefanten schwimmen?', 'Gibt es an eurer Schule eine Schulband?', 'Müssen wir die ganze Seite abschreiben?', 'Weiß deine Schwester schon Bescheid?',
      'Schmeckt dir die Kürbissuppe?', 'Seid ihr mit dem Plakat schon fertig?', 'War die Nachtwanderung unheimlich?', 'Trägst du im Dunkeln eine Warnweste?',
    ],
    /* Ausrufesätze */
    r: [
      'Was für ein riesiger Kürbis!', 'Was für ein Glück!', 'Wie schnell du rennen kannst!', 'Wie herrlich das duftet!', 'Welch ein Durcheinander!',
      'Was für eine tolle Idee!', 'Wie schön der Regenbogen leuchtet!', 'Wie spannend dieses Buch ist!', 'Was für ein ohrenbetäubender Lärm!',
      'Wie hoch die Wellen heute sind!', 'Was für ein verrückter Tag!', 'Wie winzig das Kätzchen ist!', 'Was für ein gemütliches Zelt!',
      'Wie blass du aussiehst!', 'Wie lustig der Papagei sprechen kann!', 'Welch ein prächtiger Sonnenuntergang!', 'Was für ein knappes Ergebnis!',
      'Wie laut die Frösche quaken!', 'Wie schwer dieser Rucksack ist!', 'Was für ein scheußliches Wetter!',
    ],
    /* nachdrückliche Aufforderungen und Warnungen */
    i: [
      'Hör sofort damit auf!', 'Fass den heißen Topf bloß nicht an!', 'Lauf um dein Leben!', 'Lass mich endlich in Ruhe!', 'Kommt sofort von der Mauer herunter!',
      'Bleib ja auf dem Gehweg!', 'Mach endlich die Musik leiser!', 'Vergiss bloß deinen Ausweis nicht!', 'Achtung, das Eis ist viel zu dünn!',
      'Vorsicht, hinter dir steht ein Eimer!', 'Halt, nicht weitergehen!', 'Hilfe, ich stecke fest!', 'Gib mir sofort meinen Schlüssel zurück!',
      'Sei endlich still!', 'Werft bloß keine Steine ins Wasser!', 'Pass doch auf!', 'Beeilt euch endlich!', 'Verschwinde sofort aus meinem Zimmer!',
      'Rührt euch bloß nicht von der Stelle!', 'Stopp, die Ampel ist rot!',
    ],
    /* Aussagesätze, in denen eine Frage steckt (indirekter Fragesatz): Punkt */
    ind: [
      'Ich weiß nicht, wo meine Turnschuhe sind.', 'Tom fragt sich, warum der Hund so bellt.', 'Wir wollen herausfinden, wie alt der Baum ist.',
      'Niemand weiß, wer den Zettel geschrieben hat.', 'Die Lehrerin möchte wissen, ob alle den Text gelesen haben.', 'Mir ist egal, welche Mannschaft gewinnt.',
      'Oma hat vergessen, wann der Zug ankommt.', 'Der Detektiv überlegt, wohin die Spur führt.', 'Lina hat mich gefragt, ob ich mitkomme.',
      'Es ist ein Rätsel, wie die Katze auf das Dach gekommen ist.', 'Auf dem Schild steht, was im Park verboten ist.', 'Ich zeige dir, wo die besten Brombeeren wachsen.',
      'Papa erklärt uns, warum es Ebbe und Flut gibt.', 'Keiner kann sagen, wem die Jacke gehört.', 'Du hast mir nie erzählt, woher du das weißt.',
      'Ben möchte wissen, wie ein Kompass funktioniert.', 'Die Forscher untersuchen, was Haie fressen.', 'Wir haben besprochen, wer welche Aufgabe übernimmt.',
      'Meine Schwester überlegt, ob sie Judo lernen soll.', 'Im Fahrplan steht, wann der letzte Bus fährt.',
    ],
    /* Fragesätze mit Nebensatz: Fragezeichen */
    fn: [
      'Weißt du, wo meine Turnschuhe sind?', 'Könnt ihr mir sagen, wie spät es ist?', 'Hast du gehört, was gestern passiert ist?', 'Kannst du mir erklären, warum Eis schwimmt?',
      'Wisst ihr, wer heute fehlt?', 'Hat er dir verraten, wohin die Reise geht?', 'Habt ihr überlegt, was wir mitbringen?', 'Erinnerst du dich, wann wir zuletzt hier waren?',
      'Verstehst du, weshalb sie so wütend ist?', 'Soll ich fragen, ob noch Plätze frei sind?', 'Willst du wissen, was in dem Paket ist?', 'Habt ihr gesehen, welche Nummer der Bus hatte?',
      'Darf ich raten, wen du getroffen hast?', 'Merkt ihr, wie kalt es geworden ist?', 'Was machen wir, wenn es regnet?', 'Warum lachst du, obwohl du verloren hast?',
      'Wer hilft mir, wenn der Computer abstürzt?', 'Wo warst du, als das Licht ausging?', 'Woran erkennt man, dass ein Ei frisch ist?', 'Glaubst du, dass es heute noch schneit?',
    ],
  };

  /* ---------------- kurze Texte zu fünf Sätzen: jede Grenze ist auch ohne Großschreibung eindeutig ---------------- */
  D.saetze = [
    '^Emma hört ein Kratzen an der Tür. Wer kann das sein? Sie schleicht leise in den Flur. Ein kleiner Igel sitzt auf der Matte. Wie süß er ist!',
    'Unser Bus steckt im Stau fest. Kommen wir noch pünktlich an? Der Fahrer telefoniert mit der Zentrale. Alle Kinder stöhnen. Was für ein Pech!',
    'Mein Drachen hängt im Baum. Wie bekomme ich ihn wieder herunter? ^Papa holt eine Leiter. Er klettert vorsichtig nach oben. Pass bloß auf!',
    'Wir backen heute Pizza. Wer schneidet die Tomaten? Ich reibe den Käse. Der Ofen ist schon heiß. Fass ihn bloß nicht an!',
    'Im Zoo gibt es Nachwuchs. Hast du das Giraffenbaby schon gesehen? Es ist fast zwei Meter groß. Die Pflegerin füttert es mit der Flasche. Wie niedlich es trinkt!',
    '^Jonas findet eine alte Münze. Woher stammt sie wohl? Ein Adler ist darauf zu sehen. Die Zahl kann man kaum noch lesen. Was für ein toller Fund!',
    'Der Strom ist ausgefallen. Hat jemand eine Taschenlampe? ^Mama zündet zwei Kerzen an. Unser Hund versteckt sich unter dem Sofa. Er fürchtet sich im Dunkeln.',
    'Meine Schwester lernt Einrad fahren. Sie ist schon zehnmal hingefallen. Warum macht sie trotzdem weiter? Das Training gefällt ihr einfach. Wie mutig sie ist!',
    'Am Strand liegt eine Flaschenpost. Wer hat sie ins Meer geworfen? Der Zettel ist ganz vergilbt. Ein Junge aus Norwegen hat ihn geschrieben. Was für eine Überraschung!',
    'Das Spiel dauert noch fünf Minuten. Unsere Mannschaft liegt ein Tor zurück. Schafft sie noch den Ausgleich? Der Torwart wehrt einen harten Schuss ab. Lauf endlich los, Pia!',
    '^Opa erzählt von seiner Schulzeit. Er musste jeden Tag fünf Kilometer laufen. Gab es denn keinen Bus? Die Straße war noch gar nicht gebaut. Wie anstrengend das war!',
    'Das Paket ist endlich da. Was steckt wohl darin? ^Ida schüttelt es vorsichtig. Ein leises Klappern ist zu hören. Mach es endlich auf!',
    'Unsere Katze ist verschwunden. Habt ihr sie irgendwo gesehen? Sie trägt ein rotes Halsband. Wir hängen überall Zettel auf. Ein Nachbar ruft schon nach einer Stunde an.',
    'Der Wecker klingelt um fünf Uhr. Warum müssen wir so früh aufstehen? Das Flugzeug startet schon um acht. Die Koffer sind längst gepackt. Beeilt euch endlich!',
    'Das Lagerfeuer ist ausgegangen. Ist dir auch so kalt? Ich hole dir noch eine Decke. ^Papa legt trockenes Holz nach. Wie schön die Funken tanzen!',
    '^Tim hat sein Handy verloren. Wo hat er es zuletzt benutzt? Er sucht im ganzen Klassenzimmer. Sein Freund ruft die Nummer an. Der Schulranzen klingelt.',
    'Die Bühne wird dunkel. Alle Zuschauer schweigen. Warum geht der Vorhang nicht auf? Ein Seil hat sich verklemmt. Passt bloß auf die Lampen auf!',
    'Der See ist zugefroren. Können wir jetzt Schlittschuh laufen? Das Eis ist noch viel zu dünn. Ein Schild warnt vor der Gefahr. Geht bloß nicht aufs Eis!',
    '^Mila hat einen Brief bekommen. Wer hat ihn geschrieben? Der Absender fehlt. Die Schrift kommt ihr bekannt vor. Ihre Cousine schreibt genauso.',
    'Unser Zelt steht schief. Haben wir die Heringe vergessen? Der Wind zerrt an der Plane. Eine Stange ist schon verbogen. Halt sofort das Seil fest!',
    'Im Keller poltert etwas. Traut sich jemand nach unten? ^Luis nimmt die Taschenlampe mit. Eine Kiste ist umgefallen. Was für ein Schreck!',
    'Die Klasse plant ein Sommerfest. Wer kümmert sich um die Getränke? ^Frau Berger schreibt eine Liste an die Tafel. Jeder übernimmt eine Aufgabe. Ich bringe Kuchen mit.',
    'Aus dem Vulkan steigt dichter Rauch auf. Bricht er bald aus? ^Forscher messen die Temperatur des Bodens. Die Dörfer in der Nähe sind schon leer. Verlasst sofort die Straße!',
    '^Nora hat heute Geburtstag. Wie alt wird sie? Sie pustet elf Kerzen aus. Ihre Gäste klatschen begeistert. Was für ein schönes Fest!',
    'Das Raumschiff ist auf einem fremden Planeten gelandet. Gibt es hier Leben? Die Kapitänin öffnet langsam die Luke. Ein grünes Licht blinkt in der Ferne. Wie unheimlich das aussieht!',
    'Ein Reh steht mitten auf der Straße. Warum läuft es nicht weg? ^Papa bremst vorsichtig ab. Es verschwindet mit einem Satz im Wald. Wir atmen alle auf.',
    'Der Bäcker öffnet um sechs Uhr. Er hat die halbe Nacht gearbeitet. Riechst du das frische Brot? Die ersten Kunden warten schon vor der Tür. Ich nehme zwei Brezeln.',
    'Unsere Lehrerin hat eine Schatzkarte versteckt. Wo sollen wir suchen? Ein Pfeil zeigt zur Turnhalle. Die Karte klebt unter einer Bank. Was für ein schlaues Versteck!',
    'Ein Gewitter zieht auf. Hört ihr den Donner? Die Wanderer suchen eine Schutzhütte. Der Regen prasselt auf die Steine. Stellt euch bloß nicht unter den Baum!',
    '^Leo übt einen Zaubertrick. Wohin ist die Münze verschwunden? Sie steckt hinter deinem Ohr. Das Publikum klatscht laut. Wie geschickt er ist!',
    'Der Zug hält auf freier Strecke. Was ist passiert? Eine Kuh steht auf den Gleisen. Der Schaffner beruhigt die Fahrgäste. Ein Bauer holt das Tier ab.',
    'Mein Kaninchen frisst nicht mehr. Ist es krank? Die Tierärztin untersucht seine Zähne. Ein Zahn ist viel zu lang. Sie schleift ihn vorsichtig ab.',
    'Die Schulband sucht einen Schlagzeuger. Kannst du Schlagzeug spielen? ^Finn meldet sich sofort. Er trommelt jeden Tag auf Kochtöpfen. Wie laut das scheppert!',
    'Wir haben uns im Wald verlaufen. Wer hat die Karte? Sie liegt noch im Auto. Ich höre in der Ferne eine Straße. Bleibt bloß zusammen!',
    '^Herr Kaya gießt seine Kürbisse. Warum sind sie so riesig? Er redet jeden Abend mit ihnen. Der größte wiegt vierzig Kilogramm. Was für ein Prachtstück!',
    'Das Museum macht gleich zu. Haben wir das Skelett schon gesehen? Es steht im obersten Stockwerk. Der Aufzug ist leider kaputt. Rennt bloß nicht auf der Treppe!',
  ];

  /* ======================= wörtliche Rede: Sprecher | Verb (mit Teil am Ende: „will~wissen“) | Rede | Schlusszeichen ======================= */
  D.rede = [
    'Mia|fragt|Kommst du heute mit ins Freibad|?', 'Der Busfahrer|fragt|Wo möchtet ihr aussteigen|?', 'Tom|will~wissen|Wie funktioniert ein Kompass|?',
    'Die Ärztin|fragt|Seit wann hast du Halsschmerzen|?', 'Oma|fragt|Wer hat den letzten Keks gegessen|?', 'Elif|möchte~wissen|Warum sind Flamingos rosa|?',
    'Der Kellner|fragt|Was darf ich euch bringen|?', 'Unsere Lehrerin|fragt|Habt ihr das Experiment verstanden|?', 'Paul|fragt|Leihst du mir dein Geodreieck|?',
    'Das kleine Mädchen|fragt|Kann der Papagei auch singen|?', 'Frau Novak|will~wissen|Wann kommt der Klempner|?', 'Der Detektiv|fragt|Wo waren Sie gestern Abend|?',
    'Samira|fragt|Darf ich den Hund streicheln|?', 'Mein Bruder|will~wissen|Wie viele Zähne hat ein Hai|?', 'Eine alte Dame|fragt|Ist dieser Platz noch frei|?',
    'Lukas|fragt|Welches Team spielt zuerst|?', 'Die Reporterin|fragt|Wie haben Sie den Schatz gefunden|?', 'Papa|fragt|Hast du an den Schlüssel gedacht|?',
    'Jule|fragt|Wer spielt heute die Hexe|?', 'Der Taxifahrer|fragt|Wohin soll die Fahrt gehen|?', 'Onkel Karl|fragt|Mögt ihr scharfes Essen|?',
    'Die Zauberin|fragt|Welche Karte hast du gezogen|?', 'Hannes|fragt|Gibt es auf dem Mars Wasser|?',
    'Jonas|sagt|Ich habe meine Sporttasche vergessen|.', 'Die Försterin|erklärt|Diese Spuren stammen von einem Dachs|.', 'Opa|erzählt|Früher habe ich auf diesem Baum gesessen|.',
    'Lena|flüstert|Im Schrank raschelt etwas|.', 'Der Pilot|verkündet|Wir landen in zehn Minuten|.', 'Ben|antwortet|Das Buch liegt auf deinem Schreibtisch|.',
    'Mama|sagt|Morgen holen wir das neue Sofa ab|.', 'Die Trainerin|erklärt|Nach der Pause üben wir Elfmeter|.', 'Nele|murmelt|Irgendetwas stimmt hier nicht|.',
    'Herr Kaya|sagt|Die Tomaten sind noch nicht reif|.', 'Der Museumsführer|erklärt|Diese Rüstung wiegt dreißig Kilogramm|.', 'Anton|gibt~zu|Ich habe die Vase zerbrochen|.',
    'Meine Tante|erzählt|In Island habe ich einen Geysir gesehen|.', 'Der Hausmeister|sagt|Die Turnhalle bleibt heute geschlossen|.', 'Clara|meint|Dieser Weg führt zum See|.',
    'Die Bibliothekarin|antwortet|Der dritte Band ist gerade ausgeliehen|.', 'Felix|berichtet|Unser Versuch hat geklappt|.', 'Der Koch|verrät|In die Soße kommt eine Prise Zimt|.',
    'Meine Schwester|behauptet|Auf dem Dachboden wohnt ein Gespenst|.', 'Der Arzt|sagt|Du musst den Arm noch eine Woche schonen|.', 'Ida|schlägt~vor|Wir können zusammen ein Baumhaus bauen|.',
    'Die Astronautin|erzählt|Im Weltraum gibt es keinen Schall|.', 'Rosa|sagt|Mein Fahrrad hat einen Platten|.', 'Der Imker|erklärt|Eine Biene lebt im Sommer nur wenige Wochen|.',
    'Die Verkäuferin|antwortet|Die blauen Schuhe sind ausverkauft|.', 'Mattis|erzählt|Im Zeltlager haben wir Stockbrot gebacken|.', 'Der Zeuge|berichtet|Der Dieb trug einen grünen Mantel|.',
    'Die Meteorologin|erklärt|Am Abend zieht ein Gewitter auf|.',
    'Der Bademeister|ruft|Springt bloß nicht vom Beckenrand|!', 'Karla|schreit|Lass sofort meinen Schal los|!', 'Der Trainer|brüllt|Lauft endlich schneller|!',
    'Emma|jubelt|Was für ein tolles Geschenk|!', 'Mein Cousin|ruft|Wie hoch der Drachen fliegt|!', 'Die Wanderführerin|ruft|Bleibt sofort stehen|!',
    'Moritz|staunt|Was für ein riesiger Kürbis|!', 'Die Nachbarin|schimpft|Hört endlich mit dem Lärm auf|!', 'Papa|warnt|Fass bloß nicht auf die Herdplatte|!',
    'Tina|schwärmt|Wie gut dieser Kuchen schmeckt|!', 'Der Pirat|brüllt|Hisst sofort die Segel|!', 'Lotte|kreischt|Nimm sofort die Spinne weg|!',
    'Der Kapitän|befiehlt|Geht sofort unter Deck|!', 'Ali|ruft|Was für ein knappes Rennen|!', 'Die Polizistin|ruft|Halten Sie sofort an|!',
    'Der König|ruft|Öffnet sofort das Tor|!', 'Meine Freundin|jubelt|Wie schön der See glitzert|!', 'Unser Torwart|schreit|Pass endlich den Ball|!',
    'Sofie|ruft|Kommt endlich zum Essen|!', 'Die Tierpflegerin|warnt|Füttert bloß nicht die Affen|!', 'Die Zwillinge|jubeln|Was für ein Sprung|!',
    'Der Feuerwehrmann|ruft|Verlasst sofort das Gebäude|!', 'Yasmin|staunt|Wie hell der Mond heute scheint|!',
  ];
  /* Begleitsatz mitten in einem Satz: Sprecher | Verb | erster Teil | zweiter Teil | Schlusszeichen */
  D.einschub = [
    'Mama|sagt|Morgen|besuchen wir die Tropfsteinhöhle|.', 'Tom|meint|Ich glaube|dass es gleich regnet|.', 'Der Förster|erklärt|Im Winter|finden die Rehe wenig Futter|.',
    'Lea|fragt|Weißt du|wo die Taschenlampe liegt|?', 'Die Lehrerin|sagt|Wenn ihr fertig seid|dürft ihr nach draußen gehen|.', 'Opa|erzählt|Vor vielen Jahren|stand hier eine Mühle|.',
    'Jakob|flüstert|Hinter dem Vorhang|steht jemand|.', 'Papa|sagt|Nach dem Essen|spülen wir gemeinsam ab|.', 'Die Kapitänin|verkündet|In wenigen Minuten|erreichen wir den Hafen|.',
    'Emil|will~wissen|Kannst du mir sagen|wann der Film beginnt|?', 'Oma|sagt|Sobald der Teig aufgegangen ist|schieben wir das Brot in den Ofen|.', 'Der Arzt|fragt|Tut es weh|wenn du den Finger bewegst|?',
    'Sarah|gibt~zu|Eigentlich|wollte ich gar nicht mitkommen|.', 'Der Trainer|erklärt|Im nächsten Spiel|brauchen wir eine bessere Abwehr|.', 'Murat|berichtet|Auf dem Heimweg|habe ich einen Fuchs gesehen|.',
    'Die Direktorin|sagt|Ich freue mich|dass so viele Eltern gekommen sind|.', 'Unser Nachbar|meint|Bei diesem Wetter|bleibt man besser zu Hause|.', 'Greta|schlägt~vor|Am Samstag|könnten wir ein Floß bauen|.',
    'Der Zauberer|fragt|Glaubt ihr|dass die Kugel schwebt|?', 'Ella|sagt|In meinem Zimmer|riecht es nach Farbe|.', 'Der Bäcker|verrät|Für dieses Brot|brauche ich nur vier Zutaten|.',
    'Finn|fragt|Hast du verstanden|was der Lautsprecher gesagt hat|?', 'Die Forscherin|erklärt|In dieser Schicht|haben wir Knochen entdeckt|.', 'Mein Onkel|sagt|Weil der Motor kaputt ist|müssen wir schieben|.',
    'Paula|antwortet|Mit dem Fahrrad|brauche ich nur zehn Minuten|.', 'Der Gärtner|schimpft|Verschwindet|sofort aus meinem Beet|!', 'Nina|ruft|Komm|endlich von der Leiter herunter|!',
    'Der Reiseleiter|sagt|Rechts neben der Brücke|seht ihr den alten Wachturm|.', 'Amir|murmelt|Irgendwo hier|muss der Eingang sein|.', 'Die Nachbarin|fragt|Könnt ihr bitte nachsehen|ob mein Auto noch offen ist|?',
    'Till|behauptet|Selbst im Dunkeln|finde ich den Weg|.', 'Frau Berger|sagt|Obwohl es schneit|fährt der Bus pünktlich|.', 'Mira|erzählt|Im letzten Sommer|bin ich zum ersten Mal geflogen|.',
    'Der Detektiv|sagt|Ich vermute|dass der Täter durch das Fenster kam|.', 'Theo|fragt|Stimmt es|dass Haie nie schlafen|?', 'Die Gärtnerin|erklärt|Diese Pflanze|braucht sehr viel Licht|.',
  ];
  /* Begleitsatz zwischen zwei Sätzen: Sprecher | Verb | Satz 1 | Zeichen | Satz 2 | Zeichen */
  D.zweisatz = [
    'Mia|fragt|Kommst du mit|?|Wir gehen zum See|.', 'Papa|sagt|Wir müssen los|.|Der Zug fährt in zehn Minuten|.', 'Der Trainer|ruft|Bleibt sofort stehen|!|Wo ist der Ball|?',
    'Lara|sagt|Das Rätsel ist schwierig|.|Kannst du mir helfen|?', 'Der Ritter|brüllt|Öffnet sofort das Tor|!|Warum dauert das so lange|?', 'Oma|fragt|Habt ihr Hunger|?|Es gibt Pfannkuchen|.',
    'Jan|antwortet|Ich komme später|.|Mein Fahrrad hat einen Platten|.', 'Die Ärztin|sagt|Der Knochen ist nicht gebrochen|.|Du brauchst trotzdem einen Verband|.', 'Emma|staunt|Was für ein Sturm|!|Wann hört er wohl auf|?',
    'Der Kapitän|sagt|Das Schiff legt gleich ab|.|Habt ihr eure Schwimmwesten|?', 'Ole|fragt|Wo ist mein Heft|?|Gestern lag es noch hier|.', 'Die Lehrerin|erklärt|Das Wasser verdunstet|.|Später regnet es wieder ab|.',
    'Selma|flüstert|Da drüben sitzt ein Kauz|.|Siehst du ihn|?', 'Herr Kaya|sagt|Die Äpfel sind reif|.|Ihr dürft gerne welche pflücken|.', 'Tante Rosa|fragt|Wie war die Prüfung|?|Du siehst müde aus|.',
    'Max|gibt~zu|Ich habe das Glas umgestoßen|.|Es war keine Absicht|.', 'Der Bademeister|ruft|Kommt sofort aus dem Wasser|!|Hört ihr den Donner nicht|?', 'Die Reporterin|fragt|Wie fühlen Sie sich|?|Das war Ihr erster Sieg|.',
    'Lukas|sagt|Der Schlüssel passt nicht|.|Wir brauchen einen anderen|.', 'Nele|jubelt|Wie schön das Zimmer geworden ist|!|Wer hat die Wand bemalt|?', 'Der Museumsführer|erklärt|Dieser Krug ist sehr alt|.|Man hat ihn in einem Brunnen gefunden|.',
    'Meine Schwester|fragt|Hast du mein Ladekabel|?|Mein Handy ist fast leer|.', 'Der Imker|sagt|Die Bienen sind friedlich|.|Sie stechen nur selten|.', 'Lina|schimpft|Hör endlich mit dem Trommeln auf|!|Wie soll ich dabei lernen|?',
    'Ben|antwortet|Der Film war langweilig|.|Das Buch gefällt mir besser|.',
  ];
  /* Frage und Antwort: Sprecher 1 | Verb | Frage | Sprecher 2 | Verb | Antwort */
  D.dialog = [
    'Mia|fragt|Wo ist der Schlüssel|Tom|antwortet|Er hängt am Haken', 'Papa|fragt|Wer möchte noch Nudeln|Lena|sagt|Ich bin schon satt', 'Der Arzt|fragt|Wo tut es weh|Emil|antwortet|Mein linkes Knie schmerzt',
    'Die Lehrerin|fragt|Warum kommst du so spät|Jonas|erklärt|Der Bus stand im Stau', 'Oma|fragt|Wie war die Klassenfahrt|Elif|erzählt|Wir haben eine Burg besichtigt',
    'Der Detektiv|fragt|Haben Sie etwas gehört|Die Nachbarin|antwortet|Gegen Mitternacht klirrte eine Scheibe', 'Ben|fragt|Kannst du gut schwimmen|Clara|sagt|Ich habe schon das silberne Abzeichen',
    'Frau Berger|will~wissen|Wer hat das Plakat gestaltet|Murat|antwortet|Das war unsere ganze Gruppe', 'Nele|fragt|Gibt es hier Krokodile|Der Reiseleiter|erklärt|Sie leben nur im Norden des Landes',
    'Der Verkäufer|fragt|Welche Größe brauchst du|Paul|antwortet|Meistens trage ich achtunddreißig', 'Lotte|fragt|Warum leuchten Glühwürmchen|Opa|erklärt|Sie locken damit andere Glühwürmchen an',
    'Tante Rosa|fragt|Habt ihr gut geschlafen|Die Zwillinge|antworten|Das Bett war viel zu weich', 'Samira|fragt|Was steckt in der Kiste|Theo|flüstert|Das bleibt ein Geheimnis',
    'Der Trainer|fragt|Wer geht ins Tor|Ida|sagt|Heute ist Karla an der Reihe', 'Max|will~wissen|Wie alt wird ein Elefant|Die Tierpflegerin|antwortet|Manche werden sechzig Jahre alt',
    'Mama|fragt|Hast du dein Zimmer aufgeräumt|Finn|gibt~zu|Ich habe noch gar nicht angefangen', 'Der Kellner|fragt|Hat es euch geschmeckt|Greta|antwortet|Die Suppe war köstlich',
    'Luis|fragt|Fährt hier noch ein Bus|Eine alte Dame|sagt|Der letzte ist gerade abgefahren', 'Rosa|fragt|Wie spät ist es|Anton|antwortet|Es ist kurz vor halb neun',
    'Die Försterin|fragt|Erkennt ihr diese Spur|Hannes|meint|Sie stammt von einem Fuchs', 'Der Zauberer|fragt|Wo ist die Münze jetzt|Sofie|sagt|Sie steckt in deinem Ärmel',
    'Yasmin|fragt|Darf ich mitspielen|Moritz|antwortet|Uns fehlt noch eine Torhüterin', 'Mein Bruder|fragt|Hast du meinen Pullover gesehen|Mama|sagt|Er ist in der Wäsche',
    'Till|fragt|Kommt ihr morgen zur Probe|Mira|antwortet|Wir sind auf jeden Fall dabei', 'Die Astronautin|fragt|Hört ihr mich|Die Bodenstation|meldet|Wir verstehen dich gut',
    'Der Koch|fragt|Fehlt noch Salz|Amir|meint|Ein wenig Pfeffer wäre gut', 'Ella|fragt|Wohin fliegen die Kraniche|Herr Kaya|erklärt|Sie überwintern in Spanien',
    'Der Kapitän|fragt|Sind alle an Bord|Der Matrose|meldet|Zwei Passagiere fehlen noch', 'Jule|fragt|Wie heißt dein Hamster|Jakob|sagt|Er hat noch keinen Namen',
    'Die Bibliothekarin|fragt|Suchst du etwas Bestimmtes|Nina|antwortet|Ich brauche ein Buch über Vulkane', 'Onkel Karl|fragt|Wer hilft mir beim Tragen|Ole|sagt|Ich nehme die kleine Kiste',
    'Der König|fragt|Wo ist meine Krone|Der Diener|gesteht|Sie ist in den Brunnen gefallen', 'Sarah|fragt|Magst du Gruselgeschichten|Felix|sagt|Danach kann ich nie einschlafen',
    'Die Reporterin|fragt|Wie haben Sie trainiert|Der Läufer|verrät|Jeden Morgen bin ich zehn Kilometer gerannt', 'Laura|fragt|Warum bellt der Hund|Tim|antwortet|Vor der Tür steht der Postbote',
    'Der Lehrling|fragt|Wie lange muss der Teig ruhen|Die Bäckerin|erklärt|Er braucht mindestens eine Stunde',
  ];

  /* ======================= Aufzählung: Anfang | sechs Glieder | Ende (das Spiel wählt drei bis fünf Glieder aus) ======================= */
  D.woerter = [
    'Für das Picknick packen wir|Brot;Käse;Weintrauben;Radieschen;Apfelsaft;Servietten|ein', 'Auf dem Bauernhof leben|Hühner;Schafe;Ziegen;Kühe;Gänse;Esel|',
    'Im Federmäppchen stecken|Bleistifte;Buntstifte;Radiergummis;Spitzer;Füller;Filzstifte|', 'Im Zirkus sahen wir|Clowns;Jongleure;Seiltänzer;Akrobaten;Zauberer;Feuerspucker|',
    'Auf dem Markt kauft Oma|Kirschen;Spinat;Eier;Honig;Blumen;Kartoffeln|', 'In unserer Straße wohnen Familien aus|Italien;Polen;Syrien;Kroatien;Vietnam;Griechenland|',
    'Zum Basteln brauchen wir|Schere;Kleber;Pappe;Wolle;Draht;Farbe|', 'Auf der Wanderung entdeckten wir|Pilze;Ameisen;Eidechsen;Schnecken;Himbeeren;Libellen|',
    'In der Schulband gibt es|Gitarre;Schlagzeug;Keyboard;Bass;Trompete;Saxofon|', 'Am Dienstag haben wir|Mathematik;Deutsch;Englisch;Geographie;Sport;Musik|',
    'Im Obstsalat sind|Bananen;Äpfel;Trauben;Melonen;Kiwis;Birnen|', 'In dem alten Koffer fand Tim|Briefe;Münzen;Fotos;Landkarten;Knöpfe;Postkarten|',
    'Auf der Baustelle stehen|Kräne;Bagger;Betonmischer;Container;Lastwagen;Gerüste|', 'Unser Hund mag|Käse;Karotten;Leberwurst;Spaziergänge;Regenpfützen;Stöckchen|',
    'Zum Plätzchenbacken nehmen wir|Mehl;Zucker;Butter;Eier;Zimt;Nüsse|', 'Beim Sportfest gibt es|Weitsprung;Sackhüpfen;Staffellauf;Hochsprung;Tauziehen;Dosenwerfen|',
    'Im Baumarkt besorgt Papa|Schrauben;Nägel;Holzleim;Pinsel;Dübel;Klebeband|', 'Im Aquarium schwimmen|Rochen;Seepferdchen;Haie;Clownfische;Quallen;Barsche|',
    'In der Schublade liegen|Batterien;Kerzen;Gummibänder;Schlüssel;Streichhölzer;Murmeln|', 'Aus Ton formen die Kinder|Schalen;Becher;Drachen;Vasen;Eulen;Krüge|',
    'Zur Verkleidung gehören|Perücke;Hut;Umhang;Maske;Bart;Stiefel|', 'An der Nordsee sammelten wir|Muscheln;Steine;Federn;Algen;Treibholz;Seesterne|',
    'Am Himmel sind heute|Möwen;Drachen;Wolken;Ballons;Flugzeuge;Schwalben|zu sehen', 'Auf die Pizza kommen|Tomaten;Pilze;Oliven;Paprika;Zwiebeln;Artischocken|',
    'Die Klasse diskutiert über|Haustiere;Handys;Computerspiele;Taschengeld;Klassenregeln;Ausflüge|', 'Im Werkraum riecht es nach|Holz;Leim;Lack;Farbe;Metall;Gummi|',
    'Für die Nachtwanderung brauchen wir|Taschenlampen;Jacken;Trinkflaschen;Pflaster;Landkarten;Proviant|', 'Meine Cousine spricht|Deutsch;Türkisch;Englisch;Spanisch;Arabisch;Französisch|',
    'Im Regal stehen|Krimis;Comics;Lexika;Märchenbücher;Romane;Atlanten|', 'Zum Geburtstag wünscht sich Nils|Inlineskates;Kopfhörer;Bücher;Turnschuhe;Malfarben;Walkie-Talkies|',
    'Auf dem Flohmarkt verkaufen wir|Spielzeug;Bücher;Geschirr;Lampen;Puzzles;Kuscheltiere|', 'Zur Theatergruppe gehören|Mia;Ben;Elif;Jonas;Clara;Emil|',
    '|Störche;Schwalben;Kraniche;Stare;Nachtigallen;Mauersegler|sind Zugvögel', '|Wale;Fledermäuse;Igel;Pferde;Robben;Elefanten|gehören zu den Säugetieren',
    '|Eichen;Buchen;Ahorne;Birken;Linden;Kastanien|sind Laubbäume', '|Karotten;Kartoffeln;Radieschen;Rettiche;Erdnüsse;Pastinaken|wachsen unter der Erde',
    '|Merkur;Venus;Mars;Jupiter;Saturn;Neptun|sind Planeten unseres Sonnensystems', '|Portugal;Norwegen;Polen;Griechenland;Irland;Ungarn|liegen in Europa',
    '|Nürnberg;Augsburg;Passau;Würzburg;Bamberg;Regensburg|liegen in Bayern', '|Mira;Paul;Samira;Finn;Greta;Murat|halfen beim Aufbau der Bühne',
    '|Kürbisse;Linsen;Tomaten;Erbsen;Karotten;Bohnen|schmecken auch als Suppe', '|Haie;Delfine;Forellen;Rochen;Karpfen;Wale|haben Flossen',
  ];
  D.gruppen = [
    'Im Garten findet Oskar|einen alten Ball;zwei Schnecken;eine Glasscherbe;den verlorenen Schlüssel;ein leeres Vogelnest;eine rostige Münze|',
    'Durch Bayern fließen|die Donau;die Isar;der Main;der Inn;der Lech;die Naab|', 'Für das Referat braucht Ella|ein großes Plakat;bunte Stifte;gute Bilder;eine kurze Einleitung;passende Karten;viel Geduld|',
    'Auf dem Speiseplan stehen|gebratene Nudeln;gefüllte Paprika;eine scharfe Suppe;frischer Salat;überbackener Blumenkohl;süße Pfannkuchen|',
    'Der Zauberer holt aus seinem Hut|ein weißes Kaninchen;eine lange Kette;drei bunte Tücher;einen Blumenstrauß;zwei Tauben;einen goldenen Ring|',
    'Die Einbrecher nahmen|den teuren Schmuck;eine alte Geige;zwei Gemälde;den silbernen Leuchter;eine Münzsammlung;den neuen Laptop|mit',
    'Im Rucksack liegen|eine warme Jacke;zwei Äpfel;eine Regenhose;ein spannendes Buch;eine Trinkflasche;drei Müsliriegel|',
    'Mit dem Rad fahren wir|durch einen Wald;über eine Brücke;an einem Bach entlang;an alten Mühlen vorbei;durch ein Dorf;über einen Hügel|',
    'Zum Fest kommen|meine Großeltern;die neuen Nachbarn;alle Cousinen;zwei Freundinnen;mein Trainer;die ganze Klasse|',
    'Auf dem Schreibtisch stehen|eine kleine Lampe;ein leeres Glas;ein Kaktus;der neue Bildschirm;eine Spardose;ein gerahmtes Foto|',
    'Die Forscherin untersucht|seltene Käfer;giftige Pflanzen;alte Knochen;winzige Algen;tropische Frösche;große Kristalle|',
    'Vor dem Schloss warten|eine Reisegruppe;zwei Wachen;ein Straßenmusiker;mehrere Kutschen;ein Eisverkäufer;viele Tauben|',
    'Im Krimi verdächtigt der Kommissar|den stillen Gärtner;die reiche Tante;den neuen Koch;eine Nachbarin;den Briefträger;die beiden Neffen|',
    'Am Wochenende möchte Lars|ins Kino gehen;ein Regal bauen;seine Oma besuchen;lange schlafen;Pizza backen;eine Radtour machen|',
    'In den Ferien will Hanna|surfen lernen;jeden Tag lesen;ein Baumhaus bauen;im Zelt schlafen;Muscheln sammeln;neue Rezepte ausprobieren|',
    'In der Geisterbahn gibt es|klappernde Skelette;sprechende Spiegel;kalte Nebelschwaden;schwebende Laken;quietschende Türen;leuchtende Augen|',
    'Der Ritter besitzt|ein scharfes Schwert;eine schwere Rüstung;zwei schnelle Pferde;einen bemalten Schild;eine kleine Burg;einen treuen Knappen|',
    'Auf dem Schulhof sehen wir|spielende Kinder;einen neuen Kletterturm;zwei Tischtennisplatten;eine große Linde;bunte Bänke;den Hausmeister|',
    'Die Schatzkarte zeigt|einen krummen Baum;eine tiefe Schlucht;drei Palmen;einen Wasserfall;eine Höhle;ein versunkenes Schiff|',
    'In der Werkstatt repariert Papa|den alten Rasenmäher;einen Stuhl;mein Fahrrad;eine Stehlampe;das Radio;den tropfenden Wasserhahn|',
    'Das Museum zeigt|römische Münzen;eine ägyptische Mumie;mittelalterliche Waffen;bemalte Vasen;alte Landkarten;kostbare Kronen|',
    'Zum Frühstück gibt es|frische Brötchen;warmen Kakao;selbst gemachte Marmelade;weich gekochte Eier;kalte Milch;buntes Obst|',
    'Auf der Fensterbank sitzen|eine dicke Katze;zwei Stoffbären;eine Puppe;ein Plüschhase;ein Holzvogel;drei Zinnsoldaten|',
    'Im Hafen liegen|ein altes Segelschiff;zwei Fischkutter;eine Fähre;mehrere Ruderboote;ein Frachter;eine weiße Jacht|',
    'Nach dem Sturm lagen|abgebrochene Äste;kaputte Dachziegel;umgestürzte Mülltonnen;nasse Blätter;zerbrochene Blumentöpfe;verbogene Schilder|auf der Straße',
    'Beim Experiment verwenden wir|destilliertes Wasser;eine Kerze;zwei Gläser;etwas Salz;einen Strohhalm;blaue Tinte|',
    'Der Tierarzt behandelt|einen hustenden Hund;zwei Meerschweinchen;die Katze meiner Tante;ein lahmes Pferd;einen Papagei;eine Schildkröte|',
    'Meine Schwester sammelt|bunte Briefmarken;leere Flaschen;seltene Steine;alte Fahrkarten;schöne Postkarten;getrocknete Blüten|',
  ];
  /* Reihen von Tätigkeiten */
  D.reihen = [
    'Lena schloss die Tür ab, rannte zur Haltestelle und erwischte gerade noch den Bus.', 'Der Hund schnupperte am Paket, knurrte leise und wedelte dann mit dem Schwanz.',
    'Emil schälte die Kartoffeln, schnitt sie in Scheiben und legte sie in die Pfanne.', 'Die Katze sprang auf den Tisch, stieß die Vase um und verschwand unter dem Sofa.',
    'Wir bauten das Zelt auf, sammelten Holz und machten ein Lagerfeuer.', 'Der Torwart lief an, rutschte aus und landete im Matsch.',
    'Papa öffnete den Umschlag, las den Brief und lächelte.', 'Die Schauspielerin betrat die Bühne, verbeugte sich und sang ein Lied.',
    'Mira öffnete das Fenster, beugte sich hinaus und winkte ihrer Freundin.', 'Das Eichhörnchen kletterte den Stamm hinauf, knackte eine Nuss und warf die Schale herunter.',
    'Der Detektiv zog die Handschuhe an, hob den Zettel auf und steckte ihn in eine Tüte.', 'Die Kinder stürmten in den Garten, kletterten auf den Baum und pflückten Kirschen.',
    'Der Bäcker knetet den Teig, formt kleine Brezeln und schiebt sie in den Ofen.', 'Samira lieh sich ein Buch aus, setzte sich ans Fenster und las bis zum Abend.',
    'Der Drache fauchte, spuckte Feuer und flog davon.', 'Opa setzt seine Brille auf, faltet die Zeitung auseinander und liest die Wettervorhersage.',
    'Die Ärztin untersuchte mein Ohr, schrieb ein Rezept und wünschte mir gute Besserung.', 'Jonas putzt sein Fahrrad, pumpt die Reifen auf und ölt die Kette.',
    'Der Fuchs schlich zum Stall, witterte den Hofhund und kehrte um.', 'Unsere Klasse fuhr in die Berge, wanderte zu einer Hütte und übernachtete dort.',
    'Ich wasche die Paprika, hacke die Kräuter und rühre die Soße.', 'Die Astronautin stieg aus der Kapsel, atmete tief ein und winkte den Fotografen zu.',
    'Clara suchte ihr Handy unter dem Bett, im Schrank und hinter der Heizung.', 'Der Wind riss Ziegel vom Dach, knickte Bäume um und wirbelte Staub auf.',
    'Herr Novak gießt die Blumen, mäht den Rasen und schneidet die Hecke.', 'Der Zug wurde langsamer, hielt kurz an und rollte dann in den Bahnhof.',
    'Paul nahm Anlauf, sprang über den Graben und jubelte.', 'Die Schildkröte streckte den Kopf heraus, blinzelte in die Sonne und kroch los.',
    'Theo zündete die Kerzen an, löschte das Licht und erzählte eine Gruselgeschichte.', 'Die Bibliothekarin stempelt das Buch, legt einen Zettel hinein und reicht es mir.',
    'Der Clown stolperte über seine Schuhe, fiel hin und spritzte das Publikum nass.', 'Nina stand früh auf, zog sich leise an und schlich aus dem Haus.',
    'Die Piraten enterten das Schiff, fesselten den Kapitän und durchsuchten die Kajüten.', 'Ein Reiher landete am Ufer, wartete reglos und schnappte sich einen Fisch.',
    'Meine Tante kaufte einen alten Bus, baute ihn um und reiste damit bis nach Portugal.', 'Murat stellte die Leiter an den Baum, kletterte hinauf und befreite den Drachen.',
  ];
  /* Gegensatz mit aber, sondern, doch, jedoch */
  D.gegensatz = [
    'Der Weg war steil, aber wunderschön.', 'Nicht Tom, sondern Elif hat das Rätsel gelöst.', 'Die Suppe ist heiß, aber lecker.', 'Wir fahren nicht ans Meer, sondern in die Berge.',
    'Das Zimmer war klein, aber gemütlich.', 'Der Film ist nicht traurig, sondern sehr lustig.', 'Das Fahrrad ist alt, aber noch gut in Schuss.', 'Lea spielt nicht Geige, sondern Cello.',
    'Der Hund bellt laut, doch er beißt nicht.', 'Die Aufgabe war schwierig, aber lösbar.', 'Nicht der Gärtner, sondern der Koch war der Täter.', 'Ich mag keine Rosinen, aber Weintrauben esse ich gern.',
    'Die Schildkröte ist langsam, aber ausdauernd.', 'Das Geschenk war nicht teuer, sondern selbst gebastelt.', 'Paul wollte anrufen, doch sein Akku war leer.', 'Der Kuchen sieht seltsam aus, schmeckt aber köstlich.',
    'Das Konzert beginnt nicht um sieben, sondern erst um acht Uhr.', 'Die Höhle war dunkel, aber trocken.', 'Wale sind keine Fische, sondern Säugetiere.', 'Der Bus war voll, doch wir fanden noch zwei Plätze.',
    'Mein Bruder isst kein Fleisch, aber sehr gern Käse.', 'Das Wasser ist kalt, aber herrlich erfrischend.', 'Nicht im Keller, sondern auf dem Dachboden lag die Karte.', 'Die Mannschaft kämpfte tapfer, verlor jedoch am Ende.',
    'Der Roboter kann sprechen, aber nicht lachen.', 'Das Haus ist nicht verlassen, sondern bewohnt.', 'Das Rennen war kurz, aber anstrengend.', 'Meine Oma hört schlecht, sieht aber ausgezeichnet.',
    'Der Pinguin ist ein Vogel, kann aber nicht fliegen.', 'Die Wolken waren dunkel, doch es fiel kein Regen.', 'Wir nehmen nicht den Aufzug, sondern die Treppe.', 'Die Geschichte ist erfunden, aber sehr glaubwürdig.',
    'Das Tier ist keine Schlange, sondern eine Blindschleiche.', 'Der Junge war müde, aber glücklich.', 'Die Brücke sieht wacklig aus, hält aber jedem Sturm stand.', 'Der Koffer ist nicht schwer, sondern nur unhandlich.',
    'Das Gemälde ist berühmt, doch kaum jemand kennt die Malerin.',
  ];
  /* hier steht KEIN Komma: und, oder, sowie, sowohl … als auch, weder … noch, entweder … oder */
  D.ohne = [
    'Im Garten wachsen Rosen und Tulpen.', 'Möchtest du lieber Tee oder Kakao?', 'Meine Schwester spielt sowohl Klavier als auch Flöte.', 'Der Kater mag weder Regen noch Schnee.',
    'Wir fahren entweder mit dem Zug oder mit dem Bus.', 'Die Eltern sowie die Geschwister sind herzlich eingeladen.', 'Der kleine Vogel zwitschert auf dem Ast und pickt ein paar Körner.', 'Das Spiel macht sowohl Kindern als auch Erwachsenen Spaß.',
    'Die neue Trainerin ist streng und gerecht.', 'Nach dem Training duschen wir und gehen nach Hause.', 'Im Kühlschrank ist weder Milch noch Butter.', 'Der Ritter nahm Schild und Schwert und ritt davon.',
    'Oma strickt Mützen und Schals für die ganze Familie.', 'Am Abend spielen wir Karten oder erzählen uns Geschichten.', 'Der Clown trägt entweder eine rote Nase oder einen riesigen Hut.', 'Die Wanderer waren hungrig und durstig.',
    'Die Fähre bringt Autos sowie Fahrräder auf die Insel.', 'Weder der Hausmeister noch die Lehrerin fand den Schlüssel.', 'Die Eule jagt nachts und schläft am Tag.', 'Das Museum zeigt sowohl alte Waffen als auch kostbare Kleider.',
    'Ein alter Esel und ein junger Hund teilen sich den Stall.', 'Du kannst das Bild malen oder zeichnen.', 'Auf dem See schwimmen Enten und Schwäne.', 'Die Klasse singt und tanzt beim Schulfest.',
    'Entweder Jonas oder Mira hält das Referat.', 'Der Wind heulte und rüttelte am Tor.', 'Der Bäcker verkauft Brot und Brötchen sowie süßes Gebäck.', 'Meine Freundin hat weder ein Handy noch einen Computer.',
    'Zur Suppe gibt es Brot oder Reis.', 'Die Kinder suchten sowohl im Haus als auch im Garten.', 'Der Regen trommelt auf das Dach und gegen die Fenster.', 'Die Schauspieler lernen ihren Text und proben jeden Tag.',
  ];
  /* mehrere Reihen in einem Satz, Adjektivreihen, Reihe und Gegensatz */
  D.doppelt = [
    'Im Frühling, im Sommer und im Herbst verkauft der Bauer Eier, Obst und Gemüse.', 'Mia, Ben und Elif bringen Saft, Kuchen und Pappteller mit.', 'Nudeln, Reis und Kartoffeln machen satt, schmecken gut und kosten wenig.',
    'Am Montag, am Mittwoch und am Freitag übt Lea Geige, Flöte und Klavier.', 'Löwen, Tiger und Leoparden sind schnelle, kräftige und geschickte Jäger.', 'Es war ein kalter, nebliger und stiller Morgen, aber uns wärmten Tee, Suppe und dicke Jacken.',
    'Sie fanden eine kleine, dunkle und feuchte Höhle, zündeten eine Kerze an und lasen die alte Karte.', 'Der Riese hatte große Hände, lange Arme und eine laute, tiefe und raue Stimme.', 'Enten, Gänse und Schwäne brüten am See, am Fluss oder im Schilf.',
    'Ich packe Hemden, Hosen und Socken ein, suche meinen Pass und schließe den Koffer.', 'Die Köchin wäscht Karotten, Gurken und Tomaten, schneidet sie klein und mischt den Salat.', 'Kinder, Eltern und Großeltern lachten, klatschten und sangen mit.',
    'Die Reise führte durch Italien, Slowenien und Kroatien, dauerte drei Wochen und war nie langweilig.', 'Der Hund ist klug, treu und verspielt, aber nicht besonders mutig.', 'Im Rucksack waren Brot, Käse und Äpfel, aber keine Getränke.',
    'Nicht Gold, Silber oder Edelsteine, sondern alte Briefe lagen in der Truhe.', 'Die Schuhe sind rot, leicht und bequem, aber ziemlich teuer.', 'Das Buch ist spannend, lustig und lehrreich, aber leider viel zu kurz.',
    'Wir besuchten Burgen, Schlösser und Museen, badeten im See und grillten am Strand.', 'Frösche, Kröten und Molche fressen Fliegen, Würmer und Schnecken.', 'Der alte, krumme und moosbedeckte Baum steht zwischen Brunnen, Schuppen und Gartenhaus.',
    'Anna, Luis und Finn putzen die Tafel, gießen die Pflanzen und leeren den Papierkorb.', 'Der Zauberer ließ Karten, Münzen und Tücher verschwinden, verbeugte sich und verließ die Bühne.', 'Meine Tante züchtet Hühner, Enten und Gänse, verkauft aber nur die Eier.',
    'Polizei, Feuerwehr und Rettungsdienst trafen ein, sperrten die Straße und halfen den Verletzten.', 'Der Sänger hat eine helle, klare und kräftige Stimme, trifft jeden Ton und lächelt dabei.', 'Nach Kakao, Tee und Plätzchen spielten wir Karten, lösten Rätsel und erzählten Witze.',
    'Adler, Falken und Bussarde haben scharfe Augen, spitze Krallen und gebogene Schnäbel.', 'Das Wasser war klar, sauber und warm, doch niemand wollte baden.', 'Nicht am Montag, sondern am Dienstag proben Chor, Orchester und Theatergruppe.',
    'Die Kiste enthielt Schrauben, Nägel und Haken, aber keinen Hammer.', 'Im Traum flog ich über Berge, Täler und Meere, landete auf einer Wolke und trank Limonade.', 'Der Löwe brüllte, schüttelte die Mähne und zeigte seine langen, spitzen und gelben Zähne.',
    'Schnee, Eis und Nebel machten die Straße glatt, gefährlich und unübersichtlich.', 'Ein freundlicher, hilfsbereiter und geduldiger Busfahrer erklärte uns den Weg zum Schloss, zum Museum und zum Bahnhof.', 'Wir brauchen keine Pfannen, Töpfe oder Teller, sondern nur einen Grill.',
  ];

  /* ======================= Haupt- und Nebensatz ======================= */
  /* [Hauptsatz S|V|R, vier Nebensätze (jeder passt vorn und hinten), Paare [vorn, hinten] für zwei Nebensätze in einem Satz] */
  D.gefuege = [
    ['Wir|bleiben|heute im Haus', ['weil es draußen stürmt', 'obwohl die Sonne scheint', 'bis der Regen aufhört', 'wenn das Gewitter näher kommt'], [[0, 2]]],
    ['Lena|zieht|ihre Gummistiefel an', ['weil der Weg matschig ist', 'bevor sie in den Garten geht', 'damit ihre Füße trocken bleiben', 'sobald es zu regnen beginnt'], [[0, 1], [3, 2]]],
    ['Der Zug|hält|auf freier Strecke', ['weil ein Baum auf den Gleisen liegt', 'obwohl kein Bahnhof in Sicht ist', 'bis das Signal grün wird', 'nachdem jemand die Notbremse gezogen hat'], [[3, 1]]],
    ['Tim|übt|jeden Tag Trompete', ['weil bald das Konzert stattfindet', 'obwohl die Nachbarn sich beschweren', 'seit er in der Schulband spielt', 'damit er nicht aus der Übung kommt'], [[0, 1], [2, 1]]],
    ['Die Katze|versteckt|sich unter dem Sofa', ['wenn es an der Tür klingelt', 'weil der Staubsauger brummt', 'sobald Besuch kommt', 'bis wieder Ruhe einkehrt'], [[0, 3], [2, 3]]],
    ['Oma|backt|einen Apfelkuchen', ['weil am Sonntag Gäste kommen', 'wenn wir sie besuchen', 'obwohl der Ofen nicht richtig schließt', 'nachdem wir die Äpfel gepflückt haben'], [[3, 0]]],
    ['Ich|nehme|einen Regenschirm mit', ['weil dunkle Wolken aufziehen', 'falls es später regnet', 'obwohl der Himmel noch blau ist', 'wenn ich zur Bushaltestelle gehe'], [[0, 3], [2, 1]]],
    ['Die Feuerwehr|kommt|sofort', ['wenn irgendwo ein Brand ausbricht', 'sobald der Alarm ertönt', 'obwohl die Straßen vereist sind', 'nachdem jemand den Notruf gewählt hat'], [[3, 2]]],
    ['Emma|liest|unter der Bettdecke weiter', ['obwohl sie längst schlafen soll', 'weil das Buch so spannend ist', 'bis die Taschenlampe ausgeht', 'nachdem Papa das Licht gelöscht hat'], [[3, 1], [1, 2]]],
    ['Der Igel|rollt|sich zusammen', ['wenn er Gefahr wittert', 'sobald ein Hund näher kommt', 'weil ihn ein Geräusch erschreckt hat', 'bis der Fuchs verschwunden ist'], [[0, 3]]],
    ['Wir|stellen|das Zelt am Waldrand auf', ['weil dort der Boden eben ist', 'bevor es dunkel wird', 'damit uns der Wind nicht stört', 'obwohl Papa lieber am See zelten möchte'], [[1, 2], [0, 3]]],
    ['Jonas|ruft|seine Freundin an', ['weil er die Hausaufgaben vergessen hat', 'bevor er losfährt', 'sobald er zu Hause ist', 'obwohl es schon spät ist'], [[2, 0], [0, 3]]],
    ['Die Kinder|laufen|in die Pause', ['sobald der Gong ertönt', 'nachdem sie die Hefte eingepackt haben', 'obwohl es leicht nieselt', 'weil draußen die Sonne scheint'], [[1, 2], [0, 3]]],
    ['Der Bauer|mäht|die Wiese', ['solange das Wetter trocken bleibt', 'bevor der Regen kommt', 'weil die Kühe Heu brauchen', 'nachdem der Tau verdunstet ist'], [[3, 2], [3, 1]]],
    ['Mein Bruder|trägt|einen Helm', ['wenn er Skateboard fährt', 'damit sein Kopf geschützt ist', 'obwohl er ihn albern findet', 'seit er einmal gestürzt ist'], [[0, 1], [0, 2]]],
    ['Papa|fährt|langsamer', ['weil die Straße glatt ist', 'sobald er ein Reh sieht', 'wenn Kinder am Straßenrand spielen', 'damit niemandem schlecht wird'], []],
    ['Die Zuschauer|klatschen|begeistert', ['nachdem das letzte Lied verklungen ist', 'obwohl der Zauberer einen Fehler gemacht hat', 'weil das Kunststück gelungen ist', 'wenn der Clown stolpert'], []],
    ['Der Hund|bellte|laut', ['als der Postbote klingelte', 'weil ein Fremder am Zaun stand', 'bis sein Besitzer zurückkam', 'während wir das Auto ausluden'], [[0, 2]]],
    ['Das Licht|ging|aus', ['als ein Blitz einschlug', 'während wir Karten spielten', 'bevor der Film zu Ende war', 'nachdem es kurz geflackert hatte'], [[3, 2]]],
    ['Wir|hörten|ein Knacken', ['als wir durch den Wald schlichen', 'während das Feuer brannte', 'nachdem der Wind sich gelegt hatte', 'obwohl niemand zu sehen war'], [[0, 3]]],
    ['Der Kapitän|änderte|den Kurs', ['weil ein Sturm aufzog', 'nachdem er den Funkspruch gehört hatte', 'obwohl die Passagiere murrten', 'damit das Schiff nicht auf das Riff lief'], [[1, 2], [0, 2], [1, 3]]],
    ['Mira|fand|den Schlüssel wieder', ['als sie den Teppich anhob', 'nachdem sie überall gesucht hatte', 'bevor ihre Eltern nach Hause kamen', 'obwohl es stockdunkel war'], [[1, 2], [0, 3]]],
    ['Der Ritter|verließ|die Burg', ['bevor die Sonne aufging', 'nachdem er sich verabschiedet hatte', 'obwohl der König es verboten hatte', 'weil ihn ein Bote gerufen hatte'], [[1, 0], [3, 2]]],
    ['Unser Bus|fuhr|los', ['obwohl noch zwei Kinder fehlten', 'sobald alle angeschnallt waren', 'nachdem der Fahrer die Karten kontrolliert hatte', 'bevor wir winken konnten'], [[2, 0]]],
    ['Die Forscher|gruben|weiter', ['bis sie auf eine Mauer stießen', 'obwohl die Hitze unerträglich war', 'weil sie einen Schatz vermuteten', 'nachdem sie eine Pause gemacht hatten'], [[3, 0], [2, 1]]],
    ['Paul|lachte|laut', ['als der Affe ihm die Mütze klaute', 'weil der Witz so gut war', 'obwohl alle anderen schwiegen', 'nachdem er das Foto gesehen hatte'], [[3, 2]]],
    ['Das Baby|schlief|ein', ['während Papa ein Lied summte', 'sobald das Auto losfuhr', 'obwohl nebenan gebohrt wurde', 'nachdem es die Flasche getrunken hatte'], [[3, 2], [0, 2]]],
    ['Der Schiedsrichter|unterbrach|das Spiel', ['weil ein Hund auf den Platz lief', 'als es zu hageln begann', 'nachdem sich ein Spieler verletzt hatte', 'obwohl niemand gefoult hatte'], []],
    ['Frau Berger|öffnet|die Fenster', ['weil es im Klassenzimmer stickig ist', 'bevor der Unterricht beginnt', 'obwohl es draußen laut ist', 'sobald die Stunde vorbei ist'], [[0, 2], [3, 0]]],
    ['Die Schwalben|fliegen|nach Süden', ['wenn der Sommer endet', 'weil sie hier im Winter kein Futter finden', 'bevor es zu kalt wird', 'sobald die Tage kürzer werden'], [[0, 1], [3, 1]]],
    ['Du|musst|die Pflanze gießen', ['damit sie nicht vertrocknet', 'wenn die Erde trocken ist', 'bevor wir in den Urlaub fahren', 'obwohl es gestern geregnet hat'], [[1, 0], [2, 0]]],
    ['Ella|sucht|ihre Brille', ['weil sie die Tafel nicht lesen kann', 'während die anderen schon schreiben', 'bevor der Film anfängt', 'obwohl sie schon spät dran ist'], [[1, 3]]],
    ['Der Koch|probiert|die Soße', ['bevor er sie serviert', 'weil noch etwas Salz fehlt', 'nachdem er die Kräuter hineingegeben hat', 'damit nichts schiefgeht'], [[2, 0]]],
    ['Die Taucherin|taucht|langsam auf', ['weil ihre Luft knapp wird', 'nachdem sie das Wrack fotografiert hat', 'sobald sie das Zeichen sieht', 'damit ihr nicht schwindlig wird'], [[1, 0], [2, 3]]],
    ['Unsere Lehrerin|verteilt|die Hefte', ['während wir die Stühle umstellen', 'nachdem alle ruhig geworden sind', 'bevor sie die Aufgabe erklärt', 'sobald die Pause vorbei ist'], [[1, 2]]],
    ['Der Roboter|bleibt|stehen', ['wenn sein Akku leer ist', 'sobald er ein Hindernis bemerkt', 'bis jemand den Knopf drückt', 'weil ein Kabel locker ist'], [[1, 2]]],
    ['Ben|darf|mitspielen', ['wenn er die Regeln kennt', 'obwohl er noch jünger ist', 'weil uns ein Spieler fehlt', 'sobald sein Fuß verheilt ist'], [[1, 2]]],
    ['Die Eule|sitzt|reglos auf dem Ast', ['während sie auf Beute lauert', 'bis eine Maus vorbeihuscht', 'obwohl der Wind kräftig weht', 'solange es hell ist'], [[0, 1]]],
    ['Das Museum|schließt|früher', ['weil heute ein Fest stattfindet', 'wenn nur wenige Besucher kommen', 'damit die Arbeiter das Dach reparieren können', 'solange die Halle umgebaut wird'], []],
    ['Anton|schreibt|seiner Oma einen Brief', ['weil sie kein Handy hat', 'während es draußen schneit', 'nachdem er ihr Päckchen ausgepackt hat', 'damit sie sich freut'], [[2, 3]]],
    ['Der Vulkan|spuckte|Asche', ['nachdem die Erde gebebt hatte', 'während die Menschen das Dorf verließen', 'obwohl er als erloschen galt', 'bis der Himmel schwarz wurde'], [[0, 3]]],
    ['Wir|essen|im Garten', ['wenn es abends warm ist', 'solange die Mücken uns in Ruhe lassen', 'weil die Küche gestrichen wird', 'sobald Papa den Grill angezündet hat'], [[0, 1]]],
    ['Sofie|spart|ihr Taschengeld', ['weil sie ein Teleskop kaufen möchte', 'seit sie das Fahrrad im Schaufenster gesehen hat', 'obwohl ihre Freunde ständig Eis kaufen', 'damit sie sich eine Gitarre leisten kann'], [[1, 2]]],
    ['Der Dieb|entkam|durch das Fenster', ['während der Wächter schlief', 'obwohl die Polizei das Haus umstellt hatte', 'bevor jemand Alarm schlug', 'nachdem er den Schmuck eingesteckt hatte'], [[3, 2], [0, 1]]],
    ['Die Wanderer|machten|eine Rast', ['als sie die Quelle erreichten', 'weil ihre Füße schmerzten', 'bevor sie den Gipfel bestiegen', 'obwohl das Ziel schon nah war'], [[0, 1], [1, 3]]],
    ['Der Schnee|schmilzt|schnell', ['wenn die Sonne scheint', 'weil es wärmer geworden ist', 'sobald der Föhn weht', 'obwohl es nachts noch friert'], [[0, 3]]],
    ['Das Team|jubelte|ausgelassen', ['als der Ball im Netz landete', 'obwohl das Spiel noch lief', 'nachdem der Sieg feststand', 'weil endlich ein Tor gefallen war'], [[0, 1]]],
    ['Nina|ging|barfuß weiter', ['weil ihre Sandale gerissen war', 'obwohl der Boden steinig war', 'nachdem sie den Bach durchquert hatte', 'bis sie eine Bank fand'], [[0, 1], [2, 3]]],
  ];
  /* dass und ob, Nebensatz hinten */
  D.dass = [
    'Ich glaube, dass der Zug Verspätung hat.', 'Wir hoffen, dass morgen die Sonne scheint.', 'Lisa weiß, dass Wale Säugetiere sind.', 'Der Arzt fragt, ob das Bein noch schmerzt.',
    'Niemand ahnte, dass die Karte gefälscht war.', 'Papa möchte wissen, ob wir Hunger haben.', 'Es ist schade, dass du nicht mitkommen kannst.', 'Der Zeuge behauptet, dass er den Dieb gesehen hat.',
    'Mia fragt, ob der Platz noch frei ist.', 'Ich merke, dass du traurig bist.', 'Die Trainerin findet, dass wir besser geworden sind.', 'Kannst du nachsehen, ob die Haustür abgeschlossen ist?',
    'Opa erzählt, dass er früher Schäfer war.', 'Weißt du, ob Eulen am Tag sehen können?', 'Der Koch sagt, dass die Suppe gleich fertig ist.', 'Tom hat vergessen, dass heute die Bücherei geschlossen ist.',
    'Ich bin sicher, dass Elif gewinnt.', 'Der Kapitän befürchtet, dass ein Sturm aufzieht.', 'Wir überlegen, ob wir ein Taxi nehmen.', 'Die Forscherin bewies, dass der Knochen echt ist.',
    'Es freut mich, dass ihr gekommen seid.', 'Oma meint, dass die Kirschen reif sind.', 'Es ist unklar, ob der Bus heute fährt.', 'Nele verspricht, dass sie pünktlich kommt.',
    'Der Detektiv vermutet, dass der Gärtner lügt.', 'Spürst du, dass die Erde bebt?', 'Emil bezweifelt, dass die Geschichte wahr ist.', 'Das Schild zeigt, dass der Weg gesperrt ist.',
    'Die Kinder wünschen sich, dass es endlich schneit.', 'Meine Tante fragt, ob wir gut angekommen sind.',
  ];
  /* Nebensatz mitten im Hauptsatz: zwei Kommas */
  D.mitte = [
    'Der Hund, der am Zaun steht, gehört unserer Nachbarin.', 'Das Buch, das du mir geliehen hast, ist sehr spannend.', 'Die Schuhe, die im Flur stehen, sind noch nass.', 'Das Mädchen, das neben mir sitzt, kommt aus Finnland.',
    'Der Baum, den Opa gepflanzt hat, trägt zum ersten Mal Früchte.', 'Die Frau, der wir geholfen haben, schenkte uns Eis.', 'Meine Tante kommt, wenn sie Zeit hat, am Sonntag zum Essen.', 'Der Kuchen, den Lena gebacken hat, ist leider verbrannt.',
    'Die Brücke, über die wir gehen, ist dreihundert Jahre alt.', 'Das Fahrrad, das am Bahnhof steht, hat keinen Sattel mehr.', 'Der Junge, dessen Mütze im Baum hängt, braucht eine Leiter.', 'Wir wollten, weil es so heiß war, im Fluss baden.',
    'Das Haus, in dem meine Großeltern wohnen, hat einen runden Turm.', 'Die Wolken, die über den Bergen hängen, bringen bald Regen.', 'Der Film, den wir gestern gesehen haben, spielt in Norwegen.', 'Das Pferd, das so laut wiehert, heißt Sturmwind.',
    'Der Schlüssel, der in der Schublade lag, passt zu keiner Tür.', 'Die Tiere können, wenn der See zufriert, hier nicht mehr trinken.', 'Die Geschichte, die uns Oma erzählte, klang unglaublich.', 'Der Mann, der die Zeitung austrägt, kennt jeden in der Straße.',
    'Die Insel, auf der wir zelten, hat keinen Strom.', 'Das Lied, das im Radio läuft, kenne ich nicht.', 'Die Fußspuren, die wir entdeckt haben, stammen von einem Bären.', 'Der Koffer, den Papa sucht, steht im Keller.',
    'Emil hat, bevor er losfuhr, die Reifen aufgepumpt.', 'Die Kinder, denen der Ball gehört, warten vor der Tür.', 'Das Schiff, das im Hafen liegt, fährt heute nach Schweden.', 'Die Lehrerin, die uns in Kunst unterrichtet, malt selbst große Bilder.',
    'Der Vogel, der jeden Morgen singt, ist eine Amsel.', 'Das Rätsel, das niemand lösen konnte, war eigentlich einfach.', 'Die Pizza, die wir bestellt haben, kommt in zwanzig Minuten.', 'Der Brief, den ich heute bekam, hatte keinen Absender.',
    'Der Eintopf schmeckt, wenn man ihn aufwärmt, noch besser.', 'Die Burg, die auf dem Hügel steht, wurde nie erobert.', 'Das Kätzchen, das wir gefunden haben, frisst schon wieder.', 'Der Wanderer, der den Weg verloren hatte, folgte dem Bach.',
    'Die Blumen, die auf dem Balkon wachsen, brauchen viel Wasser.', 'Das Tor, durch das die Kutschen fuhren, ist heute zugemauert.', 'Die Nachbarn haben, als der Strom ausfiel, Kerzen verteilt.', 'Der Comic, den ich gerade lese, handelt von einer Superheldin.',
    'Die Jacke, die du suchst, hängt an der Garderobe.', 'Das Boot, mit dem wir fuhren, hatte ein Loch.', 'Der Affe, der die Banane stahl, sitzt jetzt auf dem Dach.', 'Die Tür, die sonst nie abgeschlossen ist, war heute verriegelt.',
  ];
  /* kein Nebensatz, kein Komma: langes erstes Satzglied oder Vergleich mit wie und als */
  D.vorfeld = [
    'Nach einem langen Schultag legt sich Tom aufs Sofa.', 'Wegen des dichten Nebels konnten wir den Gipfel nicht sehen.', 'Trotz der Kälte schwimmen einige Leute im See.', 'Am letzten Tag der Ferien packt Mira ihren Rucksack.',
    'Vor dem großen Spiel ist unsere Torhüterin immer nervös.', 'Mit einem lauten Knall platzte der Ballon.', 'Während der Mathematikstunde flog eine Wespe durchs Klassenzimmer.', 'Auf dem Weg zur Schule traf Ben einen entlaufenen Hund.',
    'Seit dem letzten Sommer lernt meine Mutter Gitarre.', 'In der Mitte des alten Marktplatzes steht ein Brunnen.', 'Ohne seine Brille erkennt Herr Novak niemanden.', 'Bis zum Ende der Woche müssen alle Plakate fertig sein.',
    'Im Keller unserer Schule lagern alte Landkarten.', 'Für die Reise nach Schweden brauchen wir warme Kleidung.', 'Nach dem Gewitter roch die Luft frisch und klar.', 'Zum Geburtstag meiner Oma backen wir eine dreistöckige Torte.',
    'Unter den morschen Brettern der Hütte lebt eine Mäusefamilie.', 'Aufgrund eines Unfalls ist die Straße heute gesperrt.', 'Kurz vor Mitternacht hörten wir Schritte auf dem Dachboden.', 'Im dichten Gebüsch am Flussufer brütet eine Ente.',
    'Gegen den starken Wind kamen die Radfahrer kaum voran.', 'Hinter der letzten Kurve taucht plötzlich das Meer auf.', 'Beim Abendessen erzählte Elif von ihrer Theaterprobe.', 'Während des ganzen Films flüsterte die Reihe hinter uns.',
    'Statt einer Torte gab es diesmal Eis für alle Gäste.', 'Bei starkem Regen läuft der Keller unserer Nachbarn voll.', 'Vor lauter Aufregung vergaß der Zauberer seinen Zauberspruch.', 'Dank deiner Hilfe habe ich die Aufgabe endlich verstanden.',
    'Am Rand des kleinen Dorfes beginnt ein dunkler Wald.', 'Nach langer Suche fand Opa seine Lesebrille im Kühlschrank.', 'Wie ein Blitz rannte der Hase über das Feld.', 'Der neue Schüler ist fast so groß wie unser Lehrer.',
    'Das Rennen war spannender als im letzten Jahr.', 'Im Sommer vor zwei Jahren bauten wir ein Floß.', 'Zusammen mit ihrem Bruder führt Clara die Hunde aus.', 'Auf der Rückseite der Karte steht eine geheime Nachricht.',
  ];
  /* zwei Nebensätze mit „und“ oder „oder“: dazwischen kein Komma */
  D.undneben = [
    'Ich bleibe im Bett, weil ich Fieber habe und mein Hals so stark schmerzt.', 'Weil der Bus nicht kam und es regnete, riefen wir ein Taxi.', 'Wenn du fertig bist und dein Platz aufgeräumt ist, darfst du gehen.', 'Oma freut sich, dass wir kommen und ihr im Garten helfen.',
    'Als die Sonne unterging und der Nebel aufstieg, wurde es still.', 'Der Detektiv weiß, wann der Dieb kam und wohin er verschwand.', 'Wir warten, bis der Regen aufhört oder jemand uns abholt.', 'Obwohl Tim müde war und seine Füße schmerzten, lief er weiter.',
    'Die Lehrerin fragt, ob alle das Buch haben und die Aufgabe kennen.', 'Sobald der Gong ertönt und die Tür aufgeht, stürmen alle hinaus.', 'Paul erzählt, dass er in Spanien war und dort tauchen lernte.', 'Wenn der Akku leer ist oder das Kabel fehlt, hilft dir der Hausmeister.',
    'Das Team gewann, weil es gut trainiert hatte und nie aufgab.', 'Nachdem wir gegessen und abgespült hatten, spielten wir Karten.', 'Mama sagt, dass der Kuchen fertig ist und wir kommen sollen.', 'Während Papa kocht und Lea den Tisch deckt, gieße ich die Blumen.',
    'Der Hund bellt, wenn es klingelt oder draußen ein Auto hupt.', 'Bevor wir losfahren und die Tür abschließen, kontrolliert Papa den Herd.', 'Ich weiß, wo der Schatz liegt und wer ihn versteckt hat.', 'Weil die Ampel ausfiel und niemand bremste, entstand ein Stau.',
    'Der Igel schläft, bis der Schnee schmilzt und die ersten Käfer wieder krabbeln.', 'Wenn der Mond scheint und die Eule ruft, beginnt das Abenteuer.', 'Die Pflanze wächst schnell, wenn sie Licht bekommt und genug Wasser hat.', 'Als das Telefon klingelte und niemand abnahm, sprang der Anrufbeantworter an.',
    'Wir frieren, obwohl der Ofen brennt und alle Fenster geschlossen sind.', 'Da die Straße vereist ist und Schnee fällt, fährt der Bus nicht.', 'Ella hofft, dass der Film lustig ist und nicht zu lange dauert.', 'Solange du krank bist und hustest, bleibst du zu Hause.',
    'Der Pirat grinst, weil er die Karte hat und den Weg kennt.', 'Falls es regnet oder stürmt, feiern wir in der Turnhalle.', 'Ich rufe an, sobald der Zug hält und ich Empfang habe.',
  ];

  /* ======================= Sinnunterschied durch das Komma (Bausteine; jede Verbindung ist gewollt und geprüft) ======================= */
  D.sinn = {
    /* Satz mit und ohne Anrede: Verb mit Akkusativ- oder Dativobjekt, das auch allein stehen kann. [1. Person, wir/ich, was mit der Person geschieht] */
    verben: [['malen', 'wir', 'wird gemalt'], ['fotografiere', 'ich', 'wird fotografiert'], ['suchen', 'wir', 'wird gesucht'], ['zeichne', 'ich', 'wird gezeichnet'], ['filmen', 'wir', 'wird gefilmt'],
      ['rufe', 'ich', 'wird gerufen'], ['frage', 'ich', 'wird gefragt'], ['helfen', 'wir', 'bekommt Hilfe'], ['antworte', 'ich', 'bekommt eine Antwort'], ['schreibe', 'ich', 'bekommt Post'], ['schiebe', 'ich', 'wird geschoben'], ['fahre', 'ich', 'wird gefahren']],
    wann: ['Jetzt', 'Gleich', 'Nachher', 'Danach'],
    namen: ['Mia', 'Ben', 'Opa', 'Oma', 'Mama', 'Papa', 'Tom', 'Elif', 'Lena', 'Paul'],
    /* zwei oder drei Personen: „Meine Schwester(,) Anna und ich …“ */
    paare: [['Meine Schwester', 'Anna'], ['Mein Bruder', 'Ben'], ['Meine Freundin', 'Elif'], ['Mein Onkel', 'Karl'], ['Mein Cousin', 'Luis'], ['Meine Tante', 'Rosa'], ['Mein Freund', 'Emil'], ['Meine Cousine', 'Clara']],
    tun: ['bauen ein Floß', 'fahren nach Passau', 'backen Waffeln', 'spielen Tischtennis', 'zelten am See', 'gehen ins Kino', 'proben ein Lied', 'reparieren das Rad', 'suchen Pilze', 'streichen den Zaun'],
    /* Wer sagt es, über wen wird gesprochen? Mit | der Akkusativ, wenn er anders lautet als „den …“ (schwache Deklination) */
    wer: ['Papa', 'Mama', 'Opa', 'Oma', 'Der Trainer', 'Die Lehrerin', 'Der Koch', 'Die Kapitänin', 'Tom', 'Elif', 'Der Pirat|den Piraten', 'Die Nachbarin'],
    sagt: ['sagt', 'meint', 'behauptet', 'verrät', 'erzählt'],
    was: ['hat sich verlaufen', 'kann nicht singen', 'schnarcht laut', 'kommt zu spät', 'hat den Schatz gefunden', 'fürchtet sich vor Spinnen', 'muss heute aufräumen', 'tanzt wie ein Bär', 'hat den Kuchen gegessen', 'gewinnt das Rennen', 'kocht am besten', 'hat die Brille verloren'],
    /* Warte(,) nicht(,) springen! */
    halt: ['Warte', 'Wartet'],
    los: ['springen', 'loslaufen', 'weiterlesen', 'anfangen', 'losfahren', 'umdrehen', 'hineingehen', 'drücken', 'ziehen', 'klingeln', 'tauchen', 'werfen', 'einsteigen', 'zugreifen', 'abspringen', 'losrennen'],
    /* Der König befahl(,) dem Diener(,) einen Brief zu schreiben. [Sprecher, Verb, darf oder soll] */
    rat: [['Der König', 'befahl', 'soll'], ['Der Hauptmann', 'befahl', 'soll'], ['Die Lehrerin', 'erlaubte', 'darf'], ['Die Lehrerin', 'riet', 'soll'], ['Oma', 'erlaubte', 'darf'], ['Oma', 'empfahl', 'soll'], ['Der Trainer', 'riet', 'soll'],
      ['Die Direktorin', 'erlaubte', 'darf'], ['Mein Onkel', 'empfahl', 'soll'], ['Frau Berger', 'riet', 'soll'], ['Der Zauberer', 'befahl', 'soll'], ['Die Königin', 'erlaubte', 'darf']],
    /* [Dativ, Nominativ, Mehrzahl] */
    wem: [['dem Diener', 'der Diener'], ['den Kindern', 'die Kinder', 1], ['der Nachbarin', 'die Nachbarin'], ['dem Koch', 'der Koch'], ['den Zwillingen', 'die Zwillinge', 1], ['meiner Schwester', 'meine Schwester'], ['dem Gärtner', 'der Gärtner'], ['den Gästen', 'die Gäste', 1], ['dem Ritter', 'der Ritter'], ['der Wirtin', 'die Wirtin']],
    /* [Infinitivgruppe mit zu, ohne zu] */
    tat: [['einen Brief zu schreiben', 'einen Brief schreiben'], ['eine Geschichte vorzulesen', 'eine Geschichte vorlesen'], ['den Weg zu zeigen', 'den Weg zeigen'], ['ein Lied vorzusingen', 'ein Lied vorsingen'], ['eine Suppe zu kochen', 'eine Suppe kochen'], ['einen Schal zu stricken', 'einen Schal stricken'],
      ['die Wahrheit zu sagen', 'die Wahrheit sagen'], ['einen Kuchen zu backen', 'einen Kuchen backen'], ['das Geheimnis zu verraten', 'das Geheimnis verraten'], ['ein Bild zu malen', 'ein Bild malen'], ['einen Witz zu erzählen', 'einen Witz erzählen'], ['ein Rätsel zu stellen', 'ein Rätsel stellen'], ['ein Eis zu kaufen', 'ein Eis kaufen'], ['die Tür zu öffnen', 'die Tür öffnen']],
  };

  /* ======================= gemischt ======================= */
  /* Aufzählung oder Gegensatz und Nebensatz in einem Satz */
  D.mix = [
    'Weil es regnet,n spielen wir Karten,a lesen Comics und backen Waffeln.', 'Wenn wir zelten,n nehmen wir Schlafsäcke,a Taschenlampen und warme Decken mit.', 'Ich mag Hunde,a Katzen und Pferde,n obwohl ich gegen Tierhaare allergisch bin.',
    'Als der Vorhang aufging,n sahen wir einen König,a einen Drachen und eine mutige Prinzessin.', 'Papa kauft Mehl,a Eier und Milch,n damit wir Pfannkuchen machen können.', 'Obwohl er müde,a hungrig und durstig war,n wanderte Emil weiter.',
    'Die Eule,a der Dachs und der Igel schlafen,n wenn die Sonne scheint.', 'Nachdem der Sturm vorbei war,n lagen Äste,a Ziegel und Blumentöpfe auf der Straße.', 'Meine Oma erzählt,n dass sie früher Kühe,a Schweine und Ziegen hatte.',
    'Bevor das Fest beginnt,n schmücken wir den Saal,a decken die Tische und proben die Lieder.', 'Der Detektiv befragt den Koch,a den Gärtner und die Nachbarin,n weil eine Kette verschwunden ist.', 'Das Museum ist klein,g aber sehenswert,n weil es alte Flugzeuge zeigt.',
    'Falls ihr euch verlauft,n fragt ihr einen Polizisten,a eine Verkäuferin oder den Busfahrer.', 'Während Lea Geige,a Flöte und Klavier übt,n verkriecht sich der Hund unter dem Sofa.', 'Der Wanderer war nicht traurig,g sondern erleichtert,n als er umkehren durfte.',
    'Sobald der Schnee schmilzt,n blühen Krokusse,a Schneeglöckchen und Märzenbecher.', 'Ich glaube,n dass Ben,a Elif und Tom heute nicht kommen.', 'Wenn du willst,n können wir schwimmen,a klettern oder Rad fahren.',
    'Die Kinder suchten im Keller,a im Garten und auf dem Dachboden,n bis sie die Katze fanden.', 'Da der Kühlschrank leer ist,n kaufen wir Käse,a Joghurt und Gemüse ein.', 'Das Spiel war spannend,g aber unfair,n weil der Schiedsrichter nicht aufpasste.',
    'Solange der Fluss Hochwasser hat,n sind die Brücke,a der Radweg und der Campingplatz gesperrt.', 'Mira packt ihre Turnschuhe,a ein Handtuch und etwas Obst ein,n bevor sie zum Training fährt.', 'Als das Licht ausging,n holte Papa Kerzen,a Streichhölzer und eine Taschenlampe.',
    'Der Zauberlehrling weiß,n dass der Trank Kröten,a Spinnen und Eulenfedern enthält.', 'Obwohl der Kuchen schief,a krumm und dunkel war,n schmeckte er allen.', 'Wir nehmen nicht das Auto,g sondern den Zug,n weil auf der Autobahn Stau ist.',
    'Nachdem sie das Tor geschossen hatte,n jubelte,a hüpfte und tanzte Karla.', 'Wenn Opa kocht,n gibt es Knödel,a Rotkohl und Braten.', 'Der Bus hält am Rathaus,a an der Schule und am Schwimmbad,n wenn jemand den Knopf drückt.',
    'Weil Luis,a Mia und Finn krank sind,n fällt die Probe aus.', 'Die Forscherin ist sicher,n dass dieser Dinosaurier Federn,a Krallen und spitze Zähne hatte.', 'Damit der Salat schmeckt,n braucht man Öl,a Essig,a Salz und Pfeffer.',
    'Der Hund ist alt,g aber noch flink,n wenn er eine Katze sieht.', 'Seit wir umgezogen sind,n vermisse ich meine Schule,a meine Freunde und den kleinen Bäcker.', 'Ich weiß nicht,n ob wir Zelte,a Decken oder Schlafmatten brauchen.',
    'Bevor Tim einschläft,n liest er ein Kapitel,a löscht das Licht und lauscht dem Regen.', 'Die Polizei sperrt Straßen,a Plätze und Brücken,n damit der Umzug beginnen kann.', 'Wenn ein Gewitter kommt,n verlassen wir das Wasser,a suchen Schutz und warten ab.',
    'Der Riese war groß,a stark und laut,g aber freundlich,n wenn man ihn ausschlafen ließ.',
  ];
  /* wörtliche Rede mit Kommas in der Rede */
  D.mixrede = [
    'Mia fragt: „Kommst du mit,n wenn wir schwimmen gehen?“', '„Ich bleibe hier,n weil mein Fuß schmerzt“, sagt Ben.', 'Papa sagt: „Wir brauchen Brot,a Käse und Tomaten.“', '„Wenn der Regen aufhört,n gehen wir los“, verspricht Oma.',
    'Der Trainer erklärt: „Wir laufen uns warm,a dehnen uns und spielen dann.“', '„Weißt du,n wo mein Schlüssel ist?“, fragt Lena.', 'Die Lehrerin sagt: „Ich hoffe,n dass ihr geübt habt.“', '„Im Koffer sind Hemden,a Hosen und Socken“, erklärt Mama.',
    'Tom ruft: „Was für ein Glück,n dass ihr da seid!“', '„Hast du Äpfel,a Birnen oder Kirschen gekauft?“, fragt Opa.', 'Emil behauptet: „Der Hund hat mein Heft gefressen,n während ich schlief.“', '„Der Film war lang,g aber spannend“, meint Clara.',
    'Der Arzt fragt: „Hast du Husten,a Schnupfen oder Fieber?“', '„Bevor wir essen,n waschen wir uns die Hände“, sagt Papa.', 'Frau Berger erklärt: „Wale atmen Luft,n weil sie keine Kiemen haben.“', '„Ich wünsche mir ein Zelt,a einen Schlafsack und eine Lampe“, erzählt Finn.',
    'Elif fragt: „Was machst du,n sobald die Ferien beginnen?“', '„Nicht der Koch,g sondern der Gärtner war es“, sagt der Detektiv.', 'Der Kapitän meldet: „Das Schiff ist alt,g aber seetüchtig.“', '„Glaubst du,n dass es hier spukt?“, fragt Samira.',
    'Jonas gesteht: „Ich habe den Kuchen probiert,n obwohl er für die Gäste war.“', '„Als ich klein war,n hatten wir ein Pferd“, erzählt Opa.', 'Die Försterin sagt: „Hier leben Rehe,a Füchse und Dachse.“', '„Kannst du den Müll hinausbringen,n bevor du gehst?“, fragt Mama.',
    'Paul meint: „Der Berg ist nicht hoch,g sondern nur steil.“', '„Wir suchen im Keller,a im Garten und auf dem Dach“, verkündet Ida.', 'Nele fragt: „Warum lachst du,n obwohl du verloren hast?“', '„Sobald der Kuchen fertig ist,n essen wir“, sagt Tante Rosa.',
    'Der Kellner fragt: „Möchten Sie Suppe,a Salat oder Brot dazu?“', '„Das Baby schläft erst ein,n wenn es ein Lied hört“, erklärt Lotte.', 'Karla schreit: „Lass sofort meinen Rucksack,a meine Jacke und meinen Schal los!“', '„Die Karte ist alt,g aber noch gut lesbar“, behauptet der Pirat.',
    'Murat fragt: „Weiß jemand,n ob der Bus schon weg ist?“', '„Im Sommer zelten,a angeln und wandern wir“, erzählt Moritz.', 'Der Bäcker sagt: „Der Teig braucht Mehl,a Wasser,a Salz und Zeit.“', '„Wo waren Sie,n als das Licht ausging?“, fragt der Detektiv.',
    'Meine Schwester sagt: „Wenn du mir hilfst,n helfe ich dir auch.“', '„Das Zimmer ist klein,g aber hell“, sagt die Wirtin.', 'Yasmin jubelt: „Wie schön,n dass der Schnee liegen bleibt!“', '„Ich rufe dich an,n falls der Zug zu spät kommt“, verspricht Luis.',
  ];
  /* kleine Texte mit Kommas und Schlusszeichen */
  D.texte = [
    'Als wir am See ankamen,n war niemand da. Wo waren die anderen? Wir warteten,a riefen und suchten das Ufer ab.', 'Unser Hund frisst Karotten,a Gurken und sogar Äpfel. Weißt du,n ob das gesund ist?', 'Weil der Aufzug kaputt war,n nahmen wir die Treppe. Was für eine Plackerei!',
    'Im Museum sahen wir Rüstungen,a Kanonen und alte Karten. Welche Abteilung hat dir gefallen? Ich mochte die Kanonen,g aber die Karten waren langweilig.', 'Nachdem die Glocke geläutet hatte,n wurde es still. Der Prüfer verteilte die Blätter. Wer war gut vorbereitet?',
    'Mein Fahrrad ist alt,g aber schnell. Ich putze es,n wenn es schmutzig ist. Fährst du auch so gern Rad?', 'Der Zauberer zeigte einen Hut,a ein Tuch und eine Münze. Weißt du,n wie der Trick funktioniert?', 'Es klopfte,n als wir gerade essen wollten. Wer stand vor der Tür? Es war nicht der Postbote,g sondern Tante Rosa.',
    'Wenn der Mond scheint,n kann man den Fuchs sehen. Er schleicht über die Wiese,a bleibt stehen und lauscht. Wie schön sein Fell glänzt!', 'Die Suppe braucht Karotten,a Lauch und Sellerie. Hast du an das Salz gedacht? Sie schmeckt fade,n wenn es fehlt.', 'Obwohl es schneite,n fand das Rennen statt. Zwanzig Kinder starteten. Wer kam zuerst ins Ziel?',
    'Der Turm ist hoch,a schmal und uralt. Niemand weiß,n wer ihn gebaut hat.', 'Ich habe dir geschrieben,n weil ich dich vermisse. Wann kommst du zurück? Wir könnten zelten,a grillen und Musik hören.', 'Bevor der Zug abfuhr,n kauften wir Brezeln. Hat jemand die Fahrkarten gesehen? Sie lagen nicht in der Tasche,g sondern auf dem Sitz.',
    'Im Wald leben Rehe,a Dachse und Eulen. Sie fliehen,n sobald sie Menschen hören. Hast du schon einmal eine Eule gesehen?', 'Das Baby schrie,a strampelte und warf den Löffel weg. Was fehlte ihm? Es wurde ruhig,n als Papa sang.', 'Wir haben das Spiel verloren,n weil unser Torwart krank war. Wie ärgerlich das ist! Nächste Woche spielen wir in Passau.',
    'Die Insel hat keinen Supermarkt,g aber einen kleinen Laden. Dort gibt es Obst,a Brot und Briefmarken.', 'Da der Fluss zu tief ist,n bauen wir eine Brücke. Wer holt Seile,a Bretter und Nägel?', 'Mein Opa war nicht Lehrer,g sondern Seemann. Er erzählt gern,n wenn wir ihn besuchen. Welche Geschichte magst du am liebsten?',
    'Der Teig muss ruhen,n damit er aufgeht. Danach rollen wir ihn aus,a belegen ihn und schieben ihn in den Ofen. Was kommt auf deine Pizza?', 'Sobald der Vorhang aufging,n verstummten alle. Ein Drache,a eine Hexe und ein Zwerg betraten die Bühne. Was für ein Anblick!', 'Kennst du den alten Leuchtturm? Er blinkt,n wenn Nebel aufzieht. Viele Schiffe,a Boote und Fähren verlassen sich auf ihn.',
    'Das Paket war klein,g aber schwer. Was war wohl darin? Ich schüttelte es,a roch daran und riss es auf.', 'Während Mama arbeitet,n koche ich. Heute gibt es Reis,a Bohnen und Spiegeleier.', 'Die Sterne sind am Tag nicht weg. Wir sehen sie nur nicht,n weil die Sonne so hell scheint. Wusstest du das?',
    'Pinguine schwimmen,a tauchen und rutschen auf dem Bauch. Können sie auch fliegen? Dafür sind ihre Flügel zu kurz.', 'Ich weiß nicht,n ob der Laden offen ist. Rufst du dort an? Wir brauchen Kleber,a Papier und eine Schere.', 'Nachdem wir den Gipfel erreicht hatten,n machten wir ein Foto. Die Aussicht war herrlich,g doch der Wind war eisig.',
    'Lena übt Handstand,a Radschlag und Salto. Sie fällt oft hin,g gibt aber nicht auf. Wie mutig sie ist!', 'Falls du Hunger hast,n steht Kuchen im Kühlschrank. Möchtest du auch Tee?', 'Die Höhle war dunkel,a kalt und feucht. Wir gingen trotzdem hinein,n weil wir neugierig waren. Was tropfte da von der Decke?',
    'Herr Kaya hat keinen Garten,g aber einen Balkon. Dort wachsen Tomaten,a Kräuter und Erdbeeren. Wie herrlich das duftet!', 'Als der Strom ausfiel,n war das Haus stockdunkel. Wo lag die Taschenlampe? Wir tasteten uns zur Treppe,a stießen gegen einen Stuhl und lachten.', 'Der Papagei spricht Deutsch,a Englisch und ein wenig Türkisch. Er schweigt,n sobald Fremde kommen. Warum macht er das?',
    'Wenn ihr leise seid,n könnt ihr den Biber hören. Er nagt an einem Baum,a zieht ihn ins Wasser und baut seine Burg.',
  ];
  /* kleine Texte mit wörtlicher Rede: alle Zeichen */
  D.redetexte = [
    'Als es klingelte,n öffnete Mia die Tür. „Wer ist da?“, fragte sie. Niemand antwortete.', 'Papa suchte seine Brille. „Hast du im Bad nachgesehen?“, fragte Lena. Sie lag nicht im Bad,g sondern im Kühlschrank.', 'Der Detektiv kniete sich hin. Er sagte: „Die Spuren sind frisch,g aber undeutlich.“ Langsam folgte er ihnen zum Bach.',
    'Nachdem der Zug gehalten hatte,n stiegen alle aus. „Wo ist mein Koffer?“, fragte Tom. Der Schaffner half ihm beim Suchen.', 'Oma packte Brot,a Käse und Äpfel ein. „Wohin gehst du?“, fragte Elif. Oma lächelte nur.', 'Wir saßen am Feuer. Opa erzählte: „Als ich jung war,n gab es hier Wölfe.“ Da rückte Mia näher an ihn heran.',
    '„Ich habe Angst“, flüsterte Ben. Clara nahm seine Hand. Sie schlichen durch den Flur,a öffneten die Tür und blieben stehen.', 'Der König fragte: „Wer hat meine Krone gesehen?“ Die Diener schwiegen,n weil sie sich fürchteten.', 'Weil der Bus nicht kam,n rief Jonas seine Mutter an. „Ich hole dich ab“, sagte sie. Jonas war erleichtert.',
    'Die Lehrerin zeigte uns Steine,a Muscheln und Knochen. Sie fragte: „Was davon ist am ältesten?“ Niemand wusste es.', '„Das Eis ist zu dünn“, erklärte der Fischer. Wir blieben am Ufer,n obwohl wir Schlittschuhe dabeihatten.', 'Emma fand eine Flasche im Sand. Darin steckte ein Zettel. „Kannst du das lesen?“, fragte ihr Bruder.',
    'Der Ritter war stark,a klug und mutig. Der Drache fragte: „Warum kämpfst du gegen mich?“ Darüber hatte der Ritter nie nachgedacht.', 'Sobald der Film zu Ende war,n ging das Licht an. „Wie spannend das war!“, rief Paul. Alle nickten.', 'Murat baute eine Rakete aus Pappe,a Draht und Klebeband. „Fliegt sie auch?“, fragte Nele. Sie flog nur bis zum Gartenzaun.',
    'Es war nicht Montag,g sondern Dienstag. „Warum hat mich keiner geweckt?“, fragte Tim. Er zog sich an,a putzte die Zähne und rannte los.', 'Die Forscherin blieb stehen. Sie flüsterte: „Hinter dem Felsen schläft ein Bär.“ Wir gingen leise zurück,n bevor er aufwachte.', 'Der Papagei sagt jeden Morgen: „Ich habe Hunger.“ Er bekommt Nüsse,a Obst und Körner.',
    'Nina lief zum Strand,n als die Sonne unterging. „Siehst du den Delfin?“, fragte sie. Ihr Vater schüttelte den Kopf.', 'Der Arzt hörte mein Herz ab,a schaute in meinen Hals und nickte. Er sagte: „Morgen darfst du wieder zur Schule gehen.“', 'Wenn Herr Novak Trompete spielt,n heult sein Hund. „Er singt mit“, behauptet Herr Novak. Seine Nachbarn halten sich die Ohren zu.',
    'Ida fragte: „Wer hat das letzte Stück gegessen?“ Finn wurde rot,a schluckte und sah aus dem Fenster.', 'Der Koffer war alt,g aber stabil. „Was ist darin?“, wollte Theo wissen. Wir fanden nur Zeitungen.', 'Die Trainerin sagte vor dem Spiel: „Ihr seid gut vorbereitet.“ Alle jubelten,a klatschten und liefen auf den Platz.',
    '„Ich komme nicht mit“, sagte Luis. Er blieb zu Hause,n weil er lesen wollte. Hat er etwas verpasst?', 'Wir hörten ein Knurren. „War das dein Magen?“, fragte Rosa. Ich kicherte,n weil es der Nachbarshund war.', 'Die Hexe rührte im Kessel. Sie murmelte: „Es fehlen noch Disteln,a Nesseln und Krötenschleim.“ Was braute sie da?',
    'Der Kapitän rief: „Geht sofort unter Deck!“ Die Wellen waren riesig,g doch das Schiff hielt stand.', 'Als Samira ankam,n war der Laden geschlossen. Auf dem Schild stand: „Wir machen Urlaub.“ Wie ärgerlich das war!', '„Magst du Schach?“, fragte mein Onkel. Ich nickte,n obwohl ich die Regeln nicht kannte. Er baute das Brett auf.',
    'Greta züchtet Schnecken,a Käfer und Regenwürmer. „Sind die gefährlich?“, fragt ihre Cousine. Greta lacht laut.', 'Im Radio sagte jemand: „In der Nacht wird es stürmisch.“ Wir holten die Stühle,a die Blumen und den Grill ins Haus.', 'Der Zwerg seufzte. „Ich finde den Eingang nicht“, sagte er. Die Karte half ihm nicht,n weil sie verkehrt herum lag.',
    'Der Bürgermeister hielt eine Rede. Er sagte: „Unser Dorf ist klein,g aber einzigartig.“ Die Leute klatschten,n bis er sich setzte.', '„Wo ist Norden?“, fragte Lotte. Der Kompass lag zu Hause,n weil niemand an ihn gedacht hatte. Wer konnte jetzt helfen?', 'Anton schaute durch das Fernrohr. Er rief: „Wie hell der Saturn leuchtet!“ Wir drängelten,a schubsten und lachten.',
  ];
})();
