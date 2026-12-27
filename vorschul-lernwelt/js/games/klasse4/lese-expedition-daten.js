/* ==========================================================================
   Lese-Expedition – Inhalte (Deutsch Klasse 4): eigene Texte, Themen und Verbindungsfragen. Reine Daten, von Hand geschrieben.
   Lädt nach lese-texte.js und vor lese-tasks.js; geprüft von tests/lint-expedition.js.

   K.ld.EXP      Texte nur für die Expedition, Format wie in lese-texte.js (Kopf dort). Das Lese-Labor zeigt sie nicht: Sie sollen ungelesen bleiben.
   K.ld.THEMEN   { id, titel, icon, satz, texte: [Text-Kennungen] }  Ein Text darf zu mehreren Themen gehören.
   K.ld.LINKS    Verbindungsfragen: { id, a, b (Texte), f (Frage), ba, bb (Belegstücke in a und in b, je genau EINE Einheit), o (Antworten) }
                   '+richtig|schlüssel aus a & schlüssel aus b'   beide Texte müssen die Antwort tragen
                   '-falsch|!wort,wort'                           steht in keinem der beiden Texte
                   '-falsch|a: schlüssel' / '-falsch|b: schlüssel' gilt nur für den einen Text (die Schlüssel kommen im anderen nicht vor)
   K.ld.PLAENE   Wenn-dann-Pläne: { id, icon, wenn, dann, kurz }
   ========================================================================== */
(function () {
  'use strict';
  const K = (window.LT.k4 = window.LT.k4 || {});
  const LD = K.ld;
  const EXP = [];
  const T = (id, sorte, ts, titel, abs, extra, q) => EXP.push(Object.assign({ id, sorte, ts, titel, abs, q: q || [] }, extra || {}));
  const Q = (s, l, f, b, o, x) => Object.assign({ s, l, f, b, o }, x || {});

  /* ======================= SACHTEXTE ======================= */

  T('sach-lachs', 'sach', 7, 'Die Reise der Lachse', [
    ['Ein Lachs beginnt sein Leben in einem kühlen, klaren Bach.',
      'Dort schlüpft er zwischen Kieselsteinen aus dem Ei.',
      'Ein oder mehrere Jahre bleibt der junge Fisch im Süßwasser.',
      'Dann schwimmt er flussabwärts, bis er das Meer erreicht.'],
    ['Im Meer findet der Lachs reichlich Nahrung und wächst schnell.',
      'Nach einigen Jahren kehrt er in den Fluss zurück, in dem er geboren wurde.',
      'Den Weg findet er vor allem mit seiner Nase, denn jedes Gewässer riecht ein wenig anders.',
      'Gegen die Strömung kämpft er sich flussaufwärts und überspringt dabei sogar kleine Wasserfälle.',
      'Auf dieser Wanderung frisst er fast nichts mehr und lebt von seinen Vorräten im Körper.'],
    ['Am Ziel schlägt das Weibchen mit dem Schwanz eine Grube in den Kies und legt seine Eier hinein.',
      'Viele Flüsse sind heute durch Wehre versperrt, an denen die Fische nicht vorbeikommen.',
      'Deshalb baut man Fischtreppen: Das sind viele kleine Becken, die wie Stufen um das Wehr herumführen.']
  ], { fakt: 'F16' }, [
    Q('info', 5, 'Womit findet der Lachs den Weg in seinen Fluss zurück?', ['vor allem mit seiner Nase'],
      ['+Vor allem mit seiner Nase|nase', '-Mit Hilfe der Sterne|!sterne', '-Er folgt anderen Fischarten|!fischarten,folgt', '-Mit seinen scharfen Augen|!augen,scharf']),
    Q('schluss', 6, 'Warum muss der Lachs im Meer viel fressen, bevor er zurückkehrt?', ['frisst er fast nichts mehr und lebt von seinen Vorräten'],
      ['+Unterwegs lebt er nur von seinen Vorräten.|vorräten', '-Im Meer ist das Wasser kälter.|!kälter', '-Er muss dort Futter für die Jungen sammeln.|!sammeln', '-Sonst verjagen ihn die größeren Lachse.|!verjagen']),
    Q('wort', 5, 'Was sind „Fischtreppen“?', ['Deshalb baut man Fischtreppen'],
      ['+Kleine Becken, die wie Stufen angelegt sind|becken stufen', '-Leitern, mit denen Angler ans Wasser steigen|!leitern', '-Steine, unter denen sich Lachse verstecken|!verstecken', '-Netze, mit denen man Lachse fängt|!netze'], { w: 'Fischtreppen' }),
    Q('folge', 6, 'Bringe das Leben eines Lachses in die richtige Reihenfolge.',
      ['schlüpft er zwischen Kieselsteinen', 'schwimmt er flussabwärts', 'kehrt er in den Fluss zurück', 'schlägt das Weibchen mit dem Schwanz eine Grube'],
      ['Er schlüpft im Bach aus dem Ei.', 'Er schwimmt ins Meer.', 'Er kehrt in seinen Fluss zurück.', 'Das Weibchen legt Eier in den Kies.'], { order: true }),
    Q('haupt', 7, 'Worum geht es im ganzen Text?', [],
      ['+Lachse wandern ins Meer und wieder zurück.|meer fluss lachs', '-Ein Wehr versperrt den Fischen den Weg.|~wehr', '-Lachse sind beliebte Speisefische.|!speisefisch,beliebt', '-Lachse können mit der Nase besonders gut riechen.|~riecht nase']),
    Q('beleg', 6, 'Tippe den Satz, der erklärt, warum Lachse manchmal nicht weiterkommen.', ['durch Wehre versperrt'], 'wehre versperrt')
  ]);

  T('sach-igel', 'sach', 6, 'Der Igel macht Winterpause', [
    ['Der Igel trägt auf dem Rücken mehrere tausend Stacheln.',
      'Bei Gefahr rollt er sich zu einer Kugel zusammen, sodass kein Feind an seinen weichen Bauch kommt.',
      'Tagsüber schläft er in einem Versteck, und erst in der Dämmerung geht er auf die Jagd nach Käfern, Raupen und Würmern.'],
    ['Im Winter gibt es kaum noch Insekten.',
      'Deshalb frisst sich der Igel im Herbst ein Fettpolster an und baut ein Nest aus Laub.',
      'Etwa ab November hält er darin Winterschlaf.',
      'Sein Körper spart dann Kraft: Er wird fast so kalt wie die Umgebung, und das Herz schlägt nur noch wenige Male in der Minute.',
      'Im Frühling wacht der Igel auf und hat deutlich abgenommen.'],
    ['Wer dem Igel helfen will, lässt im Garten einen Laubhaufen liegen.',
      'Milch darf man ihm nicht geben, denn davon bekommt er Durchfall.']
  ], { fakt: 'F17' }, [
    Q('info', 4, 'Woraus baut der Igel sein Nest für den Winter?', ['baut ein Nest aus Laub'],
      ['+Aus Laub|laub', '-Aus Federn|!federn', '-Aus Schlamm|!schlamm', '-Aus Steinen|!steinen']),
    Q('info', 5, 'Warum darf man einem Igel keine Milch geben?', ['Milch darf man ihm nicht geben'],
      ['+Er bekommt davon Durchfall.|durchfall', '-Er wird davon zu dick.|!dick', '-Er schläft davon ein.|!schläft davon', '-Sie lockt fremde Tiere an.|!lockt']),
    Q('schluss', 6, 'Warum ist der Igel im Frühling dünner als im Herbst?', ['frisst sich der Igel im Herbst ein Fettpolster an', 'hat deutlich abgenommen'],
      ['+Er hat im Schlaf von seinem Fett gelebt.|fettpolster abgenommen', '-Er hat im Winter viele Stacheln verloren.|!verloren', '-Er ist im Winter weit gewandert.|!gewandert', '-Er musste sein Futter mit anderen teilen.|!teilen']),
    Q('wort', 5, 'Was bedeutet „Dämmerung“?', ['erst in der Dämmerung geht er auf die Jagd'],
      ['+die Zeit, in der es dunkel wird|erst', '-ein dichter Wald mit vielen Büschen|!wald', '-ein warmer Regen im Sommer|!regen', '-eine Pause nach dem Fressen|!pause nach'], { w: 'Dämmerung' }),
    Q('folge', 5, 'Was macht der Igel nacheinander?',
      ['ein Fettpolster an und baut', 'hält er darin Winterschlaf', 'Im Frühling wacht der Igel auf'],
      ['Er frisst viel und baut ein Nest.', 'Er hält Winterschlaf.', 'Er wacht im Frühling auf.'], { order: true })
  ]);

  T('sach-storch', 'sach', 7, 'Mit dem Storch nach Afrika', [
    ['Wenn der Sommer zu Ende geht, sammeln sich die Weißstörche auf den Wiesen.',
      'Bald darauf brechen sie auf, denn im Winter finden sie bei uns zu wenig Nahrung.',
      'Viele von ihnen fliegen mehrere tausend Kilometer weit bis nach Afrika.'],
    ['Störche sind schwere Vögel, und dauerndes Flattern würde sie viel Kraft kosten.',
      'Darum segeln sie: Die Sonne erwärmt den Boden, warme Luft steigt auf, und die Störche lassen sich von ihr nach oben tragen.',
      'Über dem offenen Meer gibt es solche Aufwinde kaum.',
      'Deshalb fliegen die Störche nicht quer über das Mittelmeer, sondern wählen einen Umweg an einer Meerenge, wo das Wasser schmal ist.'],
    ['Im Frühjahr kehren sie zurück, oft sogar in dasselbe Nest auf demselben Dach.',
      'Das Männchen und das Weibchen begrüßen einander, indem sie laut mit den Schnäbeln klappern.',
      'Singen können Störche nämlich nicht.',
      'Gemeinsam bessern sie das Nest aus, das von Jahr zu Jahr größer und schwerer wird.']
  ], { fakt: 'F18' }, [
    Q('info', 5, 'Wie begrüßen sich Männchen und Weibchen?', ['laut mit den Schnäbeln klappern'],
      ['+Sie klappern mit den Schnäbeln.|schnäbeln klappern', '-Sie singen ein kurzes Lied.|!lied', '-Sie tanzen auf der Wiese im Kreis.|!tanzen,kreis', '-Sie schenken sich einen Fisch.|!fisch,schenken']),
    Q('schluss', 7, 'Warum fliegen Störche einen Umweg?', ['Über dem offenen Meer gibt es solche Aufwinde kaum', 'sondern wählen einen Umweg'],
      ['+Über dem Meer fehlt die warme Luft, die sie trägt.|meer aufwinde umweg', '-Über dem Meer gibt es zu viele Schiffe.|!schiffe', '-Unterwegs wollen sie an der Küste andere Störche abholen.|!abholen', '-Sie können das Salzwasser nicht riechen.|!salzwasser']),
    Q('wort', 6, 'Was bedeutet „Aufwinde“ in diesem Text?', ['warme Luft steigt auf', 'solche Aufwinde kaum'],
      ['+warme Luft, die nach oben steigt|warme luft steigt', '-kalter Wind, der von vorn bläst|!kalter', '-Stürme, die Bäume umwerfen|!stürme', '-Wolken, die Regen bringen|!wolken'], { w: 'Aufwinde' }),
    Q('info', 5, 'Warum verlassen die Störche uns vor dem Winter?', ['im Winter finden sie bei uns zu wenig Nahrung'],
      ['+Sie finden zu wenig Nahrung.|wenig nahrung', '-Ihre Nester werden undicht.|!undicht', '-Sie wollen in Afrika brüten.|!brüten', '-Der Wind ist bei uns zu stark.|!stark']),
    Q('haupt', 7, 'Welcher Satz fasst den Text am besten zusammen?', [],
      ['+Störche ziehen jedes Jahr nach Afrika und kommen wieder.|störche afrika kehren', '-Störche können nicht singen.|~singen', '-Störche leben das ganze Jahr über bei uns auf den Dächern.|!ganze jahr', '-Störche bauen schwere Nester.|~nest']),
    Q('beleg', 6, 'Tippe den Satz, der verrät, dass Störche ihr altes Nest wiederfinden.', ['oft sogar in dasselbe Nest'], 'dasselbe nest')
  ]);

  T('sach-fledermaus', 'sach', 7, 'Mit den Ohren sehen', [
    ['Fledermäuse sind keine Vögel, sondern Säugetiere.',
      'Ihre Jungen kommen lebend zur Welt und trinken Milch.',
      'Statt Federn haben sie eine dünne Flughaut, die sich zwischen den langen Fingern spannt.',
      'Damit sind sie die einzigen Säugetiere, die wirklich fliegen können.'],
    ['Die meisten Fledermäuse jagen nachts nach Insekten.',
      'Dabei stoßen sie sehr hohe Rufe aus, die Menschen fast nie hören können.',
      'Trifft ein Ruf auf einen Falter, kommt er als Echo zurück.',
      'Aus diesem Echo erkennt die Fledermaus, wo die Beute ist und wie schnell sie sich bewegt.',
      'So findet sie sich auch bei völliger Dunkelheit zurecht.'],
    ['Im Winter fliegen kaum Insekten.',
      'Dann hängen viele Fledermäuse mit dem Kopf nach unten in Höhlen oder alten Kellern und halten Winterschlaf.',
      'Man darf sie dort nicht stören, denn jedes Aufwachen kostet sie viel von ihrem Fettvorrat.']
  ], { fakt: 'F19' }, [
    Q('info', 5, 'Was haben Fledermäuse statt Federn?', ['Statt Federn haben sie eine dünne Flughaut'],
      ['+Eine dünne Flughaut|flughaut', '-Harte Schuppen|!schuppen', '-Viele kurze Borsten|!borsten', '-Einen glatten Panzer|!panzer']),
    Q('schluss', 7, 'Was passiert, wenn man eine Fledermaus im Winter oft weckt?', ['jedes Aufwachen kostet sie viel von ihrem Fettvorrat'],
      ['+Ihr Fett reicht vielleicht nicht aus.|aufwachen kostet fettvorrat', '-Sie fliegt sofort in ein wärmeres Land.|!wärmeres', '-Sie verliert ihr dichtes Fell.|!fell', '-Sie kann danach nicht mehr hören.|!danach']),
    Q('folge', 7, 'Wie findet die Fledermaus ihre Beute? Ordne die Schritte.',
      ['stoßen sie sehr hohe Rufe aus', 'Trifft ein Ruf auf einen Falter', 'erkennt die Fledermaus, wo die Beute ist'],
      ['Sie stößt einen hohen Ruf aus.', 'Der Ruf prallt an einem Falter ab.', 'Sie erkennt, wo der Falter ist.'], { order: true }),
    Q('wort', 6, 'Was ist hier mit „Echo“ gemeint?', ['kommt er als Echo zurück'],
      ['+der Ruf, der zurückkommt|zurück', '-das Licht, das blendet|!blendet', '-der Duft der Beute|!duft', '-ein Schrei der Falter|!schrei'], { w: 'Echo' }),
    Q('info', 6, 'Woran sieht man, dass Fledermäuse Säugetiere sind?', ['kommen lebend zur Welt und trinken Milch'],
      ['+Die Jungen trinken Milch.|milch', '-Sie legen Eier in Höhlen.|!eier', '-Sie haben vier gleich lange Beine.|!beine', '-Sie schlafen am Tag.|!am tag']),
    Q('haupt', 7, 'Worum geht es vor allem?', [],
      ['+Wie Fledermäuse leben und jagen|fledermause insekten', '-Wie man Fledermäuse zähmt|!zähmt', '-Wie Vögel ihre Nester bauen|!nester', '-Wie lang die Finger der Fledermaus sind|~fingern'])
  ]);

  T('sach-watt', 'sach', 7, 'Wenn das Meer verschwindet', [
    ['An der Nordsee kann man etwas Erstaunliches erleben: Zweimal am Tag zieht sich das Wasser zurück und gibt den Meeresboden frei.',
      'Diese Zeit nennt man Ebbe.',
      'Etwa sechs Stunden später beginnt die Flut, und das Wasser steigt wieder.',
      'Verantwortlich dafür ist vor allem der Mond, der mit seiner Anziehungskraft am Wasser der Erde zieht.'],
    ['Der freigelegte Boden heißt Watt.',
      'Er sieht leer aus, steckt aber voller Leben.',
      'Muscheln, kleine Krebse und Schnecken wohnen dort, und der Wattwurm hinterlässt überall geringelte Häufchen aus Sand.',
      'Für viele Zugvögel ist das Watt ein wichtiger Rastplatz, an dem sie sich satt fressen.',
      'Seit 2009 gehört das Wattenmeer zum Weltnaturerbe.'],
    ['Barfuß durch das Watt zu wandern, macht großen Spaß.',
      'Allein sollte man das aber nie tun.',
      'Wenn die Flut kommt, füllen sich zuerst die tiefen Rinnen, sodass der Rückweg abgeschnitten sein kann.',
      'Wattführer kennen sichere Wege und die genauen Zeiten.']
  ], { fakt: 'F20' }, [
    Q('info', 5, 'Wer oder was ist vor allem für Ebbe und Flut verantwortlich?', ['Verantwortlich dafür ist vor allem der Mond'],
      ['+Der Mond|mond', '-Der Wind|!wind', '-Die Wolken|!wolken', '-Die großen Schiffe|!schiffe']),
    Q('schluss', 7, 'Warum soll man nie allein durch das Watt wandern?', ['sodass der Rückweg abgeschnitten sein kann'],
      ['+Das Wasser kann den Heimweg versperren.|rückweg abgeschnitten', '-Man könnte Muscheln zertreten.|!zertreten', '-Der Wattwurm kann einen schmerzhaft beißen.|!beißen', '-Im Watt ist es immer dunkel.|!dunkel']),
    Q('wort', 6, 'Was bedeutet „freigelegte“ im zweiten Absatz?', ['gibt den Meeresboden frei', 'Der freigelegte Boden heißt Watt'],
      ['+nicht mehr vom Wasser bedeckt|frei meeresboden', '-mit Steinen und Platten belegt|!platten', '-für Besucher verboten|!verboten', '-von Menschen umgegraben|!umgegraben'], { w: 'freigelegte' }),
    Q('info', 5, 'Was hinterlässt der Wattwurm?', ['geringelte Häufchen aus Sand'],
      ['+Kleine Häufchen aus Sand|häufchen sand', '-Lange Spuren aus Schleim|!schleim', '-Runde Löcher in Muscheln|!löcher', '-Weiße Eier im Boden|!eier']),
    Q('haupt', 7, 'Welche Aussage passt zum ganzen Text?', [],
      ['+Das Watt taucht bei Ebbe auf und ist voller Leben.|watt ebbe leben', '-Das Watt ist ein wichtiger Rastplatz für Zugvögel.|~zugvögel rastplatz', '-Am Meer sollte man immer Schuhe tragen.|!schuhe', '-Muscheln kann man sammeln.|!sammeln']),
    Q('beleg', 6, 'Tippe den Satz, der zeigt, dass das Watt in der ganzen Welt als wertvoll gilt.', ['Seit 2009 gehört das Wattenmeer'], '2009 weltnaturerbe')
  ]);

  T('sach-vulkan', 'sach', 7, 'Feuer aus der Tiefe', [
    ['Tief unter unseren Füßen ist die Erde so heiß, dass Gestein schmelzen kann.',
      'Dieses flüssige Gestein heißt Magma.',
      'An manchen Stellen steigt es durch Risse nach oben und sammelt sich in einer Kammer unter einem Vulkan.',
      'Wird der Druck dort zu groß, bricht der Vulkan aus.'],
    ['Sobald das Magma an die Oberfläche kommt, nennt man es Lava.',
      'Sie ist rund 1000 °C heiß und fließt als glühender Strom den Hang hinunter.',
      'Oft schleudert der Vulkan auch Asche und Steine hoch in die Luft.',
      'Im Jahr 79 verschüttete der Vesuv in Italien so die Stadt Pompeji.',
      'Unter der Asche blieben Häuser, Bilder und sogar Brote erhalten.'],
    ['Trotz der Gefahr leben viele Menschen in der Nähe von Vulkanen.',
      'Aus der Asche entsteht nämlich mit der Zeit sehr fruchtbarer Boden.',
      'Auch in Deutschland gibt es Vulkane: Der letzte große Ausbruch in der Eifel liegt aber schon etwa 13 000 Jahre zurück.']
  ], { fakt: 'F21' }, [
    Q('info', 5, 'Wie heißt das flüssige Gestein, solange es unter der Erde ist?', ['Dieses flüssige Gestein heißt Magma'],
      ['+Magma|magma', '-Marmor|!marmor', '-Basalt|!basalt', '-Granit|!granit']),
    Q('schluss', 7, 'Warum wissen wir heute so viel über das Leben in Pompeji?', ['blieben Häuser, Bilder und sogar Brote erhalten'],
      ['+Die Asche hat vieles bewahrt.|asche erhalten', '-Die Menschen haben die Stadt gleich wieder aufgebaut.|!aufgebaut', '-Der Vulkan hat die Stadt verfehlt.|!verfehlt', '-Ein Maler hat den Ausbruch gemalt.|!maler']),
    Q('schluss', 6, 'Warum bleiben Menschen in der Nähe von Vulkanen?', ['sehr fruchtbarer Boden'],
      ['+Pflanzen wachsen dort gut.|fruchtbarer boden', '-Dort scheint häufiger die Sonne.|!sonne', '-Die Lava heizt ihre Häuser.|!heizt', '-Sie dürfen nicht wegziehen.|!wegziehen']),
    Q('folge', 7, 'Wie kommt es zu einem Ausbruch? Ordne.',
      ['steigt es durch Risse nach oben', 'Wird der Druck dort zu groß', 'fließt als glühender Strom'],
      ['Magma steigt durch Risse nach oben.', 'Der Druck in der Kammer wird zu groß.', 'Lava fließt den Hang hinunter.'], { order: true }),
    Q('wort', 6, 'Was bedeutet „verschüttete“ im Text?', ['verschüttete der Vesuv in Italien', 'Unter der Asche blieben'],
      ['+unter Asche und Steinen begraben|unter asche', '-mit sehr viel Wasser überschwemmt|!überschwemmt', '-in zwei Teile gespalten|!gespalten', '-hell beleuchtet|!beleuchtet'], { w: 'verschüttete' }),
    Q('beleg', 6, 'Tippe den Satz, der den Unterschied zwischen Magma und Lava erklärt.', ['Sobald das Magma an die Oberfläche kommt'], 'magma lava')
  ]);

  T('sach-kreislauf', 'sach', 6, 'Wasser auf Weltreise', [
    ['Das Wasser auf der Erde ist ständig unterwegs.',
      'Die Sonne erwärmt Meere, Seen und Pfützen, und ein Teil des Wassers verdunstet.',
      'Es wird zu unsichtbarem Wasserdampf, der mit der warmen Luft nach oben steigt.'],
    ['Weit oben ist es kalt.',
      'Dort kühlt der Dampf ab und wird wieder zu winzigen Tröpfchen.',
      'Viele Tröpfchen zusammen bilden eine Wolke.',
      'Werden sie größer und schwerer, fallen sie als Regen zur Erde.',
      'Ist es sehr kalt, schneit es.'],
    ['Ein Teil des Regens fließt über Bäche und Flüsse zurück ins Meer.',
      'Ein anderer Teil versickert im Boden und füllt das Grundwasser auf, aus dem wir einen großen Teil unseres Trinkwassers gewinnen.',
      'Dann beginnt die Reise von vorn.',
      'Weil sich alles ständig wiederholt, spricht man vom Kreislauf des Wassers.']
  ], { fakt: 'F22' }, [
    Q('info', 4, 'Was bildet zusammen eine Wolke?', ['Viele Tröpfchen zusammen bilden eine Wolke'],
      ['+Viele winzige Tröpfchen|tröpfchen', '-Feiner weißer Staub|!staub', '-Rauch aus Schornsteinen|!rauch', '-Warme, trockene Luft|!trocken']),
    Q('schluss', 6, 'Warum wird eine Pfütze an einem sonnigen Tag immer kleiner?', ['ein Teil des Wassers verdunstet'],
      ['+Ihr Wasser wird zu Dampf und steigt auf.|verdunstet', '-Ihr Wasser friert am Rand fest.|!friert', '-Die Vögel trinken sie leer.|!vögel', '-Die Sonne drückt sie in den Boden.|!drückt']),
    Q('wort', 5, 'Was bedeutet „versickert“ im letzten Absatz?', ['versickert im Boden und füllt das Grundwasser auf'],
      ['+langsam in die Erde einziehen|boden', '-schnell über die Straße fließen|!straße', '-zu festem Eis werden|!eis', '-in der Luft verschwinden|!verschwinden'], { w: 'versickert' }),
    Q('folge', 6, 'Ordne die Reise eines Wassertropfens.',
      ['ein Teil des Wassers verdunstet', 'kühlt der Dampf ab', 'fallen sie als Regen zur Erde', 'fließt über Bäche und Flüsse'],
      ['Das Wasser verdunstet.', 'Der Dampf kühlt ab und wird zu Tröpfchen.', 'Es regnet.', 'Das Wasser fließt zurück ins Meer.'], { order: true }),
    Q('haupt', 6, 'Was erklärt der Text?', [],
      ['+Wie Wasser im Kreis wandert|wasser', '-Wie aus Regen Schnee wird|~schneit kalt', '-Wie man Trinkwasser sparen kann|!sparen', '-Warum das Meer salzig ist|!salzig'])
  ]);

  T('sach-gewitter', 'sach', 6, 'Blitz und Donner', [
    ['An heißen, feuchten Sommertagen türmen sich manchmal dunkle Wolken auf.',
      'In ihnen reiben sich Eisteilchen und Wassertropfen aneinander, und dadurch lädt sich die Wolke elektrisch auf.',
      'Wird die Spannung zu groß, zuckt ein Blitz.'],
    ['Der Blitz erhitzt die Luft in seiner Nähe so stark, dass sie sich schlagartig ausdehnt.',
      'Das hören wir als Donner.',
      'Beide entstehen im selben Augenblick, doch das Licht ist viel schneller als der Schall.',
      'Zählt man nach dem Blitz die Sekunden bis zum Donner und teilt sie durch drei, weiß man ungefähr, wie viele Kilometer das Gewitter entfernt ist.'],
    ['In einem Haus oder in einem geschlossenen Auto ist man gut geschützt.',
      'Im Freien darf man sich niemals unter einen einzelnen Baum stellen, denn der Blitz schlägt oft in hohe Dinge ein.',
      'Auch aus dem Wasser muss man sofort heraus.']
  ], { fakt: 'F23' }, [
    Q('info', 5, 'Wo ist man bei Gewitter gut geschützt?', ['In einem Haus oder in einem geschlossenen Auto'],
      ['+In einem geschlossenen Auto|geschlossenen auto', '-Unter einem Zelt auf der Wiese|!zelt', '-In einem offenen Boot|!boot', '-Auf einem Hügel|!hügel']),
    Q('schluss', 7, 'Du zählst nach dem Blitz bis neun, dann donnert es. Wie weit ist das Gewitter ungefähr weg?', ['teilt sie durch drei'],
      ['+Drei Kilometer|drei kilometer', '-Einen Kilometer|!einen kilometer', '-Neun Kilometer|!neun', '-Zwölf Kilometer|!zwölf']),
    Q('info', 6, 'Wodurch lädt sich die Wolke elektrisch auf?', ['reiben sich Eisteilchen und Wassertropfen aneinander'],
      ['+Eisteilchen und Tropfen reiben sich aneinander.|reiben eisteilchen', '-Die Sonne scheint durch die Wolke hindurch.|!sonne', '-Zwei Wolken stoßen hart zusammen.|!stoßen', '-Der Donner schüttelt die Wolke.|!schüttelt']),
    Q('wort', 6, 'Was bedeutet „schlagartig“?', ['dass sie sich schlagartig ausdehnt'],
      ['+ganz plötzlich|stark', '-sehr langsam|!langsam', '-nur ein wenig|!wenig', '-ohne ein Geräusch|!geräusch'], { w: 'schlagartig' }),
    Q('schluss', 6, 'Warum sehen wir den Blitz, bevor wir den Donner hören?', ['das Licht ist viel schneller als der Schall'],
      ['+Licht kommt schneller bei uns an als Schall.|licht schneller schall', '-Der Donner entsteht erst viele Sekunden später.|!später', '-Unsere Ohren sind bei Regen verstopft.|!ohren', '-Der Blitz ist näher als der Donner.|!näher']),
    Q('beleg', 5, 'Tippe den Satz, der vor einem gefährlichen Platz unter einem Baum warnt.', ['niemals unter einen einzelnen Baum'], 'niemals baum')
  ]);

  T('sach-braille', 'sach', 7, 'Sechs Punkte für alle Wörter', [
    ['Louis Braille wurde 1809 in einem Dorf in Frankreich geboren.',
      'Als kleiner Junge verletzte er sich in der Werkstatt seines Vaters mit einem spitzen Werkzeug am Auge.',
      'Die Wunde entzündete sich, und bald war er auf beiden Augen blind.'],
    ['Mit zehn Jahren kam Louis in eine Schule für blinde Kinder in Paris.',
      'Dort gab es zwar Bücher mit erhabenen Buchstaben, doch sie waren schwer, und das Ertasten dauerte sehr lange.',
      'Eines Tages lernte er eine Geheimschrift aus Punkten kennen, die ein Offizier erfunden hatte.',
      'Louis fand sie viel zu kompliziert und tüftelte jahrelang an einer einfacheren Lösung.',
      'Noch als Jugendlicher hatte er es geschafft.'],
    ['Seine Schrift kommt mit höchstens sechs Punkten je Zeichen aus, die man mit einer Fingerspitze fühlen kann.',
      'Blinde Menschen lesen sie heute in vielen Ländern der Welt.',
      'Man findet sie auch in Aufzügen und auf den Schachteln von Medikamenten.']
  ], { fakt: 'F24' }, [
    Q('info', 5, 'Wer hatte die Geheimschrift aus Punkten erfunden?', ['die ein Offizier erfunden hatte'],
      ['+Ein Offizier|offizier', '-Sein Lehrer|!lehrer', '-Ein Arzt|!arzt', '-Sein großer Bruder|!bruder']),
    Q('schluss', 7, 'Warum steht die Punktschrift auf Medikamentenschachteln?', ['Blinde Menschen lesen sie heute', 'auf den Schachteln von Medikamenten'],
      ['+Damit auch Blinde wissen, was darin ist|blinde lesen medikamenten', '-Damit Kinder die Schachtel nicht öffnen|!öffnen', '-Damit die Schachtel nicht wegrutscht|!wegrutscht', '-Damit sie schöner aussieht|!schöner']),
    Q('wort', 6, 'Was bedeutet „erhabenen“ in dem Satz über die Bücher?', ['Bücher mit erhabenen Buchstaben'],
      ['+höher als das Papier, sodass man sie fühlt|ertasten', '-besonders bunt gedruckt|!bunt', '-aus einer fremden Sprache|!sprache', '-so klein, dass man eine starke Lupe braucht|!lupe'], { w: 'erhabenen' }),
    Q('folge', 6, 'Bringe das Leben von Louis Braille in die richtige Reihenfolge.',
      ['verletzte er sich in der Werkstatt', 'kam Louis in eine Schule für blinde Kinder', 'lernte er eine Geheimschrift aus Punkten kennen', 'hatte er es geschafft'],
      ['Er verletzt sich am Auge.', 'Er kommt in die Schule nach Paris.', 'Er lernt eine Geheimschrift kennen.', 'Seine eigene Schrift ist fertig.'], { order: true }),
    Q('info', 5, 'Was störte Louis an der Geheimschrift?', ['fand sie viel zu kompliziert'],
      ['+Sie war zu kompliziert.|kompliziert', '-Sie war zu teuer.|!teuer', '-Sie war streng verboten.|!verboten', '-Sie hatte zu große Bilder.|!bilder']),
    Q('haupt', 7, 'Worum geht es im Text?', [],
      ['+Ein blinder Junge erfindet eine Schrift zum Tasten.|blind schrift', '-Ein Offizier schreibt geheime Briefe.|!briefe', '-In Paris gibt es eine besondere Schule für blinde Kinder.|~paris', '-In Aufzügen stehen Punkte neben den Knöpfen.|~aufzügen'])
  ]);

  T('sach-buchdruck', 'sach', 8, 'Bücher für viele', [
    ['Im Mittelalter war ein Buch in Europa etwas sehr Kostbares.',
      'Meist schrieben Mönche es im Kloster mit der Feder ab, Seite für Seite.',
      'Für ein dickes Werk brauchten sie viele Monate, und nur reiche Leute konnten es bezahlen.'],
    ['Um das Jahr 1450 hatte Johannes Gutenberg in Mainz eine folgenreiche Idee.',
      'Er goss einzelne Buchstaben aus Metall, die sich zu Wörtern und Zeilen zusammensetzen ließen.',
      'Die fertige Seite bestrich er mit Farbe und druckte sie mit einer Presse auf Papier.',
      'Danach nahm er die Buchstaben auseinander und verwendete sie für die nächste Seite.',
      'So entstanden etwa 180 Exemplare seiner berühmten Bibel, und alle sahen beinahe gleich aus.'],
    ['Auch in Ostasien druckte man schon lange vor ihm, dort allerdings vor allem mit Holztafeln.',
      'Gutenbergs Erfindung verbreitete sich rasch in ganz Europa.',
      'Bücher wurden billiger, und immer mehr Menschen lernten lesen.',
      'Neuigkeiten konnten sich nun viel schneller herumsprechen als zuvor.']
  ], { fakt: 'F25' }, [
    Q('info', 6, 'Woraus waren Gutenbergs Buchstaben?', ['goss einzelne Buchstaben aus Metall'],
      ['+Aus Metall|metall', '-Aus Ton|!ton', '-Aus dickem Leder|!leder', '-Aus Glas|!glas']),
    Q('schluss', 8, 'Warum wurden Bücher durch Gutenbergs Erfindung billiger?', ['druckte sie mit einer Presse auf Papier', 'etwa 180 Exemplare'],
      ['+Man konnte schneller viele herstellen.|druckte exemplare', '-Die Mönche arbeiteten nun umsonst.|!umsonst', '-Die Bücher hatten weniger Seiten.|!weniger', '-Man ließ die Bilder weg.|!bilder']),
    Q('folge', 7, 'Wie druckte Gutenberg? Ordne die Schritte.',
      ['goss einzelne Buchstaben aus Metall', 'bestrich er mit Farbe und druckte', 'nahm er die Buchstaben auseinander'],
      ['Er gießt Buchstaben und setzt sie zusammen.', 'Er streicht Farbe darauf und druckt.', 'Er benutzt die Buchstaben noch einmal.'], { order: true }),
    Q('wort', 7, 'Was bedeutet „Exemplare“?', ['entstanden etwa 180 Exemplare seiner berühmten Bibel'],
      ['+einzelne Stücke desselben Buches|bibel', '-besonders dicke Seiten aus Papier|!dicke seiten', '-Bilder am Rand|!rand', '-Fehler beim Drucken|!fehler'], { w: 'Exemplare' }),
    Q('schluss', 7, 'Warum besaßen früher nur wenige Menschen Bücher?', ['nur reiche Leute konnten es bezahlen'],
      ['+Sie waren sehr teuer.|reiche bezahlen', '-Sie waren in Mainz verboten.|!verboten', '-Es gab noch kein Papier.|!kein papier', '-Niemand interessierte sich dafür.|!niemand']),
    Q('beleg', 7, 'Tippe den Satz, der zeigt, dass Gutenberg nicht der Erste war, der druckte.', ['Auch in Ostasien druckte man schon lange vor ihm'], 'ostasien druckte')
  ]);

  T('sach-ballon', 'sach', 7, 'Ein Schaf am Himmel', [
    ['Warme Luft ist leichter als kalte und steigt deshalb nach oben.',
      'Im 18. Jahrhundert nutzten das zwei Brüder aus Frankreich, Joseph und Étienne Montgolfier.',
      'Ihre Familie besaß eine Papierfabrik.',
      'Sie bauten Hüllen aus Stoff und Papier, hielten sie über ein Feuer und sahen begeistert zu, wie sie abhoben.'],
    ['Niemand wusste damals, ob man hoch oben überhaupt atmen kann.',
      'Deshalb schickten die Brüder im September 1783 zuerst drei Tiere auf die Reise: ein Schaf, eine Ente und einen Hahn.',
      'Sogar der König schaute zu.',
      'Nach etwa acht Minuten landete der Korb in einem Wald, und die Tiere lebten.'],
    ['Zwei Monate später flogen zum ersten Mal zwei Männer frei durch die Luft.',
      'Rund 25 Minuten lang schwebten sie über Paris.',
      'Lenken konnten sie den Ballon nicht, denn er treibt immer dorthin, wohin der Wind weht.',
      'Das ist bei Heißluftballons bis heute so.']
  ], { fakt: 'F26' }, [
    Q('info', 5, 'Welche Tiere flogen 1783 mit?', ['ein Schaf, eine Ente und einen Hahn'],
      ['+Ein Schaf, eine Ente und ein Hahn|schaf ente hahn', '-Ein Hund, eine Katze und ein Hahn|!hund,katze', '-Ein Schaf, eine Ziege und eine Gans|!ziege,gans', '-Drei weiße Tauben|!tauben']),
    Q('schluss', 7, 'Warum durften zuerst nur Tiere mitfliegen?', ['Niemand wusste damals, ob man hoch oben überhaupt atmen kann'],
      ['+Es konnte gefährlich sein.|wusste atmen', '-Der Korb war für Menschen zu klein.|!zu klein', '-Der König hatte es so befohlen.|!befohlen', '-Die Brüder hatten zu wenig Stoff.|!wenig stoff']),
    Q('info', 5, 'Warum steigt ein Heißluftballon nach oben?', ['Warme Luft ist leichter als kalte'],
      ['+Warme Luft ist leichter als kalte.|warme leichter kalte', '-Der Wind drückt ihn vom Boden weg.|!drückt', '-Ein Motor zieht ihn in die Höhe.|!motor', '-Papier und Stoff wiegen fast nichts.|!wiegen']),
    Q('folge', 6, 'Was geschah nacheinander?',
      ['hielten sie über ein Feuer', 'zuerst drei Tiere auf die Reise', 'flogen zum ersten Mal zwei Männer'],
      ['Die Brüder lassen Hüllen über einem Feuer steigen.', 'Drei Tiere fliegen mit.', 'Zwei Männer schweben über Paris.'], { order: true }),
    Q('schluss', 7, 'Eine Ballonfahrerin will genau auf dem Marktplatz landen. Warum ist das schwierig?', ['er treibt immer dorthin, wohin der Wind weht'],
      ['+Sie kann den Ballon nicht lenken.|treibt wind', '-Sie darf nur im Wald landen.|!darf', '-Sie sieht den Boden nicht.|!den boden', '-Der Korb schwimmt nur auf Wasser.|!wasser']),
    Q('beleg', 6, 'Tippe den Satz, der verrät, wie lange die beiden Männer in der Luft waren.', ['Rund 25 Minuten lang schwebten sie'], '25 minuten')
  ]);

  T('sach-kakao', 'sach', 7, 'Von der Bohne zur Schokolade', [
    ['Schokolade wächst nicht auf Bäumen, aber ihre wichtigste Zutat schon.',
      'Der Kakaobaum braucht es das ganze Jahr über warm und feucht.',
      'Heute stehen die meisten Kakaobäume in Westafrika.',
      'Ihre Früchte sehen aus wie kleine Rugbybälle und hängen direkt am Stamm.'],
    ['In jeder Frucht stecken viele Samen, die Kakaobohnen.',
      'Nach der Ernte liegen sie einige Tage in weißem Fruchtfleisch und gären.',
      'Erst dadurch entwickelt sich der typische Geschmack.',
      'Anschließend trocknet man sie in der Sonne und verschickt sie in Säcken.',
      'In der Fabrik werden die Bohnen geröstet und fein gemahlen, und mit Zucker und oft auch Milch entsteht Schokolade.'],
    ['Schon vor Jahrhunderten bereiteten die Maya und die Azteken in Mittelamerika aus Kakao ein Getränk zu.',
      'Es war bitter, und süß schmeckte es erst, als man in Europa Zucker hineinrührte.',
      'Die Azteken schätzten die Bohnen so sehr, dass sie damit sogar bezahlten.']
  ], { fakt: 'F27' }, [
    Q('info', 5, 'Wo stehen heute die meisten Kakaobäume?', ['die meisten Kakaobäume in Westafrika'],
      ['+In Westafrika|westafrika', '-In Australien|!australien', '-In Spanien|!spanien', '-In Kanada|!kanada']),
    Q('folge', 7, 'Wie wird aus der Bohne Schokolade? Ordne.',
      ['liegen sie einige Tage in weißem Fruchtfleisch', 'trocknet man sie in der Sonne', 'werden die Bohnen geröstet'],
      ['Die Bohnen gären einige Tage.', 'Sie trocknen in der Sonne.', 'Sie werden geröstet und gemahlen.'], { order: true }),
    Q('schluss', 6, 'Warum wächst der Kakaobaum in Deutschland nicht im Garten?', ['das ganze Jahr über warm und feucht'],
      ['+Im Winter ist es hier zu kalt für ihn.|jahr warm', '-Hier regnet es viel zu viel.|!regnet', '-Der Boden ist hier zu weich.|!weich', '-Vögel fressen hier die Bohnen.|!vögel']),
    Q('info', 6, 'Wozu benutzten die Azteken Kakaobohnen außer zum Trinken?', ['dass sie damit sogar bezahlten'],
      ['+Zum Bezahlen|bezahlten', '-Zum Heizen|!heizen', '-Als Schmuck|!schmuck', '-Als Tierfutter|!tierfutter']),
    Q('wort', 6, 'Was bedeutet „typische“ im Text?', ['Erst dadurch entwickelt sich der typische Geschmack'],
      ['+so, wie man ihn von Kakao kennt|geschmack', '-sauer und verdorben|!sauer', '-ganz ohne Geruch|!geruch', '-jeden Tag ein anderer|!jeden tag'], { w: 'typische' }),
    Q('beleg', 6, 'Tippe den Satz, der beschreibt, wie die Früchte aussehen.', ['wie kleine Rugbybälle'], 'früchte rugbybälle')
  ]);

  T('sach-herz', 'sach', 6, 'Der Motor in deiner Brust', [
    ['Das Herz ist ein Muskel, der niemals Urlaub macht.',
      'Es ist ungefähr so groß wie die Faust seines Besitzers.',
      'Bei Erwachsenen schlägt es in Ruhe etwa 70-mal in der Minute, bei Kindern meist etwas schneller.',
      'An einem einzigen Tag kommen so rund 100 000 Schläge zusammen.'],
    ['Mit jedem Schlag pumpt das Herz Blut durch den Körper.',
      'In der Lunge nimmt das Blut Sauerstoff auf und bringt ihn dann zu den Muskeln und zum Gehirn.',
      'Beim Rennen brauchen die Muskeln mehr Sauerstoff.',
      'Deshalb klopft das Herz dann viel schneller.'],
    ['Den Herzschlag kann man als Puls am Handgelenk fühlen.',
      'Wie jeder Muskel wird auch das Herz durch Übung kräftiger.',
      'Wer sich oft bewegt, hat meist ein starkes Herz, das in Ruhe seltener schlagen muss.']
  ], { fakt: 'F28' }, [
    Q('info', 4, 'Wie groß ist das Herz ungefähr?', ['so groß wie die Faust'],
      ['+So groß wie eine Faust|faust', '-So groß wie ein Fußball|!fußball', '-So groß wie eine Kirsche|!kirsche', '-So groß wie ein Kopf|!kopf']),
    Q('schluss', 6, 'Warum klopft das Herz beim Rennen schneller?', ['brauchen die Muskeln mehr Sauerstoff', 'klopft das Herz dann viel schneller'],
      ['+Die Muskeln brauchen Sauerstoff.|muskeln sauerstoff schneller', '-Es hat Angst vor dem Hinfallen und Stolpern.|!angst', '-Es will die Lunge kühlen.|!kühlen', '-Es muss mehr Wasser trinken.|!wasser']),
    Q('info', 5, 'Wo fühlt man den Puls laut Text?', ['als Puls am Handgelenk fühlen'],
      ['+Am Handgelenk|handgelenk', '-Am Knie|!knie', '-Am Ellenbogen|!ellenbogen', '-Am Fußballen|!fußballen']),
    Q('schluss', 6, 'Was meint der Text mit „Das Herz macht niemals Urlaub“?', ['der niemals Urlaub macht'],
      ['+Es schlägt immer, ohne eine Pause.|niemals', '-Es ist traurig, wenn man verreist.|!traurig', '-Es schlägt nur an Schultagen.|!schultagen', '-Es fährt nicht gern ans Meer.|!meer']),
    Q('haupt', 6, 'Was ist das Wichtigste im Text?', [],
      ['+Wie das Herz arbeitet|herz', '-Wie man Verletzte rettet|!verletzte', '-Wie man richtig atmet|!richtig', '-Wo man den Puls fühlt|~puls handgelenk'])
  ]);

  T('sach-schlaf', 'sach', 6, 'Was nachts im Kopf passiert', [
    ['Wer schläft, sieht aus, als täte er gar nichts.',
      'In Wirklichkeit hat der Körper in der Nacht viel zu tun.',
      'Er repariert kleine Schäden und stärkt die Abwehr gegen Krankheiten.',
      'Kinder wachsen sogar im Schlaf, denn dann bildet der Körper besonders viel von einem Stoff, der das Wachstum steuert.'],
    ['Auch das Gehirn schaltet nicht ab.',
      'Es ordnet, was am Tag geschehen ist, und festigt Neues.',
      'Darum kann man Vokabeln oder ein Gedicht am nächsten Morgen oft besser als am Abend davor.'],
    ['In manchen Schlafphasen bewegen sich die Augen unter den Lidern schnell hin und her.',
      'In dieser Zeit träumen wir besonders lebhaft.',
      'Die meisten Träume hat man beim Frühstück schon wieder vergessen.'],
    ['Schulkinder brauchen etwa neun bis elf Stunden Schlaf.',
      'Wer zu wenig schläft, wird schneller müde und kann sich schlechter konzentrieren.']
  ], { fakt: 'F29' }, [
    Q('info', 4, 'Wie viel Schlaf brauchen Schulkinder etwa?', ['etwa neun bis elf Stunden Schlaf'],
      ['+Neun bis elf Stunden|neun elf', '-Fünf bis sechs Stunden|!fünf,sechs', '-Zwölf bis vierzehn Stunden|!zwölf,vierzehn', '-Genau acht Stunden|!acht stunden']),
    Q('schluss', 6, 'Du übst abends ein Gedicht. Warum kannst du es am Morgen oft besser?', ['Es ordnet, was am Tag geschehen ist, und festigt Neues'],
      ['+Das Gehirn hat es gefestigt.|festigt neues', '-Morgens ist das Gedicht kürzer.|!kürzer', '-Man hat es im Traum abgeschrieben.|!abgeschrieben', '-Die Augen sind morgens größer.|!größer']),
    Q('info', 5, 'Was tun die Augen, wenn wir besonders lebhaft träumen?', ['bewegen sich die Augen unter den Lidern schnell'],
      ['+Sie bewegen sich schnell.|bewegen schnell', '-Sie stehen weit offen.|!offen', '-Sie tränen.|!tränen', '-Sie bleiben ganz still.|!still']),
    Q('wort', 6, 'Was bedeutet „lebhaft“ hier?', ['träumen wir besonders lebhaft'],
      ['+voller Bilder und Bewegung|träumen', '-ganz kurz und leer|!leer', '-immer sehr traurig|!traurig', '-nur in Schwarz und Weiß|!schwarz'], { w: 'lebhaft' }),
    Q('haupt', 6, 'Welche Aussage passt zum ganzen Text?', [],
      ['+Im Schlaf leisten Körper und Gehirn wichtige Arbeit.|körper gehirn schlaf', '-Träume vergisst man beim Frühstück.|~träume frühstück', '-Im Schlaf hört das Gehirn ganz und gar auf zu arbeiten.|!hört', '-Gedichte lernt man am besten am Mittag.|!mittag'])
  ]);

  /* ======================= ANLEITUNGEN ======================= */

  T('anl-sonnenuhr', 'anleit', 7, 'Eine Sonnenuhr bauen', [
    ['Lange bevor es Armbanduhren gab, lasen die Menschen die Zeit am Schatten ab.',
      'Mit einem geraden Stock, zwölf Steinen und einem wasserfesten Stift kannst du das selbst ausprobieren.',
      'Du brauchst außerdem einen Platz, der den ganzen Tag in der Sonne liegt.'],
    ['Stecke den Stock zuerst senkrecht in den Boden.',
      'Prüfe, dass er fest steht und nicht wackelt.',
      'Lege danach zu jeder vollen Stunde einen Stein genau dorthin, wo der Schatten endet.',
      'Schreibe die Uhrzeit auf den Stein.',
      'Du wirst sehen, dass der Schatten im Lauf des Tages wandert und dabei seine Länge ändert: Am Morgen ist er lang, um die Mittagszeit am kürzesten.'],
    ['Am nächsten sonnigen Tag kannst du die Zeit ohne Armbanduhr ablesen.',
      'Schau dazu einfach, bei welchem Stein der Schatten liegt.',
      'Nach einigen Wochen stimmt deine Sonnenuhr allerdings nicht mehr genau, weil die Sonne dann höher oder tiefer am Himmel steht.',
      'Lege die Steine in diesem Fall neu.']
  ], {}, [
    Q('info', 5, 'Wann ist der Schatten am kürzesten?', ['um die Mittagszeit am kürzesten'],
      ['+Um die Mittagszeit|mittagszeit kürzesten', '-Kurz nach dem Aufstehen|!aufstehen', '-Am späten Abend|!abend', '-Um Mitternacht|!mitternacht']),
    Q('folge', 6, 'Bringe die Schritte in die richtige Reihenfolge.',
      ['Stecke den Stock zuerst senkrecht', 'Lege danach zu jeder vollen Stunde einen Stein', 'Schreibe die Uhrzeit auf den Stein', 'die Zeit ohne Armbanduhr ablesen'],
      ['Den Stock in den Boden stecken', 'Einen Stein an das Ende des Schattens legen', 'Die Uhrzeit auf den Stein schreiben', 'Am nächsten Tag die Zeit ablesen'], { order: true }),
    Q('schluss', 7, 'Warum muss der Platz den ganzen Tag in der Sonne liegen?', ['Platz, der den ganzen Tag in der Sonne liegt', 'zu jeder vollen Stunde einen Stein'],
      ['+Sonst fehlt zu manchen Stunden der Schatten.|sonne stunde', '-Sonst werden die Steine zu nass.|!nass', '-Sonst fällt der Stock beim ersten starken Wind um.|!wind', '-Sonst verblasst die Schrift.|!verblasst']),
    Q('wort', 6, 'Was bedeutet „senkrecht“?', ['Stecke den Stock zuerst senkrecht in den Boden'],
      ['+gerade nach oben|stock', '-flach auf der Erde|!flach', '-schräg wie eine Rampe|!schräg', '-tief unter dem Gras|!gras'], { w: 'senkrecht' }),
    Q('schluss', 7, 'Was tust du, wenn deine Sonnenuhr nach einigen Wochen falsch geht?', ['stimmt deine Sonnenuhr allerdings nicht mehr genau', 'Lege die Steine in diesem Fall neu'],
      ['+Ich lege die Steine noch einmal neu.|steine neu', '-Ich nehme einen dickeren Stock.|!dickeren', '-Ich stelle die Uhr in den Keller.|!keller', '-Ich male den Schatten nach.|!male']),
    Q('beleg', 6, 'Tippe den Satz, der erklärt, warum die Sonnenuhr nicht für immer stimmt.', ['Nach einigen Wochen stimmt deine Sonnenuhr'], 'wochen höher tiefer')
  ]);

  T('anl-regenmesser', 'anleit', 7, 'Einen Regenmesser bauen', [
    ['Hat es gestern viel geregnet oder nur ein bisschen?',
      'Mit einem Regenmesser findest du es genau heraus.',
      'Du brauchst eine durchsichtige Plastikflasche mit geraden Wänden, eine Schere, ein paar Kieselsteine, ein Lineal, Klebeband und Wasser.'],
    ['Lass dir zuerst von einem Erwachsenen das obere Drittel der Flasche abschneiden.',
      'Lege danach die Kieselsteine hinein, damit der Wind die Flasche nicht umwirft.',
      'Klebe das Lineal dann senkrecht so außen an die Flasche, dass die Null ein Stück über den Steinen liegt.',
      'Gieße nun Wasser hinein, bis es die Steine bedeckt und genau an der Null steht.',
      'Stecke zum Schluss den abgeschnittenen Teil umgekehrt wie einen Trichter oben hinein.'],
    ['Stelle den Regenmesser ins Freie, aber nicht unter einen Baum oder ein Dach.',
      'Lies jeden Morgen zur gleichen Zeit ab, wie hoch das Wasser steht, und schreibe die Zahl in eine Tabelle.',
      'Ein Millimeter bedeutet: Auf jeden Quadratmeter Boden ist ein Liter Wasser gefallen.',
      'Gieße danach das Regenwasser wieder bis zur Null ab.']
  ], {}, [
    Q('info', 5, 'Wozu dienen die Kieselsteine?', ['damit der Wind die Flasche nicht umwirft'],
      ['+Damit die Flasche nicht umfällt|flasche umwirft', '-Damit das Wasser sauber bleibt|!sauber', '-Damit keine Tiere hineinklettern|!tiere', '-Damit es schöner aussieht|!schöner']),
    Q('schluss', 7, 'Warum darf der Regenmesser nicht unter einem Baum stehen?', ['aber nicht unter einen Baum oder ein Dach'],
      ['+Blätter halten Regen ab.|baum dach', '-Der Baum trinkt die Flasche aus.|!trinkt', '-Unter Bäumen ist es zu warm.|!warm', '-Das Lineal wird dort unleserlich.|!unleserlich']),
    Q('folge', 7, 'Ordne die Schritte beim Bauen.',
      ['das obere Drittel der Flasche abschneiden', 'Lege danach die Kieselsteine hinein', 'Klebe das Lineal dann', 'den abgeschnittenen Teil umgekehrt'],
      ['Die Flasche abschneiden lassen', 'Steine in die Flasche legen', 'Das Lineal ankleben', 'Den Trichter aufsetzen'], { order: true }),
    Q('info', 6, 'Was bedeutet es, wenn das Wasser um einen Millimeter gestiegen ist?', ['Auf jeden Quadratmeter Boden ist ein Liter Wasser gefallen'],
      ['+Auf jeden Quadratmeter fiel ein Liter Wasser.|quadratmeter liter', '-Es hat den ganzen Tag genau eine Stunde geregnet.|!eine stunde', '-Es fiel nur ein einziger Tropfen.|!tropfen', '-Die Flasche ist undicht.|!undicht']),
    Q('wort', 6, 'Was ist ein „Trichter“?', ['umgekehrt wie einen Trichter oben hinein'],
      ['+ein Gefäß, das oben weit und unten eng ist|oben', '-ein Deckel, der eine Flasche ganz dicht schließt|!deckel', '-ein Haken zum Aufhängen|!haken', '-ein Stab zum Umrühren|!umrühren'], { w: 'Trichter' }),
    Q('beleg', 6, 'Tippe den Satz, der sagt, wann du ablesen sollst.', ['Lies jeden Morgen zur gleichen Zeit ab'], 'morgen zeit')
  ]);

  /* ======================= ERZÄHLUNGEN ======================= */

  T('erz-nebel', 'erz', 8, 'Im Nebel', [
    ['Als Clara und ihr Bruder Jonas mit Tante Ute von der Berghütte aufbrachen, schien noch die Sonne.',
      'Eine Stunde später kroch der Nebel den Hang herauf.',
      'Bald sah Clara nur noch ihre eigenen Schuhe und das nasse Gras.'],
    ['„Wir laufen einfach schnell bergab“, schlug Jonas vor.',
      'Doch Tante Ute schüttelte den Kopf.',
      '„Wer im Nebel rennt, verliert den Weg. Wir bleiben zusammen und denken nach.“',
      'Sie zog eine Karte und einen Kompass aus dem Rucksack.',
      'Clara durfte den Kompass halten und wartete, bis die Nadel still stand.',
      '„Der Weg ins Tal führt nach Osten“, las Jonas von der Karte ab, „und irgendwo links muss ein Bach sein.“'],
    ['Langsam gingen sie los, immer von einem Wegzeichen zum nächsten.',
      'Einmal ließ ein greller Pfiff sie zusammenfahren.',
      '„Nur ein Murmeltier“, sagte Tante Ute und lachte leise.',
      'Dann blieb Clara stehen und hob die Hand.',
      '„Hört ihr das?“',
      'Links von ihnen gluckerte Wasser.'],
    ['Als sie am Nachmittag aus dem Nebel traten, lag das Dorf in der Sonne vor ihnen.',
      'Jonas sah Clara an.',
      '„Ich wäre in die falsche Richtung gerannt“, gab er zu.',
      'Clara steckte den Kompass vorsichtig zurück in den Rucksack, als wäre er aus Glas.']
  ], {}, [
    Q('info', 6, 'Was schlug Jonas zuerst vor?', ['Wir laufen einfach schnell bergab'],
      ['+Schnell bergab zu laufen|schnell bergab', '-In der Hütte zu übernachten|!übernachten', '-Laut um Hilfe zu rufen|!rufen', '-Mit dem Handy zu telefonieren|!handy']),
    Q('schluss', 8, 'Woran merkten die drei, dass sie richtig waren?', ['irgendwo links muss ein Bach sein', 'Links von ihnen gluckerte Wasser'],
      ['+Sie hörten den Bach, der auf der Karte stand.|links bach wasser', '-Ein Wanderer kam ihnen entgegen.|!wanderer', '-Sie fanden im Gras ihre eigenen Fußspuren wieder.|!fußspuren', '-Die Glocken im Dorf läuteten.|!glocken']),
    Q('schluss', 8, 'Was hat Jonas am Ende verstanden?', ['Ich wäre in die falsche Richtung gerannt'],
      ['+Nachdenken war besser als Losrennen.|falsche richtung', '-Berge sind immer langweilig.|!langweilig', '-Clara hat den Kompass kaputt gemacht.|!kaputt', '-Er kann schneller rennen als alle.|!schneller']),
    Q('folge', 7, 'Bringe die Ereignisse in die richtige Reihenfolge.',
      ['kroch der Nebel den Hang herauf', 'zog eine Karte und einen Kompass', 'ließ ein greller Pfiff', 'lag das Dorf in der Sonne'],
      ['Nebel zieht auf.', 'Tante Ute holt Karte und Kompass heraus.', 'Ein Murmeltier pfeift.', 'Sie sehen das Dorf.'], { order: true }),
    Q('wort', 7, 'Was bedeutet „zusammenfahren“ hier?', ['ließ ein greller Pfiff sie zusammenfahren'],
      ['+vor Schreck zucken|greller pfiff', '-gemeinsam Auto fahren|!auto', '-die Jacken schließen|!jacken', '-laut loslachen|!loslachen'], { w: 'zusammenfahren' }),
    Q('beleg', 7, 'Tippe den Satz, an dem man merkt, wie wichtig Clara der Kompass geworden ist.', ['als wäre er aus Glas'], 'kompass vorsichtig')
  ]);

  T('erz-geldbeutel', 'erz', 8, 'Der braune Geldbeutel', [
    ['Der Geldbeutel lag direkt neben dem Fahrradständer, braun und schon ein wenig abgewetzt.',
      'Samir hob ihn auf und schaute hinein.',
      'Ein Ausweis steckte darin, ein altes Foto und drei Scheine, zusammen siebzig Euro.'],
    ['Samirs Herz klopfte.',
      'Seit Wochen sparte er auf ein Paar Torwarthandschuhe, und jetzt fehlten ihm nur noch zwanzig Euro.',
      'Niemand hatte ihn gesehen.',
      'Er steckte den Geldbeutel in die Jackentasche und ging nach Hause, doch mit jedem Schritt schien die Tasche schwerer zu werden.'],
    ['Beim Abendessen brachte er kaum einen Bissen hinunter.',
      'Schließlich legte er den Fund auf den Tisch und erzählte alles.',
      'Sein Vater schimpfte nicht.',
      '„Schau dir das Foto an“, sagte er nur.',
      'Es zeigte einen jungen Mann, der ein lachendes Mädchen auf den Schultern trug.'],
    ['Eine halbe Stunde später standen sie vor einer Wohnungstür.',
      'Der alte Herr, der öffnete, griff nicht nach den Scheinen, sondern nach dem Bild.',
      '„Das ist meine Tochter“, sagte er heiser.',
      '„Ein anderes Foto von damals habe ich nicht mehr.“',
      'Auf dem Heimweg hüpfte Samir über jede Pfütze.',
      'Seine Jackentasche war leer, und trotzdem fühlte er sich reicher als am Morgen.']
  ], {}, [
    Q('info', 6, 'Wie viel Geld war im Geldbeutel?', ['drei Scheine, zusammen siebzig Euro'],
      ['+Siebzig Euro|siebzig', '-Dreißig Euro|!dreißig', '-Fünfzig Euro|!fünfzig', '-Hundert Euro|!hundert']),
    Q('schluss', 8, 'Warum schien die Jackentasche immer schwerer zu werden?', ['doch mit jedem Schritt schien die Tasche schwerer zu werden'],
      ['+Samir hatte ein schlechtes Gewissen.|schritt schwerer', '-Es begann stark zu regnen.|!regnen', '-Er hatte noch Steine eingesteckt.|!steine', '-Die Tasche hatte ein Loch.|!loch']),
    Q('schluss', 8, 'Was war dem alten Herrn am wichtigsten?', ['griff nicht nach den Scheinen, sondern nach dem Bild', 'Ein anderes Foto von damals habe ich nicht mehr'],
      ['+Das Bild seiner Tochter|bild foto', '-Die drei Geldscheine|!geldscheine', '-Der braune Geldbeutel aus Leder|!leder', '-Der Schlüssel zu seiner Wohnung|!schlüssel']),
    Q('folge', 7, 'Bringe die Ereignisse in die richtige Reihenfolge.',
      ['hob ihn auf und schaute hinein', 'ging nach Hause', 'erzählte alles', 'standen sie vor einer Wohnungstür'],
      ['Samir findet den Geldbeutel.', 'Er nimmt ihn mit nach Hause.', 'Er erzählt alles seinem Vater.', 'Sie bringen den Geldbeutel zurück.'], { order: true }),
    Q('wort', 7, 'Was bedeutet „abgewetzt“?', ['braun und schon ein wenig abgewetzt'],
      ['+durch langes Benutzen dünn und abgenutzt|braun', '-ganz neu und frisch aus dem Geschäft|!geschäft', '-nass vom Regen|!regen', '-mit Mustern bemalt|!mustern'], { w: 'abgewetzt' }),
    Q('haupt', 8, 'Was zeigt die Geschichte?', [],
      ['+Ehrlich zu sein, kann sich gut anfühlen.|geldbeutel erzählte reicher foto', '-Geld macht immer glücklich.|!glücklich', '-Torwarthandschuhe sind für Kinder viel zu teuer.|~torwarthandschuhe', '-Alte Fotos soll man wegwerfen.|!wegwerfen'])
  ]);

  LD.EXP = EXP;

  /* ======================= THEMEN ======================= */
  const TH = (id, icon, titel, satz, texte) => ({ id, icon, titel, satz, texte: texte.split(' ') });
  LD.THEMEN = [
    TH('wasser', '🐟', 'Tiere am Wasser', 'Wer jagt, taucht und wandert hier?', 'sach-eisvogel sach-biber sach-blauwal sach-eisbaer erz-angeln sach-lachs sach-watt'),
    TH('winter', '❄️', 'Gut durch den Winter', 'Schlafen, fortfliegen oder dick werden?', 'sach-murmeltier sach-biene sach-eisbaer sach-igel sach-storch sach-fledermaus erz-zeltlager'),
    TH('himmel', '🌙', 'Himmel und Erde', 'Von der Sonne bis tief in die Erde', 'sach-mond sach-sonne sach-zugspitze ged-mond sach-watt anl-sonnenuhr sach-vulkan sach-ballon'),
    TH('wetter', '⛈️', 'Regen, Fluss und Meer', 'Dem Wasser auf der Spur', 'sach-kreislauf sach-gewitter anl-regenmesser sach-donau sach-watt ged-meer sach-lachs erz-nebel'),
    TH('erfinden', '💡', 'Kluge Köpfe', 'Ideen, die etwas verändert haben', 'sach-draisine erz-kraehe anl-lavalampe sach-braille sach-buchdruck sach-ballon anl-sonnenuhr'),
    TH('mut', '🤝', 'Mut und Freundschaft', 'Geschichten, in denen es kribbelt', 'erz-neu erz-referat erz-schaukel erz-drache erz-wettlauf brief-freundin erz-nebel erz-geldbeutel'),
    TH('buch', '📚', 'Rund ums Buch', 'Lesen, drucken, ertasten', 'ged-buch anl-lesezeichen brief-freundin brief-buecherei sach-buchdruck sach-braille sach-schlaf'),
    TH('essen', '🥔', 'Vom Feld auf den Tisch', 'Woher kommt, was wir essen?', 'sach-kartoffel sach-regenwurm anl-bohne anl-pfannkuchen anl-kresse sach-biene sach-kakao'),
    TH('unterwegs', '🚲', 'Unterwegs', 'Zu Fuß, auf Rädern und in der Luft', 'erz-radtour besch-fahrrad sach-draisine brief-klassenfahrt sach-donau sach-ballon sach-storch erz-nebel'),
    TH('gesund', '❤️', 'Gesund und sicher', 'Was dein Körper kann und was ihn schützt', 'sach-zaehne sach-notruf brief-krank brief-dank besch-fahrrad sach-herz sach-schlaf sach-gewitter'),
    TH('entdecken', '🔎', 'Draußen entdecken', 'Augen und Ohren auf!', 'erz-zeltlager erz-schatzkarte erz-angeln anl-dosen besch-dorfplatz sach-fledermaus erz-nebel anl-regenmesser')
  ];

  /* ======================= VERBINDUNGSFRAGEN ======================= */
  const LINKS = [];
  const V = (id, a, b, f, ba, bb, o) => LINKS.push({ id, a, b, f, ba: [].concat(ba), bb: [].concat(bb), o });

  // Tiere am Wasser
  V('v-eisvogel-angeln', 'sach-eisvogel', 'erz-angeln', 'Was haben der Eisvogel und ein guter Angler gemeinsam?', 'beobachtet kleine Fische', 'Ein Angler braucht Geduld',
    ['+Beide warten ruhig am Wasser auf Fische.|beobachtet fische & geduld', '-Beide tauchen kopfüber in den tiefen See hinein.|!kopfüber,tauchen', '-Beide graben eine Röhre ins Ufer.|a: röhre', '-Beide benutzen einen Schwimmer.|b: schwimmer']);
  V('v-biber-eisvogel', 'sach-biber', 'sach-eisvogel', 'Biber und Eisvogel wohnen am Wasser. Was fressen sie?', 'fressen Rinde, Blätter und Zweige', 'beobachtet kleine Fische',
    ['+Der Biber Pflanzen, der Eisvogel Fische|rinde zweige & fische', '-Beide fressen am liebsten kleine Fische.|b: fische', '-Beide fressen Rinde und Blätter.|a: rinde', '-Beide fressen Insekten.|!insekten']);
  V('v-blauwal-eisbaer', 'sach-blauwal', 'sach-eisbaer', 'Warum müssen der Blauwal und die Robbe immer wieder auftauchen?', 'atmet Luft durch Lungen', 'Taucht eine Robbe zum Luftholen auf',
    ['+Beide können unter Wasser nicht atmen.|atmet lungen & luftholen', '-Beide suchen oben nach Futter.|!futter', '-Beide wollen sich in der Sonne wärmen.|!sonne', '-Beiden ist es im Wasser zu dunkel.|!dunkel']);
  V('v-lachs-eisvogel', 'sach-lachs', 'sach-eisvogel', 'Welche Hilfe wäre für Lachs und Eisvogel gleich gut?', 'in einem kühlen, klaren Bach', 'Eisvögel brauchen sauberes Wasser',
    ['+Bäche und Flüsse sauber halten|klaren bach & sauberes wasser', '-Fischtreppen an jedem Ufer bauen|a: fischtreppen', '-Mehr Wehre in die Flüsse setzen|a: wehre', '-Steile Ufer glatt mauern|!mauern']);
  V('v-lachs-biber', 'sach-lachs', 'sach-biber', 'Was tun Lachs und Biber mit dem Fluss?', 'kämpft er sich flussaufwärts', 'bauen Biber Dämme',
    ['+Der Lachs wandert darin, der Biber staut ihn auf.|flussaufwärts & dämme', '-Der Lachs staut ihn auf, der Biber wandert ins Meer.|!staut ihn auf', '-Beide verlassen ihn im Winter und schlafen.|!schlafen', '-Beide graben Höhlen unter dem Flussbett.|!höhlen']);
  V('v-watt-blauwal', 'sach-watt', 'sach-blauwal', 'Welche Tiergruppe kommt in beiden Texten vor?', 'kleine Krebse und Schnecken', 'winzige Krebse, die Krill heißen',
    ['+Krebse|krebse & krebse', '-Muscheln|a: muscheln', '-Säugetiere|b: säugetier', '-Seesterne|!seesterne']);
  V('v-angeln-lachs', 'erz-angeln', 'sach-lachs', 'Denke auch an den Text über Lachse: Warum ist es klug, kleine Fische wieder freizulassen?', 'sie ist noch zu klein', 'wächst schnell',
    ['+Sie können dann noch wachsen.|klein & wächst', '-Sie schmecken bitter.|!bitter', '-Sie gehören immer nur dem Großvater.|!gehören', '-Sie leben ihr ganzes Leben nur im Meer.|!nur im meer']);

  // Gut durch den Winter
  V('v-igel-murmeltier', 'sach-igel', 'sach-murmeltier', 'Wie bereiten sich Igel und Murmeltier auf den Winter vor?', 'frisst sich der Igel im Herbst ein Fettpolster an', 'fressen sich die Murmeltiere eine dicke Fettschicht an',
    ['+Sie fressen sich im Herbst Fett an.|herbst fettpolster & herbst fettschicht', '-Sie sammeln Nüsse in einem Lager.|!nüsse', '-Sie bauen ein Nest aus Laub.|a: laub', '-Sie verschließen den Bau mit Erde.|b: verschließen']);
  V('v-igel-storch', 'sach-igel', 'sach-storch', 'Im Winter gibt es für Igel und Storch wenig zu fressen. Was tun sie?', 'hält er darin Winterschlaf', 'bis nach Afrika',
    ['+Der Igel schläft, der Storch fliegt fort.|winterschlaf & afrika', '-Der Igel fliegt fort, der Storch schläft.|!fliegt fort', '-Beide halten in einem Nest Winterschlaf.|a: winterschlaf', '-Beide suchen Futter in der Stadt.|!stadt']);
  V('v-fledermaus-igel', 'sach-fledermaus', 'sach-igel', 'Fledermaus und Igel halten beide Winterschlaf. Welcher Grund steht in beiden Texten?', 'Im Winter fliegen kaum Insekten', 'gibt es kaum noch Insekten',
    ['+Es gibt kaum noch Insekten.|insekten & insekten', '-Die Nächte sind zu hell.|!hell', '-Es liegt zu viel Schnee auf dem Laub.|!schnee', '-Ihre Jungen brauchen Ruhe.|!ruhe']);
  V('v-fledermaus-murmeltier', 'sach-fledermaus', 'sach-murmeltier', 'Wovon leben Fledermaus und Murmeltier während des Winterschlafs?', 'viel von ihrem Fettvorrat', 'leben sie nur von ihrem Fett',
    ['+Von ihrem Fett|fettvorrat & fett', '-Von gesammelten Körnern|!körner', '-Von Insekten in der Höhle|a: höhlen', '-Von Gras und Wurzeln|!gras,wurzeln']);
  V('v-storch-fledermaus', 'sach-storch', 'sach-fledermaus', 'Storch und Fledermaus können fliegen. Was unterscheidet sie?', 'Störche sind schwere Vögel', 'Fledermäuse sind keine Vögel, sondern Säugetiere',
    ['+Der Storch ist ein Vogel, die Fledermaus ein Säugetier.|vögel & säugetiere', '-Der Storch ist ein Säugetier, die Fledermaus ein Vogel.|!ist ein säugetier', '-Nur der Storch kann wirklich fliegen, die Fledermaus springt.|!springt', '-Beide sind Vögel, aber nur einer kann singen.|a: singen']);
  V('v-biene-murmeltier', 'sach-biene', 'sach-murmeltier', 'Bienen und Murmeltiere geben Nachrichten weiter. Wie?', 'durch einen Tanz, den Schwänzeltanz', 'stößt es einen lauten Pfiff aus',
    ['+Die Bienen tanzen, das Murmeltier pfeift.|tanz & pfiff', '-Die Bienen pfeifen, das Murmeltier tanzt.|!pfeifen', '-Beide machen einen Tanz.|a: tanz', '-Beide pfeifen laut.|b: pfiff']);
  V('v-biene-igel', 'sach-biene', 'sach-igel', 'Bienen und Igel brauchen einen Wintervorrat. Welchen?', 'Er dient ihnen im Winter als Nahrung', 'ein Fettpolster an',
    ['+Die Bienen haben Honig, der Igel hat Fett.|winter nahrung & fettpolster', '-Die Bienen haben Fett, der Igel hat Honig.|!hat honig', '-Beide sammeln Honig.|a: honig', '-Beide verstecken Käfer unter Blättern.|!verstecken']);
  V('v-zeltlager-igel', 'erz-zeltlager', 'sach-igel', 'Karim trifft den Igel mitten in der Nacht. Welche Stelle im Sachtext passt dazu?', 'erschien ein kleiner Igel', 'erst in der Dämmerung geht er auf die Jagd',
    ['+Igel gehen erst in der Dämmerung auf die Jagd.|igel & dämmerung jagd', '-Igel rollen sich bei Gefahr zusammen.|b: kugel', '-Igel vertragen keine Milch.|b: milch', '-Igel wecken in der Nacht gern schlafende Kinder auf.|!wecken']);
  V('v-eisbaer-murmeltier', 'sach-eisbaer', 'sach-murmeltier', 'Eisbär und Murmeltier haben beide eine dicke Fettschicht. Wozu?', 'schützt eine dicke Fettschicht vor der Kälte', 'leben sie nur von ihrem Fett',
    ['+Gegen die Kälte und als Vorrat|kälte & fett', '-Beide brauchen sie zum Schwimmen.|a: schwimmer', '-Beide leben davon sechs Monate im Bau.|b: sechs', '-Sie macht beide für Feinde unsichtbar.|!unsichtbar']);
  V('v-storch-murmeltier', 'sach-storch', 'sach-murmeltier', 'Wo verbringen Storch und Murmeltier den Winter?', 'bis nach Afrika', 'schlafen sie etwa sechs Monate lang',
    ['+Der Storch in Afrika, das Murmeltier im Bau|afrika & schlafen', '-Der Storch im Bau, das Murmeltier in Afrika|!murmeltier in afrika,storch im bau', '-Beide auf einem Dach|a: dach', '-Beide auf einer warmen Insel|!insel']);

  // Himmel und Erde
  V('v-mond-watt', 'sach-mond', 'sach-watt', 'Was bewirkt der Mond nach den beiden Texten?', 'Er wirft nur das Licht der Sonne zurück', 'mit seiner Anziehungskraft am Wasser',
    ['+Er wirft Licht zurück und zieht am Wasser.|licht zurück & anziehungskraft', '-Er leuchtet selbst und wärmt das Meer.|!wärmt', '-Er macht den Wind und die Wolken.|!wind,wolken', '-Er schiebt die Erde jedes Jahr um die Sonne.|!schiebt']);
  V('v-mond-sonne', 'sach-mond', 'sach-sonne', 'Worin unterscheiden sich Sonne und Mond?', 'Der Mond leuchtet nicht selbst', 'Die Sonne ist ein Stern',
    ['+Die Sonne leuchtet selbst, der Mond wirft Licht zurück.|leuchtet nicht & stern', '-Der Mond ist weiter von uns entfernt als die Sonne.|!weiter von uns', '-Der Mond ist ein Stern, die Sonne nicht.|b: stern', '-Beide leuchten genau gleich hell.|!gleich hell']);
  V('v-sonne-sonnenuhr', 'sach-sonne', 'anl-sonnenuhr', 'Beim Bauen der Sonnenuhr bist du lange draußen. Was sagt der Text über die Sonne dazu?', 'niemals direkt in die Sonne schauen', 'den ganzen Tag in der Sonne liegt',
    ['+Schau auf den Schatten, nie direkt in die Sonne.|direkt schauen & sonne', '-Schau zu jeder vollen Stunde kurz in die Sonne.|!kurz in', '-Setz dich dazu unter einen dichten Baum.|!baum', '-Warte acht Minuten, bevor du beginnst.|a: acht']);
  V('v-mond-gedicht', 'sach-mond', 'ged-mond', 'Im Gedicht leuchtet der Mond silbern. Was erklärt der Sachtext dazu?', 'Er wirft nur das Licht der Sonne zurück', 'leuchtet silbern auf das Feld',
    ['+Das Licht kommt eigentlich von der Sonne.|licht sonne & leuchtet', '-Der Mond besteht aus Silber.|!besteht', '-Der Mond brennt nur in der Nacht.|!brennt', '-Das Licht kommt aus den Fenstern im Dorf.|b: fenster']);
  V('v-sonne-ballon', 'sach-sonne', 'sach-ballon', 'Was brauchten die ersten Ballons, und was schenkt uns die Sonne?', 'Die Sonne schenkt uns Licht und Wärme', 'Warme Luft ist leichter als kalte',
    ['+Wärme|wärme & warme', '-Regen|!regen', '-Wind|b: wind', '-Papier|b: papier']);
  V('v-zugspitze-vulkan', 'sach-zugspitze', 'sach-vulkan', 'Auf dem Berg und tief in der Erde: Wie ändert sich die Temperatur?', 'Je höher man steigt, desto kälter wird es', 'Tief unter unseren Füßen ist die Erde so heiß',
    ['+Oben wird es kälter, tief unten sehr heiß.|kälter & heiß', '-Oben wird es heißer, tief unten kälter.|!heißer', '-Oben und unten ist es gleich warm.|!gleich', '-Tief unten gibt es Gletscher.|a: gletscher']);
  V('v-vulkan-ballon', 'sach-vulkan', 'sach-ballon', 'Was haben ein Vulkanausbruch und ein Ballonflug gemeinsam?', 'steigt es durch Risse nach oben', 'steigt deshalb nach oben',
    ['+Etwas Heißes steigt nach oben.|steigt oben & steigt oben', '-Man kann beides genau lenken.|b: lenken', '-Beides geschah zum ersten Mal in Paris.|b: paris', '-Beides ist nur nachts zu sehen.|!nachts']);
  V('v-sonne-mondzeit', 'sach-sonne', 'sach-watt', 'Was tun Sonne und Mond für die Erde?', 'Die Sonne schenkt uns Licht und Wärme', 'vor allem der Mond',
    ['+Die Sonne gibt Wärme, der Mond bewegt das Meer.|wärme & mond', '-Der Mond gibt Wärme, die Sonne macht Ebbe und Flut.|!gibt wärme', '-Beide sorgen nur für schöne Nächte.|!schöne', '-Beide lassen die Pflanzen wachsen.|a: pflanzen']);

  // Regen, Fluss und Meer
  V('v-kreislauf-donau', 'sach-kreislauf', 'sach-donau', 'Die Donau fließt ins Schwarze Meer. Warum ist sie trotzdem nie leer?', 'Ein Teil des Regens fließt über Bäche und Flüsse', 'Ihre Reise endet am Schwarzen Meer',
    ['+Der Regen bringt immer neues Wasser in den Fluss.|regens flüsse & meer', '-Das Meer drückt das Wasser wieder den Berg hinauf.|!drückt', '-Biber halten das ganze Wasser fest.|!biber', '-Sie fließt im Winter rückwärts.|!rückwärts']);
  V('v-kreislauf-regenmesser', 'sach-kreislauf', 'anl-regenmesser', 'Dein Regenmesser steht mehrere heiße Tage in der Sonne. Warum ist weniger Wasser darin?', 'ein Teil des Wassers verdunstet', 'wie hoch das Wasser steht',
    ['+Ein Teil ist verdunstet.|verdunstet & wasser', '-Die Steine haben es getrunken.|!getrunken', '-Es ist zu Eis geworden.|!eis', '-Der Trichter hat es gemessen.|!gemessen']);
  V('v-gewitter-regenmesser', 'sach-gewitter', 'anl-regenmesser', 'Ein Gewitter zieht auf, und du willst den Regenmesser ablesen. Was ist richtig?', 'In einem Haus oder in einem geschlossenen Auto', 'Stelle den Regenmesser ins Freie',
    ['+Im Haus warten und später ablesen|haus & freie', '-Den Regenmesser unter einem Baum halten|!halten', '-Schnell auf den Balkon stellen|!balkon', '-Mit dem Regenmesser ins Wasser gehen|!gehen']);
  V('v-watt-meer', 'sach-watt', 'ged-meer', 'Was finden die Besucher in beiden Texten am Meer?', 'Muscheln, kleine Krebse und Schnecken', 'Ich sammle Muscheln',
    ['+Muscheln|muscheln & muscheln', '-Zugvögel|a: zugvögel', '-Bernstein|!bernstein', '-Seehunde|!seehunde']);
  V('v-lachs-donau', 'sach-lachs', 'sach-donau', 'Lachs und Flusswasser: In welche Richtung sind sie unterwegs?', 'kämpft er sich flussaufwärts', 'Ihre Reise endet am Schwarzen Meer',
    ['+Das Wasser fließt zum Meer, der Lachs schwimmt später dagegen an.|flussaufwärts & meer', '-Das Wasser fließt zur Quelle, der Lachs bleibt stehen.|!bleibt stehen', '-Beide treiben immer nur ins Meer.|!treiben', '-Beide kommen nie im Meer an.|!nie im meer']);
  V('v-gewitter-nebel', 'sach-gewitter', 'erz-nebel', 'Gewitter und Nebel sind gefährlich. Welches Verhalten hilft in beiden Texten?', 'niemals unter einen einzelnen Baum', 'Wir bleiben zusammen und denken nach',
    ['+Erst überlegen, dann das Sichere tun|niemals & denken', '-So schnell wie möglich losrennen|!möglich', '-Sich unter den höchsten Baum setzen|!höchsten', '-Laut singen und klatschen|!singen']);
  V('v-kreislauf-gewitter', 'sach-kreislauf', 'sach-gewitter', 'Nimm beide Texte zusammen: Was findet man in Wolken?', 'Viele Tröpfchen zusammen bilden eine Wolke', 'reiben sich Eisteilchen und Wassertropfen',
    ['+Wassertropfen und Eisteilchen|tröpfchen & wassertropfen eisteilchen', '-Rauch und Staub|!rauch,staub', '-Lauter elektrisches Licht|b: licht', '-Watte und Luft|!watte']);
  V('v-kreislauf-nebel', 'sach-kreislauf', 'erz-nebel', 'Clara sieht im Nebel nasses Gras. Was ist Nebel wohl, wenn man an die Wolke denkt?', 'wird wieder zu winzigen Tröpfchen', 'das nasse Gras',
    ['+Winzige Wassertröpfchen in der Luft|tröpfchen & nasse', '-Rauch von der Berghütte|!rauch', '-Feiner weißer Staub vom trockenen Weg|!staub', '-Dampf aus dem Kompass|!aus dem kompass']);
  V('v-donau-watt', 'sach-donau', 'sach-watt', 'Welche Tiere freuen sich über das Donaudelta und über das Watt?', 'die Heimat vieler Vogelarten', 'Für viele Zugvögel ist das Watt',
    ['+Vögel|vogelarten & zugvögel', '-Wölfe|!wölfe', '-Frösche|!frösche', '-Pferde|!pferde']);

  // Kluge Köpfe
  V('v-buchdruck-braille', 'sach-buchdruck', 'sach-braille', 'Was haben Gutenberg und Louis Braille beide erreicht?', 'immer mehr Menschen lernten lesen', 'Blinde Menschen lesen sie heute',
    ['+Durch ihre Ideen konnten mehr Menschen lesen.|menschen lesen & menschen lesen', '-Sie wurden durch Bücher sehr reich.|!sehr reich', '-Sie gossen beide als Erste Buchstaben aus Metall.|a: metall', '-Sie schrieben Bücher mit der Hand ab.|a: feder']);
  V('v-draisine-ballon', 'sach-draisine', 'sach-ballon', 'Laufmaschine und Ballon waren damals ganz neu. Was fehlte ihnen noch?', 'aber keine Pedale', 'Lenken konnten sie den Ballon nicht',
    ['+Der Laufmaschine fehlten die Pedale, dem Ballon eine Lenkung.|pedale & lenken', '-Der Laufmaschine fehlte eine Lenkung, dem Ballon fehlten die Pedale.|!ballon fehlten', '-Beiden fehlte ein Erfinder.|!ein erfinder', '-Beiden fehlte jeder Platz für Menschen.|!platz für']);
  V('v-braille-kraehe', 'sach-braille', 'erz-kraehe', 'Was haben Louis Braille und die Krähe gemeinsam?', 'tüftelte jahrelang an einer einfacheren Lösung', 'Wer nachdenkt, findet oft einen Weg',
    ['+Sie geben nicht auf und finden eine Lösung.|tüftelte lösung & nachdenkt weg', '-Sie sind beide auf der Suche nach Wasser.|b: wasser', '-Sie besuchen beide eine besondere Schule in Paris.|a: paris', '-Sie bitten beide einen Freund um Hilfe.|!freund']);
  V('v-buchdruck-ballon', 'sach-buchdruck', 'sach-ballon', 'Welches Material war für den Druck und für die ersten Ballons wichtig?', 'mit einer Presse auf Papier', 'Hüllen aus Stoff und Papier',
    ['+Papier|papier & papier', '-Metall|a: metall', '-Holz|a: holztafeln', '-Glas|!glas']);
  V('v-lavalampe-ballon', 'anl-lavalampe', 'sach-ballon', 'Öl schwimmt oben, der Ballon steigt auf. Welcher Grund ist gleich?', 'weil das Öl leichter ist als das Wasser', 'Warme Luft ist leichter als kalte',
    ['+Das Leichtere kommt nach oben.|leichter & leichter', '-Das Buntere kommt nach oben.|!buntere', '-Das Kältere kommt nach oben.|!kältere', '-Das Schwerere kommt nach oben.|!schwerere']);
  V('v-kraehe-lavalampe', 'erz-kraehe', 'anl-lavalampe', 'In beiden Texten kommt etwas in ein Gefäß mit Wasser: hier Steine, dort eine Brausetablette. Was geschieht danach?', 'Mit jedem Stein stieg das Wasser', 'Sofort steigen bunte Blasen auf',
    ['+Im Krug steigt das Wasser, im Glas steigen Blasen auf.|stieg wasser & steigen blasen', '-Im Krug steigen Blasen auf, im Glas steigen die Steine hoch.|!krug steigen', '-In beiden Gefäßen wird das Wasser zu Eis.|!eis', '-Beide Gefäße zerbrechen.|!zerbrechen']);
  V('v-draisine-braille', 'sach-draisine', 'sach-braille', 'Beide Erfinder lebten vor langer Zeit. Was haben ihre Erfindungen gemeinsam?', 'Das Fahrrad mit Kette, wie wir es heute kennen', 'Blinde Menschen lesen sie heute',
    ['+Wir nutzen sie oder ihre Nachfolger bis heute.|heute & heute', '-Man findet sie heute nur noch in einem Museum.|!museum', '-Sie wurden beide in Mannheim vorgestellt.|a: mannheim', '-Sie wurden beide schnell wieder vergessen.|!vergessen']);
  V('v-kraehe-ballon', 'erz-kraehe', 'sach-ballon', 'Krähe und Brüder Montgolfier: Was tun sie, bevor es klappt?', 'auf den Rand und überlegte', 'sahen begeistert zu, wie sie abhoben',
    ['+Sie überlegen und probieren.|überlegte & sahen', '-Sie fragen zuerst den König.|b: könig', '-Sie kaufen ein teures Gerät.|!teures', '-Sie warten auf besseres Wetter.|!wetter']);

  // Mut und Freundschaft
  V('v-neu-freundin', 'erz-neu', 'brief-freundin', 'Emil und Hanna sind beide umgezogen. Was hat beiden geholfen?', 'nahm er seinen Fußball und ging zu ihm hinüber', 'mit Noah einen netten Freund gefunden',
    ['+Ein Kind, das mit ihnen etwas macht|fußball & freund', '-Ein Lehrer, der ihnen neue Bücher schenkt|!schenkt', '-Ein eigenes Pferd|b: pferd', '-Ein Umzug zurück nach Hamburg|a: hamburg']);
  V('v-referat-neu', 'erz-referat', 'erz-neu', 'Was hilft Mia vor der Klasse und Emil am Zaun?', 'lächelte ihre Freundin Zoe ihr aufmunternd zu', 'Spielst du mit?',
    ['+Dass jemand freundlich zu ihnen ist|lächelte freundin & spielst', '-Dass sie viel geübt haben|a: geübt', '-Dass die Pause bald zu Ende ist|!zu ende', '-Dass die Lehrerin sie allein lässt|!lässt']);
  V('v-schaukel-geldbeutel', 'erz-schaukel', 'erz-geldbeutel', 'Leo und Samir verzichten beide auf etwas. Worauf?', 'Du kannst anfangen, wenn ich dich anschiebe', 'legte er den Fund auf den Tisch',
    ['+Leo auf den ersten Platz, Samir auf das gefundene Geld|anfangen & fund', '-Leo auf sein Geld, Samir auf einen Platz auf der Schaukel|!sein geld', '-Beide auf ihr Abendessen|b: abendessen', '-Beide auf die große Pause|a: pause']);
  V('v-drache-wettlauf', 'erz-drache', 'erz-wettlauf', 'Funke und Jule gelingt nicht alles. Was machen beide trotzdem gut?', 'pustete so lange auf einen einzigen Funken', 'aber so kämpfen habe ich dich noch nie gesehen',
    ['+Sie geben nicht auf.|lange & kämpfen', '-Sie gewinnen beide den ersten Platz.|!beide den', '-Sie spucken beide Feuer.|a: feuer', '-Sie verschenken beide Äpfel.|a: äpfel']);
  V('v-nebel-referat', 'erz-nebel', 'erz-referat', 'Tante Ute im Nebel und Mia vor der Tafel: Was machen beide richtig?', 'Wir bleiben zusammen und denken nach', 'Mia atmete tief durch',
    ['+Sie bleiben ruhig, statt hastig zu werden.|denken & atmete', '-Sie rennen so schnell sie können davon.|!davon', '-Sie lesen jedes Wort von einem Stichwortzettel ab.|b: stichwortzettel', '-Sie warten, bis ein Lehrer hilft.|!lehrer']);
  V('v-geldbeutel-drache', 'erz-geldbeutel', 'erz-drache', 'Samir und Funke helfen jemandem. Was bekommen beide dafür?', 'fühlte er sich reicher als am Morgen', 'wurde ganz rot vor Stolz',
    ['+Ein gutes Gefühl|fühlte reicher & stolz', '-Einen Korb voller Äpfel|b: äpfel', '-Neue Torwarthandschuhe|a: torwarthandschuhe', '-Eine Medaille|!medaille']);
  V('v-wettlauf-nebel', 'erz-wettlauf', 'erz-nebel', 'Was lernen Jule und Jonas für das nächste Mal?', 'wie man einen Doppelknoten bindet', 'Ich wäre in die falsche Richtung gerannt',
    ['+Gute Vorbereitung und Nachdenken helfen.|doppelknoten & richtung', '-Man soll immer als Erster losrennen.|!erster', '-Sport ist bei Nebel verboten.|!verboten', '-Schuhe braucht man vorher nicht zu binden.|!nicht zu binden']);
  V('v-freundin-geldbeutel', 'brief-freundin', 'erz-geldbeutel', 'In beiden Texten spielt ein Foto eine Rolle. Was ist darauf zu sehen?', 'das Foto von deinem Pferd', 'ein lachendes Mädchen auf den Schultern',
    ['+Im Brief ein Pferd, in der Geschichte Vater und Tochter|pferd & mädchen', '-In beiden Texten ein altes Schloss auf einem Berg|!schloss', '-In beiden Texten ein Torwart|b: torwarthandschuhe', '-Im Brief ein Hund, in der Geschichte ein Ball|!hund,ball']);
  V('v-schaukel-neu', 'erz-schaukel', 'erz-neu', 'Wo spielen beide Geschichten zu einem wichtigen Teil?', 'In der großen Pause wollten Rosa und Leo', 'In der Pause stand Emil allein am Zaun',
    ['+Draußen in der Schulpause|pause & pause', '-Am Abend auf dem Sportplatz|!sportplatz', '-In den Ferien am See|!ferien', '-Auf dem Weg nach Hamburg|b: hamburg']);

  // Rund ums Buch
  V('v-buch-schlaf', 'ged-buch', 'sach-schlaf', 'Der Bücherwurm liest abends im Bett. Was sollte er nach dem Sachtext trotzdem beachten?', 'Am liebsten lese ich im Bett', 'etwa neun bis elf Stunden Schlaf',
    ['+Er soll genug Zeit zum Schlafen übrig lassen.|bett & stunden schlaf', '-Er soll nur noch Gedichte lesen.|!nur noch', '-Er soll beim Lesen immer wieder die Augen schließen.|!schließen', '-Er soll nachts Vokabeln schreiben.|!schreiben']);
  V('v-freundin-buecherei', 'brief-freundin', 'brief-buecherei', 'Was tun Hanna und Sophie beide gern?', 'der ebenfalls gern liest', 'weil ich schon recht flüssig lese',
    ['+Lesen|liest & lese', '-Reiten|a: reitest', '-Malen|!malen', '-Schwimmen|!schwimmen']);
  V('v-lesezeichen-buch', 'anl-lesezeichen', 'ged-buch', 'Wobei könnte ein Lesezeichen dem Bücherwurm helfen?', 'damit du es schnell wiederfindest', 'hab ich die Seite fertig gemacht',
    ['+Am nächsten Tag findet er seine Seite sofort.|wiederfindest & seite', '-Es leuchtet ihm unter der Decke.|!leuchtet', '-Es liest ihm die Geschichte vor.|!geschichte', '-Es hält die Mutter am Abend vom Rufen ab.|!vom rufen']);
  V('v-buchdruck-buecherei', 'sach-buchdruck', 'brief-buecherei', 'Sophie leiht viele Bücher aus. Warum wäre das im Mittelalter kaum möglich gewesen?', 'nur reiche Leute konnten es bezahlen', 'Mitglied in Ihrer Bücherei',
    ['+Bücher waren selten und sehr teuer.|reiche bezahlen & bücherei', '-Büchereien hatten nur im Sommer offen.|!offen', '-Kinder durften kein Papier anfassen.|!anfassen', '-Alle Bücher lagen in Ostasien.|!lagen']);
  V('v-braille-buecherei', 'sach-braille', 'brief-buecherei', 'Ein blindes Kind möchte wie Sophie Bücher ausleihen. Was braucht es?', 'die man mit einer Fingerspitze fühlen kann', 'Bücher aus dem Jugendbereich ausleihen',
    ['+Bücher mit fühlbaren Punkten|fingerspitze fühlen & bücher', '-Bücher mit größeren Bildern|!größeren', '-Bücher mit bunten Umschlägen|!umschläge', '-Bücher ohne Seitenzahlen|!seitenzahlen']);
  V('v-braille-schlaf', 'sach-braille', 'sach-schlaf', 'Louis tüftelte jahrelang. Wobei half ihm sein Gehirn wohl jede Nacht?', 'tüftelte jahrelang', 'festigt Neues',
    ['+Es ordnete und festigte Neues.|tüftelte & festigt neues', '-Es schaltete sich bis zum Morgen ab.|!schaltete', '-Es löschte alles vom Tag.|!löschte', '-Es zählte die Punkte noch einmal nach.|!zählte']);
  V('v-freundin-lesezeichen', 'brief-freundin', 'anl-lesezeichen', 'Hanna tauscht jede Woche ein Buch mit Noah. Welches kleine Geschenk würde gut passen?', 'Wir tauschen jede Woche ein Buch', 'Nun kannst du das Lesezeichen in dein Buch legen',
    ['+Ein selbst gebasteltes Lesezeichen|buch & lesezeichen', '-Ein Sattel für das Pferd|!sattel', '-Ein Helm für den Schulweg|!helm', '-Ein Wecker für die Ferien|!wecker']);
  V('v-buch-buecherei', 'ged-buch', 'brief-buecherei', 'Was haben der Bücherwurm aus dem Gedicht und Sophie aus der E-Mail gemeinsam?', 'ich lese bei Sonne und bei Sturm', 'weil ich schon recht flüssig lese',
    ['+Beide lesen viel und gern.|lese & lese', '-Beide mögen das Lesen nur bei Sonne.|!nur bei', '-Beide möchten schwimmen lernen.|!schwimmen', '-Beide wollen ihre Bücher verkaufen.|!verkaufen']);

  // Vom Feld auf den Tisch
  V('v-kartoffel-kakao', 'sach-kartoffel', 'sach-kakao', 'Was haben Kartoffel und Kakao gemeinsam?', 'stammt ursprünglich aus Südamerika', 'die Maya und die Azteken in Mittelamerika',
    ['+Es gab beide in Amerika, lange bevor sie nach Europa kamen.|südamerika & mittelamerika', '-Beide wachsen als dicke Knolle tief unter der Erde im Boden.|a: knolle', '-Beide hängen als Früchte direkt am Baum.|b: früchte', '-Beide wurden in Deutschland erfunden.|!erfunden']);
  V('v-regenwurm-kresse', 'sach-regenwurm', 'anl-kresse', 'Regenwurm und Kresse brauchen etwas Bestimmtes. Was?', 'Dafür muss sie feucht bleiben', 'damit die Watte immer feucht bleibt',
    ['+Feuchtigkeit|feucht & feucht', '-Viel pralle Sonne|!viel pralle', '-Watte|b: watte', '-Zucker|!zucker']);
  V('v-bohne-kresse', 'anl-bohne', 'anl-kresse', 'Was ist beim Pflegen von Bohne und Kresse gleich?', 'Gieße jeden Tag ein paar Tropfen Wasser', 'Gieße täglich ein wenig nach',
    ['+Man gießt jeden Tag ein wenig Wasser nach.|jeden tag wasser & täglich', '-Man stellt beide in den dunklen Keller.|!keller', '-Man streut beide aufs Butterbrot.|b: butterbrot', '-Man stopft beide in ein Glas.|a: stopfe']);
  V('v-regenwurm-kartoffel', 'sach-regenwurm', 'sach-kartoffel', 'Warum helfen Regenwürmer auch der Kartoffel?', 'Aus den Blättern wird Humus', 'wächst unter der Erde und heißt Knolle',
    ['+Sie machen den Boden gut, in dem die Knolle wächst.|humus & erde knolle', '-Sie fressen die grünen Stellen weg.|b: grüne', '-Sie bestäuben die hübschen Blüten.|!bestäuben', '-Sie bringen immer neue Kartoffeln aus den hohen Anden.|b: anden']);
  V('v-biene-kakao', 'sach-biene', 'sach-kakao', 'Honig und Schokolade sind süß. Wo kommt die Süße her?', 'Aus dem Nektar der Blüten machen die Bienen Honig', 'mit Zucker und oft auch Milch',
    ['+Beim Honig aus dem Nektar, bei Schokolade vom Zucker|nektar honig & zucker', '-Beim Honig vom Zucker, bei Schokolade aus dem Nektar|!honig vom', '-In beiden Fällen von Kakaobohnen|b: kakaobohnen', '-In beiden Fällen von süßem Wasser|!süßem']);
  V('v-pfannkuchen-kakao', 'anl-pfannkuchen', 'sach-kakao', 'Teig und Kakaobohnen brauchen etwas, bevor es weitergeht. Was?', 'Lass den Teig danach zehn Minuten ruhen', 'liegen sie einige Tage',
    ['+Zeit, in der sie einfach liegen|ruhen & liegen', '-Einen Platz ganz hinten im Kühlschrank|!kühlschrank', '-Eine Prise Salz|a: salz', '-Die heiße Sonne|b: sonne']);
  V('v-kresse-biene', 'anl-kresse', 'sach-biene', 'Du legst Kresse und Honig auf den Tisch. Welches davon kannst du selbst am Fenster ziehen?', 'Stelle die Schale an einen hellen Platz am Fenster', 'machen die Bienen Honig',
    ['+Die Kresse, denn den Honig machen Bienen|fenster & honig', '-Den Honig, denn die Kresse machen Bienen|!kresse machen', '-Beides wächst in einer Schale|a: schale', '-Keines von beiden|!keines']);
  V('v-kartoffel-bohne', 'sach-kartoffel', 'anl-bohne', 'Woraus entsteht bei Kartoffel und Bohne eine neue Pflanze?', 'Aus einer Knolle wachsen im Frühjahr neue Pflanzen', 'wächst aus der Bohne eine kleine Wurzel',
    ['+Aus der Knolle und aus der Bohne selbst|knolle & bohne', '-Aus den Blättern und aus dem Glas daneben|!blättern', '-In beiden Fällen aus Humus|!humus', '-In beiden Fällen aus Papier|b: papier']);
  V('v-regenwurm-kakao', 'sach-regenwurm', 'sach-kakao', 'Was brauchen Regenwurm und Kakaobaum beide?', 'Dafür muss sie feucht bleiben', 'das ganze Jahr über warm und feucht',
    ['+Feuchtigkeit|feucht & feucht', '-Tiefen Schnee|!schnee', '-Zucker|b: zucker', '-Laute Musik|!musik']);

  // Unterwegs
  V('v-radtour-fahrrad', 'erz-radtour', 'besch-fahrrad', 'Was sollte das Kind mit dem neuen Fahrrad nach Neles Panne unbedingt einpacken?', 'Das Flickzeug habe ich zu Hause vergessen', 'Hinten ist ein kleiner Gepäckträger angebracht',
    ['+Flickzeug auf dem Gepäckträger|flickzeug & gepäckträger', '-Eine zweite Klingel|b: klingel', '-Einen großen Eimer voller Luft|!voller', '-Einen neuen Sattel|b: sattel']);
  V('v-draisine-fahrrad', 'sach-draisine', 'besch-fahrrad', 'Laufmaschine und neues Fahrrad: Was haben beide?', 'einen Holzrahmen und einen Lenker', 'Am Lenker sitzt eine silberne Klingel',
    ['+Einen Lenker und zwei Räder|lenker & lenker', '-Eine silberne Klingel|b: klingel', '-Einen kräftigen Rahmen aus Holz|a: holzrahmen', '-Einen Motor|!motor']);
  V('v-ballon-storch', 'sach-ballon', 'sach-storch', 'Was trägt den Heißluftballon und den Storch nach oben?', 'Warme Luft ist leichter als kalte', 'warme Luft steigt auf',
    ['+Warme Luft|warme luft & warme luft', '-Ein kräftiger Motor|!motor', '-Dauerndes Flattern|b: flattern', '-Ein Feuer im Korb|a: feuer']);
  V('v-nebel-storch', 'erz-nebel', 'sach-storch', 'Clara und die Störche erreichen ihr Ziel nicht auf dem schnellsten Weg. Warum ist das klug?', 'Langsam gingen sie los, immer von einem Wegzeichen', 'sondern wählen einen Umweg',
    ['+Der sichere Weg ist besser als der kürzeste.|langsam wegzeichen & umweg', '-Der lange Weg ist immer der schönste.|!schönste', '-So verpassen sie das schlechte Wetter.|!verpassen', '-So können sie unterwegs mehr einkaufen.|!einkaufen']);
  V('v-klassenfahrt-nebel', 'brief-klassenfahrt', 'erz-nebel', 'Klassenfahrt und Bergtour: Was gehört in beiden Texten zum Gepäck?', 'einen Rucksack mit einer Brotzeit', 'aus dem Rucksack',
    ['+Ein Rucksack|rucksack & rucksack', '-Ein Kompass|b: kompass', '-Eine Brotzeit|a: brotzeit', '-Ein Schlafsack|!schlafsack']);
  V('v-donau-ballon', 'sach-donau', 'sach-ballon', 'Fluss und Ballon: Wer bestimmt, wohin die Reise geht?', 'Ihre Reise endet am Schwarzen Meer', 'wohin der Wind weht',
    ['+Die Donau fließt zum Meer, den Ballon treibt der Wind.|meer & wind', '-Die Donau treibt der Wind, der Ballon fliegt zum Meer.|!donau treibt', '-Beide lenkt ein Kapitän.|!kapitän', '-Beide bleiben immer am selben Ort.|!selben ort']);
  V('v-donau-storch', 'sach-donau', 'sach-storch', 'Donau und Weißstorch legen weite Wege zurück. Wo endet der Weg?', 'Ihre Reise endet am Schwarzen Meer', 'fliegen mehrere tausend Kilometer weit',
    ['+Die Donau endet am Schwarzen Meer, viele Störche fliegen bis Afrika.|schwarzen & afrika', '-Die Donau fließt bis Afrika, die Störche fliegen zum Schwarzen Meer.|!donau fließt bis', '-Beide Wege enden in Passau.|a: passau', '-Beide Wege enden im Schwarzwald.|a: schwarzwald']);
  V('v-radtour-ballon', 'erz-radtour', 'sach-ballon', 'In beiden Texten steigt Luft nach oben. Wozu ist das gut?', 'Im Wasser stiegen Luftblasen auf', 'Warme Luft ist leichter als kalte',
    ['+Hier zeigt sie das Loch im Schlauch, dort hebt sie den Ballon.|luftblasen & luft', '-Hier hebt sie das Fahrrad, dort zeigt sie ein Loch im Ballon.|!das fahrrad', '-Sie macht in beiden Texten das Wasser warm.|!wasser warm', '-Sie pumpt in beiden Texten den Reifen auf.|!pumpt']);

  // Gesund und sicher
  V('v-herz-schlaf', 'sach-herz', 'sach-schlaf', 'Was tun Herz und Gehirn, während wir schlafen?', 'der niemals Urlaub macht', 'Auch das Gehirn schaltet nicht ab',
    ['+Beide arbeiten weiter.|niemals urlaub & gehirn nicht', '-Beide machen bis zum Morgen Pause.|!pause', '-Nur das Gehirn arbeitet, das Herz ruht.|!ruht', '-Beide wachsen auf die doppelte Größe.|!doppelte']);
  V('v-notruf-dank', 'sach-notruf', 'brief-dank', 'Was hat die Klasse 4a bei der Feuerwehr gelernt, das auch im Sachtext steht?', 'kostenlos die Nummer 112 wählen', 'die Nummer 112 anrufen',
    ['+Im Notfall wählt man die 112.|112 & 112', '-Man soll sofort wieder auflegen.|!sofort', '-Der Anruf ist besonders teuer.|!teuer', '-Nur Erwachsene dürfen anrufen.|!nur erwachsene']);
  V('v-notruf-gewitter', 'sach-notruf', 'sach-gewitter', 'Ein Blitz hat jemanden verletzt. Was sagst du am Telefon zuerst?', 'Zuerst sagt man, wo es passiert ist', 'der Blitz schlägt oft in hohe Dinge ein',
    ['+Wo es passiert ist|wo passiert & blitz', '-Wie viele Kilometer der Blitz lang war|!lang war', '-Wer den Baum gepflanzt hat|!gepflanzt', '-Dass du gleich auflegst|!gleich auflegst']);
  V('v-zaehne-schlaf', 'sach-zaehne', 'sach-schlaf', 'Was wächst oder erneuert sich bei Kindern nach den beiden Texten?', 'Darunter warten schon die bleibenden Zähne', 'Kinder wachsen sogar im Schlaf',
    ['+Neue Zähne kommen, und der Körper wächst im Schlaf.|bleibenden zähne & wachsen schlaf', '-Die Augen und die Ohren werden jedes Jahr neu.|!ohren', '-Nur die Haare wachsen, sonst nichts.|!haare', '-Alle Zähne wachsen in einer einzigen Nacht.|!einzigen nacht']);
  V('v-krank-schlaf', 'brief-krank', 'sach-schlaf', 'Der Arzt rät Sofia, im Bett zu bleiben. Warum ist das ein guter Rat?', 'bis Freitag im Bett zu bleiben', 'stärkt die Abwehr gegen Krankheiten',
    ['+Im Schlaf stärkt der Körper seine Abwehr.|bett & abwehr krankheiten', '-Im Bett lernt man die Hausaufgaben von allein.|!von allein', '-Im Bett verschwinden die Milchzähne.|!milchzähne', '-Im Bett ist es immer kälter.|!kälter']);
  V('v-herz-fahrrad', 'sach-herz', 'besch-fahrrad', 'Warum tut das neue Fahrrad auch dem Herzen gut?', 'Wer sich oft bewegt', 'Zu meinem zehnten Geburtstag habe ich ein neues Fahrrad',
    ['+Radfahren ist Bewegung und kräftigt das Herz.|bewegt & fahrrad', '-Die Klingel ist lauter als der Puls.|!lauter', '-Das Herz ist auch knallrot lackiert wie der Rahmen.|b: knallrot', '-Der Sattel misst den Herzschlag.|!misst']);
  V('v-zaehne-herz', 'sach-zaehne', 'sach-herz', 'Was sollte man für Zähne und Herz regelmäßig tun?', 'zweimal am Tag die Zähne putzen', 'Wer sich oft bewegt',
    ['+Zähne putzen und sich bewegen|zähne putzen & bewegt', '-Viel Zucker essen und lange sitzen|!sitzen', '-Beide jeden Tag mit Seife waschen|!seife', '-Beide im Winter schonen|!schonen']);
  V('v-dank-gewitter', 'brief-dank', 'sach-gewitter', 'Ein Blitz schlägt in ein Haus ein, und es brennt. Was wissen die Kinder der 4a?', 'die Nummer 112 anrufen', 'der Blitz schlägt oft in hohe Dinge ein',
    ['+Sie müssen die 112 anrufen.|112 & blitz', '-Sie sollen selbst den Schlauch holen.|!selbst den', '-Sie sollen bis drei zählen und schlafen gehen.|!schlafen', '-Sie sollen ein Plakat malen.|a: plakat']);
  V('v-herz-gewitter', 'sach-herz', 'sach-gewitter', 'In beiden Texten kann man etwas zählen. Was?', 'als Puls am Handgelenk fühlen', 'nach dem Blitz die Sekunden',
    ['+Herzschläge und Sekunden|puls & sekunden', '-Regentropfen und Atemzüge|!regentropfen', '-Muskeln und Wolken|!muskeln und wolken', '-Autos und Häuser|!autos']);
  V('v-notruf-krank', 'sach-notruf', 'brief-krank', 'Sofia hat Fieber und Husten. Warum ruft ihre Mutter nicht die 112 an?', 'nur für echte Notfälle da', 'Der Arzt hat ihr geraten',
    ['+Es ist kein echter Notfall.|echte notfälle & arzt', '-Die 112 gilt nur in den Ferien.|!ferien', '-Die Lehrerin hat es den Eltern verboten.|!hat es', '-Der Anruf ist zu teuer.|!teuer']);

  // Draußen entdecken
  V('v-zeltlager-fledermaus', 'erz-zeltlager', 'sach-fledermaus', 'Karim und die Fledermaus sind nachts unterwegs. Womit finden sie heraus, was da ist?', 'leuchtete hinaus', 'Aus diesem Echo erkennt die Fledermaus',
    ['+Karim mit der Taschenlampe, die Fledermaus mit dem Echo|leuchtete & echo', '-Karim mit dem Echo, die Fledermaus mit der Taschenlampe|!echo die', '-Beide mit einer Karte|!karte', '-Beide mit der Nase|!nase']);
  V('v-schatzkarte-nebel', 'erz-schatzkarte', 'erz-nebel', 'Was hilft in beiden Geschichten, das Ziel zu finden?', 'eine vergilbte Karte', 'las Jonas von der Karte ab',
    ['+Eine Karte|karte & karte', '-Ein Kompass|b: kompass', '-Ein Spaten|a: spaten', '-Ein Hund|!hund']);
  V('v-angeln-zeltlager', 'erz-angeln', 'erz-zeltlager', 'Warum ist Stille in beiden Geschichten wichtig?', 'verscheucht die Fische', 'hielt den Atem an und lauschte',
    ['+Wegen der Fische und um besser zu hören|verscheucht & lauschte', '-Beide wollen ihren Opa länger schlafen lassen.|!schlafen lassen', '-Beide haben ihre Stimme verloren.|!stimme', '-Tom will den Igel fangen, Karim die Forelle.|!fangen']);
  V('v-dorfplatz-nebel', 'besch-dorfplatz', 'erz-nebel', 'Woran könnte man das Dorf auch bei Nebel gut erkennen?', 'bei Nebel weithin sichtbar', 'lag das Dorf in der Sonne',
    ['+Am spitzen Kirchturm|nebel sichtbar & dorf', '-An den langen Holzbänken|a: holzbänke', '-Am Pfiff des Murmeltiers|b: pfiff', '-An einem roten Kreuz|!rot']);
  V('v-dosen-dorfplatz', 'anl-dosen', 'besch-dorfplatz', 'Auf dem Dorfplatz soll ein Dosenwerfen stattfinden. Wann wäre der Platz dafür zu voll?', 'auf dem Schulhof oder im Garten', 'An Markttagen stellen die Händler ihre Stände',
    ['+An einem Markttag|schulhof & markttagen', '-An jedem Montag|!montag', '-In der Nacht|!nacht', '-In den Ferien|!ferien']);
  V('v-regenmesser-dorfplatz', 'anl-regenmesser', 'besch-dorfplatz', 'Unter den vier Linden soll ein Regenmesser stehen. Warum ist das keine gute Idee?', 'aber nicht unter einen Baum oder ein Dach', 'von vier alten Linden eingerahmt',
    ['+Die Linden sind Bäume und halten Regen ab.|baum & linden', '-Die Linden trinken aus dem Brunnen.|!trinken', '-Unter den Linden darf man nichts abstellen.|!abstellen', '-Der Regenmesser braucht den ganzen Tag Schatten.|!schatten']);
  V('v-schatzkarte-dorfplatz', 'erz-schatzkarte', 'besch-dorfplatz', 'Welche Orte sind für die Menschen in beiden Texten besonders wertvoll?', 'Dieser Baum war mein liebster Platz', 'Ich liebe diesen Ort',
    ['+Für Opa Heinz der Baum, im anderen Text der Dorfplatz|baum liebster & liebe ort', '-Für beide der Dachboden|a: dachboden', '-Für beide die Bäckerei|b: bäckerei', '-Für Opa Heinz die Schule, im anderen Text der See|!schule']);
  V('v-fledermaus-nebel', 'sach-fledermaus', 'erz-nebel', 'Bei Dunkelheit und bei Nebel sieht man wenig. Welcher Sinn hilft der Fledermaus und Clara?', 'findet sie sich auch bei völliger Dunkelheit zurecht', 'Hört ihr das?',
    ['+Das Hören|dunkelheit & hört', '-Das Riechen|!riechen', '-Das Schmecken|!schmecken', '-Das Tasten|!tasten']);
  V('v-angeln-schatzkarte', 'erz-angeln', 'erz-schatzkarte', 'Welche Person spielt in beiden Geschichten eine wichtige Rolle?', 'mit seinem Großvater am Ufer', 'erzählte, wie er die Dose vor vielen Jahren',
    ['+Ein Opa|großvater & opa', '-Eine Lehrerin|!lehrerin', '-Ein Nachbar|!nachbar', '-Eine kleine Schwester|!schwester']);

  LD.LINKS = LINKS;

  /* ======================= WENN-DANN-PLÄNE ======================= */
  LD.PLAENE = [
    { id: 'satz', icon: '🔁', wenn: 'Wenn ich etwas nicht verstehe,', dann: 'lese ich den Satz noch einmal.', kurz: 'Satz noch einmal lesen' },
    { id: 'kopf', icon: '💭', wenn: 'Wenn ein Absatz zu Ende ist,', dann: 'sage ich mir im Kopf, worum es ging.', kurz: 'Absatz im Kopf sagen' },
    { id: 'schau', icon: '📖', wenn: 'Wenn ich bei einer Frage unsicher bin,', dann: 'schaue ich im Text nach.', kurz: 'Im Text nachschauen' }
  ];
})();
