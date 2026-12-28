/* ==========================================================================
   Daten der „Schreib-Schmiede“ (Deutsch Klasse 4, LehrplanPLUS Bayern Deutsch 3/4: Texte verfassen, Sprache untersuchen).
   Alles von Hand geschrieben: LT.k4.schreib.D. Kurzschrift der Sätze: Kopf von schreib-kern.js.
   Fehlaufgaben merken sich die NUMMER eines Eintrags: Neue Einträge nur hinten anfügen, nie umsortieren.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const K = LT.k4;
  const S = (K.schreib = {});
  const D = (S.D = {});

  /** Vornamen wie in der Satz-Werkstatt, dazu Verwandte: Fürwort */
  D.NAMEN = { Mia: 'sie', Ben: 'er', Lena: 'sie', Tom: 'er', Emma: 'sie', Paul: 'er', Anna: 'sie', Max: 'er', Lea: 'sie', Finn: 'er', Nele: 'sie', Jonas: 'er', Sophie: 'sie', Leon: 'er',
    Mama: 'sie', Papa: 'er', Oma: 'sie', Opa: 'er' };

  /* ---------------- Verben, die in verben-daten.js fehlen ----------------
     Grundform, er-Form, Präteritum (er), Partizip II, Hilfsverb (h haben, s sein, b beides), Vorsilbe. „/“ trennt gleichwertige Formen.
     Bei Vorsilbe stehen er-Form und Präteritum ohne sie. */
  D.ICH = { können: 'kann', müssen: 'muss', wollen: 'will', dürfen: 'darf', sollen: 'soll', mögen: 'mag', sammeln: 'sammle' };
  D.VERBEN = `
können kann konnte - ; müssen muss musste - ; wollen will wollte - ; dürfen darf durfte - ; sollen soll sollte - ; mögen mag mochte - ;
freuen freut freute gefreut ; bluten blutet blutete geblutet ; flüstern flüstert flüsterte geflüstert ; tropfen tropft tropfte getropft s ; tanken tankt tankte getankt ;
klopfen klopft klopfte geklopft ; blenden blendet blendete geblendet ; frieren friert fror gefroren ; leuchten leuchtet leuchtete geleuchtet ; starten startet startete gestartet b ;
quietschen quietscht quietschte gequietscht ; ölen ölt ölte geölt ; hängen hängt hing gehangen ; schneien schneit schneite geschneit ; schmerzen schmerzt schmerzte geschmerzt ;
führen führt führte geführt ; decken deckt deckte gedeckt ; donnern donnert donnerte gedonnert ; dauern dauert dauerte gedauert ; drücken drückt drückte gedrückt ;
schnarchen schnarcht schnarchte geschnarcht ; passen passt passte gepasst ; klingeln klingelt klingelte geklingelt ; prasseln prasselt prasselte geprasselt b ;
schmelzen schmilzt schmolz geschmolzen s ; verstecken versteckt versteckte versteckt ; betreten betritt betrat betreten ; klatschen klatscht klatschte geklatscht ;
verschlafen verschläft verschlief verschlafen ; salzen salzt salzte gesalzen ; stolpern stolpert stolperte gestolpert s ; pfeifen pfeift pfiff gepfiffen ; wickeln wickelt wickelte gewickelt ;
zerbrechen zerbricht zerbrach zerbrochen s ; üben übt übte geübt ; lenken lenkt lenkte gelenkt ; mähen mäht mähte gemäht ; pflücken pflückt pflückte gepflückt ; wechseln wechselt wechselte gewechselt ;
packen packt packte gepackt ; rühren rührt rührte gerührt ; untersuchen untersucht untersuchte untersucht ; streicheln streichelt streichelte gestreichelt ; setzen setzt setzte gesetzt ;
verlassen verlässt verließ verlassen ; prüfen prüft prüfte geprüft ; sprinten sprintet sprintete gesprintet s ; reparieren repariert reparierte repariert ;
huschen huscht huschte gehuscht s ; heben hebt hob gehoben ; jubeln jubelt jubelte gejubelt ; leben lebt lebte gelebt ; schauen schaut schaute geschaut ;
verbinden verbindet verband verbunden ; übernachten übernachtet übernachtete übernachtet ; beschreiben beschreibt beschrieb beschrieben ; humpeln humpelt humpelte gehumpelt b ;
leeren leert leerte geleert ; flicken flickt flickte geflickt ; planen plant plante geplant ; löschen löscht löschte gelöscht ; ändern ändert änderte geändert ; warnen warnt warnte gewarnt ;
streuen streut streute gestreut ; brennen brennt brannte gebrannt ; bieten bietet bot geboten ;
abdecken deckt deckte abgedeckt h ab ; ausfallen fällt fiel ausgefallen s aus ; weiterspielen spielt spielte weitergespielt h weiter ; aufsetzen setzt setzte aufgesetzt h auf ;
angehen geht ging angegangen s an ; ausrutschen rutscht rutschte ausgerutscht s aus ; anbinden bindet band angebunden h an ; weglaufen läuft lief weggelaufen s weg ;
absperren sperrt sperrte abgesperrt h ab ; einreiben reibt rieb eingerieben h ein ; einfetten fettet fettete eingefettet h ein ; aufwärmen wärmt wärmte aufgewärmt h auf ;
abschließen schließt schloss abgeschlossen h ab ; vorheizen heizt heizte vorgeheizt h vor ; einladen lädt lud eingeladen h ein ; anschauen schaut schaute angeschaut h an ;
ausschalten schaltet schaltete ausgeschaltet h aus ; aufbauen baut baute aufgebaut h auf ; herausziehen zieht zog herausgezogen h heraus ; ausgehen geht ging ausgegangen s aus ;
einfahren fährt fuhr eingefahren s ein ; aufgehen geht ging aufgegangen s auf ; anspringen springt sprang angesprungen s an ; wegfliegen fliegt flog weggeflogen s weg ;
hinausschauen schaut schaute hinausgeschaut h hinaus ; mitsingen singt sang mitgesungen h mit ; anhalten hält hielt angehalten h an ; aufwischen wischt wischte aufgewischt h auf ;
aufziehen zieht zog aufgezogen s auf ; heraushüpfen hüpft hüpfte herausgehüpft s heraus ; ausblasen bläst blies ausgeblasen h aus ; backen backt/bäckt backte/buk gebacken ;
absagen sagt sagte abgesagt h ab ; knoten knotet knotete geknotet ; läuten läutet läutete geläutet ; anschneiden schneidet schnitt angeschnitten h an ; falten faltet faltete gefaltet ;
schießen schießt schoss geschossen ; abschneiden schneidet schnitt abgeschnitten h ab ; beruhigen beruhigt beruhigte beruhigt ; einpacken packt packte eingepackt h ein ;
erhitzen erhitzt erhitzte erhitzt ; füllen füllt füllte gefüllt ; knicken knickt knickte geknickt ; glätten glättet glättete geglättet ; schütten schüttet schüttete geschüttet ; graben gräbt grub gegraben ; sortieren sortiert sortierte sortiert ;
saugen saugt saugte/sog gesaugt ; fotografieren fotografiert fotografierte fotografiert ; befragen befragt befragte befragt ; lösen löst löste gelöst ; befestigen befestigt befestigte befestigt ; verteilen verteilt verteilte verteilt ;
schälen schält schälte geschält ; bemalen bemalt bemalte bemalt ; schlüpfen schlüpft schlüpfte geschlüpft s ; trainieren trainiert trainierte trainiert ; parken parkt parkte geparkt ; jagen jagt jagte gejagt ; züchten züchtet züchtete gezüchtet ;
beobachten beobachtet beobachtete beobachtet ; vergraben vergräbt vergrub vergraben ; naschen nascht naschte genascht ; verbeugen verbeugt verbeugte verbeugt ; testen testet testete getestet ; rollen rollt rollte gerollt s ; landen landet landete gelandet s ;
erkennen erkennt erkannte erkannt ; verwechseln verwechselt verwechselte verwechselt ; bemerken bemerkt bemerkte bemerkt ; zerreißen zerreißt zerriss zerrissen ; besichtigen besichtigt besichtigte besichtigt ; streichen streicht strich gestrichen ;
schleppen schleppt schleppte geschleppt ; wiegen wiegt wog gewogen ; kratzen kratzt kratzte gekratzt ; erblicken erblickt erblickte erblickt ; verschwinden verschwindet verschwand verschwunden s ; fliehen flieht floh geflohen s ;
greifen greift griff gegriffen ; folgen folgt folgte gefolgt s ; teilen teilt teilte geteilt ; erreichen erreicht erreichte erreicht ; vergleichen vergleicht verglich verglichen ; verhaften verhaftet verhaftete verhaftet ;
steuern steuert steuerte gesteuert ; wackeln wackelt wackelte gewackelt ; zucken zuckt zuckte gezuckt b ; dringen dringt drang gedrungen s ; reißen reißt riss gerissen s ; verstummen verstummt verstummte verstummt s ;
brechen bricht brach gebrochen s ; bewegen bewegt bewegte bewegt ; fassen fasst fasste gefasst ; retten rettet rettete gerettet ; schweben schwebt schwebte geschwebt b ; versöhnen versöhnt versöhnte versöhnt ; umarmen umarmt umarmte umarmt ;
dazugießen gießt goss dazugegossen h dazu ; zurückfahren fährt fuhr zurückgefahren s zurück ; ausbreiten breitet breitete ausgebreitet h aus ; aufstellen stellt stellte aufgestellt h auf ; einschlagen schlägt schlug eingeschlagen h ein ;
einsetzen setzt setzte eingesetzt h ein ; einsammeln sammelt sammelte eingesammelt h ein ; zuschneiden schneidet schnitt zugeschnitten h zu ; anknoten knotet knotete angeknotet h an ; ausbauen baut baute ausgebaut h aus ; aufkleben klebt klebte aufgeklebt h auf ;
aufpumpen pumpt pumpte aufgepumpt h auf ; auslosen lost loste ausgelost h aus ; anpfeifen pfeift pfiff angepfiffen h an ; ausziehen zieht zog ausgezogen h aus ; abtrocknen trocknet trocknete abgetrocknet h ab ; anknipsen knipst knipste angeknipst h an ;
festschrauben schraubt schraubte festgeschraubt h fest ; ausruhen ruht ruhte ausgeruht h aus ; heimfahren fährt fuhr heimgefahren s heim ; kennenlernen lernt lernte kennengelernt h kennen ; auftauchen taucht tauchte aufgetaucht s auf ;
aufreißen reißt riss aufgerissen h auf ; zufallen fällt fiel zugefallen s zu ; umwerfen wirft warf umgeworfen h um ; losrennen rennt rannte losgerannt s los ; steckenbleiben bleibt blieb steckengeblieben s stecken ; dastehen steht stand dagestanden h da ;
einlaufen läuft lief eingelaufen s ein ; hinterherwinken winkt winkte hinterhergewinkt h hinterher ; untergehen geht ging untergegangen s unter ; zurückbringen bringt brachte zurückgebracht h zurück ;
schreiten schreitet schritt geschritten s ; sinken sinkt sank gesunken s ; klingen klingt klang geklungen ; erklingen erklingt erklang erklungen s ; stechen sticht stach gestochen ; schmeißen schmeißt schmiss geschmissen ; erlöschen erlischt erlosch erloschen s ;
sprießen sprießt spross gesprossen s ; entwerfen entwirft entwarf entworfen ; kriechen kriecht kroch gekrochen s ; gleiten gleitet glitt geglitten s ; stehlen stiehlt stahl gestohlen ; schweigen schweigt schwieg geschwiegen ;
schleichen schleicht schlich geschlichen s ; brüllen brüllt brüllte gebrüllt ; schreien schreit schrie geschrien ; übersehen übersieht übersah übersehen ; überfliegen überfliegt überflog überflogen ; verschlingen verschlingt verschlang verschlungen ;
befehlen befiehlt befahl befohlen ; verraten verrät verriet verraten ; entgegnen entgegnet entgegnete entgegnet ; widersprechen widerspricht widersprach widersprochen ; verbieten verbietet verbot verboten ; braten brät briet gebraten ;
zerschlagen zerschlägt zerschlug zerschlagen ; unternehmen unternimmt unternahm unternommen ; flechten flicht/flechtet flocht geflochten ; schlingen schlingt schlang geschlungen ; raten rät riet geraten ; blasen bläst blies geblasen ;
genießen genießt genoss genossen ; stürzen stürzt stürzte gestürzt s ; mahlen mahlt mahlte gemahlen ; spalten spaltet spaltete gespalten/gespaltet ;
zubereiten bereitet bereitete zubereitet h zu ; ansehen sieht sah angesehen h an ; anmachen macht machte angemacht h an ; ausmachen macht machte ausgemacht h aus ; kaputtmachen macht machte kaputtgemacht h kaputt ;
saubermachen macht machte saubergemacht h sauber ; kleinmachen macht machte kleingemacht h klein ; nassmachen macht machte nassgemacht h nass ; wegmachen macht machte weggemacht h weg ;
reiten reitet ritt geritten s ; streiten streitet stritt gestritten ; stoßen stößt stieß gestoßen b ; laden lädt lud geladen ; messen misst maß gemessen ; sterben stirbt starb gestorben s ; gefrieren gefriert gefror gefroren s ; erscheinen erscheint erschien erschienen s ;
entkommen entkommt entkam entkommen s ; erschrecken erschrickt erschrak erschrocken s ; melken melkt melkte gemolken/gemelkt ; überholen überholt überholte überholt ; überqueren überquert überquerte überquert ;
aufhängen hängt hängte aufgehängt h auf ; hinauslaufen läuft lief hinausgelaufen s hinaus ; hereinkommen kommt kam hereingekommen s herein ; umfallen fällt fiel umgefallen s um ; herunterkommen kommt kam heruntergekommen s herunter ;
herankommen kommt kam herangekommen s heran ; aufsteigen steigt stieg aufgestiegen s auf ; aufspringen springt sprang aufgesprungen s auf ; vorbeirennen rennt rannte vorbeigerannt s vorbei ; losfahren fährt fuhr losgefahren s los ;
hineingießen gießt goss hineingegossen h hinein ; eingießen gießt goss eingegossen h ein ; zusammenstecken steckt steckte zusammengesteckt h zusammen ; festbinden bindet band festgebunden h fest ; kleinschneiden schneidet schnitt kleingeschnitten h klein ;
umstürzen stürzt stürzte umgestürzt s um ; ausreißen reißt riss ausgerissen s aus ; herausheben hebt hob herausgehoben h heraus ; herausspritzen spritzt spritzte herausgespritzt s heraus ; aussteigen steigt stieg ausgestiegen s aus ; einsteigen steigt stieg eingestiegen s ein ;
auswaschen wäscht wusch ausgewaschen h aus ; aufnehmen nimmt nahm aufgenommen h auf ; aufessen isst aß aufgegessen h auf ; angeben gibt gab angegeben h an ;
`.split(';').map((x) => x.trim().replace(/\s+/g, ' ')).filter(Boolean);

  /* ======================= Sätze verbinden ======================= */
  /** Grund: [was geschieht, warum, 0 = der Grund darf nicht zuerst dastehen („Ihr Arm“ – wessen?)]. Umgedreht wäre jeder dieser Sätze Unsinn. */
  D.GRUND = [
    ['Ben | mitnehmen | o:den Schirm', 'es | regnen | t:heute | a:stark'],
    ['Anna | freuen | p:sich', '@ | haben | t:morgen | x:Geburtstag'],
    ['Lena | anziehen | i:eine dicke Jacke', 'es | sein | l:draußen | x:kalt'],
    ['der Bus | fahren | a:langsam', 'die Straße | sein | x:glatt'],
    ['Tom | rennen | r:zur Haltestelle', 'der Bus | abfahren | t:gleich'],
    ['Lena | holen | i:ein Pflaster', '@ | bluten | l:am Knie'],
    ['Paul | flüstern | l:im Flur', 'das Baby | schlafen | l:nebenan'],
    ['Emma | gießen | o:die Blumen', 'die Erde | sein | x:ganz trocken'],
    ['Leon | absagen | o:das Training', '@ | haben | t:heute | x:Fieber'],
    ['Sophie | kaufen | i:ein Geschenk', 'ihre Cousine | feiern | t:morgen | x:Geburtstag', 0],
    ['Finn | aufmachen | o:das Fenster', 'die Luft im Zimmer | sein | x:sehr stickig'],
    ['Papa | rufen | o:den Klempner', 'Wasser=es | tropfen | r:durch die Decke'],
    ['Nele | tragen | i:einen Verband', 'ihr Arm=er | sein | x:verletzt', 0],
    ['das Spiel | ausfallen | t:heute', 'der Platz | stehen | x:unter Wasser'],
    ['Max | gehen | a:früh | r:ins Bett', '@ | sein | x:sehr müde'],
    ['Mama | tanken | l:an der Autobahn', 'der Tank | sein | x:fast leer'],
    ['Lea | einschalten | o:das Licht', 'es | werden | l:im Zimmer | x:dunkel'],
    ['Opa | putzen | o:seine Brille', '+die Gläser | sein | x:ganz schmutzig'],
    ['der Zug | warten | l:auf freier Strecke', 'ein Signal=es | stehen | x:auf Rot'],
    ['Emma | nehmen | i:ein Handtuch', '+ihre Haare | sein | x:noch nass', 0],
    ['der Gärtner | abdecken | o:das Beet', 'die Nacht | werden | x:sehr kalt'],
    ['Nele | klopfen | r:an die Haustür', 'die Klingel | sein | x:kaputt'],
    ['Paul | essen | i:drei Teller Suppe', '@ | haben | x:großen Hunger'],
    ['Sophie | tragen | i:eine Sonnenbrille', 'die Sonne | blenden | a:stark'],
    ['Mia | bleiben | r:im Bett', '@ | sein | t:heute | x:krank'],
    ['Jonas | suchen | i:einen Stuhl', '+alle Plätze | sein | t:schon | x:besetzt'],
    ['das Boot | bleiben | r:im Hafen', 'ein Sturm=er | aufziehen'],
  ];
  /** Gegensatz: [was trotzdem geschieht, Umstand, Was erwartet man? (Tipp), eindeutig: „weil“ und „damit“ wären in der Lücke Unsinn] */
  D.GEGEN = [
    ['Tom | frieren', '@ | tragen | i:eine dicke Jacke', 'Mit einer dicken Jacke friert man meist nicht.', 1],
    ['Leon | gehen | x:baden', 'das Wasser | sein | x:sehr kalt', 'Bei kaltem Wasser bleibt man eigentlich draußen.', 1],
    ['Jonas | essen | o:sie~die Suppe | t:sofort', '*die Suppe | sein | x:noch heiß', 'Bei heißer Suppe wartet man eigentlich.', 0],
    ['Nele | helfen | d:ihrer Oma | l:im Garten', '@ | sein | x:müde', 'Wer müde ist, ruht sich eigentlich aus.', 1],
    ['Mia | finden | o:den Schlüssel | n:nicht', '@ | suchen | l:überall', 'Wer überall sucht, findet meistens etwas.', 1],
    ['Paul | spielen | l:draußen', 'es | regnen | a:in Strömen', 'Bei so viel Regen bleibt man eigentlich drinnen.', 0],
    ['*die Lampe | leuchten | n:nicht', 'Ben | einschalten | o:sie~die Lampe', 'Eine eingeschaltete Lampe ist sonst hell.', 1],
    ['Max | gewinnen | o:das Rennen', '@ | starten | a:als Letzter', 'Wer hinten beginnt, hat es besonders schwer.', 1],
    ['Opa | lesen | a:ohne Brille', '@ | sehen | a:schlecht', 'Mit schlechten Augen braucht man sonst eine Brille.', 1],
    ['Sophie | kommen | a:pünktlich', 'der Bus | haben | x:Verspätung', 'Bei Verspätung kommt man sonst zu spät.', 1],
    ['Finn | klettern | r:auf den Turm', '@ | haben | x:Höhenangst', 'Mit Höhenangst bleibt man eigentlich unten.', 1],
    ['die Katze | springen | r:auf den Tisch', '@ | dürfen | p:das | n:nicht', 'Verbotenes sollte sie eigentlich lassen.', 1],
    ['*das Fahrrad | quietschen | a:laut', 'Papa | ölen | o:es~das Fahrrad | t:täglich', 'Öl macht ein Rad eigentlich leise.', 1],
    ['*die Pflanze | wachsen | n:nicht', 'Emma | gießen | o:sie~die Pflanze | t:regelmäßig', 'Mit genug Wasser wird eine Pflanze sonst größer.', 0],
    ['Ben | essen | i:noch ein Eis', '@ | haben | x:Bauchschmerzen', 'Wem der Bauch wehtut, der isst eigentlich nichts Süßes.', 1],
    ['Jonas | vergessen | o:den Termin', 'ein Zettel=er | hängen | l:am Kühlschrank', 'Ein Zettel erinnert einen sonst.', 1],
    ['der Laden | sein | x:geschlossen', 'es | sein | x:erst drei Uhr', 'Am Nachmittag haben Läden meistens auf.', 1],
    ['Paul | weiterspielen | l:im Tor', 'das Knie | schmerzen | a:stark', 'Mit Schmerzen hört man eigentlich auf.', 1],
    ['Anna | sein | x:noch wach', 'es | sein | x:schon sehr spät', 'So spät schläft man eigentlich.', 1],
    ['+die Kinder | frieren | n:nicht', 'das Wasser | sein | x:eiskalt', 'In eiskaltem Wasser zittert man sonst.', 1],
    ['Tom | verlieren | o:die Partie', '@ | führen | t:lange', 'Wer lange vorn liegt, gewinnt meistens.', 1],
    ['Mama | arbeiten | t:heute', '@ | haben | x:Urlaub', 'Im Urlaub hat man eigentlich frei.', 1],
    ['Lena | verstehen | o:den Trick | n:nicht', '@ | sehen | o:ihn~den Trick | t:dreimal', 'Nach dreimal Zuschauen weiß man meistens Bescheid.', 1],
    ['*der Hund | bellen | t:weiter', 'Lea | streicheln | o:ihn~den Hund', 'Streicheln beruhigt einen Hund sonst.', 1],
  ];
  /** Bedingung (wenn): [was geschieht, wann] */
  D.WENN = [
    ['Finn | lesen | i:ein Buch', 'es | regnen | t:den ganzen Tag'],
    ['Mia | tragen | i:einen Helm', '@ | fahren | a:mit dem Rad'],
    ['der Hund | bellen | a:laut', 'der Postbote | kommen | r:ans Tor'],
    ['Oma | aufsetzen | o:ihre Brille', '@ | lesen | o:die Zeitung'],
    ['die Ampel | werden | x:grün', 'Tom | drücken | r:auf den Knopf'],
    ['das Eis | schmelzen | a:schnell', 'die Sonne | scheinen | a:kräftig'],
    ['Jonas | bekommen | x:rote Ohren', '@ | müssen | l:vorn | x:sprechen'],
    ['die Katze | verstecken | p:sich', 'es | donnern | a:laut'],
    ['Lena | trinken | i:warmen Tee', '@ | haben | x:Halsschmerzen'],
    ['Papa | singen | l:unter der Dusche', '@ | haben | x:gute Laune'],
    ['+die Kinder | spielen | l:in der Halle', 'der Rasen | sein | x:zu nass'],
    ['Ben | anziehen | i:Handschuhe', 'es | sein | l:draußen | x:eisig'],
    ['das Licht | angehen | a:von selbst', 'jemand | betreten | o:den Flur'],
    ['Emma | fragen | o:ihre Schwester', '@ | verstehen | i:eine Aufgabe | n:nicht'],
    ['der Lehrer | klatschen | r:in die Hände', 'die Klasse | sein | x:zu laut'],
    ['Paul | nehmen | o:den Aufzug', 'die Tasche | sein | x:sehr schwer'],
  ];
  /** Ziel (damit): [was jemand tut, was werden soll, nur für die Lücke: Wörter, die sicher nicht passen] */
  D.DAMIT = [
    ['Jonas | stellen | o:das Fahrrad~es | r:in den Keller', '*das Fahrrad | werden | n:nicht | x:nass', 1],
    ['Mia | stellen | o:den Wecker', '@ | verschlafen | n:nicht', 1],
    ['Papa | salzen | o:den Gehweg', 'niemand | ausrutschen | l:vor dem Haus', 1],
    ['Lea | flüstern | l:im Flur', 'das Baby | aufwachen | n:nicht', 1],
    ['Oma | aufschreiben | o:das Rezept', '@ | vergessen | o:es~das Rezept | n:nicht', 1],
    ['Ben | einschalten | o:das Licht', '@ | stolpern | l:im Keller | n:nicht', 1],
    ['der Trainer | pfeifen | a:laut', '+alle | zuhören', 0],
    ['Nele | anbinden | o:den Hund~ihn', '*der Hund | weglaufen | n:nicht', 1],
    ['Finn | wickeln | o:das Glas~es | r:in Papier', '*das Glas | zerbrechen | n:nicht', 1],
    ['Anna | üben | t:jeden Tag', '@ | spielen | o:das Lied | a:fehlerfrei', 0],
    ['Tom | mitnehmen | i:eine Karte', '@ | finden | o:den Weg', 0],
    ['die Feuerwehr | absperren | o:die Straße', 'niemand | kommen | r:in Gefahr', 1],
    ['Emma | einreiben | p:sich | r:mit Sonnencreme', '@ | bekommen | i:keinen Sonnenbrand', 1],
    ['Max | sprechen | a:langsam', 'sein Opa=er | verstehen | o:ihn', 0],
  ];
  /** gleichzeitig (während) */
  D.WAEHREND = [
    ['Papa | kochen | o:das Essen', 'Nele | decken | o:den Tisch'],
    ['Mama | lenken | o:das Auto', 'Tom | schlafen | l:auf dem Rücksitz'],
    ['Lea | üben | x:Klavier', 'ihr Bruder=er | spielen | l:im Hof'],
    ['Opa | mähen | o:den Rasen', 'Oma | pflücken | i:Kirschen'],
    ['Ben | halten | o:die Leiter', 'Papa | wechseln | o:die Lampe'],
    ['Emma | vorlesen | i:eine Geschichte', 'Jonas | malen | i:ein Bild'],
    ['der Regen | prasseln | r:aufs Dach', '+die Kinder | sitzen | l:im Zelt'],
    ['Max | suchen | o:die Karte', 'Leon | packen | o:den Rucksack'],
    ['die Klasse | singen | i:ein Lied', 'der Lehrer | spielen | x:Gitarre'],
    ['der Zug | stehen | l:im Bahnhof', 'Anna | kaufen | i:eine Breze'],
    ['Sophie | rühren | o:den Teig', 'Finn | einfetten | o:die Form'],
    ['die Tierärztin | untersuchen | o:den Hund~ihn', 'Mia | streicheln | o:ihn~den Hund'],
    ['die Suppe | kochen | l:auf dem Herd', 'Paul | schneiden | o:das Brot'],
    ['das Team | aufwärmen | p:sich', 'der Trainer | erklären | o:den Plan'],
  ];
  /** nacheinander (bevor): [zuerst, danach] */
  D.BEVOR = [
    ['Emma | putzen | p:sich~- | o:die Zähne', '@ | gehen | r:ins Bett'],
    ['Paul | waschen | p:sich~- | o:die Hände', '@ | setzen | p:sich | r:an den Tisch'],
    ['Lena | aufsetzen | o:den Helm', '@ | steigen | r:aufs Rad'],
    ['Tom | abschließen | o:die Tür', '@ | gehen | r:zur Schule'],
    ['die Pilotin | prüfen | o:die Instrumente', '@ | starten | o:das Flugzeug'],
    ['Oma | vorheizen | o:den Ofen', '@ | backen | o:den Kuchen'],
    ['Max | binden | o:seine Schuhe', '@ | laufen | r:zum Start'],
    ['Mia | fragen | o:ihre Eltern', '@ | einladen | o:ihre Freunde'],
    ['Jonas | aufwärmen | p:sich', '@ | sprinten | r:über den Platz'],
    ['Nele | anschauen | p:-~sich | o:den Stadtplan', '@ | gehen | r:zum Museum'],
    ['Papa | ausschalten | o:den Strom', '@ | reparieren | o:die Lampe'],
    ['Ben | lesen | o:die Spielregeln', '@ | aufbauen | o:das Spiel'],
    ['Sophie | holen | x:tief Luft', '@ | springen | r:ins Becken'],
    ['der Zauberer | zeigen | o:den leeren Hut', '@ | herausziehen | i:ein Kaninchen'],
  ];
  /** Vergangenheit (als): [Teil mit „als“, was da geschah, auch umgekehrt sinnvoll] */
  D.ALS = [
    ['der Wecker | klingeln | a:laut', 'Lena | schlafen | x:noch tief', 1],
    ['das Licht | ausgehen | t:plötzlich', 'wir | sitzen | l:im Keller', 1],
    ['Paul | öffnen | o:die Tür', 'eine Katze | huschen | r:ins Haus', 0],
    ['der Zug | einfahren | r:in den Bahnhof', '+die Leute | stehen | l:am Gleis', 1],
    ['Mia | aufwachen | t:am Morgen', 'der Garten | liegen | x:unter Schnee', 0],
    ['der Regen | aufhören | a:endlich', 'wir | gehen | r:zum See', 0],
    ['Ben | fallen | r:vom Rad', 'Emma | holen | x:Hilfe', 0],
    ['Opa | sein | x:zehn Jahre alt', '@ | leben | l:auf einem Bauernhof', 0],
    ['das Tor | fallen | t:kurz vor Schluss', '+die Fans | jubeln | a:laut', 0],
    ['die Lehrerin | betreten | o:das Klassenzimmer', '+alle | sitzen | l:auf ihren Plätzen', 1],
    ['Tom | heben | o:den Stein', 'ein Frosch=er | heraushüpfen', 0],
    ['der Vorhang | aufgehen | a:langsam', 'das Publikum | klatschen | a:begeistert', 0],
    ['es | klingeln | l:an der Haustür', 'Anna | telefonieren | l:im Flur', 1],
    ['Finn | schauen | r:aus dem Fenster', 'ein Reh=es | stehen | l:auf der Wiese', 0],
  ];
  /** aber: [erster Satz, Gegensatz, weitere ganze Lösungen] */
  D.ABER = [
    ['Paul | suchen | o:den Ball', '@ | finden | o:ihn~den Ball | n:nicht'],
    ['Lea | klingeln | l:an der Tür', 'niemand | aufmachen | '],
    ['Tom | haben | x:großen Hunger', 'der Kühlschrank | sein | x:leer'],
    ['Mia | mögen | i:Äpfel', '@ | essen | i:keine Birnen', ['Mia mag Äpfel, aber keine Birnen.', 'Mia mag Äpfel, aber Birnen isst sie keine.', 'Mia mag Äpfel, aber Birnen mag sie nicht.']],
    ['die Sonne | scheinen | t:heute', 'es | sein | x:sehr windig'],
    ['Ben | rufen | o:den Hund', '*der Hund | hören | n:nicht'],
    ['Emma | schreiben | i:eine Nachricht', 'Jonas | antworten | n:nicht'],
    ['der Film | sein | x:lustig', '@ | dauern | a:zu lange'],
    ['Opa | drücken | r:auf den Knopf', 'die Maschine | anspringen | n:nicht'],
    ['Max | schießen | r:aufs Tor', 'der Torwart | halten | o:den Ball'],
    ['Nele | wollen | x:schlafen', 'ihr Bruder=er | schnarchen | a:laut'],
    ['der Schlüssel | passen', 'die Tür | bleiben | x:zu'],
    ['Finn | warten | l:am Bahnhof', 'der Zug | kommen | n:nicht'],
    ['Anna | kennen | o:das Lied', '@ | vergessen | t:immer | o:den Text'],
  ];
  /** und */
  D.UND = [
    ['Papa | kochen | i:Nudeln', 'Nele | decken | o:den Tisch'],
    ['Lea | öffnen | o:das Fenster', '@ | hinausschauen | '],
    ['es | donnern | a:laut', 'der Regen | prasseln | r:aufs Dach'],
    ['Tom | nehmen | o:den Ball', '@ | laufen | r:auf den Platz'],
    ['Oma | erzählen | i:einen Witz', '+alle | lachen | a:laut'],
    ['Mia | spielen | x:Gitarre', '@ | singen | t:dazu'],
    ['der Vorhang | aufgehen', 'das Stück | beginnen'],
    ['Finn | holen | i:ein Seil', '@ | knoten | o:es | r:an den Baum'],
    ['die Glocke | läuten', '+die Kinder | rennen | r:hinaus'],
    ['Emma | ausblasen | o:die Kerzen', '@ | anschneiden | o:den Kuchen'],
    ['Max | werfen | o:den Ball', 'der Hund | fangen | o:ihn~den Ball'],
    ['der Zug | halten', '+viele Leute | aussteigen'],
    ['Jonas | falten | o:das Blatt', '@ | abschneiden | i:eine Ecke'],
    ['der Fuchs | hören | i:ein Geräusch', '@ | weglaufen | a:schnell'],
  ];
  /** drei Sätze, zwei Bindewörter: [wer, erste Handlung, zweite Handlung, Grund] */
  D.DREI = [
    ['Max', 'bleiben | r:zu Hause', 'lesen | i:ein Buch', '@ | haben | t:heute | x:Fieber'],
    ['Emma', 'aufstehen | a:früh', 'packen | o:den Rucksack', '@ | machen | t:heute | i:einen Ausflug'],
    ['Tom', 'holen | i:einen Eimer', 'aufwischen | o:das Wasser', 'das Aquarium | haben | i:ein Loch'],
    ['Lea', 'schließen | o:das Fenster', 'anziehen | i:einen Pulli', 'es | ziehen | l:im Zimmer'],
    ['Papa', 'anhalten | o:das Auto', 'aussteigen', 'ein Reifen=er | verlieren | x:Luft'],
    ['Nele', 'setzen | p:sich | r:ans Fenster', 'warten | a:gespannt', 'ihre Cousine | kommen | t:heute | x:zu Besuch'],
    ['Ben', 'ausschalten | o:den Fernseher', 'machen | o:seine Hausaufgaben', '@ | wollen | t:später | x:schwimmen gehen'],
    ['Oma', 'aufsetzen | o:ihren Hut', 'öffnen | o:den Sonnenschirm', 'die Sonne | brennen | a:heiß'],
    ['Jonas', 'nehmen | i:eine Taschenlampe', 'gehen | r:in den Keller', 'der Strom | sein | t:plötzlich | x:weg'],
    ['Mia', 'verbinden | o:die Pfote', 'beruhigen | o:den Hund', '@ | wollen | t:später | x:Tierärztin werden'],
    ['der Torwart', 'springen | r:in die Ecke', 'halten | o:den Ball', '@ | kennen | o:den Trick'],
    ['Anna', 'einpacken | i:warme Socken', 'mitnehmen | o:ihren Schlafsack', '@ | übernachten | t:heute | l:im Zelt'],
    ['Leon', 'anrufen | o:die Tierärztin', 'beschreiben | o:die Wunde', 'seine Katze | humpeln | t:seit gestern'],
    ['Sophie', 'leeren | o:die Spardose', 'zählen | o:die Münzen', '@ | wollen | i:ein Geschenk | x:kaufen'],
    ['die Klasse', 'malen | i:Plakate', 'üben | i:Lieder', 'die Schule | feiern | t:bald | i:ein Fest'],
    ['Paul', 'flicken | o:den Reifen', 'ölen | o:die Kette', '@ | planen | i:eine lange Radtour'],
    ['Finn', 'schließen | o:das Buch', 'löschen | o:das Licht', '@ | sein | x:furchtbar müde'],
    ['die Kapitänin', 'ändern | o:den Kurs', 'warnen | o:die Mannschaft', 'ein Sturm=er | aufziehen'],
    ['Lena', 'schreiben | i:eine Liste', 'gehen | r:zum Markt', 'der Kühlschrank | sein | x:fast leer'],
    ['Opa', 'streuen | i:Salz', 'warnen | o:die Nachbarn', 'es | sein | l:vor dem Haus | x:spiegelglatt'],
  ];

  /* ======================= Satzanfänge ======================= */
  /** Anfänge für den nächsten Schritt (alle passen vor jede Handlung) und Anfänge nur für den letzten Schritt */
  D.WEITER = ['Danach', 'Anschließend', 'Nun', 'Jetzt', 'Kurz darauf', 'Sofort', 'Gleich darauf', 'Schließlich', 'Später', 'Bald darauf', 'Als Nächstes', 'Im Anschluss', 'Daraufhin', 'Kurz danach', 'Gleich danach',
    'Wenig später', 'Etwas später', 'Nach einer Weile', 'Im nächsten Schritt', 'Endlich', 'Bald', 'Direkt danach', 'Nach kurzer Zeit'];
  D.ENDE = ['Zum Schluss', 'Zuletzt', 'Am Ende', 'Am Schluss', 'Zu guter Letzt', 'Zum Abschluss', 'Ganz zum Schluss'];
  D.BEGINN = ['Zuerst', 'Zunächst', 'Als Erstes', 'Am Anfang', 'Zu Beginn'];
  /** Lücke mit Tageszeiten und Orten: [Text mit ___, richtig, falsch, falsch, Tipp, warum das erste/zweite nicht passt] */
  D.ANFANGLUECKE = [
    ['Am Morgen packen wir die Rucksäcke. ___ wandern wir los. Am Abend sind wir müde.', 'Kurz darauf', 'Am Morgen', 'Gestern', 'Der Anfang soll neu sein und zum selben Tag passen.'],
    ['Um acht Uhr beginnt der Unterricht. ___ gehen wir in die Pause. Mittags ist die Schule aus.', 'Später', 'Um acht Uhr', 'Letztes Jahr', 'Der Anfang soll neu sein und zum selben Vormittag passen.'],
    ['Im Hof steht ein alter Brunnen. ___ sitzt eine dicke Kröte. Sie blinzelt uns an.', 'Neben ihm', 'Im Hof', 'Übermorgen', 'Der neue Anfang sagt, wo etwas sitzt, aber mit anderen Wörtern.'],
    ['Am Montag regnete es nur. ___ schien endlich die Sonne. Da liefen alle hinaus.', 'Am Dienstag', 'Am Montag', 'Morgen', 'Danach kommt ein neuer Tag, und alles ist schon vorbei.'],
    ['Vor dem Spiel sind alle nervös. ___ jubeln die Sieger. Auf dem Heimweg singen sie noch.', 'Nach dem Spiel', 'Vor dem Spiel', 'Früher', 'Wann steht fest, wer gewonnen hat?'],
    ['Im Winter ruht der Garten. ___ blühen die ersten Krokusse. Im Sommer reifen die Kirschen.', 'Im Frühling', 'Im Winter', 'Gestern', 'Welche Jahreszeit liegt zwischen den beiden anderen?'],
    ['Zuerst wäscht Tom die Äpfel. ___ schneidet er sie klein. Zuletzt legt er sie in eine Schüssel.', 'Danach', 'Zuerst', 'Früher', 'Das ist der mittlere Schritt.'],
  ];
  /** Abläufe: [wer, Zeit, erster Satz, vier Schritte, welche Schritte dürfen für „drei Sätze“ fehlen]. Der letzte Schritt ist immer das Ende. */
  D.ABLAUF = [
    ['ich', 'pr', 'Zuerst verrühre ich Mehl und Eier.', ['dazugießen | o:die Milch', 'erhitzen | o:die Pfanne', 'backen | o:den Teig', 'streuen | i:Zucker | r:darauf'], '10'],
    ['wir', 'pt', 'Am Morgen trafen wir uns am Bahnhof.', ['fahren | r:nach Nürnberg', 'besuchen | o:den Tiergarten', 'essen | i:ein Eis', 'zurückfahren'], '210'],
    ['Paul', 'pr', 'Paul will Äpfel ernten.', ['holen | o:die Leiter', 'klettern | r:auf den Baum', 'füllen | o:den Korb', 'tragen | o:ihn~den Korb | r:ins Haus'], '01'],
    ['ich', 'pr', 'Zuerst lege ich ein Blatt Papier hin.', ['falten | o:die lange Seite', 'knicken | o:die Spitzen', 'glätten | o:die Flügel', 'werfen | o:den Flieger'], '012'],
    ['Lea', 'pt', 'Lea machte am Samstag einen Versuch.', ['füllen | i:Wasser | r:ins Glas', 'schütten | i:Salz | r:dazu', 'rühren | a:kräftig', 'aufschreiben | o:das Ergebnis'], '12'],
    ['wir', 'pr', 'Zuerst suchen wir einen Platz für das Zelt.', ['ausbreiten | o:die Plane', 'aufstellen | o:die Stangen', 'einschlagen | o:die Heringe', 'holen | o:die Schlafsäcke'], '012'],
    ['Emma', 'pr', 'Emma pflanzt eine Tomate.', ['füllen | i:Erde | r:in den Topf', 'graben | i:ein kleines Loch', 'einsetzen | o:die Pflanze', 'gießen | o:alles'], '01'],
    ['ich', 'pt', 'Am Nachmittag räumte ich mein Zimmer auf.', ['sortieren | o:die Bücher', 'einsammeln | o:die Stifte', 'saugen | o:den Teppich', 'öffnen | o:das Fenster'], '012'],
    ['der Detektiv', 'pt', 'Der Detektiv betrat leise das Haus.', ['untersuchen | o:die Tür', 'fotografieren | o:die Spuren', 'befragen | o:den Nachbarn', 'lösen | o:den Fall'], '012'],
    ['wir', 'pt', 'Im Herbst bauten wir einen Drachen.', ['zuschneiden | o:das Papier', 'befestigen | o:die Leisten', 'anknoten | o:die Schnur', 'laufen | r:aufs Feld'], '012'],
    ['Ben', 'pr', 'Ben hat einen platten Reifen.', ['ausbauen | o:den Schlauch', 'suchen | o:das Loch', 'aufkleben | o:den Flicken', 'aufpumpen | o:den Reifen'], '01'],
    ['Mia', 'pt', 'Mia hatte am Abend Hunger.', ['nehmen | i:zwei Scheiben Brot', 'schneiden | i:eine Tomate', 'legen | i:Käse | r:darauf', 'essen | o:alles | l:am Fenster'], '12'],
    ['wir', 'pr', 'Zuerst bilden wir zwei Mannschaften.', ['erklären | o:die Regeln', 'verteilen | o:die Trikots', 'auslosen | o:die Seiten', 'anpfeifen | o:das Spiel'], '012'],
    ['Opa', 'pt', 'Opa wollte eine Suppe kochen.', ['schälen | o:die Kartoffeln', 'schneiden | o:die Möhren', 'kochen | o:alles | l:im Topf', 'probieren | i:einen Löffel'], '01'],
    ['ich', 'pr', 'Zuerst wähle ich ein Thema für mein Referat.', ['suchen | i:Bücher', 'lesen | o:das Wichtigste', 'schreiben | i:Stichwörter | r:auf Karten', 'üben | o:den Vortrag'], '012'],
    ['Sophie', 'pr', 'Sophie bastelt ein Geschenk.', ['bemalen | o:die Schachtel', 'füllen | o:die Schachtel~sie | r:mit Keksen', 'binden | i:eine Schleife | r:darum', 'schreiben | i:eine Karte'], '02'],
    ['Lena', 'pt', 'Lena kam durchnässt nach Hause.', ['ausziehen | o:die nassen Schuhe', 'abtrocknen | p:sich', 'trinken | i:heißen Tee', 'schlüpfen | r:ins Bett'], '012'],
  ];
  /** kurzer Satz mit zwei beweglichen Teilen (der Anfang wird vorgegeben) */
  D.UMSTELLEN = [
    'Ben | spielen | t:am Nachmittag | i:Fußball', 'Lea | finden | l:im Garten | i:eine Feder', 'Paul | lesen | t:am Abend | i:einen Krimi', 'Oma | kaufen | l:auf dem Markt | i:Blumen',
    'Nele | übernachten | t:heute | l:bei Oma', 'der Zug | halten | t:um zwei Uhr | l:in Ulm', 'Tom | baden | t:im Sommer | l:im Fluss', 'Anna | hören | t:nachts | i:ein Geräusch',
    'Max | trainieren | t:jeden Dienstag | l:in der Halle', 'Papa | parken | t:morgens | l:am Bahnhof', 'Mia | sehen | l:am Himmel | i:einen Ballon', 'Jonas | suchen | l:unter dem Bett | o:seine Socken',
    'Emma | treffen | t:nach der Schule | i:ihre Cousine', 'Finn | bauen | l:im Sand | i:einen Tunnel', 'Leon | essen | t:in der Pause | i:einen Apfel', 'Sophie | malen | l:am Fenster | i:ein Bild',
    'die Eule | jagen | t:in der Nacht | i:Mäuse', 'der Bäcker | backen | t:früh am Morgen | i:Brezen', 'Opa | schlafen | t:mittags | l:auf dem Sofa', 'die Klasse | singen | t:am Freitag | l:in der Aula',
    'Ben | verlieren | l:im Bus | i:seinen Schal', 'Lena | füttern | t:vor dem Frühstück | o:die Katze',
  ];
  /** zweiten Satz neu beginnen: [Satz davor, Satz mit derselben Person, Tipp] */
  D.NEUBEGINN = [
    ['Mia kommt aus der Schule.', 'Mia | machen | t:um drei Uhr | o:ihre Hausaufgaben', 'Wann macht sie das? Damit kannst du anfangen.'],
    ['Der Igel verlässt sein Nest.', 'der Igel | fressen | l:unter der Hecke | i:einen Käfer', 'Wo frisst er? Damit kannst du anfangen.'],
    ['Leon wohnt im dritten Stock.', 'Leon | züchten | l:auf dem Balkon | i:Tomaten', 'Wo wachsen sie? Damit kannst du anfangen.'],
    ['Die Bäckerin steht sehr früh auf.', 'die Bäckerin | öffnen | t:um sechs Uhr | o:den Laden', 'Um welche Zeit? Damit kannst du anfangen.'],
    ['Finn hat ein neues Fernglas.', 'Finn | beobachten | t:jeden Abend | i:Fledermäuse', 'Wie oft tut er das? Damit kannst du anfangen.'],
    ['Der Kapitän steht am Steuer.', 'der Kapitän | entdecken | l:am Horizont | i:eine Insel', 'Wo sieht er sie? Damit kannst du anfangen.'],
    ['Sophie spielt Trompete.', 'Sophie | üben | t:am Sonntag | l:im Keller', 'Wann oder wo übt sie? Damit kannst du anfangen.'],
    ['Das Eichhörnchen sammelt Nüsse.', 'das Eichhörnchen | vergraben | o:sie~die Nüsse | l:unter dem Baum', 'Wo landen die Nüsse? Damit kannst du anfangen.'],
    ['Jonas liebt Rätsel.', 'Jonas | lösen | t:im Zug | i:ein Kreuzworträtsel', 'Wo oder wann löst er es? Damit kannst du anfangen.'],
    ['Opa hat eine Werkstatt.', 'Opa | reparieren | l:dort | i:alte Radios', 'Ein kurzes Wort im Satz sagt, an welchem Ort das ist.'],
    ['Emma ist eine gute Schwimmerin.', 'Emma | gewinnen | t:im Mai | i:einen Pokal', 'In welchem Monat? Damit kannst du anfangen.'],
    ['Die Katze schleicht herum.', 'die Katze | schlafen | t:später | l:in der Sonne', 'Wann oder wo? Damit kannst du anfangen.'],
    ['Paul geht gern in den Wald.', 'Paul | sammeln | t:im Herbst | i:Kastanien', 'In welcher Jahreszeit? Damit kannst du anfangen.'],
    ['Die Lehrerin kommt herein.', 'die Lehrerin | schreiben | l:an die Tafel | i:ein Rätsel', 'Wohin schreibt sie? Damit kannst du anfangen.'],
    ['Max reist gern.', 'Max | fahren | t:in den Ferien | r:ans Meer', 'Wann fährt er? Damit kannst du anfangen.'],
    ['Der Hund wartet an der Tür.', 'der Hund | laufen | t:gleich | r:in den Park', 'Wann oder wohin läuft er? Damit kannst du anfangen.'],
    ['Nele sucht ihre Handschuhe.', 'Nele | finden | o:sie~die Handschuhe | l:im Rucksack', 'Wo sind sie? Damit kannst du anfangen.'],
    ['Die Forscherin steigt in die Höhle.', 'die Forscherin | entdecken | l:an der Wand | i:alte Zeichnungen', 'Wo sind sie zu sehen? Damit kannst du anfangen.'],
  ];
  /** Geschichten in der Ich-Form: [Zeit, erster Satz, drei Sätze mit je zwei beweglichen Teilen (dazu Tipp)] */
  D.ICHTEXT = [
    ['pr', 'Ich stehe auf.', ['essen | l:in der Küche | a:schnell | i:ein Brot', 'Wo isst du? Stell das nach vorn.'], ['putzen | p:mir~- | t:danach | a:gründlich | o:die Zähne', 'Wann und wie tust du das?'], ['suchen | l:im Flur | a:hektisch | o:meine Schuhe', 'Wo suchst du? Oder wie?']],
    ['pr', 'Ich gehe die Treppe hinunter.', ['finden | l:im Keller | a:plötzlich | i:eine alte Kiste', 'Wo? Oder wie kam es?'], ['öffnen | a:vorsichtig | l:unter der Lampe | o:den Deckel', 'Wie öffnest du ihn? Oder wo?'], ['entdecken | a:staunend | l:auf dem Boden | i:drei Münzen', 'Wie entdeckst du sie? Oder wo liegen sie?']],
    ['pt', 'Ich kam zu spät zum Bus.', ['warten | a:ungeduldig | l:an der Haltestelle', 'Wo hast du gewartet? Oder wie?'], ['lesen | t:währenddessen | l:auf der Bank | i:einen Comic~ein Comic', 'Wann hast du gelesen? Oder wo?'], ['einsteigen | t:zehn Minuten später | a:erleichtert', 'Wann bist du eingestiegen? Oder wie?']],
    ['pt', 'Ich durfte im Baumhaus schlafen.', ['hören | t:um Mitternacht | l:über mir | i:ein Kratzen', 'Um welche Zeit? Oder wo?'], ['anknipsen | a:zitternd | t:sofort | o:die Lampe', 'Wie warst du? Oder wann war das?'], ['sehen | l:auf dem Dach | t:nur kurz | i:einen Marder', 'Wo saß er? Oder wie lange?']],
    ['pr', 'Ich trainiere für das Turnier.', ['laufen | t:jeden Morgen | l:im Park | i:drei Runden', 'Wie oft? Oder wo?'], ['werfen | t:nachmittags | l:in der Halle | i:hundert Bälle', 'Wo oder wann?'], ['fallen | t:abends | a:todmüde | r:ins Bett', 'Wann? Oder wie?']],
    ['pt', 'Ich hatte mich im Wald verlaufen.', ['rufen | a:laut | t:immer wieder | x:um Hilfe', 'Wie hast du gerufen? Oder wie oft?'], ['entdecken | t:nach einer Stunde | l:am Bach | i:einen Wegweiser', 'Wann? Oder wo?'], ['laufen | a:erleichtert | t:sofort | r:zur Hütte', 'Wie warst du? Oder wohin ging es?']],
    ['pr', 'Ich helfe Opa im Garten.', ['gießen | t:zuerst | l:hinter dem Haus | o:die Bohnen', 'Was geschieht am Anfang? Oder wo?'], ['pflücken | t:später | l:am Zaun | i:Himbeeren', 'Wann? Oder wo?'], ['naschen | a:heimlich | t:zwischendurch | i:die größten', 'Wie naschst du? Oder wann?']],
    ['pt', 'Ich stand zum ersten Mal auf der Bühne.', ['vergessen | t:am Anfang | a:beinahe | o:meinen Text', 'Wann war das?'], ['sehen | l:in der ersten Reihe | t:zum Glück | o:meine Schwester', 'Wo saß sie?'], ['verbeugen | t:am Schluss | a:stolz | p:sich', 'Wann? Oder wie?']],
    ['pt', 'Ich fand einen kranken Igel.', ['legen | a:behutsam | t:gleich | o:ihn~den Igel | r:in einen Korb', 'Wie hast du das gemacht? Oder wann?'], ['anrufen | t:danach | l:zu Hause | o:die Tierärztin', 'Wann? Oder wo?'], ['füttern | t:drei Wochen lang | a:geduldig | o:ihn~den Igel', 'Wie lange? Oder wie?']],
    ['pr', 'Ich baue einen Roboter.', ['festschrauben | l:am Schreibtisch | a:konzentriert | o:die Räder', 'Wo arbeitest du? Oder wie?'], ['verbinden | t:anschließend | a:sorgfältig | o:die Kabel', 'Wann? Oder wie?'], ['testen | t:am Abend | l:im Flur | o:den Motor', 'Wann? Oder wo?']],
    ['pt', 'Ich paddelte mit Papa über den See.', ['sehen | l:unter dem Boot | a:deutlich | i:einen Hecht', 'Wo war der Fisch?'], ['fallen | t:plötzlich | a:kopfüber | r:ins Wasser', 'Wie kam das?'], ['schwimmen | a:prustend | t:sofort | r:ans Ufer', 'Wie? Oder wohin?']],
    ['pt', 'Ich probierte das neue Skateboard aus.', ['rollen | t:zuerst | a:langsam | r:über den Hof', 'Wann war das? Oder wie?'], ['üben | t:den ganzen Nachmittag | l:vor der Garage | i:einen Sprung', 'Wie lange? Oder wo?'], ['landen | t:beim letzten Versuch | a:sicher | r:auf dem Brett', 'Bei welchem Versuch? Oder wie?']],
    ['pr', 'Ich sitze im Zelt.', ['hören | l:draußen | t:die ganze Zeit | i:Schritte', 'Wo sind sie? Oder wie lange?'], ['anhalten | a:vor Schreck | t:kurz | o:die Luft', 'Warum tust du das? Oder wie lange?'], ['erkennen | t:nach einer Weile | l:am Eingang | o:unseren Hund', 'Wann? Oder wo?']],
    ['pt', 'Ich backte allein einen Kuchen.', ['verwechseln | l:am Regal | t:leider | i:Zucker und Salz', 'Wo ist das passiert? Oder war das gut?'], ['bemerken | t:erst am Tisch | a:erschrocken | o:den Fehler', 'Wann? Oder wie?'], ['backen | t:am nächsten Tag | a:ganz konzentriert | i:einen neuen', 'Wann? Oder wie?']],
  ];
  /** Geschichten für zwei Sätze: [wer, Zeit, erster Satz, drei Sätze, welche Paare] */
  D.TEXT5 = [
    ['wir', 'pr', 'Wir fahren zum See.', ['bauen | l:am Ufer | i:eine Sandburg', 'essen | t:mittags | i:Nudelsalat', 'springen | t:später | r:vom Steg'], 'Such im ersten Satz den Ort, im zweiten die Zeit.'],
    ['der Zauberer', 'pr', 'Der Zauberer betritt die Bühne.', ['zerreißen | t:zuerst | i:ein Tuch', 'ziehen | l:aus dem Hut | i:ein Kaninchen', 'verbeugen | p:sich | t:am Ende'], 'Zwei verschiedene Anfänge. Ort oder Zeit helfen.'],
    ['Lena', 'pr', 'Lena macht eine Radtour.', ['pflücken | l:am Waldrand | i:Beeren', 'treffen | l:auf der Brücke | i:einen Angler', 'ausruhen | p:sich | t:abends'], ''],
    ['die Klasse', 'pr', 'Die Klasse besucht die Burg.', ['sehen | l:im Turm | i:alte Rüstungen', 'zeichnen | l:im Hof | o:den Brunnen', 'heimfahren | t:um vier Uhr'], ''],
    ['der Affe', 'pr', 'Der Affe ist sehr geschickt.', ['klettern | t:morgens | r:auf den Felsen', 'öffnen | a:mit einem Stein | i:Nüsse', 'schlafen | t:nachts | l:in einem Netz'], ''],
    ['Tom', 'pr', 'Tom feiert Geburtstag.', ['bekommen | t:am Morgen | i:ein Fernrohr', 'spielen | l:im Garten | i:Verstecken', 'zählen | t:nachts | i:Sterne'], ''],
    ['wir', 'pt', 'Wir machten eine Nachtwanderung.', ['hören | l:im Wald | i:einen Uhu', 'sehen | l:am Teich | i:Glühwürmchen', 'trinken | t:zum Schluss | i:Kakao'], ''],
    ['Oma', 'pr', 'Oma reist nach Hamburg.', ['besichtigen | l:am Hafen | i:ein Segelschiff', 'essen | t:mittags | i:Fisch', 'schreiben | t:abends | i:Postkarten'], ''],
    ['der Fuchs', 'pr', 'Der Fuchs hat Junge.', ['jagen | t:in der Dämmerung | i:Mäuse', 'verstecken | l:im Laub | o:die Beute', 'schlafen | t:tagsüber | l:im Bau'], ''],
    ['Ben', 'pt', 'Ben war mit Papa im Stadion.', ['kaufen | l:am Eingang | i:einen Schal', 'mitsingen | t:in der Pause | a:laut', 'jubeln | t:kurz vor Schluss'], ''],
    ['die Reporterin', 'pr', 'Die Reporterin hat viel zu tun.', ['befragen | l:auf dem Marktplatz | i:Leute', 'machen | l:vor dem Rathaus | i:Fotos', 'schreiben | t:am Abend | i:einen Bericht'], ''],
    ['wir', 'pr', 'Wir ziehen in ein neues Haus.', ['streichen | t:am Montag | o:die Wände', 'schleppen | t:nach dem Frühstück | i:Kisten | r:in den Keller', 'kennenlernen | t:am Wochenende | o:die Nachbarn'], ''],
    ['Emma', 'pr', 'Emma arbeitet beim Tierarzt mit.', ['wiegen | l:im Wartezimmer | i:einen Dackel', 'halten | l:am Tisch | i:eine Katze', 'aufräumen | t:am Ende | o:die Schränke'], ''],
    ['der Bär', 'pr', 'Der Bär erwacht aus dem Winterschlaf.', ['kratzen | p:sich | l:am Baum', 'fangen | l:im Fluss | i:Lachse', 'suchen | t:am Abend | i:Beeren'], ''],
  ];
  /** längere Geschichten für zwei Sätze (Vergangenheit) */
  D.TEXT8 = [
    ['ich', 'pt', 'Ich schlich durch den dunklen Flur.', ['hören | l:hinter der Tür | i:ein leises Kratzen', 'öffnen | a:mit zitternden Händen | o:die Tür', 'erblicken | l:auf der Fußmatte | i:einen nassen Kater'], 'Wo war das Kratzen? Wie hast du die Tür geöffnet?'],
    ['der Fuchs', 'pt', 'Der Fuchs lief über die Wiese.', ['entdecken | l:am Zaun | i:ein Loch', 'verschwinden | a:mit einem Satz | l:im Hühnerhof', 'fliehen | t:beim ersten Bellen | r:in den Wald'], 'Wo? Und wie schnell?'],
    ['ich', 'pt', 'Ich saß allein am Lagerfeuer.', ['bemerken | l:zwischen den Bäumen | i:zwei gelbe Augen', 'greifen | a:ohne einen Laut | r:nach der Lampe', 'erkennen | l:im hellen Licht | i:einen jungen Waschbären'], ''],
    ['Nele', 'pt', 'Nele kletterte auf den Dachboden.', ['finden | l:unter alten Decken | i:eine kleine Truhe', 'heben | a:mit klopfendem Herzen | o:den Deckel', 'halten | t:einen Augenblick später | i:ein vergilbtes Tagebuch | r:in der Hand'], ''],
    ['ich', 'pt', 'Ich tauchte zum ersten Mal im Meer.', ['sehen | l:neben einem Felsen | i:einen bunten Fisch', 'folgen | a:mit langsamen Bewegungen | d:einer Schildkröte', 'auftauchen | t:nach einer halben Minute | l:neben dem Boot'], ''],
    ['der Ritter', 'pt', 'Der Ritter ritt durch den Nebel.', ['treffen | l:vor der Zugbrücke | i:einen alten Mann', 'teilen | a:ohne Zögern~ohne zu zögern | o:sein Brot | r:mit ihm', 'erreichen | t:bei Sonnenaufgang | o:die verlassene Burg'], ''],
    ['Leon', 'pt', 'Leon stand zitternd auf dem Sprungbrett.', ['hören | l:unter sich | o:die Rufe seiner Freunde', 'springen | a:mit geschlossenen Augen | r:ins Becken', 'auftauchen | t:wenige Sekunden später | a:stolz'], ''],
    ['ich', 'pt', 'Ich wachte mitten in der Nacht auf.', ['sehen | l:durch das offene Fenster | i:einen hellen Schein', 'laufen | a:auf nackten Füßen | r:in den Garten', 'stehen | l:im nassen Gras | a:staunend | r:vor einem Igel'], ''],
    ['die Kommissarin', 'pt', 'Die Kommissarin untersuchte das leere Zimmer.', ['bemerken | l:auf dem Fensterbrett | i:einen schmutzigen Abdruck', 'vergleichen | a:mit einer Lupe | o:die Spuren', 'verhaften | t:noch am selben Abend | o:den Täter'], ''],
    ['Mia', 'pt', 'Mia hielt den Brief in der Hand.', ['erkennen | l:auf dem Umschlag | o:die Schrift ihres Bruders', 'aufreißen | a:voller Neugier | o:das Papier', 'vorlesen | t:beim Abendessen | o:den Brief'], ''],
    ['ich', 'pt', 'Ich hatte meinen Hund im Park verloren.', ['suchen | l:hinter jedem Busch | o:ihn~den Hund', 'rufen | a:mit lauter Stimme | o:seinen Namen', 'finden | t:nach zwei Stunden | o:ihn~den Hund | l:am Ententeich'], ''],
    ['der Kapitän', 'pt', 'Der Kapitän blickte auf die dunklen Wolken.', ['steuern | a:mit sicherer Hand | o:das Schiff | r:nach Norden', 'entdecken | l:hinter den Wellen | i:ein blinkendes Licht', 'erreichen | t:kurz vor Mitternacht | o:den Hafen'], ''],
    ['Finn', 'pt', 'Finn verirrte sich im Maisfeld.', ['steigen | a:mit letzter Kraft | r:auf einen Stein', 'sehen | l:am Rand des Feldes | o:seine Schwester', 'laufen | a:so schnell wie möglich | r:zu ihr'], ''],
    ['ich', 'pt', 'Ich übernachtete im Museum.', ['hören | l:im Saal der Dinosaurier | i:ein tiefes Brummen', 'leuchten | a:mit klopfendem Herzen | r:in jede Ecke', 'entdecken | l:hinter dem Skelett | o:den schnarchenden Wächter'], ''],
  ];
  /** überraschend: „Dann …“ durch einen Anfang ersetzen, der überrascht */
  D.UEBERRASCHUNG = ['Plötzlich', 'Auf einmal', 'Unerwartet', 'Mit einem Mal', 'Da', 'Überraschend', 'Ganz plötzlich', 'Völlig unerwartet', 'Aus heiterem Himmel', 'Ohne Vorwarnung', 'Schlagartig', 'Urplötzlich', 'Wie aus dem Nichts', 'In diesem Moment', 'In diesem Augenblick', 'Mit einem Schlag', 'Ganz unerwartet'];
  D.SCHLUSS = ['Schließlich', 'Endlich', 'Zum Schluss', 'Am Ende', 'Zuletzt', 'Am Schluss', 'Zu guter Letzt', 'Ganz zum Schluss', 'Letztendlich', 'Zum Abschluss'];
  D.PLOETZLICH = ['ein Reh=es | springen | r:auf den Weg', 'das Licht | ausgehen | l:im ganzen Haus', 'eine Hand=sie | greifen | r:nach meiner Schulter', 'der Boden | wackeln | l:unter uns', 'ein Blitz=er | zucken | r:über den Himmel', 'die Tür | zufallen | l:hinter mir',
    'ein Schrei=er | dringen | r:durch die Nacht', 'der Motor | ausfallen | l:mitten auf dem See', 'eine Welle=sie | umwerfen | o:unser Boot', 'das Seil | reißen | l:über der Schlucht', 'ein Schatten=er | huschen | r:über die Wand', 'der Hund | rennen | r:in den Wald',
    'die Musik | verstummen | l:im Saal', 'ein Ast=er | brechen | l:über unseren Köpfen', 'das Pferd | dastehen | a:ohne Reiter', 'eine Stimme=sie | rufen | o:meinen Namen', 'der Vorhang | bewegen | p:sich', 'ein Ball=er | fliegen | r:durch die Scheibe', 'der Aufzug | steckenbleiben | l:im zweiten Stock', 'die Schlange | heben | o:den Kopf'];
  D.ENDLICH = ['wir | ankommen | a:müde | l:zu Hause', 'wir | finden | o:den Ausgang | l:hinter dem Felsen', 'der Bus | zurückbringen | o:alle | r:zur Schule', 'die Polizei | fassen | o:den Dieb', 'Mia | halten | o:den Pokal | r:in den Händen', 'der Regen | aufhören', 'wir | sitzen | a:satt | l:am Tisch',
    'Paul | einschlafen | l:in der Hängematte', 'die Feuerwehr | retten | o:die Katze', '+alle | lachen | r:über den Streich', 'das Schiff | einlaufen | r:in den Hafen', 'der Drache | schweben | l:hoch über dem Feld', 'Opa | löschen | o:das Lagerfeuer', 'wir | hinterherwinken | d:dem Zug',
    'Ben | versöhnen | p:sich | r:mit seinem Bruder', '+die Gäste | gehen | a:zufrieden | r:nach Hause', 'der Igel | verschwinden | l:im Gebüsch', 'Lea | umarmen | o:ihre Freundin', 'das Rätsel | sein | x:gelöst', 'die Sonne | untergehen | l:hinter den Bergen', 'wir | abschließen | o:die Hütte'];

  /* ======================= Treffende Verben ======================= */
  /** regelmäßige Verben ohne eigene Zeile: „:s“ mit sein, „:b“ mit haben oder sein, „an.starren“ = trennbar */
  D.SCHWACH = `schlendern:s bummeln:b stampfen:b trampeln:b spazieren:s hasten:s eilen:s hetzen:b flitzen:s rasen:s sausen:s stürmen:b düsen:s trödeln:b flanieren:b zuckeln:s zockeln:s tappen:s tapsen:s poltern:b stapfen:s trotten:s
    trippeln:s tippeln:s tänzeln:b wuseln:s hinken:b marschieren:s stolzieren:s torkeln:s taumeln:s schwanken:b wanken:b hüpfen:s hopsen:s krabbeln:s robben:s balancieren:s staksen:s stelzen:s waten:s watscheln:s schlurfen:s latschen:s
    galoppieren:s traben:s preschen:s spurten:s kraxeln:s flüchten:s strömen:s rauschen:b pirschen:s tuckern:s jammern klagen seufzen schluchzen heulen murmeln wispern tuscheln hauchen raunen kreischen grölen johlen kichern scherzen prahlen protzen
    schimpfen drohen meckern maulen murren brummen knurren nörgeln stöhnen mahnen ermahnen fordern verlangen behaupten beteuern erwidern loben schwärmen trösten ermutigen betteln flehen danken gratulieren berichten
    verkünden melden warnen gähnen wimmern glucksen prusten necken trällern strahlen staunen zweifeln stammeln stottern beichten fauchen zischen toben krächzen lauschen spähen lugen linsen schielen starren stieren glotzen blinzeln
    mustern studieren begutachten inspizieren überwachen beaufsichtigen verpassen betrachten fixieren sichten bewachen erspähen gucken blicken an.starren an.funkeln an.lächeln an.schalten ab.schalten verputzen verdrücken mampfen futtern
    vertilgen verspeisen kosten speisen tafeln schmausen schlemmen knabbern mümmeln nagen schlürfen löffeln schlecken lecken lutschen kauen nippen rupfen ab.schmecken stibitzen plündern knacken schmatzen heim.kehren:s
    plätschern krachen:b knistern säuseln summen brausen tosen fegen:b pochen trommeln hämmern tippen lodern flackern glimmen schmunzeln nuscheln lallen brabbeln hecheln keuchen schnaufen japsen straucheln:b kritzeln schmieren krakeln drucken
    rieseln:s gluckern tröpfeln:b schütten nieseln funkeln blinken glitzern flimmern zerren zupfen schuften ackern rackern faulenzen ruhen schnappen packen grapschen piepsen fiepen quieken miauen schaukeln plappern quasseln schwatzen plaudern
    schnattern quatschen munkeln schleudern pfeffern schmettern segeln:b trudeln:s plumpsen:s dösen schlummern scharren rascheln knarren grollen schnauben peitschen klatschen ächzen dröhnen rattern:b knattern:b röhren brodeln wüten
    schnurren schmökern dampfen explodieren:s glitschen:s schlittern:s rutschen:s patschen:b wabbeln schwabbeln zittern erstarren:s welken:s verwelken:s vertrocknen:s duften blühen zwitschern jubilieren schallen hageln grummeln branden:b
    hoppeln:s kreisen:b schimmern glänzen lärmen drängen platschen:b dümpeln:b purzeln:s schubsen kippen zerdeppern zerkleinern sägen zersägen hacken leimen stapeln bürsten säubern reinigen wischen putzen schnüren
    errichten nähen häkeln weben stricken schneidern knüpfen knoten fädeln auf.fädeln buddeln schaufeln bohren brühen auf.brühen erledigen bearbeiten schmieden aus.arbeiten erstellen aus.hecken musizieren an.legen spülen
    setzen notieren bewässern wässern sprengen mähen trocknen drehen auf.führen ein.studieren proben formen entfernen beseitigen pusten dichten verfassen reimen ein.kochen polstern turnen zu.kleben tauchen:b knallen beschmutzen
    an.zünden entzünden an.stecken scheppern lagern verkürzen verlängern jaulen wittern tänzeln meinen erkundigen äußern überraschen mit.teilen kuscheln ersticken bekämpfen veranstalten verursachen
    tönen klauen mopsen bezahlen schenken glühen schnellen:s wiehern bibbern schlottern tollen:b wirbeln:b zimmern protestieren klappern schlabbern tasten winseln weg.wischen knipsen reden bewundern wehen grunzen vergrößern platzieren quälen
    wählen verkaufen besiegen rasten husten bremsen jonglieren grillen angeln kneten schnitzen würzen pflanzen bestellen wedeln strampeln rütteln kleben fluchen stecken wärmen spucken blitzen rudern:b spritzen qualmen verirren klirren niesen rammen enden
    verletzen sperren überschwemmen verrühren hinein.legen ab.schrecken ab.spritzen ein.seifen aus.rollen darüber.streuen ein.stecken zu.sägen zusammen.nageln an.malen erwärmen ein.rühren mischen würfeln befeuchten auf.streuen hin.stellen auf.spießen
    blockieren eröffnen verschütten satteln tränken aus.misten ernten schützen dämpfen sparen bestaunen rosten tauschen fühlen zerstören verzehren spotten spionieren kullern`.split(/\s+/).filter(Boolean);

  /** Was die Verben bedeuten (für die Erklärung, wenn eines nicht passt) */
  D.BEDEUTUNG = {
    stampfen: 'laut und fest auftreten', rennen: 'sehr schnell laufen', trampeln: 'schwer und laut auftreten', schlendern: 'gemütlich und ohne Eile gehen', bummeln: 'ohne Ziel und Eile umhergehen', spazieren: 'gemütlich zum Vergnügen gehen',
    brüllen: 'sehr laut schreien', jubeln: 'laut vor Freude rufen', stürmen: 'sehr schnell und wild laufen', springen: 'mit einem Satz vom Boden abheben', schwimmen: 'sich im Wasser fortbewegen', trotten: 'langsam und müde gehen', kriechen: 'sich dicht am Boden langsam fortbewegen',
    jagen: 'schnell hinter etwas herlaufen', hüpfen: 'kleine Sprünge machen', schleichen: 'langsam und lautlos gehen', huschen: 'schnell und fast lautlos laufen', flitzen: 'sehr schnell laufen', trippeln: 'kleine, schnelle Schritte machen', tanzen: 'sich zu Musik bewegen',
    kichern: 'leise und hell lachen', schreien: 'sehr laut rufen', rufen: 'mit lauter Stimme sprechen', fragen: 'etwas wissen wollen', bitten: 'höflich sagen, was man gern hätte', schweigen: 'nichts sagen', loben: 'sagen, dass jemand etwas gut macht', prahlen: 'mit etwas angeben',
    jammern: 'traurig klagen', schimpfen: 'laut seinen Ärger zeigen', schluchzen: 'heftig weinen', drohen: 'jemandem Angst machen', übersehen: 'etwas nicht bemerken', überfliegen: 'nur ganz kurz lesen', verpassen: 'zu spät für etwas kommen', klettern: 'mit Händen und Füßen hinaufsteigen', laufen: 'schnell gehen',
    schlürfen: 'laut etwas Flüssiges trinken', trinken: 'etwas Flüssiges schlucken', schlecken: 'mit der Zunge essen', knabbern: 'mit den Zähnen kleine Stücke abbeißen', kauen: 'etwas mit den Zähnen zerkleinern', nagen: 'mit den Zähnen an etwas Hartem schaben', löffeln: 'mit dem Löffel essen', probieren: 'nur ein wenig versuchen',
    kosten: 'nur ein wenig versuchen', säuseln: 'ganz leise und sanft wehen', plätschern: 'leise fließen und dabei spritzen', flüstern: 'sehr leise sprechen', heulen: 'laut und klagend tönen', bellen: 'Laut geben wie ein Hund', krachen: 'laut und plötzlich knallen', knistern: 'leise und trocken knacken',
    quietschen: 'hell und schrill klingen', summen: 'einen leisen, tiefen Ton machen', stapfen: 'mit schweren Schritten gehen', eilen: 'schnell gehen, weil die Zeit knapp ist', hetzen: 'sich sehr beeilen', rasen: 'so schnell wie möglich laufen oder fahren', sausen: 'sehr schnell laufen oder fahren', sprinten: 'eine kurze Strecke ganz schnell laufen',
    poltern: 'laut und schwer gehen', trödeln: 'sich viel zu viel Zeit lassen', galoppieren: 'schnell laufen wie ein Pferd', tänzeln: 'leicht und tanzend gehen', humpeln: 'gehen und dabei ein Bein schonen', marschieren: 'kräftig und im Gleichschritt gehen', torkeln: 'schwankend gehen', schreiten: 'langsam und feierlich gehen',
    stolzieren: 'stolz und mit hohem Kopf gehen', krabbeln: 'sich auf Händen und Füßen fortbewegen', lachen: 'seine Freude laut zeigen', scherzen: 'einen Spaß machen', murmeln: 'leise und undeutlich sprechen', tuscheln: 'heimlich miteinander flüstern', wispern: 'sehr leise sprechen', hauchen: 'fast ohne Ton sprechen',
    befehlen: 'sagen, was jemand tun muss', berichten: 'sagen, was geschehen ist', seufzen: 'hörbar ausatmen, weil man traurig oder müde ist', klagen: 'von seinem Kummer sprechen', kreischen: 'hoch und schrill schreien', grölen: 'laut und wild schreien', trösten: 'jemandem in seinem Kummer Mut machen',
    danken: 'Danke sagen', verbieten: 'sagen, dass etwas nicht erlaubt ist', singen: 'mit der Stimme Töne einer Melodie formen', gratulieren: 'jemandem Glück wünschen', meckern: 'sich über Kleinigkeiten beschweren', pfeifen: 'mit den Lippen Töne machen', trällern: 'fröhlich vor sich hin singen',
    antworten: 'auf eine Frage etwas sagen', erwidern: 'auf etwas antworten', entgegnen: 'auf etwas antworten', watscheln: 'wackelig gehen wie eine Ente', schlurfen: 'gehen, ohne die Füße zu heben', schweben: 'langsam durch die Luft gleiten', lutschen: 'etwas im Mund zergehen lassen', fressen: 'essen, sagt man bei Tieren',
    erspähen: 'etwas in der Ferne entdecken', blinzeln: 'die Augen schnell auf- und zumachen', schielen: 'heimlich zur Seite blicken', studieren: 'sehr lange und genau ansehen', untersuchen: 'sehr genau prüfen', verschlingen: 'gierig und ohne zu kauen essen', naschen: 'heimlich oder zwischendurch Süßes essen', nippen: 'nur einen winzigen Schluck nehmen',
    mampfen: 'mit vollen Backen essen', anlächeln: 'jemanden freundlich ansehen', tröpfeln: 'in einzelnen Tropfen fallen', rieseln: 'leise und fein herabfallen', zuckeln: 'sehr langsam fahren', rollen: 'sich langsam auf Rädern bewegen', legen: 'etwas ruhig hinlegen', tippen: 'ganz leicht berühren', glimmen: 'nur noch schwach leuchten',
    erlöschen: 'ausgehen, wie eine Kerze', streicheln: 'sanft über etwas streichen', schnarchen: 'im Schlaf laute Töne machen', gähnen: 'müde den Mund weit aufmachen', toben: 'wild und laut sein', drucken: 'Schrift mit einer Maschine auf Papier bringen', tosen: 'laut und wild rauschen', donnern: 'laut krachen wie ein Gewitter',
    nieseln: 'ganz fein regnen', schütten: 'sehr stark regnen', gießen: 'sehr stark regnen', zupfen: 'nur leicht ziehen', schieben: 'etwas von sich wegdrücken', faulenzen: 'nichts tun', ruhen: 'ganz still liegen', miauen: 'Laut geben wie eine Katze', piepsen: 'hoch und leise rufen', tippeln: 'kleine Schritte machen',
    hängen: 'etwas ordentlich an einen Haken tun', falten: 'etwas ordentlich zusammenlegen', gleiten: 'sich ruhig und lautlos bewegen', stürzen: 'schnell und heftig fallen', plumpsen: 'schwer und dumpf fallen', tuckern: 'langsam mit Motor fahren', dümpeln: 'fast still auf dem Wasser liegen',
    schlummern: 'leicht und ruhig schlafen', dösen: 'halb schlafen', wüten: 'wild toben', fauchen: 'böse zischen wie eine Katze', explodieren: 'mit einem Knall zerplatzen', erstarren: 'ganz unbeweglich werden', tauchen: 'unter Wasser schwimmen', blühen: 'Blüten tragen', duften: 'gut riechen', leuchten: 'Licht abgeben',
    krächzen: 'heiser rufen wie ein Rabe', starren: 'lange auf eine Stelle sehen, ohne zu blinzeln', weinen: 'Tränen vergießen', strömen: 'in großer Menge fließen', rauschen: 'gleichmäßig klingen wie viel Wasser', segeln: 'ruhig durch die Luft gleiten',
    zerren: 'heftig und ruckartig ziehen', reißen: 'mit großer Kraft ziehen', schenken: 'jemandem etwas geben, ohne Geld zu nehmen', bezahlen: 'Geld für etwas geben', knurren: 'tief und drohend brummen', grunzen: 'Laut geben wie ein Schwein', rattern: 'klappernd fahren', erzählen: 'eine Geschichte wiedergeben',
    kochen: 'im heißen Wasser oder im Topf zubereiten', braten: 'in heißem Fett zubereiten', backen: 'im Ofen zubereiten', nähen: 'Stoff mit Nadel und Faden verbinden', schnurren: 'Laut geben wie eine zufriedene Katze', prasseln: 'laut und dicht aufschlagen', zwitschern: 'hell singen wie ein Vogel',
    scheppern: 'klappern wie Blech', klappern: 'hart aneinanderschlagen', welken: 'schlaff werden und vergehen', verwelken: 'schlaff werden und vergehen', vertrocknen: 'ohne Wasser vergehen', frieren: 'Kälte spüren', johlen: 'wild und laut rufen', löschen: 'ein Feuer ausmachen', stricken: 'aus Wolle Maschen bilden',
    schließen: 'etwas zumachen', öffnen: 'etwas aufmachen', ausschalten: 'ein Gerät ausmachen', einschalten: 'ein Gerät anmachen', anzünden: 'etwas zum Brennen bringen', reparieren: 'etwas wieder ganz machen', beschmutzen: 'etwas schmutzig machen', trocknen: 'die Nässe wegnehmen', mähen: 'Gras kurz schneiden', verschwinden: 'plötzlich nicht mehr da sein', verstummen: 'keinen Ton mehr von sich geben', brodeln: 'heftig kochen und Blasen werfen', platschen: 'mit lautem Spritzen ins Wasser fallen', lesen: 'einen Text mit den Augen erfassen', schlafen: 'nicht wach sein', lodern: 'mit hohen Flammen brennen',
  };

  /** Lage und Lücke: [Satz davor, Satz mit ___, passendes Verb, drei andere („?“ davor: möglich, aber nicht treffend), Tipp, Person] */
  D.LAGE = [
    ['Das Baby schläft.', 'Papa ___ durch das Zimmer.', 'schleichen', 'stampfen rennen trampeln', 'Das Baby soll nicht aufwachen.', 'Papa'],
    ['Der Zug fährt gleich ab.', 'Tom ___ zum Bahnsteig.', 'rennen', 'schlendern bummeln spazieren', 'Tom hat kaum noch Zeit.', 'Tom'],
    ['', '„Psst, das Baby schläft!“, ___ Mama.', 'flüstern', 'brüllen jubeln ?gähnen', 'Welches ist ganz leise?', 'Mama'],
    ['', '„Wir haben gewonnen!“, ___ das ganze Team.', 'jubeln', '?flüstern ?gähnen jammern', 'Nach einem Sieg freut man sich. Wie klingt dann ein ganzes Team?', 'das Team'],
    ['Der Weg vor dem Haus ist spiegelglatt.', 'Oma ___ vorsichtig zur Haustür.', 'trippeln', 'rennen stürmen springen', 'Mit kleinen Schritten rutscht man nicht so leicht aus.', 'Oma'],
    ['Der Bergsteiger ist fast oben.', 'Er ___ die steile Felswand hinauf.', 'klettern', 'schlendern schwimmen bummeln', 'An einer steilen Wand braucht man Hände und Füße.', 'er'],
    ['Das Reh hört ein Knacken.', 'Es ___ mit großen Sprüngen in den Wald.', 'flüchten', 'schlendern trotten kriechen', 'Das Reh bringt sich in Sicherheit.', 'es'],
    ['Der Hund hat den ganzen Tag gespielt.', 'Müde ___ er zu seinem Körbchen.', 'trotten', 'jagen stürmen hüpfen', 'Müde Tiere bewegen sich langsam und schwer.', 'er'],
    ['Heute beginnen die Ferien.', 'Fröhlich ___ Mia über die Wiese.', 'hüpfen', 'schleichen kriechen humpeln', 'Vor lauter Freude bleibt kaum ein Fuß am Boden.', 'Mia'],
    ['Im Wald liegt hoher Schnee.', 'Paul ___ mit schweren Stiefeln zur Hütte.', 'stapfen', 'huschen flitzen trippeln', 'Jeder Schritt sinkt tief ein.', 'Paul'],
    ['Leon hat sich den Fuß verstaucht.', 'Er ___ mit schmerzendem Knöchel vom Spielfeld.', 'humpeln', 'rennen flitzen tanzen', 'Ein Fuß tut beim Auftreten weh.', 'er'],
    ['Das Feuer ist endlich gelöscht.', '„Geschafft“, ___ die Feuerwehrfrau erschöpft.', 'seufzen', 'kichern brüllen ?jubeln', 'Sie ist müde und atmet erst einmal tief aus.', 'die Feuerwehrfrau'],
    ['Zwei Freundinnen haben ein Geheimnis.', '„Das darf niemand hören“, ___ Lea.', 'flüstern', 'schreien brüllen rufen', 'Andere sollen es nicht mitbekommen.', 'Lea'],
    ['Die Lehrerin hat eine Rechenfrage gestellt.', '„Es sind zwölf“, ___ Jonas.', 'antworten', 'fragen bitten schweigen', 'Jonas kennt die Lösung und sagt sie.', 'Jonas'],
    ['Das Eis ist auf den Boden gefallen.', '„Mein schönes Eis“, ___ Finn.', 'jammern', 'jubeln loben prahlen', 'Finn ist traurig und beschwert sich.', 'Finn'],
    ['Der Torwart ist sehr von sich überzeugt.', '„Ich halte jeden Ball“, ___ er.', 'prahlen', 'fragen jammern schluchzen', 'Er will, dass alle ihn bewundern.', 'er'],
    ['Der Witz war richtig gut.', '„Noch einer, bitte!“, ___ Emma.', 'kichern', 'schimpfen schluchzen drohen', 'Sie kann sich vor Lachen kaum halten.', 'Emma'],
    ['Der Hund hat einen Schuh zerkaut.', '„Pfui, lass das!“, ___ Papa.', 'schimpfen', 'jubeln kichern loben', 'Papa ist verärgert.', 'Papa'],
    ['Das Bild im Museum gefällt Anna sehr.', 'Lange ___ sie jede Einzelheit.', 'betrachten', 'übersehen überfliegen verpassen', 'Sie schaut in Ruhe und ganz genau.', 'sie'],
    ['Das Loch im Zaun ist winzig.', 'Neugierig ___ Ben hindurch.', 'spähen', 'springen klettern laufen', 'Durch das Loch passt nur ein Blick.', 'Ben'],
    ['Das Kaninchen hat eine Möhre bekommen.', 'Es ___ an der harten Möhre.', 'knabbern', 'schlürfen trinken löffeln', 'Es beißt viele kleine Stücke ab.', 'es'],
    ['Die Brühe ist heiß und dünn.', 'Opa ___ sie laut vom Löffel.', 'schlürfen', 'knabbern kauen nagen', 'Bei etwas Flüssigem hört man es manchmal.', 'Opa'],
    ['Auf dem Tisch steht ein Teller Plätzchen.', 'Heimlich ___ Lena eins davon.', 'naschen', 'trinken schlürfen löffeln', 'So isst man Süßes, wenn es niemand merken soll.', 'Lena'],
    ['Der Wolf hat tagelang nichts gefressen.', 'Gierig ___ er das ganze Fleisch.', 'verschlingen', 'probieren kosten übersehen', 'Vor Hunger kaut er kaum.', 'er'],
    ['Ein Sturm zieht über das Meer.', 'Der Wind ___ um den Leuchtturm.', 'heulen', 'säuseln plätschern flüstern', 'Der Wind ist stark und weithin zu hören.', 'der Wind'],
    ['Im Kamin brennt ein Feuer.', 'Das Holz ___ gemütlich.', 'knistern', 'heulen plätschern bellen', 'Kleine trockene Geräusche kommen aus den Flammen.', 'das Holz'],
    ['Der Bach ist flach und klar.', 'Das Wasser ___ über die Steine.', 'plätschern', 'krachen knistern quietschen', 'So klingt ruhiges, fließendes Wasser.', 'das Wasser'],
    ['Die Tür ist lange nicht geölt worden.', 'Beim Öffnen ___ sie schrill.', 'quietschen', 'plätschern säuseln summen', 'Ein hoher, unangenehmer Ton ist zu hören.', 'sie'],
    ['Die Biene sucht Nektar.', 'Sie ___ von Blüte zu Blüte.', 'summen', 'stapfen trampeln schwimmen', 'Man hört sie dabei leise.', 'sie'],
    ['Das Gewitter ist ganz nah.', 'Der Donner ___ über dem Haus.', 'krachen', 'säuseln summen plätschern', 'Bei diesem Lärm zuckt man zusammen.', 'der Donner'],
  ];
  /** gehen und sagen ersetzen: [Satz mit ___, ersetztes Verb, passend, passt nicht, Tipp, Person (Zahl 0..5, sonst 2), wer] */
  /** Verben mit „sich“, die beim Ersetzen auch passen: Person → Grundformen */
  D.SICHWORT = { 'der Esel': 'schleppen quälen', Ben: 'tasten' };
  D.ERSETZEN = [
    ['Opa ___ langsam und gemütlich durch den Park.', 'gehen', 'schlendern spazieren bummeln trödeln flanieren zuckeln', 'rennen eilen hetzen rasen flitzen stürmen sausen sprinten', 'Gesucht ist ein Wort für gemütliches Gehen, so wie beim Schaufenster-Ansehen.', 2, 'Opa'],
    ['„Ich habe meine Mütze verloren“, ___ Nele traurig.', 'sagen', 'jammern klagen seufzen schluchzen weinen heulen wimmern murmeln', 'jubeln lachen kichern scherzen prahlen', 'Wie klingt ihre Stimme?', 2, 'Nele'],
    ['Der Einbrecher ___ leise durch den Garten.', 'gehen', 'schleichen huschen tappen pirschen', 'stampfen trampeln poltern stapfen', 'Niemand soll ihn hören.', 2, 'der Einbrecher'],
    ['„Da vorne brennt es!“, ___ der Mann laut.', 'sagen', 'rufen schreien brüllen kreischen warnen', 'flüstern murmeln tuscheln wispern hauchen', 'Alle auf der Straße sollen ihn hören.', 2, 'der Mann'],
    ['Nele ___ schnell zum Briefkasten.', 'gehen', 'rennen laufen eilen flitzen sausen hasten hetzen rasen stürmen sprinten springen düsen huschen spurten', 'schlendern bummeln trödeln spazieren kriechen schleichen trotten', 'Sie hat es eilig.', 2, 'Nele'],
    ['„Kommst du morgen wieder?“, ___ Oma.', 'sagen', 'fragen', 'befehlen berichten loben schimpfen', 'Schau auf das Satzzeichen in der Rede.', 2, 'Oma'],
    ['Der müde Esel ___ langsam den Berg hinauf.', 'gehen', 'trotten stapfen zockeln kriechen schleichen zuckeln', 'rennen flitzen sausen galoppieren rasen hüpfen', 'Er hat keine Kraft mehr und hebt kaum die Hufe.', 2, 'der Esel'],
    ['„Wir gehen heute ins Kino“, ___ Papa fröhlich.', 'sagen', 'verkünden rufen erzählen lachen verraten jubeln strahlen trällern', 'jammern schimpfen schluchzen seufzen klagen', 'Er überbringt eine gute Nachricht.', 2, 'Papa'],
    ['Der Riese ___ mit schweren Schritten durch den Wald.', 'gehen', 'stampfen stapfen trampeln poltern marschieren trotten', 'huschen schleichen tänzeln trippeln hüpfen', 'Der Boden bebt bei jedem Schritt.', 2, 'der Riese'],
    ['„Räum sofort dein Zimmer auf!“, ___ Mama ärgerlich.', 'sagen', 'schimpfen befehlen fordern rufen verlangen knurren meckern brummen schreien mahnen brüllen', 'kichern jubeln loben scherzen', 'Sie ist verärgert und meint es ernst.', 2, 'Mama'],
    ['Die kleine Maus ___ flink unter den Schrank.', 'gehen', 'huschen flitzen sausen rennen laufen eilen wuseln', 'stampfen schlendern stapfen trampeln humpeln trotten', 'Kaum hat man sie gesehen, ist sie schon weg.', 2, 'die Maus'],
    ['„Ich weiß ein Geheimnis“, ___ Emma ganz leise.', 'sagen', 'flüstern wispern tuscheln hauchen raunen murmeln verraten', 'rufen brüllen schreien kreischen grölen', 'Nur eine Person soll es hören.', 2, 'Emma'],
    ['Max ___ mit verletztem Fuß zur Bank.', 'gehen', 'humpeln hinken', 'rennen flitzen tanzen sprinten marschieren rasen', 'Er schont beim Auftreten ein Bein.', 2, 'Max'],
    ['„Das war ich nicht“, ___ Finn trotzig.', 'sagen', 'behaupten maulen murren brummen knurren beteuern erwidern entgegnen widersprechen antworten meinen', 'jubeln loben fragen trösten', 'Er bleibt fest bei seiner Meinung.', 2, 'Finn'],
    ['Die Musikkapelle ___ im Gleichschritt durch die Stadt.', 'gehen', 'marschieren ziehen schreiten', 'humpeln torkeln schleichen kriechen hüpfen', 'Alle setzen gleichzeitig denselben Fuß auf.', 2, 'die Musikkapelle'],
    ['„Ich bin der Schnellste von allen“, ___ Jonas stolz.', 'sagen', 'prahlen verkünden behaupten rufen jubeln protzen', 'jammern klagen fragen schluchzen seufzen', 'Er möchte bewundert werden.', 2, 'Jonas'],
    ['Der Dackel ___ mit kurzen, schnellen Schritten zum Napf.', 'gehen', 'trippeln tippeln wuseln laufen flitzen eilen rennen', 'stapfen schreiten schlendern stampfen', 'Seine Beine sind kurz, deshalb braucht er viele Schritte.', 2, 'der Dackel'],
    ['„Keine Angst, alles wird gut“, ___ Opa freundlich.', 'sagen', 'trösten beruhigen ermutigen flüstern murmeln', 'drohen schimpfen brüllen kreischen jammern', 'Er möchte jemandem Mut machen.', 2, 'Opa'],
    ['Der König ___ feierlich zum Thron.', 'gehen', 'schreiten stolzieren', 'rennen trippeln kriechen humpeln flitzen trampeln hüpfen', 'Er bewegt sich langsam und würdevoll.', 2, 'der König'],
    ['„Die Lösung ist 48“, ___ Sophie auf die Frage.', 'sagen', 'antworten erwidern entgegnen', 'fragen bitten befehlen trösten', 'Was macht man, wenn man gefragt wurde?', 2, 'Sophie'],
    ['Lea ___ gemütlich durch die Altstadt.', 'gehen', 'bummeln schlendern spazieren flanieren trödeln', 'hetzen rasen rennen eilen stürmen sprinten', 'Sie hat viel Zeit und schaut sich alles an.', 2, 'Lea'],
    ['„Gib mir bitte etwas ab“, ___ Leon.', 'sagen', 'bitten betteln flehen fragen', 'verbieten loben prahlen danken', 'Achte auf das höfliche Wort in der Rede.', 2, 'Leon'],
    ['Wir ___ am Sonntag mit Rucksäcken durch die Berge.', 'gehen', 'wandern marschieren ziehen steigen klettern stapfen laufen spazieren', 'schleichen trippeln torkeln schwimmen', 'Das macht man gern in den Ferien, mit festen Schuhen.', 3, 'wir'],
    ['„Schon wieder Regen“, ___ der Wanderer unzufrieden.', 'sagen', 'murren brummen maulen meckern schimpfen klagen jammern seufzen nörgeln knurren stöhnen', 'jubeln lachen singen loben prahlen', 'Er beschwert sich über das Wetter.', 2, 'der Wanderer'],
    ['Das Baby ___ auf allen vieren zum Ball.', 'gehen', 'krabbeln kriechen robben', 'rennen schlendern marschieren hüpfen stolzieren', 'Es kann noch nicht auf zwei Beinen stehen.', 2, 'das Baby'],
    ['„Vorsicht, das ist heiß!“, ___ die Köchin.', 'sagen', 'warnen rufen schreien mahnen', 'loben fragen kichern gratulieren', 'Sie will, dass sich niemand verbrennt.', 2, 'die Köchin'],
    ['Nach dem Karussell ___ Tom schwindlig zur Seite.', 'gehen', 'torkeln taumeln schwanken wanken stolpern', 'marschieren stolzieren sprinten schreiten', 'Alles dreht sich, er kann nicht gerade gehen.', 2, 'Tom'],
    ['„Das hast du toll gemacht“, ___ die Trainerin.', 'sagen', 'loben schwärmen jubeln rufen', 'schimpfen drohen meckern jammern klagen', 'Sie ist sehr zufrieden mit jemandem.', 2, 'die Trainerin'],
    ['Paul ___ wütend aus dem Zimmer.', 'gehen', 'stürmen stampfen stapfen rennen rauschen laufen marschieren poltern', 'schlendern bummeln schleichen hüpfen tänzeln', 'Vor Ärger wird er schnell und laut.', 2, 'Paul'],
    ['„Der Drache hatte sieben Köpfe“, ___ Oma geheimnisvoll.', 'sagen', 'erzählen berichten flüstern raunen verraten wispern', 'schimpfen bitten befehlen meckern', 'Alle hören ihrer Geschichte zu.', 2, 'Oma'],
    ['Die Kinder ___ schnell auf den Pausenhof.', 'gehen', 'rennen stürmen laufen flitzen sausen eilen rasen strömen springen', 'schlendern trotten bummeln schleichen kriechen', 'Alle wollen als Erste draußen sein.', 5, 'die Kinder'],
    ['„Das kann doch gar nicht stimmen“, ___ Mia ungläubig.', 'sagen', 'zweifeln staunen widersprechen meinen entgegnen erwidern rufen murmeln', 'loben danken bitten trösten', 'Sie glaubt es nicht.', 2, 'Mia'],
    ['Die Badegäste ___ vorsichtig über die spitzen Steine.', 'gehen', 'balancieren tappen staksen trippeln schleichen', 'rennen sprinten marschieren trampeln stürmen', 'Barfuß tut jeder falsche Schritt weh.', 5, 'die Badegäste'],
    ['„Du hast zwei verschiedene Socken an“, ___ Lea vergnügt.', 'sagen', 'kichern lachen glucksen prusten necken rufen scherzen spotten', 'schluchzen jammern schimpfen klagen drohen', 'Sie findet das sehr lustig.', 2, 'Lea'],
    ['Der Storch ___ mit langen Beinen durch die nasse Wiese.', 'gehen', 'staksen stelzen waten schreiten stolzieren stapfen', 'trippeln krabbeln kriechen', 'Er hebt seine Beine hoch und setzt sie steif wieder auf.', 2, 'der Storch'],
    ['„Ich bin so müde“, ___ Tom mit weit offenem Mund.', 'sagen', 'gähnen stöhnen', 'jubeln kichern singen pfeifen trällern', 'Wobei geht der Mund ganz von selbst auf?', 2, 'Tom'],
    ['Ben ___ im dunklen Zimmer unsicher zum Lichtschalter.', 'gehen', 'tappen stolpern schleichen tapsen torkeln', 'rennen marschieren sprinten schreiten', 'Er sieht nichts und setzt die Füße langsam auf.', 2, 'Ben'],
    ['„Hände weg von meinem Rad!“, ___ Ben wütend.', 'sagen', 'schreien brüllen rufen schimpfen drohen fauchen knurren zischen toben befehlen', 'kichern loben jubeln trösten danken', 'Er ist sehr zornig.', 2, 'Ben'],
    ['Die Ente ___ wackelig zum Teich.', 'gehen', 'watscheln wackeln tapsen torkeln', 'galoppieren schreiten marschieren stolzieren', 'Bei diesem Gang schaukelt der ganze Körper hin und her.', 2, 'die Ente'],
    ['„Unser Team steht im Finale!“, ___ die Reporterin begeistert.', 'sagen', 'jubeln rufen verkünden melden berichten schreien', 'jammern flüstern schluchzen klagen murmeln', 'Sie freut sich laut über die Nachricht.', 2, 'die Reporterin'],
  ];
  /** „machen“ ersetzen: [Satz mit machen, passende Verben oder ganze Sätze, passt nicht, Tipp, überflüssiges kleines Wort] */
  D.MACHEN = [
    ['Mama | machen | i:einen Kuchen', ['backen', 'zubereiten'], 'kochen braten', 'Was geschieht mit dem Teig im Ofen?'],
    ['Lena | aufmachen | o:das Fenster', ['öffnen'], 'schließen', 'Es gibt ein Verb, das „aufmachen“ in einem Wort sagt. Das kleine Wort am Ende fällt dann weg.', 'auf'],
    ['Paul | machen | i:ein Foto', ['schießen', 'knipsen', 'aufnehmen', 'Paul | fotografieren'], 'malen kochen', 'Was tut man mit einer Kamera?'],
    ['Opa | machen | i:eine Suppe', ['kochen', 'zubereiten'], 'backen braten', 'Was geschieht im Topf auf dem Herd?'],
    ['Finn | machen | i:einen Turm | l:aus Steinen', ['bauen', 'errichten', 'stapeln'], 'backen nähen', 'Ein Stein kommt auf den anderen.'],
    ['Nele | machen | i:ein Bild von ihrem Hund', ['malen', 'zeichnen', 'knipsen'], 'kochen backen', 'Was tut man mit Pinsel oder Stift?'],
    ['Papa | anmachen | o:das Licht', ['einschalten', 'anschalten', 'anknipsen'], 'ausschalten löschen', 'Was tut man mit einem Schalter, wenn es dunkel ist?'],
    ['Ben | ausmachen | o:den Fernseher', ['ausschalten', 'abschalten'], 'einschalten löschen', 'Was tut man mit einem Gerät, wenn die Sendung vorbei ist?'],
    ['die Feuerwehr | ausmachen | o:das Feuer', ['löschen', 'ersticken', 'bekämpfen'], 'ausschalten anzünden', 'Was tut die Feuerwehr mit Wasser?', 'aus'],
    ['Emma | zumachen | o:die Tür', ['schließen'], 'öffnen', 'Es gibt ein Verb, das „zumachen“ in einem Wort sagt. Das kleine Wort am Ende fällt dann weg.', 'zu'],
    ['Max | machen | o:seine Hausaufgaben', ['erledigen', 'schreiben', 'bearbeiten', 'lösen'], 'kochen backen', 'Sie sollen fertig werden.'],
    ['Mia | machen | i:eine Kette | l:aus Perlen', ['basteln', 'auffädeln', 'fädeln', 'knüpfen'], 'kochen backen', 'Das ist Handarbeit mit Perlen und Faden.'],
    ['Oma | machen | i:einen Schal | l:aus Wolle', ['stricken', 'häkeln', 'weben'], 'backen kochen', 'Was tut man mit Wolle und zwei Nadeln?'],
    ['die Schneiderin | machen | i:ein Kleid', ['nähen', 'schneidern'], 'kochen backen', 'Was tut man mit Nadel, Faden und Stoff?'],
    ['Tom | kaputtmachen | o:den Teller', ['zerbrechen', 'zerschlagen', 'zerdeppern', 'zerstören'], 'reparieren spülen', 'Gesucht ist ein Verb, das mit „zer“ anfängt.', 'kaputt'],
    ['Jonas | saubermachen | o:die Schuhe', ['putzen', 'säubern', 'reinigen', 'bürsten'], 'beschmutzen schnüren', 'Was tut man mit Bürste und Schuhcreme?', 'sauber'],
    ['Lea | machen | i:ein tiefes Loch | l:im Sand', ['graben', 'buddeln', 'schaufeln'], 'nähen backen', 'Was tut man mit einer Schaufel?'],
    ['Papa | machen | i:ein Loch | r:in die Wand', ['bohren', 'schlagen'], 'graben nähen', 'Was tut man mit einer lauten Maschine, bevor man ein Bild aufhängt?'],
    ['die Klasse | machen | i:einen Ausflug', ['unternehmen'], 'bauen lösen', 'Gesucht ist ein Verb, das man auch bei einer Reise benutzt. Es beginnt mit „unter“.'],
    ['Sophie | machen | i:einen Zopf', ['flechten', 'binden'], 'stricken backen', 'Drei Strähnen legt man abwechselnd übereinander.'],
    ['Leon | machen | i:einen Knoten | r:in das Seil', ['binden', 'knüpfen', 'schlingen'], 'backen malen', 'Das tut man auch mit einer Schleife.'],
    ['Anna | machen | i:Tee~einen Tee', ['kochen', 'aufbrühen', 'zubereiten', 'brühen'], 'backen braten', 'Dafür braucht man heißes Wasser.'],
    ['der Detektiv | machen | i:einen Plan', ['schmieden', 'entwerfen', 'ausarbeiten', 'erstellen', 'aushecken', 'zeichnen'], 'kochen backen', 'Ein Verb dafür kommt aus der Werkstatt mit Hammer und Amboss.'],
    ['die Band | machen | i:laute Musik', ['spielen', 'die Band | musizieren | a:laut'], 'malen kochen', 'Was tut man mit Instrumenten?'],
    ['Opa | kleinmachen | o:das Holz', ['hacken', 'spalten', 'zersägen', 'sägen', 'zerkleinern'], 'leimen stapeln', 'Was tut man mit einer Axt?', 'klein'],
    ['der Gärtner | machen | i:ein neues Beet', ['anlegen', 'graben'], 'backen stricken', 'Das sagt man auch bei einem Garten oder einem Vorrat.'],
    ['Nele | machen | i:ein Kreuz | r:auf die Karte', ['malen', 'zeichnen', 'setzen'], 'stricken kochen', 'Was tut man mit einem Stift?'],
    ['Ben | machen | i:ein schwieriges Rätsel', ['lösen', 'knacken', 'raten'], 'bauen kochen', 'Am Ende hat er die Antwort gefunden.'],
    ['Finn | anmachen | o:die Kerze', ['anzünden', 'entzünden', 'anstecken'], 'löschen ausblasen', 'Was tut man mit einem Streichholz?'],
    ['Mama | machen | i:eine Einkaufsliste', ['schreiben', 'erstellen', 'notieren'], 'backen singen', 'Was tut man mit Zettel und Stift?'],
    ['Paul | nassmachen | o:den Rasen', ['gießen', 'bewässern', 'wässern', 'sprengen'], 'mähen trocknen', 'Was braucht der Rasen bei Trockenheit?', 'nass'],
    ['die Regisseurin | machen | i:einen Film', ['drehen'], 'backen stricken', 'Dieses Verb benutzt man auch bei einem Rad oder einem Schlüssel.'],
    ['+die Schüler | machen | i:ein Theaterstück', ['aufführen', 'einstudieren', 'proben', 'schreiben', 'spielen'], 'bauen backen', 'Was tun sie damit vor Publikum?'],
    ['Lena | machen | i:einen Schneemann', ['bauen', 'formen'], 'backen kochen', 'Sie setzt drei Kugeln aufeinander.'],
    ['der Bäcker | machen | i:Brezen', ['backen', 'formen'], 'braten kochen', 'Was geschieht im Ofen?'],
    ['Tom | wegmachen | o:den Fleck', ['entfernen', 'beseitigen', 'auswaschen', 'wegwischen'], 'malen vergrößern', 'Danach ist nichts mehr davon zu sehen.', 'weg'],
    ['Max | machen | i:Seifenblasen', ['pusten', 'blasen'], 'backen werfen', 'Dafür braucht er seinen Atem.'],
    ['Emma | machen | i:ein Gedicht', ['schreiben', 'dichten', 'verfassen', 'reimen'], 'bauen kochen', 'Was tut man mit Versen und einem Stift?'],
    ['Papa | machen | i:Spiegeleier', ['braten', 'zubereiten'], 'backen_ mahlen', 'Was geschieht in der heißen Pfanne?'],
    ['Oma | machen | i:Marmelade', ['kochen', 'einkochen'], 'backen braten', 'Obst und Zucker werden im Topf heiß.'],
    ['+die Vögel | machen | i:ein Nest', ['bauen'], 'stricken backen', 'Das tun Menschen mit einem Haus.'],
    ['Jonas | aufmachen | o:den Brief', ['öffnen', 'aufreißen'], 'schreiben zukleben', 'Er möchte lesen, was darin steht.', 'auf'],
  ].map((r) => { r[2] = r[2].split(' ').filter((x) => !/_$/.test(x)).join(' '); return r; });
  /** sehen und essen in der Vergangenheit: [Satz, passend, passt nicht, Tipp] */
  D.SEHENESSEN = [
    ['der Detektiv | sehen | a:heimlich | r:um die Ecke', 'spähen lugen linsen schielen', '', 'Er will selbst nicht entdeckt werden.'],
    ['der hungrige Löwe | essen | o:das Fleisch', 'fressen verschlingen', 'knabbern naschen kosten', 'Bei Tieren sagt man es anders, und dieser hat großen Hunger.'],
    ['das Kind | sehen | a:mit großen Augen | r:auf die Torte', 'starren glotzen stieren', 'blinzeln', 'Es kann den Blick nicht mehr abwenden.'],
    ['das Kaninchen | essen | l:im Käfig | i:eine Möhre', 'knabbern fressen mümmeln', 'schlürfen löffeln trinken', 'Seine Zähne beißen viele kleine Stücke ab.'],
    ['Oma | ansehen | t:lange | o:das alte Foto', 'betrachten anschauen mustern studieren', 'überfliegen erspähen', 'Sie nimmt sich viel Zeit für das Bild.'],
    ['Lea | essen | a:heimlich | i:ein Stück Schokolade', 'naschen stibitzen', 'fressen schlürfen löffeln', 'So isst man Süßes zwischendurch.'],
    ['der Matrose | sehen | l:am Horizont | i:ein Schiff', 'entdecken erblicken erspähen sichten bemerken', 'überfliegen', 'Bis eben war dort nur Wasser.'],
    ['Opa | essen | a:laut | o:die heiße Suppe', 'schlürfen löffeln', 'knabbern kauen nagen', 'Welches Geräusch macht man bei heißer Brühe?'],
    ['die Forscherin | ansehen | l:unter der Lupe | o:den Käfer', 'untersuchen betrachten beobachten studieren mustern inspizieren', 'übersehen verpassen', 'Sie möchte jede Einzelheit kennenlernen.'],
    ['Max | essen | a:gierig | i:drei Pfannkuchen', 'verschlingen verputzen verdrücken mampfen futtern', 'kosten nippen probieren', 'Er kaut kaum, so hungrig ist er.'],
    ['Tom | sehen | a:verschlafen | r:in die helle Sonne', 'blinzeln', 'starren', 'Bei hellem Licht gehen die Augen immer wieder kurz zu.'],
    ['die Köchin | essen | a:vorsichtig | i:einen Löffel Soße', 'probieren kosten', 'verschlingen fressen mampfen', 'Sie will nur wissen, wie es schmeckt.'],
    ['der Wächter | ansehen | t:die ganze Nacht | o:das Tor', 'beobachten bewachen überwachen beaufsichtigen', 'verpassen überfliegen', 'Niemand soll unbemerkt hindurchgehen.'],
    ['die Kuh | essen | l:auf der Weide | i:frisches Gras', 'fressen rupfen', 'löffeln schlürfen', 'Bei Tieren gibt es ein eigenes Wort dafür.'],
    ['Lena | sehen | a:neugierig | r:durch das Schlüsselloch', 'spähen lugen linsen', '', 'Sie drückt ein Auge an die kleine Öffnung.'],
    ['Finn | essen | l:im Kino | i:Popcorn', 'knabbern naschen futtern mampfen', 'schlürfen löffeln trinken', 'Er steckt sich immer wieder ein kleines Stück in den Mund.'],
    ['der Zeuge=er | sehen | l:im Nebel | i:eine Gestalt', 'erkennen bemerken erblicken entdecken erspähen', 'überfliegen', 'Erst war dort nichts, dann tauchte etwas auf.'],
    ['die Familie | essen | t:am Sonntag | a:festlich', 'speisen tafeln schmausen schlemmen', 'fressen knabbern', 'Gesucht ist ein besonders feines Wort dafür.'],
    ['Paul | ansehen | o:seinen Gegner | a:böse', 'anstarren anfunkeln mustern fixieren', 'anlächeln', 'Seine Augen blitzen, und er schaut nicht weg.'],
    ['der Biber | essen | r:an der Rinde', 'nagen knabbern', 'schlürfen löffeln', 'Mit seinen langen Zähnen schabt er immer weiter.'],
    ['Emma | sehen | a:heimlich | r:auf den Spickzettel', 'schielen spähen linsen lugen', '', 'Der Kopf bleibt gerade, nur die Augen wandern zur Seite.'],
    ['Nele | essen | a:langsam | i:ein Eis', 'schlecken lecken lutschen genießen', 'kauen fressen nagen', 'Dafür braucht sie vor allem die Zunge.'],
    ['+die Fans | sehen | a:gebannt | r:auf den Bildschirm', 'starren stieren', 'blinzeln schielen', 'Keiner schaut auch nur kurz weg.'],
    ['Jonas | essen | t:zum Nachtisch | i:einen Pudding', 'löffeln verputzen verspeisen genießen', 'nagen knabbern fressen', 'Welches Besteck braucht er dafür?'],
    ['die Ärztin | ansehen | o:den Fuß | a:gründlich', 'untersuchen betrachten begutachten prüfen mustern', 'übersehen verpassen', 'Sie sucht nach einer Verletzung.'],
    ['die Raupe | essen | i:ein Loch | r:ins Blatt', 'fressen nagen knabbern', 'schlürfen löffeln', 'Bei Tieren gibt es ein eigenes Wort dafür.'],
    ['Mia | sehen | t:endlich | o:den versteckten Eingang', 'entdecken bemerken erblicken erkennen erspähen finden', 'übersehen überfliegen', 'Sie hatte lange danach gesucht.'],
    ['Paul | essen | a:mit vollen Backen | i:ein Käsebrot', 'mampfen kauen futtern verdrücken', 'nippen schlürfen löffeln', 'Gesucht ist ein lustiges Wort für Essen mit vollem Mund.'],
    ['der Adler | sehen | l:aus großer Höhe | i:eine Maus', 'erspähen entdecken erblicken sichten bemerken', 'überfliegen', 'Mit seinen scharfen Augen findet er etwas sehr Kleines.'],
    ['der Hund | essen | a:gierig | o:sein Futter', 'fressen verschlingen', 'naschen kosten knabbern', 'Bei Tieren sagt man es anders.'],
    ['Ben | ansehen | t:stundenlang | o:die Vögel am Futterhaus', 'beobachten betrachten studieren', 'übersehen verpassen erspähen', 'Er schaut lange zu, was sie tun.'],
    ['Emma | essen | l:im Freibad | i:ein Bonbon', 'lutschen schlecken lecken', 'nagen schlürfen löffeln', 'Der Name der Süßigkeit verrät schon viel.'],
    ['die Käuferin | ansehen | o:das alte Rad | a:misstrauisch', 'mustern begutachten untersuchen prüfen betrachten inspizieren', 'übersehen verpassen', 'Sie sucht nach versteckten Fehlern.'],
    ['+die Gäste | essen | o:das ganze Buffet', 'verputzen verschlingen verspeisen vertilgen aufessen plündern futtern verdrücken', 'kosten nippen', 'Am Ende war kein Krümel mehr übrig.'],
    ['Anna | ansehen | o:den langen Text | a:nur flüchtig', 'überfliegen', 'studieren untersuchen', 'Dieses Verb benutzt man auch bei einem Flugzeug.'],
    ['das Eichhörnchen | essen | l:auf dem Ast | i:eine Nuss', 'knabbern fressen knacken verspeisen', 'schlürfen löffeln trinken', 'Eine Nuss ist hart. Was tun die Zähne?'],
    ['+die Kinder | sehen | a:sprachlos | r:auf das Skelett', 'starren glotzen stieren', 'blinzeln schielen', 'Vor Staunen bewegen sich ihre Augen nicht.'],
    ['der Feinschmecker | essen | a:in aller Ruhe | o:den Käse', 'genießen verspeisen verzehren kosten probieren', 'fressen verschlingen mampfen', 'Er freut sich über jeden Bissen.'],
    ['der Dieb | sehen | a:ängstlich | r:aus seinem Versteck', 'lugen spähen linsen', '', 'Er zeigt nur ein kleines Stück von seinem Kopf.'],
    ['Tom | essen | t:vor dem Essen | i:ein paar Erdbeeren', 'naschen stibitzen futtern', 'fressen löffeln schlürfen', 'Eigentlich sollte er noch warten.'],
  ];

  /** Verb und Umstandswort zu einem einzigen Verb: [Satz, passend, passt nicht, Tipp, wörtliche Rede] */
  D.EINVERB = [
    ['das Kind | gehen | a:leise | r:in die Küche', 'schleichen huschen', 'stampfen trampeln poltern', 'Ein einziges Verb sagt „leise gehen“.'],
    ['der Vater | sagen | a:laut', 'rufen schreien brüllen', 'flüstern murmeln hauchen', 'Das „laut“ steckt schon im gesuchten Verb.', 'Halt!'],
    ['Ben | gehen | a:schnell | r:zur Tür', 'rennen laufen eilen flitzen sausen hasten hetzen rasen stürmen sprinten', 'schlendern trotten schleichen kriechen trödeln', 'Ein einziges Verb sagt „schnell gehen“.'],
    ['Mia | sagen | a:sehr leise', 'flüstern wispern hauchen raunen murmeln tuscheln', 'rufen brüllen schreien', 'So spricht man, wenn jemand schläft.', 'Ich höre etwas.'],
    ['Oma | gehen | a:gemütlich | r:durch den Zoo', 'schlendern bummeln spazieren flanieren', 'rennen hetzen eilen rasen', 'Ein einziges Verb sagt „ohne Eile gehen“.'],
    ['Jonas | sagen | a:weinend', 'schluchzen jammern weinen heulen wimmern', 'jubeln lachen prahlen', 'Man hört an seiner Stimme, dass Tränen fließen.', 'Mein Knie tut weh.'],
    ['der Elefant | gehen | a:schwer und laut | r:über den Platz', 'stampfen trampeln stapfen poltern', 'tänzeln huschen schleichen trippeln', 'Bei jedem Schritt wackelt der Boden.'],
    ['+die Fans | sagen | a:laut und fröhlich', 'jubeln johlen', 'jammern flüstern seufzen', 'Was tun Fans, wenn ihre Mannschaft siegt?', 'Gewonnen!'],
    ['Lea | gehen | a:mit verletztem Knie | r:vom Feld', 'humpeln hinken', 'rennen tanzen sprinten flitzen', 'Sie schont dabei ein Bein.'],
    ['Opa | sagen | a:leise und undeutlich', 'murmeln nuscheln', 'brüllen kreischen jubeln', 'Die Lippen bewegen sich dabei kaum.', 'Wo ist nur meine Brille?'],
    ['+die Soldaten | gehen | a:im Gleichschritt | r:über die Brücke', 'marschieren', 'humpeln torkeln hüpfen', 'Man sieht das oft bei Kapellen auf einem Festzug.'],
    ['Paul | sagen | a:angeberisch', 'prahlen protzen angeben', 'jammern fragen seufzen', 'Er stellt sich größer dar, als er ist.', 'Ich bin der Beste.'],
    ['das Baby | gehen | a:auf Händen und Knien | r:zum Sofa', 'krabbeln kriechen', 'rennen hüpfen schreiten', 'So bewegen sich kleine Kinder, bevor sie laufen lernen.'],
    ['Nele | sagen | a:auf die Frage', 'antworten erwidern entgegnen', 'fragen bitten', 'Was tut man, wenn man gefragt wurde?', 'Um drei Uhr.'],
    ['der König | gehen | a:langsam und feierlich | r:in den Saal', 'schreiten stolzieren', 'hetzen trampeln rennen humpeln', 'Gesucht ist ein vornehmes Wort.'],
    ['Emma | lachen | a:leise und hell | r:über den Witz', 'kichern glucksen', 'grölen weinen brüllen', 'So klingt es oft, wenn zwei Kinder etwas Lustiges wissen.'],
    ['Papa | gehen | a:wütend und schnell | r:aus dem Haus', 'stürmen stampfen rennen rauschen', 'schlendern bummeln hüpfen', 'Er bewegt sich fast wie ein Unwetter.'],
    ['das Rennauto | fahren | a:sehr schnell | r:ins Ziel', 'rasen sausen flitzen düsen', 'zuckeln tuckern kriechen', 'Ein einziges Verb sagt „sehr schnell fahren“.'],
    ['der alte Traktor | fahren | a:langsam und laut | r:über den Feldweg', 'tuckern rattern zuckeln knattern', 'flitzen sausen rasen', 'Das gesuchte Verb klingt fast wie der Motor.'],
    ['Max | schreiben | a:schnell und unordentlich | i:eine Notiz', 'kritzeln schmieren krakeln', 'drucken', 'Danach kann man es kaum lesen.'],
    ['Opa | trinken | a:laut | o:den heißen Tee', 'schlürfen', 'kauen nagen knabbern', 'Am Tisch gilt dieses Geräusch als unhöflich.'],
    ['die Katze | trinken | a:mit der Zunge | o:die Milch', 'schlecken lecken schlabbern', 'kauen nagen knabbern', 'Man macht es auch bei einem Eis.'],
    ['der Hund | essen | a:sehr gierig | o:das Fleisch', 'verschlingen', 'kosten probieren löffeln', 'Er kaut kaum. Das Verb beginnt mit „ver“.'],
    ['das Kaninchen | essen | a:in ganz kleinen Bissen | o:den Salat', 'knabbern mümmeln', 'verschlingen schlürfen löffeln', 'Man macht es auch mit Nüssen vor dem Fernseher.'],
    ['Tom | werfen | a:mit voller Kraft | o:den Ball | r:gegen die Wand', 'schleudern schmettern pfeffern donnern knallen', 'legen rollen', 'Der Ball ist danach sehr schnell und prallt laut auf.'],
    ['das Wasser | fallen | a:in einzelnen Tropfen | r:vom Dach', 'tropfen tröpfeln', 'strömen rauschen', 'Das Nomen in der Mitte des Satzes hilft dir.'],
    ['das Blatt | fallen | a:langsam und leicht | r:zur Erde', 'schweben segeln gleiten trudeln', 'stürzen krachen plumpsen', 'Es sieht fast aus, als würde es fliegen.'],
    ['der Kletterer | fallen | a:schnell und heftig | r:in die Tiefe', 'stürzen', 'schweben gleiten segeln', 'Denk an das Nomen „Sturz“.'],
    ['der Sack | fallen | a:schwer und dumpf | r:in den Keller', 'plumpsen krachen poltern', 'schweben trippeln segeln', 'Das gesuchte Verb klingt fast wie der Aufprall.'],
    ['es | regnen | t:den ganzen Tag | a:sehr stark', 'schütten gießen', 'nieseln tröpfeln', 'Man sagt es auch, wenn Wasser aus einem Eimer kommt.'],
    ['es | regnen | t:am Morgen | a:nur ganz fein', 'nieseln tröpfeln', 'schütten gießen', 'Man braucht dabei kaum einen Schirm.'],
    ['+die Sterne | leuchten | l:über der Hütte | a:hell und unruhig', 'funkeln blinken glitzern flimmern', 'erlöschen verschwinden', 'So sehen auch Edelsteine im Licht aus.'],
    ['die Kerze | brennen | l:am offenen Fenster | a:unruhig', 'flackern', 'erlöschen explodieren', 'Der Luftzug bewegt die Flamme hin und her.'],
    ['das Lagerfeuer | brennen | l:am Strand | a:mit hohen Flammen', 'lodern', 'glimmen erlöschen', 'Ein Verb sagt, dass die Flammen hoch schlagen. Es beginnt mit „l“.'],
    ['der Hund | ziehen | a:heftig | r:an der Leine', 'zerren reißen', 'zupfen schieben', 'Er tut es ruckartig und mit viel Kraft.'],
    ['Anna | ziehen | a:nur ganz leicht | r:am Faden', 'zupfen', 'zerren reißen', 'So macht man es auch bei einer Gitarre.'],
    ['+die Bauarbeiter | arbeiten | a:sehr hart | l:in der Hitze', 'schuften ackern rackern', 'faulenzen ruhen', 'Danach sind sie völlig erschöpft.'],
    ['Finn | sehen | a:ohne zu blinzeln | r:auf das Skelett', 'starren glotzen stieren', 'blinzeln schielen', 'Seine Augen bewegen sich dabei nicht.'],
    ['die Spionin | sehen | a:heimlich | r:durch den Vorhang', 'spähen lugen linsen schielen spionieren', '', 'Sie will nicht entdeckt werden.'],
    ['der Affe | nehmen | a:blitzschnell | o:die Banane', 'schnappen packen grapschen', 'schenken bezahlen', 'Das macht auch ein Hund mit der Wurst.'],
    ['Opa | schlafen | a:nur ganz leicht | l:im Sessel', 'dösen schlummern', 'schnarchen toben', 'Jedes Geräusch kann ihn wecken.'],
    ['+die Vögel | singen | a:hell und munter | l:im Garten', 'zwitschern trällern pfeifen jubilieren', 'knurren brüllen grunzen', 'Gesucht ist das Verb, das zu ihrem Gesang gehört.'],
    ['+die Kinder | reden | a:fröhlich und ohne Pause | r:über die Reise', 'plappern schnattern plaudern quasseln schwatzen quatschen', 'schweigen schluchzen', 'Eines dieser Verben benutzt man auch bei Gänsen.'],
    ['der Schüler | sprechen | a:sehr undeutlich | r:mit vollem Mund', 'nuscheln murmeln', 'singen jubeln', 'Kaum jemand kann ihn verstehen.'],
  ];

  /** Szenen für zwei verschiedene Verben: [Zeit, erster Satz, drei Sätze: [Satz, passend, passt nicht, Frage als Tipp, wörtliche Rede]] */
  D.SZENEN = [
    ['pr', 'Im Zoo ist viel los.', ['ein Affe=er | gehen | r:auf den Baum', 'klettern springen kraxeln steigen', 'stapfen trampeln watscheln', 'Wie kommt ein Affe hinauf?'], ['ein Elefant=er | gehen | a:schwerfällig | r:durch den Sand', 'stapfen trotten stampfen trampeln', 'huschen flitzen hüpfen trippeln', 'Wie bewegt sich ein schweres Tier?'], ['ein Pinguin=er | gehen | a:mit kurzen Schritten | r:zum Wasser', 'watscheln wackeln tapsen trippeln', 'galoppieren schreiten marschieren', 'Wie geht ein Tier mit ganz kurzen Beinen?']],
    ['pt', 'Es läutete zur Pause.', ['+die Kinder | gehen | a:schnell | r:nach draußen', 'rennen stürmen laufen flitzen sausen strömen', 'schlendern trotten bummeln', 'Wie bewegt man sich, wenn man es eilig hat?'], ['Leon | gehen | a:mit Gipsbein | r:zur Bank', 'humpeln hinken', 'rennen flitzen tanzen sprinten', 'Wie geht man mit einem verletzten Bein?'], ['der Hausmeister | gehen | a:gemütlich | r:über den Hof', 'schlendern spazieren bummeln', 'rennen hetzen rasen', 'Wie geht man, wenn man viel Zeit hat?']],
    ['pt', 'Auf der Burg begann ein Fest.', ['der König | gehen | a:feierlich | r:in den Saal', 'schreiten stolzieren', 'rennen humpeln kriechen trampeln', 'Wie bewegt sich ein König vor vielen Gästen?'], ['ein Diener=er | gehen | a:hastig | r:in die Küche', 'eilen rennen laufen hasten flitzen hetzen sausen', 'schlendern bummeln trödeln', 'Was tut jemand, der keine Zeit verlieren darf?'], ['ein Dieb=er | gehen | a:lautlos | r:über den Hof', 'schleichen huschen', 'stampfen trampeln poltern marschieren', 'Was tut jemand, den niemand hören soll?']],
    ['pr', 'Im Wald wird es Abend.', ['ein Hase=er | laufen | a:in großen Sprüngen | r:über das Feld', 'hoppeln hüpfen springen', 'kriechen schleichen trotten', 'Wie bewegt sich ein Tier mit langen Hinterbeinen?'], ['ein Bär=er | laufen | a:schwer | r:durch das Gebüsch', 'stapfen trotten stampfen trampeln tapsen', 'huschen trippeln tänzeln flitzen', 'Wie klingt es, wenn ein großes Tier kommt?'], ['ein Fuchs=er | laufen | a:leise | r:zum Hühnerstall', 'schleichen huschen pirschen', 'trampeln stampfen poltern', 'Wie nähert er sich, damit ihn keiner hört?']],
    ['pr', 'In der Stadt ist viel Verkehr.', ['ein Rennrad=es | fahren | a:sehr schnell | r:um die Ecke', 'rasen sausen flitzen düsen', 'zuckeln kriechen tuckern', 'Welches Verb sagt „sehr schnell fahren“?'], ['ein Traktor=er | fahren | a:langsam und laut | r:über die Kreuzung', 'tuckern rattern zuckeln knattern', 'flitzen sausen rasen', 'Wie klingt ein langsamer Motor?'], ['ein Kind=es | fahren | l:auf Rollschuhen | r:über den Platz', 'rollen gleiten sausen flitzen', 'tuckern rattern', 'Was tun die kleinen Räder unter den Füßen?']],
    ['pt', 'Kurz vor der Schule gab es Streit.', ['Max | sagen', 'fragen', 'antworten befehlen jubeln', 'Der eine will etwas wissen.', 'Wer hat mein Heft?'], ['Lea | sagen', 'antworten erwidern entgegnen rufen beteuern behaupten', 'fragen bitten', 'Lea gibt Auskunft.', 'Ich nicht.'], ['Ben | sagen | a:leise', 'flüstern murmeln wispern hauchen raunen', 'brüllen schreien rufen', 'Wie spricht Ben?', 'Es liegt unter deinem Stuhl.']],
    ['pt', 'Im Klassenzimmer war es unruhig.', ['die Lehrerin | sagen', 'fragen bitten mahnen', 'jubeln antworten prahlen', 'Sie möchte etwas und sagt es höflich.', 'Könnt ihr bitte leise sein?'], ['Tom | sagen', 'beteuern behaupten widersprechen murren maulen antworten erwidern entgegnen protestieren', 'fragen loben', 'Tom wehrt sich.', 'Ich habe gar nichts gesagt.'], ['Nele | sagen | a:traurig', 'jammern klagen seufzen schluchzen', 'jubeln fragen prahlen', 'Wie klingt eine traurige Stimme?', 'Mein Stift ist weg.']],
    ['pt', 'Das Spiel war vorbei.', ['das Team | sagen', 'jubeln rufen schreien brüllen johlen', 'jammern flüstern seufzen', 'Wie klingen Sieger?', 'Wir sind Meister!'], ['der Torwart | sagen | a:enttäuscht', 'seufzen klagen jammern stöhnen murren brummen schluchzen', 'jubeln lachen kichern', 'Wie klingt jemand, der verloren hat?', 'Schon wieder ein Gegentor.'], ['die Trainerin | sagen', 'loben schwärmen rufen jubeln', 'schimpfen drohen fragen', 'Sie ist sehr zufrieden.', 'Das habt ihr toll gemacht.']],
    ['pt', 'Im Zelt war es stockdunkel.', ['Emma | sagen | a:ganz leise', 'flüstern wispern hauchen raunen', 'brüllen jubeln kreischen', 'Emma will niemanden wecken.', 'Hörst du das auch?'], ['Finn | sagen | a:laut', 'schreien kreischen rufen brüllen', 'flüstern kichern loben', 'Finn hat Angst.', 'Eine Spinne!'], ['Papa | sagen', 'beruhigen trösten brummen erwidern antworten lachen murmeln', 'fragen jubeln schluchzen', 'Papa bleibt gelassen.', 'Das ist doch nur ein Blatt.']],
    ['pt', 'Im Laden hing ein bunter Drachen.', ['Ben | sagen', 'fragen', 'antworten loben', 'Ben will etwas wissen.', 'Was kostet er?'], ['die Verkäuferin | sagen', 'antworten erwidern entgegnen erklären', 'fragen bitten jammern', 'Sie gibt Auskunft.', 'Er kostet acht Euro.'], ['Mia | sagen | a:enttäuscht', 'seufzen jammern klagen stöhnen murmeln', 'jubeln lachen prahlen fragen', 'Wie klingt es, wenn das Geld nicht reicht?', 'Das ist mir zu teuer.']],
    ['pt', 'Abends saßen alle am Kamin.', ['Oma | sagen', 'erzählen beginnen berichten', 'fragen schimpfen jammern', 'Oma fängt mit einer Geschichte an.', 'Es war einmal ein Riese.'], ['Lea | sagen', 'fragen', 'antworten befehlen erzählen', 'Lea will es genauer wissen.', 'Wie groß war er denn?'], ['Opa | sagen | a:begeistert', 'schwärmen jubeln rufen', 'schimpfen jammern fragen seufzen', 'Opa ist ganz begeistert.', 'Das ist meine Lieblingsgeschichte.']],
    ['pt', 'Die Klasse besuchte ein Museum.', ['Anna | ansehen | t:lange | o:das große Gemälde', 'betrachten anschauen mustern studieren bewundern', 'überfliegen übersehen', 'Wie sieht man etwas an, das einem gefällt?'], ['Max | sehen | a:heimlich | r:hinter die Absperrung', 'spähen lugen linsen schielen', '', 'Wie blickt man, wenn es niemand merken soll?'], ['die Wärterin | ansehen | t:die ganze Zeit | o:die Klasse', 'beobachten bewachen überwachen beaufsichtigen mustern', 'übersehen verpassen', 'Was ist ihre Aufgabe?']],
    ['pr', 'Beim Frühstück ist es nicht still.', ['der Hamster | essen | l:im Käfig | i:einen Kern', 'knabbern fressen knacken', 'schlürfen löffeln trinken', 'Was tut ein kleines Tier mit seinen Zähnen?'], ['Opa | essen | a:laut | o:seine Suppe', 'schlürfen löffeln', 'knabbern nagen kauen', 'Welches Geräusch macht man bei heißer Brühe?'], ['Lena | essen | a:heimlich | i:ein Plätzchen', 'naschen stibitzen knabbern', 'schlürfen löffeln fressen', 'Wie isst man Süßes, wenn es niemand merken soll?']],
    ['pr', 'Am Samstag sind alle fleißig.', ['Mama | machen | i:einen Kuchen', 'backen', 'kochen braten', 'Was geschieht mit dem Teig?'], ['Paul | machen | i:ein Baumhaus', 'bauen errichten zimmern', 'kochen nähen', 'Was tut man mit Brettern und Nägeln?'], ['Oma | machen | i:eine Mütze | l:aus Wolle', 'stricken häkeln', 'backen kochen', 'Was tut man mit Wolle und Nadeln?']],
  ];

  /** Wirkung vorgegeben: [Lage, Vorlage, Satz mit dem alten Verb, passend, passt nicht, Tipp] */
  D.WIRKUNG = [
    ['Es soll spannend klingen.', '', 'ein Schatten=er | kommen | r:aus dem Gebüsch', 'huschen springen schießen schleichen stürzen gleiten', 'schlendern bummeln spazieren trotten', 'Schnell oder heimlich, beides macht es spannend.'],
    ['Es ist Sturm.', 'Der Wind war in den Bäumen zu hören.', 'der Wind | - | l:in den Bäumen', 'heulen pfeifen brausen toben rauschen tosen', 'säuseln flüstern plätschern', 'Lass den Wind selbst etwas tun.'],
    ['Es ist Sturm.', 'Die Wellen waren an der Küste zu hören.', '+die Wellen | - | l:an der Küste', 'tosen donnern krachen brausen rauschen toben', 'plätschern säuseln', 'Lass die Wellen selbst etwas tun, und zwar laut.'],
    ['Es ist ein ruhiger Sommertag.', 'Der Bach war neben dem Weg zu hören.', 'der Bach | - | l:neben dem Weg', 'plätschern murmeln gluckern rauschen', 'tosen donnern krachen', 'Lass den Bach selbst ein leises Geräusch machen.'],
    ['Es soll gruselig klingen.', 'Eine Tür war im Keller zu hören.', 'eine Tür=sie | - | l:im Keller', 'quietschen knarren ächzen knallen klappern', 'singen summen', 'Welche Geräusche macht eine alte Tür?'],
    ['Es soll spannend klingen.', '', 'der Dieb | gehen | r:über das Dach', 'schleichen huschen balancieren kriechen klettern', 'schlendern spazieren bummeln', 'Er darf nicht abstürzen und nicht auffallen.'],
    ['Es soll gefährlich klingen.', 'Der Löwe war hinter dem Gitter zu hören.', 'der Löwe | - | l:hinter dem Gitter', 'brüllen fauchen knurren grollen', 'schnurren piepsen miauen', 'Wie warnt ein Löwe seine Gegner?'],
    ['Es soll gemütlich klingen.', '', 'das Feuer | brennen | l:im Kamin', 'knistern flackern glimmen', 'wüten toben explodieren', 'Was hörst oder siehst du, wenn du davor sitzt?'],
    ['Es soll gefährlich klingen.', '', 'das Feuer | brennen | l:im ganzen Wald', 'lodern wüten toben', 'glimmen erlöschen', 'Das Feuer ist riesig und außer Kontrolle.'],
    ['Es soll lustig klingen.', '', 'der Clown | fallen | r:in die Torte', 'plumpsen purzeln stolpern platschen fliegen segeln', 'schweben gleiten', 'Stell dir vor, wie es aussieht und klingt.'],
    ['Es soll eilig klingen.', '', 'der Arzt | gehen | r:in das Zimmer', 'eilen stürmen rennen hasten laufen hetzen stürzen', 'schlendern trödeln schleichen bummeln', 'Jede Sekunde zählt.'],
    ['Es soll müde klingen.', '', '+die Wanderer | gehen | r:zur Hütte', 'trotten schlurfen schleichen wanken stapfen taumeln', 'hüpfen rennen tanzen stürmen', 'Sie können die Füße kaum noch heben.'],
    ['Es soll fröhlich klingen.', '', '+die Kinder | gehen | r:über die Wiese', 'hüpfen springen tanzen hopsen toben', 'schleichen trotten kriechen humpeln', 'Vor lauter Freude bleibt kein Fuß am Boden.'],
    ['Es soll laut klingen.', 'Der Motor war in der Halle zu hören.', 'der Motor | - | l:in der Halle', 'dröhnen knattern heulen rattern röhren brummen donnern', 'flüstern säuseln', 'Lass den Motor selbst Lärm machen.'],
    ['Es soll ganz still klingen.', '', 'der Schnee | fallen | r:auf das Dach', 'rieseln schweben sinken gleiten', 'krachen donnern prasseln poltern', 'Flocken sind leicht, man hört sie kaum.'],
    ['Es regnet sehr stark.', '', 'der Regen | fallen | r:auf das Zelt', 'prasseln trommeln klatschen peitschen hämmern strömen', 'tröpfeln rieseln', 'Welches Geräusch hörst du im Zelt?'],
    ['Es soll unheimlich klingen.', 'Eine Eule war im Turm zu hören.', 'eine Eule=sie | - | l:im Turm', 'rufen schreien heulen krächzen kreischen', 'kichern lachen zwitschern', 'Lass die Eule selbst ihre Stimme erheben.'],
    ['Es soll wütend klingen.', '', 'der Trainer | werfen | o:die Mütze | r:auf den Boden', 'schleudern pfeffern knallen schmettern schmeißen', 'legen', 'Er tut es mit viel Kraft.'],
    ['Es soll vorsichtig klingen.', '', 'Anna | gehen | r:über das dünne Eis', 'tappen schleichen balancieren trippeln kriechen robben', 'rennen stampfen trampeln springen', 'Das Eis könnte brechen. Wie bewegt man sich dann?'],
    ['Es soll schnell klingen.', '', 'der Skifahrer | fahren | r:ins Tal', 'rasen sausen flitzen schießen düsen', 'zuckeln kriechen tuckern', 'Der Wind pfeift ihm um die Ohren.'],
    ['Es soll langsam klingen.', '', 'der Zug | fahren | r:den Berg hinauf', 'kriechen zuckeln schnaufen schleichen tuckern keuchen', 'rasen sausen flitzen', 'Die alte Lok schafft die Steigung kaum.'],
    ['Es soll spannend klingen.', 'Ein Tier war hinter der Tür zu hören.', 'ein Tier=es | - | l:hinter der Tür', 'scharren kratzen knurren schnauben fauchen hecheln winseln', 'singen kichern lachen', 'Was tut ein Tier mit Pfoten oder Schnauze?'],
    ['Es soll friedlich klingen.', '', 'die Katze | liegen | l:auf dem Kissen', 'schnurren dösen schlummern schlafen ruhen', 'fauchen toben kreischen', 'Was tut eine zufriedene Katze?'],
    ['Es soll feierlich klingen.', 'Die Glocken waren über der Stadt zu hören.', '+die Glocken | - | l:über der Stadt', 'läuten klingen tönen erklingen schallen', 'scheppern quietschen klappern', 'Lass die Glocken selbst etwas tun.'],
    ['Es soll wild klingen.', '', 'der Wolf | essen | o:die Beute', 'verschlingen fressen zerreißen', 'naschen kosten knabbern', 'Der Wolf ist ein Raubtier und sehr hungrig.'],
    ['Es soll ängstlich klingen.', '', 'das Kind | liegen | l:in seinem Bett', 'zittern bibbern schlottern', 'toben jubeln tanzen', 'Was macht der Körper vor Angst?'],
    ['Es ist eine klare Nacht.', 'Die Sterne waren über dem See zu sehen.', '+die Sterne | - | l:über dem See', 'funkeln leuchten glitzern strahlen blinken glänzen', 'erlöschen verschwinden', 'Lass die Sterne selbst etwas tun.'],
    ['Es ist Frühling.', 'Die Blumen waren im Garten zu sehen.', '+die Blumen | - | l:im Garten', 'blühen leuchten duften sprießen wachsen', 'welken vertrocknen verwelken', 'Was tun Blumen, wenn es warm wird?'],
    ['Es soll gefährlich klingen.', '', 'der Felsen | fallen | r:ins Tal', 'stürzen krachen donnern poltern rollen sausen', 'schweben segeln gleiten', 'Er ist schwer und schnell.'],
    ['Es soll traurig klingen.', '', 'das Kind | sitzen | l:auf der Treppe', 'weinen schluchzen heulen jammern wimmern', 'lachen kichern jubeln singen', 'Sag nicht, dass es sitzt, sondern was man hört.'],
    ['Es soll spannend klingen.', '', 'die Schlange | kommen | r:aus dem Korb', 'kriechen gleiten schießen schnellen', 'hüpfen trippeln schlendern', 'Eine Schlange hat keine Beine. Wie bewegt sie sich?'],
    ['Es ist sehr heiß.', 'Die Sonne war über der Wüste zu sehen.', 'die Sonne | - | l:über der Wüste', 'glühen brennen strahlen leuchten stechen', 'erlöschen frieren', 'Man spürt sie auf der Haut wie ein Feuer.'],
    ['Es soll frech klingen.', '', 'der Affe | nehmen | o:den Hut', 'schnappen stibitzen klauen stehlen mopsen grapschen packen', 'schenken bezahlen', 'Er fragt nicht, ob er darf.'],
    ['Es soll gewaltig klingen.', '', 'das Wasser | fallen | r:über die Felsen', 'stürzen donnern tosen rauschen krachen brausen', 'tröpfeln rieseln', 'Es ist ein riesiger Wasserfall.'],
    ['Es soll heimlich klingen.', '', '+zwei Mädchen | sprechen | l:hinter der Hecke', 'flüstern tuscheln wispern munkeln', 'brüllen grölen schreien johlen', 'Keiner soll etwas verstehen.'],
    ['Es soll stolz klingen.', '', 'der Hahn | gehen | r:über den Hof', 'stolzieren schreiten marschieren', 'humpeln kriechen schlurfen schleichen', 'Er hebt den Kopf und zeigt sein Gefieder.'],
    ['Es soll aufregend klingen.', '', 'das Boot | fahren | r:durch die Stromschnellen', 'schaukeln tanzen schwanken rasen schießen sausen wackeln flitzen', 'dümpeln schleichen', 'Überall sind Wellen und Strudel.'],
    ['Es ist ein eisiger Wintertag.', '', 'der Wind | wehen | r:durch die Straßen', 'fegen pfeifen heulen brausen toben jagen', 'säuseln flüstern', 'Der Wind ist stark, und man hört ihn.'],
    ['Es soll unruhig klingen.', '', 'das Pferd | stehen | l:in der Box', 'scharren schnauben stampfen tänzeln wiehern', 'dösen schlafen ruhen', 'Was tut ein nervöses Pferd mit Hufen oder Nüstern?'],
    ['Es soll überraschend klingen.', '', 'der Kasper | kommen | r:aus der Kiste', 'springen schießen hüpfen schnellen', 'kriechen schleichen trotten', 'Alle zucken zusammen, so plötzlich ist er da.'],
    ['Es soll gierig klingen.', '', 'die Möwe | nehmen | o:die Pommes', 'schnappen stibitzen packen klauen stehlen verschlingen fressen', 'schenken bezahlen', 'Möwen am Strand fragen nicht.'],
    ['Es soll gefährlich klingen.', '', 'das Krokodil | schwimmen | r:zum Ufer', 'gleiten schießen schnellen', 'trippeln hüpfen schlendern', 'Es bewegt sich lautlos oder blitzschnell.'],
    ['Es ist ein windiger Herbsttag.', '', '+die Blätter | fallen | r:zur Erde', 'segeln schweben trudeln wirbeln tanzen gleiten rieseln', 'krachen donnern plumpsen', 'Blätter sind leicht, der Wind spielt mit ihnen.'],
  ];

  /* ======================= Wörtliche Rede ======================= */
  /** Redebeiträge: [wer, Verb, Rede]. 0–21 Fragen, 22–43 Ausrufe, ab 44 Aussagen */
  D.REDE = [
    ['Mama', 'fragen', 'Hast du Hunger?'], ['Lena', 'fragen', 'Wo ist mein Ball?'], ['Ben', 'fragen', 'Kommst du mit?'], ['Opa', 'fragen', 'Wer hat die Zeitung?'], ['Nele', 'fragen', 'Darf ich auch probieren?'], ['der Arzt', 'fragen', 'Wo tut es weh?'],
    ['Finn', 'fragen', 'Wann sind wir endlich da?'], ['die Lehrerin', 'fragen', 'Wer kennt die Lösung?'], ['Tom', 'fragen', 'Warum bellt der Hund?'], ['Emma', 'fragen', 'Leihst du mir dein Rad?'], ['der Kellner', 'fragen', 'Was möchtet ihr trinken?'],
    ['Sophie', 'fragen', 'Hörst du das Rauschen?'], ['Jonas', 'fragen', 'Spielen wir noch eine Runde?'], ['Oma', 'fragen', 'Habt ihr gut geschlafen?'], ['Max', 'fragen', 'Wie funktioniert der Motor?'], ['die Pilotin', 'fragen', 'Sind alle angeschnallt?'],
    ['Lea', 'fragen', 'Wem gehört der Schirm?'], ['Papa', 'fragen', 'Soll ich dir helfen?'], ['Leon', 'fragen', 'Welcher Bus fährt zum Zoo?'], ['Anna', 'fragen', 'Bist du noch wach?'], ['der Trainer', 'fragen', 'Wer schießt den Elfmeter?'], ['Mia', 'fragen', 'Gibst du mir das Salz?'],
    ['Tom', 'rufen', 'Komm schnell her!'], ['der Trainer', 'rufen', 'Lauf schneller!'], ['Anna', 'rufen', 'Pass auf!'], ['Leon', 'schreien', 'Haltet den Dieb!'], ['Papa', 'rufen', 'Das Essen wird kalt!'], ['der Kapitän', 'befehlen', 'Holt die Segel ein!'],
    ['Mia', 'jubeln', 'Ich habe gewonnen!'], ['Paul', 'brüllen', 'Lass sofort los!'], ['die Bademeisterin', 'rufen', 'Alle raus aus dem Wasser!'], ['Emma', 'rufen', 'Schau mal, ein Reh!'], ['Opa', 'schimpfen', 'Weg von meinen Kirschen!'], ['Lea', 'kreischen', 'Da sitzt eine Spinne!'],
    ['Jonas', 'rufen', 'Wirf mir den Ball zu!'], ['der Schaffner', 'rufen', 'Bitte alle einsteigen!'], ['Nele', 'rufen', 'Warte auf mich!'], ['Finn', 'jubeln', 'Morgen sind Ferien!'], ['die Nachbarin', 'rufen', 'Euer Hund ist wieder da!'], ['Ben', 'schreien', 'Das Boot kippt um!'],
    ['Mama', 'rufen', 'Vergiss deine Jacke nicht!'], ['Sophie', 'rufen', 'Halt dich gut fest!'], ['Max', 'brüllen', 'Der Turm fällt um!'], ['das Publikum', 'rufen', 'Noch ein Lied!'],
    ['Oma', 'sagen', 'Das Essen ist fertig.'], ['Paul', 'sagen', 'Ich bin fertig.'], ['Finn', 'sagen', 'Ich habe den Schlüssel gefunden.'], ['Sophie', 'erzählen', 'Morgen fahren wir ans Meer.'], ['Leon', 'flüstern', 'Hinter dem Vorhang steht jemand.'], ['die Ärztin', 'erklären', 'Der Arm ist nicht gebrochen.'],
    ['Mia', 'antworten', 'Ich nehme das rote Kleid.'], ['Papa', 'brummen', 'Der Wagen springt nicht an.'], ['Nele', 'seufzen', 'Meine Blumen sind vertrocknet.'], ['der Zauberer', 'verraten', 'In der Kiste ist ein doppelter Boden.'], ['Emma', 'sagen', 'Mein Bruder schnarcht jede Nacht.'], ['Jonas', 'berichten', 'Wir haben im Zelt geschlafen.'],
    ['Lena', 'murmeln', 'Das glaube ich nicht.'], ['Opa', 'erzählen', 'Früher stand hier eine Mühle.'], ['Max', 'prahlen', 'Ich kann drei Minuten tauchen.'], ['die Försterin', 'erklären', 'Im Winter füttern wir die Rehe.'], ['Tom', 'sagen', 'Der Zug hat Verspätung.'], ['Anna', 'gähnen', 'Ich gehe jetzt ins Bett.'],
    ['Ben', 'jammern', 'Mein Eis ist auf den Boden gefallen.'], ['Lea', 'sagen', 'Die Bücherei schließt um sechs Uhr.'], ['der Detektiv', 'murmeln', 'Diese Spur ist ganz frisch.'], ['Mama', 'sagen', 'Heute gibt es Nudeln mit Pilzen.'],
    ['Paul', 'melden', 'Die Lampe im Flur ist kaputt.'], ['Oma', 'erzählen', 'Dein Vater war ein wildes Kind.'], ['Sophie', 'flüstern', 'Die Katze hat vier Junge.'], ['der Gärtner', 'sagen', 'Diese Pflanze braucht viel Licht.'], ['Finn', 'antworten', 'Der Schlüssel liegt unter der Matte.'], ['Emma', 'klagen', 'Mein neuer Schuh drückt.'],
    ['Leon', 'sagen', 'Ich habe keine Angst vor Hunden.'], ['die Reporterin', 'berichten', 'Das Museum öffnet nächste Woche.'], ['Nele', 'sagen', 'Wir üben heute für das Konzert.'], ['Jonas', 'behaupten', 'Ich habe das Licht ausgemacht.'], ['der Wirt', 'sagen', 'Heute ist kein Tisch mehr frei.'], ['Mia', 'erzählen', 'Unser Hamster ist entwischt.'],
    ['Max', 'flüstern', 'Der Lehrer hat einen Fleck am Hemd.'], ['Anna', 'sagen', 'Ich warte vor dem Kino.'], ['Papa', 'erklären', 'Der Mond leuchtet nicht selbst.'], ['Tom', 'murren', 'Schon wieder muss ich abspülen.'], ['die Pilotin', 'sagen', 'Wir landen in zehn Minuten.'], ['Lena', 'verraten', 'Ich habe das Geschenk versteckt.'],
  ];
  /** Aus Bericht wird Rede: [Bericht, wer, Verb, richtige Reden, falsche Reden mit falscher Person, Tipp] */
  D.BERICHT = [
    ['Max möchte mitspielen. Er fragt, ob er mitspielen darf.', 'Max', 'fragen', ['Darf ich mitspielen?', 'Kann ich mitspielen?'], ['Darf er mitspielen?', 'Kann er mitspielen?'], 'Max spricht über sich selbst. Welches Wort benutzt er?'],
    ['Lea sagt, dass sie ihre Brille sucht.', 'Lea', 'sagen', ['Ich suche meine Brille.'], ['Ich suche ihre Brille.', 'Sie sucht ihre Brille.'], 'Aus „sie“ wird … Und wem gehört die Brille?'],
    ['Ben sagt, dass er seinen Bruder abholt.', 'Ben', 'sagen', ['Ich hole meinen Bruder ab.'], ['Ich hole seinen Bruder ab.', 'Er holt seinen Bruder ab.'], 'Ben spricht über sich. Zu wem gehört der Bruder?'],
    ['Nele fragt, ob sie das Fenster öffnen darf.', 'Nele', 'fragen', ['Darf ich das Fenster öffnen?', 'Kann ich das Fenster öffnen?'], ['Darf sie das Fenster öffnen?'], 'Eine Frage beginnt hier mit dem Verb. Und wer spricht?'],
    ['Opa erzählt, dass er früher Trompete gespielt hat.', 'Opa', 'erzählen', ['Ich habe früher Trompete gespielt.', 'Früher habe ich Trompete gespielt.'], ['Er hat früher Trompete gespielt.', 'Früher hat er Trompete gespielt.'], 'Opa spricht von sich. Wohin gehört dann das Verb?'],
    ['Emma sagt, dass ihr Zahn wackelt.', 'Emma', 'sagen', ['Mein Zahn wackelt.'], ['Ihr Zahn wackelt.'], 'Es ist Emmas eigener Zahn. Wie nennt sie ihn?'],
    ['Tom fragt, wann der Bus kommt.', 'Tom', 'fragen', ['Wann kommt der Bus?'], [], 'In einer Frage rückt das Verb nach vorn.'],
    ['Die Kinder rufen, dass sie Hunger haben.', '+die Kinder', 'rufen', ['Wir haben Hunger!'], ['Sie haben Hunger!', 'Die Kinder haben Hunger!'], 'Mehrere sprechen über sich selbst. Welches Fürwort benutzen sie?'],
    ['Paul fragt Mia, ob sie ihm hilft.', 'Paul', 'fragen', ['Hilfst du mir?', 'Mia, hilfst du mir?', 'Kannst du mir helfen?'], ['Hilft sie ihm?', 'Hilfst du ihm?', 'Hilft sie mir?'], 'Paul spricht Mia an. Welche zwei Wörter ändern sich?'],
    ['Sophie sagt, dass sie heute bei ihrer Oma schläft.', 'Sophie', 'sagen', ['Ich schlafe heute bei meiner Oma.', 'Heute schlafe ich bei meiner Oma.'], ['Ich schlafe heute bei ihrer Oma.', 'Sie schläft heute bei ihrer Oma.', 'Heute schlafe ich bei ihrer Oma.'], 'Zwei Wörter ändern sich: wer schläft und wessen Oma.'],
    ['Der Räuber ruft, dass er den Schatz behält.', 'der Räuber', 'rufen', ['Ich behalte den Schatz!'], ['Er behält den Schatz!'], 'Der Räuber spricht über sich. Ändere auch die Form des Verbs.'],
    ['Jonas fragt, wo seine Schuhe sind.', 'Jonas', 'fragen', ['Wo sind meine Schuhe?'], ['Wo sind seine Schuhe?'], 'Jonas meint seine eigenen Schuhe. Wie sagt er das selbst?'],
    ['Anna sagt, dass sie keine Pilze mag.', 'Anna', 'sagen', ['Ich mag keine Pilze.'], ['Sie mag keine Pilze.'], 'Anna spricht über sich selbst.'],
    ['Leon fragt Papa, ob er ihm das Seil gibt.', 'Leon', 'fragen', ['Gibst du mir das Seil?', 'Papa, gibst du mir das Seil?', 'Kannst du mir das Seil geben?'], ['Gibt er ihm das Seil?', 'Gibst du ihm das Seil?'], 'Leon spricht Papa an. Er selbst möchte das Seil haben.'],
    ['Die Lehrerin sagt, dass sie die Hefte einsammelt.', 'die Lehrerin', 'sagen', ['Ich sammle die Hefte ein.', 'Ich sammele die Hefte ein.'], ['Sie sammelt die Hefte ein.'], 'Wer sammelt? Das Verb teilt sich in der Rede wieder.'],
    ['Finn erzählt, dass er einen Fuchs gesehen hat.', 'Finn', 'erzählen', ['Ich habe einen Fuchs gesehen.'], ['Er hat einen Fuchs gesehen.'], 'Finn hat es selbst erlebt. Das Verb rückt wieder nach vorn.'],
    ['Lena fragt, ob ihre Freundin mitkommen darf.', 'Lena', 'fragen', ['Darf meine Freundin mitkommen?', 'Kann meine Freundin mitkommen?'], ['Darf ihre Freundin mitkommen?'], 'Es geht um Lenas eigene Freundin.'],
    ['Mia sagt, dass sie ihren Koffer packt.', 'Mia', 'sagen', ['Ich packe meinen Koffer.'], ['Ich packe ihren Koffer.', 'Sie packt ihren Koffer.'], 'Zwei Wörter ändern sich: wer packt und wessen Koffer.'],
    ['Oma fragt, wer den Kuchen gegessen hat.', 'Oma', 'fragen', ['Wer hat den Kuchen gegessen?'], [], 'In der Frage steht „hat“ an einer anderen Stelle.'],
    ['Der Hausmeister sagt, dass er die Tür repariert.', 'der Hausmeister', 'sagen', ['Ich repariere die Tür.'], ['Er repariert die Tür.'], 'Er spricht über sich selbst. Ändere auch das Verb.'],
    ['Emma fragt Tom, ob er ihr Heft gefunden hat.', 'Emma', 'fragen', ['Hast du mein Heft gefunden?', 'Tom, hast du mein Heft gefunden?'], ['Hat er ihr Heft gefunden?', 'Hast du ihr Heft gefunden?'], 'Emma spricht Tom an. Und wessen Heft ist es?'],
    ['Max sagt, dass ihm kalt ist.', 'Max', 'sagen', ['Mir ist kalt.'], ['Ihm ist kalt.', 'Mich ist kalt.'], 'Aus „ihm“ wird ein anderes Wort, wenn Max selbst spricht.'],
    ['Papa sagt, dass er gleich kommt.', 'Papa', 'sagen', ['Ich komme gleich.', 'Gleich komme ich.'], ['Er kommt gleich.'], 'Papa spricht über sich selbst.'],
    ['Die Zwillinge sagen, dass sie ihr Zimmer aufräumen.', '+die Zwillinge', 'sagen', ['Wir räumen unser Zimmer auf.'], ['Wir räumen ihr Zimmer auf.', 'Sie räumen ihr Zimmer auf.'], 'Zwei Kinder sprechen über sich. Und wem gehört das Zimmer?'],
    ['Ben fragt, warum der Himmel blau ist.', 'Ben', 'fragen', ['Warum ist der Himmel blau?'], [], 'In einer Frage bleibt das Verb nicht am Ende.'],
    ['Nele erzählt, dass sie einen Brief bekommen hat.', 'Nele', 'erzählen', ['Ich habe einen Brief bekommen.'], ['Sie hat einen Brief bekommen.'], 'Nele spricht über sich. Ändere auch „hat“.'],
    ['Der Pirat ruft, dass sein Schiff sinkt.', 'der Pirat', 'rufen', ['Mein Schiff sinkt!'], ['Sein Schiff sinkt!'], 'Es ist das Schiff des Piraten. Wie nennt er es selbst?'],
    ['Lea fragt, ob sie noch lesen darf.', 'Lea', 'fragen', ['Darf ich noch lesen?', 'Kann ich noch lesen?'], ['Darf sie noch lesen?'], 'Lea fragt für sich selbst.'],
    ['Opa sagt, dass er seinen Hut vermisst.', 'Opa', 'sagen', ['Ich vermisse meinen Hut.'], ['Ich vermisse seinen Hut.', 'Er vermisst seinen Hut.'], 'Zwei Wörter ändern sich: wer sucht und wessen Hut.'],
    ['Sophie fragt Paul, wie alt er ist.', 'Sophie', 'fragen', ['Wie alt bist du?', 'Paul, wie alt bist du?'], ['Wie alt ist er?', 'Wie alt bin ich?'], 'Sophie spricht Paul direkt an.'],
    ['Die Spieler rufen, dass sie gewonnen haben.', '+die Spieler', 'rufen', ['Wir haben gewonnen!'], ['Sie haben gewonnen!'], 'Mehrere sprechen über sich selbst.'],
    ['Tom sagt, dass sein Vater Pilot ist.', 'Tom', 'sagen', ['Mein Vater ist Pilot.'], ['Sein Vater ist Pilot.'], 'Tom spricht von seinem eigenen Vater. Wo steht dann „ist“?'],
    ['Mama fragt Jonas, ob er sein Zimmer aufgeräumt hat.', 'Mama', 'fragen', ['Hast du dein Zimmer aufgeräumt?', 'Jonas, hast du dein Zimmer aufgeräumt?'], ['Hast du sein Zimmer aufgeräumt?', 'Hat er sein Zimmer aufgeräumt?'], 'Mama spricht Jonas an. Zwei Wörter ändern sich.'],
    ['Anna sagt, dass sie sich freut.', 'Anna', 'sagen', ['Ich freue mich.'], ['Ich freue sich.', 'Sie freut sich.'], 'Auch „sich“ ändert sich, wenn Anna selbst spricht.'],
    ['Der Wanderer fragt, wohin der Weg führt.', 'der Wanderer', 'fragen', ['Wohin führt der Weg?'], [], 'In der Frage rückt das Verb nach vorn.'],
    ['Leon sagt, dass er seine Mutter anruft.', 'Leon', 'sagen', ['Ich rufe meine Mutter an.'], ['Ich rufe seine Mutter an.', 'Er ruft seine Mutter an.'], 'Das Verb teilt sich in der Rede wieder. Und wessen Mutter ist es?'],
    ['Finn fragt Lea, ob sie mit ihm tanzt.', 'Finn', 'fragen', ['Tanzt du mit mir?', 'Lea, tanzt du mit mir?'], ['Tanzt sie mit ihm?', 'Tanzt du mit ihm?'], 'Finn spricht Lea an. Zwei Wörter ändern sich.'],
    ['Die Forscherin berichtet, dass sie eine Höhle entdeckt hat.', 'die Forscherin', 'berichten', ['Ich habe eine Höhle entdeckt.'], ['Sie hat eine Höhle entdeckt.'], 'Sie spricht über sich. Das Verb steht dann an zweiter Stelle.'],
    ['Paul sagt, dass er sein Rad verkauft.', 'Paul', 'sagen', ['Ich verkaufe mein Rad.'], ['Ich verkaufe sein Rad.', 'Er verkauft sein Rad.'], 'Zwei Wörter ändern sich: wer verkauft und wessen Rad.'],
    ['Lena sagt, dass sie den Film schon kennt.', 'Lena', 'sagen', ['Ich kenne den Film schon.', 'Den Film kenne ich schon.'], ['Sie kennt den Film schon.'], 'Lena spricht über sich selbst. Wo steht dann das Verb?'],
  ];
  /** Kleine Gespräche: drei Beiträge [wer, Verb, Rede]; je zwei benachbarte werden eine Aufgabe */
  D.DIALOG = [
    [['Emma', 'fragen', 'Wann beginnt der Film?'], ['Jonas', 'antworten', 'Er beginnt um vier Uhr.'], ['Emma', 'rufen', 'Dann müssen wir los!']],
    [['der Verkäufer', 'fragen', 'Was möchtest du kaufen?'], ['Nele', 'antworten', 'Ich nehme zwei Brezen.'], ['der Verkäufer', 'fragen', 'Darf es noch etwas sein?']],
    [['Tom', 'fragen', 'Wo ist der Leuchtturm?'], ['die Fischerin', 'antworten', 'Er steht hinter den Dünen.'], ['Tom', 'sagen', 'Dann ist es nicht mehr weit.']],
    [['Mama', 'fragen', 'Warum bist du so schmutzig?'], ['Finn', 'erklären', 'Ich bin in den Graben gefallen.'], ['Mama', 'seufzen', 'Schon wieder die gute Hose.']],
    [['Lea', 'flüstern', 'Da raschelt etwas.'], ['Ben', 'fragen', 'Ist das ein Igel?'], ['Lea', 'antworten', 'Ich glaube, es ist eine Maus.']],
    [['der Lehrer', 'fragen', 'Wer war schon einmal in Rom?'], ['Sophie', 'rufen', 'Ich war im Sommer dort!'], ['der Lehrer', 'sagen', 'Dann kannst du uns viel erzählen.']],
    [['Paul', 'rufen', 'Der Ball liegt auf dem Dach!'], ['Opa', 'brummen', 'Ich hole die Leiter.'], ['Paul', 'fragen', 'Darf ich hinaufklettern?']],
    [['Mia', 'fragen', 'Hast du meinen Hamster gesehen?'], ['Leon', 'antworten', 'Er sitzt unter dem Schrank.'], ['Mia', 'jubeln', 'Du hast ihn gefunden!']],
    [['die Ärztin', 'fragen', 'Seit wann tut der Bauch weh?'], ['Anna', 'antworten', 'Es begann gestern Abend.'], ['die Ärztin', 'sagen', 'Du bekommst einen warmen Tee.']],
    [['Max', 'rufen', 'Die Brücke wackelt!'], ['Papa', 'antworten', 'Halte dich am Seil fest.'], ['Max', 'fragen', 'Wie tief ist die Schlucht?']],
    [['Oma', 'fragen', 'Wer deckt den Tisch?'], ['Jonas', 'sagen', 'Ich hole schon die Teller.'], ['Oma', 'rufen', 'Vergiss das Besteck nicht!']],
    [['Lena', 'fragen', 'Wie heißt dein Hund?'], ['der Nachbar', 'antworten', 'Er heißt Balu.'], ['Lena', 'fragen', 'Darf ich ihn streicheln?']],
    [['der Kapitän', 'rufen', 'Land in Sicht!'], ['der Matrose', 'fragen', 'Ist das die Schatzinsel?'], ['der Kapitän', 'murmeln', 'Das werden wir bald wissen.']],
    [['Ben', 'jammern', 'Mein Turm ist umgefallen.'], ['Nele', 'trösten', 'Wir bauen ihn zusammen wieder auf.'], ['Ben', 'fragen', 'Holst du die großen Steine?']],
    [['die Trainerin', 'fragen', 'Wer geht ins Tor?'], ['Emma', 'rufen', 'Heute bin ich dran!'], ['die Trainerin', 'sagen', 'Dann zieh die Handschuhe an.']],
    [['Finn', 'fragen', 'Warum leuchten Sterne?'], ['Papa', 'erklären', 'Sterne sind heiße Kugeln aus Gas.'], ['Finn', 'staunen', 'Dann ist die Sonne auch ein Stern.']],
    [['Sophie', 'flüstern', 'Der Schatz liegt im Keller.'], ['Tom', 'fragen', 'Hast du eine Taschenlampe?'], ['Sophie', 'antworten', 'Sie steckt in meiner Jacke.']],
    [['der Wirt', 'fragen', 'Hat es euch geschmeckt?'], ['Opa', 'antworten', 'Die Knödel waren wunderbar.'], ['der Wirt', 'sagen', 'Das freut die Köchin.']],
    [['Anna', 'rufen', 'Unser Zug fährt gleich ab!'], ['Leon', 'antworten', 'Ich finde meine Fahrkarte nicht.'], ['Anna', 'sagen', 'Sie steckt in deiner Hand.']],
    [['Mama', 'sagen', 'Morgen kommt Tante Rosa.'], ['Paul', 'fragen', 'Bringt sie den Papagei mit?'], ['Mama', 'lachen', 'Ohne ihn verreist sie nie.']],
  ];
  /** Rede in einem Erzählsatz: [vor der Rede, Rede, nach der Rede (mit Verb am Anfang), Tipp]. In der Vorlage fehlen alle Zeichen. */
  D.ERZAEHL = [
    ['Leon rannte zum Tor und rief', 'Achtung, der Ball kommt!', '', 'Lies laut. Ab welchem Wort hörst du Leon?'],
    ['', 'Hast du das Geräusch gehört?', 'flüsterte Mia und hielt Toms Hand fest', 'Wo hört Mia auf zu sprechen?'],
    ['Oma öffnete den Schrank und fragte', 'Wer hat die Plätzchen gegessen?', '', 'Lies laut. Ab welchem Wort hörst du Oma?'],
    ['', 'Ich gebe nicht auf.', 'murmelte Paul und band sich die Schuhe zu', 'Wo hört Paul auf zu sprechen? Dort endet die Rede.'],
    ['Der Räuber zog den Hut und sagte', 'Heute hattet ihr Glück.', '', 'Was hörst du wirklich aus dem Mund des Räubers?'],
    ['', 'Wo sind meine Schuhe?', 'schimpfte Papa und suchte unter dem Sofa', 'Papa fragt etwas. Wo ist seine Frage zu Ende?'],
    ['Anna zeigte auf den Himmel und rief', 'Dort fliegt ein Adler!', '', 'Ab welchem Wort hörst du Anna?'],
    ['', 'Wir haben uns verlaufen.', 'seufzte Finn und setzte sich auf einen Stein', 'Was sagt Finn, und was tut er?'],
    ['Die Königin stand auf und fragte', 'Wer hat meinen Ring gefunden?', '', 'Ab welchem Wort spricht die Königin?'],
    ['', 'Bleib sofort stehen!', 'schrie der Wächter und lief hinter dem Dieb her', 'Wo hört der Wächter auf zu schreien?'],
    ['Lena beugte sich über den Brunnen und rief', 'Ist da unten jemand?', '', 'Ab welchem Wort hörst du Lena?'],
    ['', 'Der Kuchen ist fertig.', 'verkündete Opa und stellte ihn auf den Tisch', 'Was sagt Opa, und was tut er?'],
    ['Der Hausmeister kratzte sich am Kopf und brummte', 'Das Schloss ist verrostet.', '', 'Ab welchem Wort hörst du den Hausmeister?'],
    ['', 'Darf ich auch einmal fahren?', 'fragte Nele und streckte die Hand aus', 'Wo hört Neles Frage auf?'],
    ['Emma schlug das Buch zu und sagte', 'Das Ende gefällt mir nicht.', '', 'Was hörst du wirklich aus Emmas Mund?'],
    ['', 'Das ist meine Mütze!', 'rief Jonas und riss sie Ben aus der Hand', 'Wo hört Jonas auf zu rufen?'],
    ['Der Zauberer klopfte auf die Kiste und fragte', 'Wer traut sich hinein?', '', 'Ab welchem Wort spricht der Zauberer?'],
    ['', 'Ich habe nichts gehört.', 'behauptete Max und wurde rot', 'Was sagt Max, und was geschieht mit ihm?'],
    ['Sophie wischte sich die Tränen ab und flüsterte', 'Danke für deine Hilfe.', '', 'Ab welchem Wort hörst du Sophie?'],
    ['', 'Wie kommen wir über den Fluss?', 'fragte Tom und warf einen Ast ins Wasser', 'Wo ist Toms Frage zu Ende?'],
    ['Die Forscherin hob den Knochen auf und staunte', 'Das war ein riesiges Tier.', '', 'Ab welchem Wort hörst du die Forscherin?'],
    ['', 'Nimm den Schirm mit!', 'rief Mama und winkte aus dem Fenster', 'Was ruft Mama, und was tut sie dabei?'],
    ['Der Trainer klatschte in die Hände und brüllte', 'Noch zwei Runden!', '', 'Ab welchem Wort hörst du den Trainer?'],
    ['', 'Hier war jemand vor uns.', 'sagte der Detektiv und zeigte auf die Spuren', 'Wo hört der Detektiv auf zu sprechen?'],
    ['Lea hielt sich die Nase zu und fragte', 'Was riecht hier so seltsam?', '', 'Ab welchem Wort hörst du Lea?'],
    ['', 'Mir ist langweilig.', 'maulte Ben und ließ sich aufs Bett fallen', 'Was sagt Ben, und was tut er?'],
    ['Der Kapitän blickte durch das Fernrohr und rief', 'Ein Schiff kommt näher!', '', 'Ab welchem Wort spricht der Kapitän?'],
    ['', 'Kannst du mir das erklären?', 'bat Anna und schob das Heft über den Tisch', 'Wo ist Annas Bitte zu Ende?'],
    ['Paul kletterte vom Baum und jubelte', 'Ich habe es geschafft!', '', 'Ab welchem Wort hörst du Paul?'],
    ['', 'Morgen wird es regnen.', 'meinte Oma und sah zum Himmel', 'Was sagt Oma, und was tut sie?'],
    ['Die Ärztin sah auf das Bild und erklärte', 'Der Fuß ist nur verstaucht.', '', 'Ab welchem Wort hörst du die Ärztin?'],
    ['', 'Hilfe, ich sinke ein!', 'schrie Leon und griff nach einem Ast', 'Wo hört Leon auf zu schreien? In der Rede fehlt auch ein kleines Komma.'],
    ['Mia legte den Finger auf die Lippen und wisperte', 'Der Hund schläft endlich.', '', 'Ab welchem Wort hörst du Mia?'],
    ['', 'Wem gehört dieser Koffer?', 'fragte die Schaffnerin und öffnete die Tür', 'Wo hört die Frage auf?'],
    ['Opa schüttelte den Kopf und sagte', 'So etwas gab es früher nicht.', '', 'Was hörst du wirklich aus Opas Mund?'],
    ['', 'Das Wasser ist eiskalt!', 'kreischte Lena und sprang zurück ans Ufer', 'Was ruft Lena, und was tut sie dann?'],
    ['Finn blieb an der Tür stehen und fragte', 'Darf ich hereinkommen?', '', 'Ab welchem Wort hörst du Finn?'],
    ['', 'Ihr seid die Besten!', 'rief die Trainerin und umarmte das ganze Team', 'Wo hört die Trainerin auf zu rufen?'],
    ['Der Riese gähnte laut und brummte', 'Ich habe hundert Jahre geschlafen.', '', 'Ab welchem Wort spricht der Riese?'],
    ['', 'Wer kommt mit in die Höhle?', 'fragte Max und schaltete die Lampe ein', 'Wo ist die Frage zu Ende?'],
  ];

  /* ======================= Sätze verändern ======================= */
  /** Eigenschaft doppelt: [Subjekt, gebeugt vor dem Nomen, Eigenschaft, zweite Eigenschaft] „Der runde Ball ist rund und rot.“ */
  D.DOPPELT_E = [
    ['der Ball', 'runde', 'rund', 'rot'], ['die Suppe', 'heiße', 'heiß', 'scharf'], ['das Pferd', 'weiße', 'weiß', 'sehr schnell'], ['der Turm', 'hohe', 'hoch', 'schief'], ['die Straße', 'enge', 'eng', 'dunkel'],
    ['das Kissen', 'weiche', 'weich', 'blau'], ['der Koffer', 'schwere', 'schwer', 'alt'], ['die Zitrone', 'saure', 'sauer', 'gelb'], ['das Messer', 'scharfe', 'scharf', 'sehr spitz'], ['der Fluss', 'breite', 'breit', 'tief'],
    ['die Höhle', 'dunkle', 'dunkel', 'feucht'], ['das Brot', 'frische', 'frisch', 'noch warm'], ['der Riese', 'starke', 'stark', 'gutmütig'], ['die Leiter', 'lange', 'lang', 'wackelig'], ['das Wasser', 'kalte', 'kalt', 'ganz klar'],
    ['der Mantel', 'warme', 'warm', 'viel zu groß'], ['die Katze', 'schlaue', 'schlau', 'neugierig'], ['das Fenster', 'schmutzige', 'schmutzig', 'kaputt'], ['der Stein', 'glatte', 'glatt', 'flach'], ['die Tasche', 'leere', 'leer', 'zerrissen'],
  ];
  /** Zeit oder Reihenfolge doppelt: Satz mit „erste Angabe~zweite Angabe“; die Vorlage nennt beide */
  D.DOPPELT_Z = [
    'wir | gehen | t:am Abend~abends | r:nach Hause', 'Tom | schlafen | t:in der Nacht~nachts | a:unruhig', 'Oma | trinken | t:am Morgen~morgens | i:Tee', 'wir | essen | t:am Mittag~mittags | i:Nudeln',
    'Lea | trainieren | t:am Montag~montags | l:im Verein', 'der Bus | fahren | t:jeden Tag~täglich | r:zum Bahnhof', 'Papa | arbeiten | t:am Vormittag~vormittags | l:im Büro', 'Ben | spielen | t:am Nachmittag~nachmittags | i:Fußball',
    'der Gärtner | gießen | t:jede Woche~wöchentlich | o:die Bäume', 'Nele | bauen | t:zuerst~als Erstes | o:den Turm', 'die Eule | jagen | t:in der Nacht~nachts | i:Mäuse', 'Opa | lesen | t:am Morgen~morgens | o:die Zeitung',
    'Emma | singen | t:am Freitag~freitags | l:im Chor', 'der Verein | wählen | t:jedes Jahr~jährlich | i:einen Sprecher', 'Paul | schwimmen | t:am Samstag~samstags | l:im Hallenbad', 'wir | putzen | t:zuletzt~zum Schluss | o:die Fenster',
    'Mia | üben | t:am Abend~abends | i:Klavier', 'die Bäckerei | öffnen | t:am Sonntag~sonntags | t:um acht Uhr', 'Finn | sehen | t:plötzlich~auf einmal | i:einen Blitz', 'Anna | öffnen | t:schließlich~am Ende | o:die Kiste',
  ];
  /** Auf das Nötigste kürzen: [langer Satz, was übrig bleibt] */
  D.KUERZEN = [
    ['die kleine Katze | schlafen | t:nachmittags | l:auf dem Sofa', 'die Katze | schlafen'], ['der Nachbar | reparieren | t:am Samstag | o:sein altes Fahrrad', 'der Nachbar | reparieren | o:sein Fahrrad'],
    ['der müde Hund | gähnen | a:laut | l:in seinem Korb', 'der Hund | gähnen'], ['meine große Schwester | suchen | t:seit gestern | o:ihren neuen Schlüssel', 'meine Schwester | suchen | o:ihren Schlüssel'],
    ['der alte Baum | wackeln | a:gefährlich | l:im Sturm', 'der Baum | wackeln'], ['die junge Lehrerin | öffnen | t:morgens | o:das große Fenster', 'die Lehrerin | öffnen | o:das Fenster'],
    ['+die frechen Affen | kreischen | a:laut | l:im Käfig', '+die Affen | kreischen'], ['der starke Riese | heben | a:mühelos | o:den schweren Stein', 'der Riese | heben | o:den Stein'],
    ['das kleine Baby | lachen | t:heute | a:fröhlich', 'das Baby | lachen'], ['die freundliche Ärztin | verbinden | a:vorsichtig | o:die blutende Hand', 'die Ärztin | verbinden | o:die Hand'],
    ['der letzte Zug | halten | t:um Mitternacht | l:in Ulm', 'der Zug | halten'], ['der hungrige Fuchs | fangen | t:nachts | o:die flinke Maus', 'der Fuchs | fangen | o:die Maus'],
    ['der kalte Wind | pfeifen | l:um das Haus | t:seit Stunden', 'der Wind | pfeifen'], ['die neue Trainerin | trösten | t:nach dem Spiel | o:die ganze Mannschaft', 'die Trainerin | trösten | o:die Mannschaft'],
    ['+die gelben Blätter | fallen | t:im Herbst | r:auf den Weg', '+die Blätter | fallen'], ['der nette Bäcker | verkaufen | t:schon um sechs | i:frische Brezen', 'der Bäcker | verkaufen | i:Brezen'],
    ['die bunte Lampe | leuchten | a:schwach | l:im Flur', 'die Lampe | leuchten'], ['der mutige Ritter | besiegen | a:mit einer List | o:den großen Drachen', 'der Ritter | besiegen | o:den Drachen'],
    ['mein kleiner Bruder=er | weinen | t:schon wieder | l:im Kinderzimmer', 'mein Bruder=er | weinen'], ['die kluge Forscherin | untersuchen | l:im Labor | o:den seltsamen Knochen', 'die Forscherin | untersuchen | o:den Knochen'],
    ['der alte Motor | rattern | a:furchtbar laut | l:in der Garage', 'der Motor | rattern'], ['der fleißige Gärtner | zersägen | t:freitags | o:den dicken Ast', 'der Gärtner | zersägen | o:den Ast'],
    ['das scheue Reh | fliehen | a:mit großen Sprüngen | r:in den Wald', 'das Reh | fliehen'], ['die lustige Clownin=sie | verlieren | l:in der Manege | o:ihren riesigen Schuh', 'die Clownin=sie | verlieren | o:ihren Schuh'],
    ['+die müden Wanderer | rasten | t:mittags | l:am Bach', '+die Wanderer | rasten'], ['der neugierige Junge=er | finden | l:im Keller | i:eine alte Karte', 'der Junge=er | finden | i:eine Karte'],
    ['das neue Boot | schaukeln | a:sanft | l:auf den Wellen', 'das Boot | schaukeln'], ['die nervöse Köchin | verschütten | t:am Mittag | o:die heiße Suppe', 'die Köchin | verschütten | o:die Suppe'],
    ['der dicke Schneemann | schmelzen | t:seit heute | l:in der Sonne', 'der Schneemann | schmelzen'], ['der eilige Bote=er | bringen | t:mittags | i:ein schweres Paket', 'der Bote=er | bringen | i:ein Paket'],
    ['+die roten Rosen | duften | a:herrlich | l:im Garten', '+die Rosen | duften'], ['die schlaue Krähe | knacken | a:mit einem Trick | o:die harte Nuss', 'die Krähe | knacken | o:die Nuss'],
    ['der junge Sänger=er | üben | t:täglich | l:im Keller', 'der Sänger=er | üben'], ['der wütende Stier | zerstören | a:krachend | o:den hölzernen Zaun', 'der Stier | zerstören | o:den Zaun'],
    ['das kranke Kind | husten | t:die ganze Nacht | a:heftig', 'das Kind | husten'], ['der große Bagger | zerkleinern | l:neben der Schule | o:die alte Mauer', 'der Bagger | zerkleinern | o:die Mauer'],
    ['der volle Bus | bremsen | a:plötzlich | l:vor der Ampel', 'der Bus | bremsen'], ['die alte Hexe | verstecken | l:unter dem Bett | o:ihren krummen Besen', 'die Hexe | verstecken | o:ihren Besen'],
    ['der kleine Vogel | zittern | a:vor Kälte | l:auf dem Ast', 'der Vogel | zittern'], ['der stolze Vater | umarmen | l:am Beckenrand | o:den kleinen Schwimmer', 'der Vater | umarmen | o:den Schwimmer'],
  ];
  /** Erweitern: Satz mit zwei Angaben; die Vorlage zeigt nur Person und Verb */
  D.ERWEITERN = [
    'Ben | lesen | l:im Bett | i:ein Comicheft', '+die Kinder | bauen | l:am Strand | i:eine hohe Burg', 'Oma | stricken | t:abends | i:einen Schal', 'der Hund | graben | l:im Garten | i:ein Loch', 'Mia | malen | t:in der Pause | i:einen Drachen', 'wir | kochen | t:am Sonntag | i:Suppe',
    'der Wolf | heulen | t:nachts | l:auf dem Hügel', 'Paul | schreiben | t:heute | i:einen Brief', 'die Katze | schlafen | t:mittags | l:auf der Fensterbank', 'Tom | tauchen | l:im Schwimmbad | a:mutig', 'Lea | fotografieren | l:im Zoo | i:einen Tiger', 'der Clown | jonglieren | l:in der Manege | a:mit fünf Bällen',
    'Papa | grillen | t:am Samstag | i:Würstchen', '+die Bienen | sammeln | t:im Frühling | i:Nektar', 'Finn | angeln | t:morgens | l:am See', 'der Bäcker | kneten | t:vor Sonnenaufgang | o:den Teig', 'Anna | reiten | t:jeden Mittwoch | r:durch den Wald', 'der Maler | streichen | t:nächste Woche | o:den Zaun',
    '+die Schüler | singen | t:zum Abschied | i:ein Lied', 'das Eichhörnchen | verstecken | l:unter der Eiche | i:Nüsse', 'Leon | trinken | t:nach dem Sport | i:eine Flasche Wasser', 'die Ärztin | untersuchen | a:gründlich | o:das kranke Kind', 'Emma | tanzen | t:abends | l:in ihrem Zimmer', 'der Fischer | flicken | l:am Hafen | o:seine Netze',
    'Jonas | bauen | l:im Keller | i:ein Regal', 'die Eule | sitzen | t:tagsüber | l:in einer Höhle', 'Sophie | pflücken | l:am Waldrand | i:Brombeeren', 'der Lehrer | erklären | l:an der Tafel | o:die Aufgabe', 'wir | wandern | t:im Herbst | r:zur Burg', 'Opa | schnitzen | l:auf der Bank | i:eine Flöte',
    'der Pilot | landen | a:sicher | l:auf dem Flughafen', '+die Forscher | entdecken | l:im Eis | i:einen Knochen', 'Max | üben | t:jeden Tag | i:einen Kopfstand', 'Nele | feiern | t:im Mai | o:ihren Geburtstag', 'der Bär | fangen | l:im Fluss | i:einen Lachs', 'die Köchin | würzen | t:zum Schluss | o:die Soße',
    'Lena | gewinnen | t:beim Sportfest | i:eine Medaille', 'der Zauberer | verstecken | l:im Ärmel | i:eine Karte', '+die Zwillinge | streiten | t:beim Frühstück | a:laut', 'der Specht | hämmern | t:früh am Morgen | l:am Stamm', 'die Gärtnerin | pflanzen | l:hinter dem Haus | i:Tomaten', 'der Kapitän | rufen | a:laut | l:an Deck',
  ];
  /** Zusammenziehen: gleiche Person und gleiches Verb, vier Dinge [wer, Verb, Dinge, Ergänzung am Schluss] */
  D.LISTE_O = [
    ['Lea', 'kaufen', ['Äpfel', 'Birnen', 'Trauben', 'Nüsse']], ['Opa', 'pflanzen', ['Salat', 'Bohnen', 'Kürbisse', 'Gurken']], ['der Koch', 'brauchen', ['Mehl', 'Eier', 'Milch', 'Butter']], ['Mia', 'packen', ['Socken', 'Hosen', 'Hemden', 'Bücher']],
    ['wir', 'sehen', ['Löwen', 'Affen', 'Giraffen', 'Seehunde']], ['Ben', 'sammeln', ['Muscheln', 'Steine', 'Federn', 'Münzen']], ['Papa', 'bestellen', ['Suppe', 'Fisch', 'Kartoffeln', 'Eis']], ['Anna', 'spielen', ['Geige', 'Klavier', 'Flöte', 'Trompete']],
  ];
  /** gleiche Person, vier Tätigkeiten */
  D.LISTE_V = [
    ['der Hund', ['bellen', 'springen', 'wedeln | r:mit dem Schwanz', 'knurren']], ['Tom', ['lachen', 'klatschen', 'singen', 'tanzen']], ['das Baby', ['schreien', 'strampeln', 'weinen', 'gähnen']], ['der Wind', ['heulen', 'pfeifen', 'rütteln | r:an den Fenstern', 'tosen']],
    ['Nele', ['malen', 'schneiden', 'kleben', 'falten']], ['der Pirat', ['schimpfen', 'fluchen', 'stampfen', 'brüllen']], ['Oma', ['backen', 'kochen', 'nähen', 'lesen']], ['die Maschine', ['rattern', 'zischen', 'dampfen', 'wackeln']],
  ];
  /** gleiche Tätigkeit, vier Personen: Das Verb steht danach in der Mehrzahl. */
  D.LISTE_S = [
    [['Tom', 'Mia', 'Ben', 'Lena'], 'schwimmen | l:im See'], [['Mama', 'Papa', 'Opa', 'Oma'], 'tanzen | l:auf dem Fest'], [['Emma', 'Paul', 'Nele', 'Max'], 'fahren | r:mit dem Bus'], [['der Hund', 'die Katze', 'der Esel', 'das Huhn'], 'schlafen | l:im Stall'], [['Finn', 'Lea', 'Jonas', 'Sophie'], 'helfen | l:in der Küche'],
  ];
  /** Wiederholung durch Fürwörter ersetzen: [erster Satz, zweiter Satz, das Objekt als „Nomen~Fürwort“] */
  D.FUERWORT = [
    ['Der Igel sucht Futter.', 'der Igel | fressen | a:gern | i:Schnecken'], ['Oma backt einen Kuchen.', 'Oma | stellen | o:den Kuchen~ihn | r:auf den Tisch'], ['Die Schnecke hat Zeit.', 'die Schnecke | kriechen | a:langsam | r:über den Weg'], ['Paul findet eine Münze.', 'Paul | stecken | o:die Münze~sie | r:in die Tasche'],
    ['Das Kamel ist zäh.', 'das Kamel | trinken | t:nur selten | i:Wasser'], ['Mia bekommt ein Paket.', 'Mia | öffnen | o:das Paket~es | t:sofort'], ['Der Maulwurf gräbt Gänge.', 'der Maulwurf | sehen | a:sehr schlecht'], ['Tom kauft einen Hut.', 'Tom | aufsetzen | o:den Hut~ihn | t:gleich'],
    ['Die Sonne geht auf.', 'die Sonne | wärmen | o:die Felder'], ['Lena hat eine Flöte.', 'Lena | putzen | o:die Flöte~sie | a:gründlich'], ['Das Museum ist neu.', 'das Museum | öffnen | t:um zehn Uhr'], ['Ben liest ein Buch.', 'Ben | legen | o:das Buch~es | r:auf den Nachttisch'],
    ['Der Vulkan raucht.', 'der Vulkan | spucken | t:bald | i:Asche'], ['Opa pflückt einen Apfel.', 'Opa | schälen | o:den Apfel~ihn | a:mit dem Messer'], ['Die Spinne wartet.', 'die Spinne | fangen | l:im Netz | i:eine Fliege'], ['Anna malt eine Karte.', 'Anna | schenken | o:die Karte~sie | r:ihrer Tante'],
    ['Das Schaf hat dicke Wolle.', 'das Schaf | frieren | t:im Winter | n:nicht'], ['Leon baut ein Floß.', 'Leon | ziehen | o:das Floß~es | r:ans Wasser'], ['Der Mond ist rund.', 'der Mond | scheinen | a:hell | l:über dem Dorf'], ['Nele findet einen Käfer.', 'Nele | setzen | o:den Käfer~ihn | r:auf ein Blatt'],
    ['Die Tänzerin verbeugt sich.', 'die Tänzerin | bekommen | i:viel Applaus'], ['Max repariert eine Uhr.', 'Max | aufhängen | o:die Uhr~sie | l:im Flur'], ['Das Schiff ist beladen.', 'das Schiff | verlassen | t:am Mittag | o:den Hafen'], ['Emma schreibt ein Gedicht.', 'Emma | vorlesen | o:das Gedicht~es | a:laut'],
    ['Der Gast hat Hunger.', 'der Gast | bestellen | i:eine große Pizza'], ['Finn fängt einen Fisch.', 'Finn | werfen | o:den Fisch~ihn | r:zurück ins Wasser'], ['Die Glocke ist alt.', 'die Glocke | läuten | t:jeden Abend'], ['Sophie pflückt eine Blume.', 'Sophie | stellen | o:die Blume~sie | r:in eine Vase'],
    ['Das Mädchen lacht.', 'das Mädchen=es/sie | erzählen | i:einen Witz'], ['Jonas holt ein Seil.', 'Jonas | binden | o:das Seil~es | r:an den Baum'], ['Der Bagger ist laut.', 'der Bagger | graben | i:eine Grube'], ['Papa mietet einen Wagen.', 'Papa | parken | o:den Wagen~ihn | l:vor dem Haus'],
    ['Die Eidechse liegt still.', 'die Eidechse | genießen | o:die Wärme'], ['Der Dieb stiehlt eine Kette.', 'der Dieb | verstecken | o:die Kette~sie | l:im Schuh'], ['Das Eis ist dünn.', 'das Eis | brechen | a:sehr leicht'], ['Die Köchin kocht ein Ei.', 'die Köchin | schneiden | o:das Ei~es | r:in Scheiben'],
    ['Der Pinguin watschelt.', 'der Pinguin | schwimmen | a:erstaunlich schnell'], ['Das Kind hat einen Ballon.', 'das Kind | halten | o:den Ballon~ihn | a:ganz vorsichtig'], ['Die Amsel sitzt im Baum.', 'die Amsel | singen | i:ihr Abendlied'], ['Mama bügelt eine Bluse.', 'Mama | legen | o:die Bluse~sie | r:in den Schrank'],
  ];
  /** „und dann“-Ketten: [drei Sätze, Vergangenheit] */
  D.KETTE = [
    ['Tom | aufwachen', 'alles=alles | sein | x:weiß', 'Tom | hinauslaufen'], ['wir | gehen | r:in den Wald', 'wir | sehen | i:ein Reh', '*das Reh | weglaufen'], ['Lea | klingeln | l:an der Tür', 'niemand | öffnen', 'Lea | gehen | r:nach Hause'], ['der Himmel | werden | x:dunkel', 'es | blitzen', '+alle | rennen | r:ins Zelt'],
    ['Ben | werfen | o:den Ball', 'der Ball | fliegen | r:über den Zaun', 'Ben | suchen | o:ihn'], ['die Tür | aufgehen', 'der Lehrer | hereinkommen', '+alle | schweigen'], ['wir | kaufen | i:Karten', 'der Film | beginnen', 'das Licht | ausgehen'], ['Paul | klettern | r:auf den Baum', 'ein Ast=er | brechen', 'Paul | fallen | r:ins Gras'],
    ['die Katze | springen | r:auf den Tisch', 'die Vase | umfallen', 'Oma | schimpfen'], ['der Zug | anhalten', 'wir | einsteigen', 'eine Durchsage=sie | kommen'], ['Mia | finden | i:eine Karte', 'Mia | folgen | d:den Pfeilen', 'Mia | entdecken | i:einen Schatz'], ['es | schneien', 'wir | bauen | i:eine Burg', 'Papa | bringen | i:heißen Kakao'],
    ['Finn | drücken | o:den Knopf', 'die Maschine | rattern', 'der Strom | ausfallen'], ['wir | sitzen | l:am Feuer', 'Opa | erzählen | i:eine Geschichte', 'eine Eule=sie | rufen'], ['Nele | hören | i:ein Geräusch', 'Nele | anknipsen | o:die Lampe', 'eine Maus=sie | verschwinden'], ['der Hund | bellen', 'Max | aufwachen', 'ein Dieb=er | fliehen'],
    ['Emma | üben | t:lange', 'der Tag | kommen', 'Emma | gewinnen | o:den Preis'], ['wir | rudern | r:zur Insel', 'das Boot | kippen', 'wir | schwimmen | r:ans Ufer'], ['die Ampel | werden | x:grün', 'ein Radfahrer=er | losfahren', 'ein Auto=es | bremsen'], ['Leon | öffnen | o:die Dose', 'es | zischen', 'die Limo | herausspritzen'],
    ['Anna | hüpfen | r:vom Steg', 'das Wasser | spritzen', '+die Enten | wegfliegen'], ['der Zauberer | klatschen', 'der Hut | wackeln', 'eine Taube=sie | erscheinen'], ['wir | backen | i:Plätzchen', 'der Ofen | qualmen', 'Mama | öffnen | o:das Fenster'], ['Jonas | verlieren | o:den Schlüssel', 'Jonas | suchen | l:überall', 'Jonas | finden | o:ihn | l:im Schuh'],
    ['der Ritter | klopfen | l:am Tor', 'die Brücke | herunterkommen', 'der Ritter | reiten | r:in die Burg'], ['Sophie | pfeifen', 'das Pferd | herankommen', 'Sophie | aufsteigen'], ['der Regen | aufhören', 'die Sonne | scheinen', 'wir | sehen | i:einen Regenbogen'], ['Opa | einschlafen', 'das Telefon=es | klingeln', 'Opa | aufspringen'],
    ['wir | essen | i:Pizza', 'Tim=er | bekommen | x:Bauchweh', 'wir | fahren | r:nach Hause'], ['der Koch | probieren | o:die Suppe', 'der Koch | husten', '+alle | lachen'], ['die Rakete | starten', 'es | donnern', 'die Rakete | verschwinden | l:in den Wolken'], ['Lena | reiten | r:über das Feld', 'ein Hase=er | vorbeirennen', 'das Pferd | erschrecken'],
    ['der Vorhang | aufgehen', '+die Leute | klatschen', 'Mia | vergessen | o:ihren Text'], ['wir | verirren | p:uns', 'es | werden | x:Nacht', 'ein Förster=er | kommen'], ['Ben | graben | i:ein Loch', 'die Schaufel | klirren', 'Ben | herausheben | i:eine Kiste'], ['der Bus | bremsen', 'der Koffer | umfallen', 'der Fahrer | aussteigen'],
    ['Paul | niesen', 'der Hamster | erschrecken', 'der Hamster | fliehen | r:unters Bett'], ['der Wecker | klingeln', 'Lea | aufspringen', 'Lea | sehen | r:auf den Kalender'], ['der Torwart | rutschen', 'der Ball | rollen | r:ins Netz', '+die Fans | jubeln'], ['wir | angeln', 'die Schnur | zucken', 'ein Stiefel=er | auftauchen'],
  ];
  /** Bericht: Gefühle und Meinungen weglassen. [Satz mit „sachlich~mit Meinung“, Wort für das Gefühl]. Die Vorlage nennt beides, Vergangenheit. */
  D.BERICHTKURZ = [
    ['Paul | stürzen | t:am Montag | l:auf dem Pausenhof~auf dem blöden Pausenhof', 'leider'], ['eine Vase=sie~eine echt tolle Vase=sie | zerbrechen | t:um zehn Uhr | l:im Flur', 'dummerweise'], ['ein Auto=es~ein protziges Auto=es | rammen | t:am Freitag | o:den Zaun', 'unglaublicherweise'], ['der Busfahrer | übersehen | t:gestern | o:die Haltestelle~die doofe Haltestelle', 'ärgerlicherweise'],
    ['die Klasse | besuchen | t:am Mittwoch | o:die Feuerwache~die supercoole Feuerwache', 'endlich'], ['ein Hund=er~ein süßer Hund=er | laufen | t:um acht Uhr | r:in die Schule', 'lustigerweise'], ['Lena | verlieren | t:in der Pause | o:ihre Kette~ihre traumhafte Kette', 'leider'], ['der Sturm | umwerfen | t:in der Nacht | i:drei Bäume~drei arme Bäume', 'schrecklicherweise'],
    ['ein Radfahrer=er~ein dummer Radfahrer=er | stoßen | t:am Dienstag | l:an der Kreuzung | r:gegen ein Schild', 'natürlich'], ['die Polizei | finden | t:am Abend | o:das Fahrrad~das superschicke Fahrrad', 'glücklicherweise'], ['das Spiel~das spannende Spiel | enden | t:am Samstag | a:unentschieden', 'leider'], ['Tom | verletzen | p:sich | t:beim Turnen | l:in der Halle~in der grässlichen Halle', 'dummerweise'],
    ['ein Schuppen=er~ein hässlicher Schuppen=er | brennen | t:um Mitternacht | l:am Sportplatz', 'schrecklicherweise'], ['die Bücherei | verkaufen | t:am Sonntag | i:alte Bücher~wunderbare alte Bücher', 'erfreulicherweise'], ['ein Ball=er~ein blöder Ball=er | zerschlagen | t:am Nachmittag | i:eine Scheibe', 'leider'], ['der Zug | halten | t:um neun Uhr | l:auf freier Strecke~auf furchtbar öder Strecke', 'komischerweise'],
    ['Mia | finden | t:am Donnerstag | l:im Park~im langweiligen Park | i:eine Geldbörse', 'zum Glück'], ['das Wasser~das eklige Wasser | laufen | t:am Morgen | r:in den Keller', 'leider'], ['die Schule | feiern | t:im Juli | o:das Sommerfest~das allerbeste Sommerfest', 'endlich'], ['eine Leiter=sie~eine fiese Leiter=sie | umfallen | t:um elf Uhr | l:neben der Garage', 'unglücklicherweise'],
    ['der Strom | ausfallen | t:am Mittag | l:in der ganzen Stadt~in der ganzen armen Stadt', 'blöderweise'], ['ein Affe=er~ein witziger Affe=er | entkommen | t:am Montag | l:aus dem Gehege', 'lustigerweise'], ['Jonas | brechen | p:sich | t:beim Klettern | o:den Arm', 'leider'], ['die Feuerwehr~die heldenhafte Feuerwehr | retten | t:am Mittwoch | i:eine Katze', 'zum Glück'],
    ['das Konzert~das großartige Konzert | beginnen | t:um sieben Uhr | l:im Rathaus', 'endlich'], ['ein Lastwagen=er~ein stinkender Lastwagen=er | verlieren | t:am Freitag | l:auf der Brücke | i:Kisten', 'dummerweise'], ['+die Bauarbeiter | sperren | t:gestern | o:die Hauptstraße~die nervige Hauptstraße', 'ärgerlicherweise'], ['Emma | gewinnen | t:beim Sportfest | o:den Weitsprung~den genialen Weitsprung', 'erfreulicherweise'],
    ['ein Baum=er~ein wunderschöner Baum=er | stürzen | t:am Abend | r:auf den Parkplatz', 'schrecklicherweise'], ['der Hausmeister~der grantige Hausmeister | schließen | t:um fünf Uhr | o:das Tor', 'leider'], ['Leon | ausrutschen | t:am Donnerstag | l:auf der Treppe~auf der bescheuerten Treppe', 'dummerweise'], ['+die Diebe~+die gemeinen Diebe | stehlen | t:in der Nacht | i:zwei Fahrräder', 'leider'],
    ['das Museum~das öde Museum | zeigen | t:im März | i:zehn Bilder', 'endlich'], ['ein Hase=er~ein niedlicher Hase=er | sitzen | t:am Morgen | l:auf dem Sportplatz', 'überraschenderweise'], ['der Regen~der scheußliche Regen | überschwemmen | t:am Sonntag | o:die Wiese', 'leider'], ['Nele | rufen | t:um drei Uhr | o:den Notarzt~den tollen Notarzt', 'zum Glück'],
    ['+die Kinder | pflanzen | t:im Herbst | i:zwölf Bäume~zwölf wunderschöne Bäume', 'erfreulicherweise'], ['eine Kuh=sie~eine lustige Kuh=sie | stehen | t:am Dienstag | l:auf der Autobahn', 'verrückterweise'], ['der Verein | kaufen | t:im Mai | i:neue Tore~richtig tolle neue Tore', 'endlich'], ['Max | melden | t:am Mittag | o:den Unfall~den schlimmen Unfall', 'glücklicherweise'],
  ];
  /** Anleitungen mit drei Schritten (für „ich“ zu „man“ und für Stichpunkte) */
  D.ANLEITUNG = [
    ['Salat', 'waschen | o:den Salat', 'schneiden | o:die Gurke | r:in Scheiben', 'verrühren | o:Öl und Essig'], ['Eier kochen', 'füllen | i:Wasser | r:in den Topf', 'hineinlegen | o:die Eier', 'abschrecken | o:sie~die Eier | a:mit kaltem Wasser'], ['Papierstern', 'falten | o:das Blatt', 'abschneiden | o:die Ecken', 'aufkleben | o:den Stern'],
    ['Zwiebel setzen', 'füllen | o:den Topf | r:mit Erde', 'einsetzen | o:die Zwiebel', 'gießen | o:sie~die Zwiebel | a:vorsichtig'], ['Fahrrad putzen', 'abspritzen | o:den Rahmen', 'einseifen | o:die Räder', 'ölen | o:die Kette'], ['Pizza', 'ausrollen | o:den Teig', 'verteilen | o:die Tomatensoße', 'darüberstreuen | o:den Käse'],
    ['Zelt', 'ausbreiten | o:die Plane', 'zusammenstecken | o:die Stangen', 'festbinden | o:die Schnüre'], ['Brief', 'schreiben | o:den Text', 'einstecken | o:den Bogen', 'aufkleben | o:die Marke'], ['Vogelhaus', 'zusägen | o:die Bretter', 'zusammennageln | o:die Wände', 'anmalen | o:das Dach'],
    ['Kakao', 'erwärmen | o:die Milch', 'einrühren | o:das Pulver', 'eingießen | o:den Kakao'], ['Spiel vorbereiten', 'aufstellen | o:die Figuren', 'mischen | o:die Karten', 'würfeln | a:reihum'], ['Kresse säen', 'befeuchten | o:die Watte', 'aufstreuen | o:die Samen', 'stellen | o:die Schale | r:ans Fenster'],
    ['Kerze gießen', 'schmelzen | o:das Wachs', 'aufhängen | o:den Docht', 'hineingießen | o:das Wachs'], ['Obstspieße', 'schälen | o:das Obst', 'kleinschneiden | o:die Bananen', 'aufspießen | o:die Stücke'],
  ];

  /* ======================= Stichpunkte zu Sätzen ======================= */
  /** Drei Stichwörter: Satz mit allen passenden Begleitern; das erste Wort steht im Feld. „Nomen“ ohne Begleiter nur, wo es richtig ist. */
  D.STICH1 = [
    'Ben | werfen | o:den Ball~einen Ball', 'Mia | schreiben | o:einen Brief~den Brief', 'Opa | lesen | o:die Zeitung~eine Zeitung~Zeitung', 'Lena | essen | o:einen Apfel~den Apfel', 'Tom | fangen | o:einen Fisch~den Fisch', 'Emma | tragen | o:die Tasche~eine Tasche', 'Papa | waschen | o:das Auto~ein Auto',
    'Nele | lesen | o:ein Buch~das Buch', 'Paul | nehmen | o:den Bus~einen Bus', 'Anna | sehen | o:einen Stern~den Stern', 'Max | treffen | o:das Tor~ein Tor', 'Lea | malen | o:ein Bild~das Bild', 'Finn | essen | o:eine Birne~die Birne', 'Oma | gießen | o:die Blume~eine Blume', 'Jonas | brechen | o:das Brot~ein Brot',
    'Sophie | backen | o:einen Kuchen~den Kuchen', 'Leon | vergessen | o:den Schlüssel~einen Schlüssel', 'Mama | schneiden | o:das Papier~ein Papier~Papier', 'Ben | helfen | d:dem Vater~seinem Vater', 'Mia | halten | o:die Leiter~eine Leiter', 'Opa | graben | o:ein Loch~das Loch', 'Lena | waschen | o:die Hände~ihre Hände',
    'Tom | sprechen | x:Englisch', 'Emma | nehmen | o:die Treppe~eine Treppe', 'Papa | braten | o:ein Ei~das Ei', 'Nele | werfen | o:den Würfel~einen Würfel', 'Paul | fangen | o:den Ball~einen Ball', 'Anna | tragen | o:einen Helm~den Helm', 'Max | lesen | o:die Karte~eine Karte', 'Lea | essen | o:ein Eis~das Eis',
    'Finn | sehen | o:den Bus~einen Bus', 'Oma | schlagen | o:die Sahne~Sahne', 'Jonas | vergessen | o:den Termin~einen Termin', 'Sophie | treffen | o:die Tante~eine Tante~ihre Tante', 'Leon | geben | d:dem Hund | i:Futter~das Futter', 'Mama | laden | o:das Handy~ihr Handy', 'Ben | fahren | o:den Traktor~einen Traktor~Traktor',
    'Mia | wachsen | a:sehr schnell', 'Lena | messen | o:den Tisch~einen Tisch', 'Papa | blasen | o:die Trompete~eine Trompete~Trompete',
  ];
  /** dazu Ort oder Zeit */
  D.STICH2 = [
    'Nele | schwimmen | t:heute | l:im See', 'Opa | lesen | t:am Abend | o:die Zeitung~eine Zeitung~Zeitung', 'Tom | schlafen | t:nachts | l:im Zelt', 'Lea | essen | t:mittags | i:eine Suppe~die Suppe~Suppe', 'Ben | laufen | t:morgens | r:zur Schule', 'Papa | fahren | t:am Montag | r:nach Ulm', 'Mia | helfen | t:heute | d:der Oma~ihrer Oma~Oma',
    'der Bus | halten | t:um acht Uhr | l:am Markt', 'Emma | treffen | t:am Samstag | o:ihre Freundin~eine Freundin~die Freundin', 'Finn | werfen | l:im Garten | o:den Ball~einen Ball', 'die Eule | fangen | t:nachts | i:eine Maus~die Maus', 'Paul | tragen | t:im Winter | i:einen Schal~den Schal~seinen Schal', 'Lena | sprechen | t:in der Pause | r:mit Tom', 'Max | sehen | l:im Zoo | i:einen Bären~den Bären',
    'Anna | waschen | t:am Sonntag | o:das Auto~ihr Auto', 'der Bär | schlafen | t:im Winter | l:in der Höhle~in einer Höhle', 'Oma | backen | t:morgen | i:einen Kuchen~den Kuchen', 'Leon | zerbrechen | l:im Wald | i:einen Ast~den Ast', 'Sophie | lesen | t:abends | i:ein Buch~das Buch~ihr Buch', 'Jonas | graben | l:am Strand | i:ein Loch~das Loch', 'die Katze | fressen | t:morgens | i:Fisch~den Fisch~einen Fisch',
    'Mama | nehmen | t:heute | o:den Zug~einen Zug', 'der Apfel | fallen | t:im Herbst | r:vom Baum', 'Ben | halten | l:auf dem Hof | o:die Leiter~eine Leiter', 'Nele | vergessen | t:oft | o:ihre Mütze~die Mütze', 'der Gärtner | graben | l:im Beet | i:ein Loch~das Loch', 'Tom | geben | t:abends | d:dem Hund~seinem Hund | i:Futter~das Futter', 'Emma | laufen | t:im Winter | i:Schlittschuh',
    'Opa | schneiden | t:im März | o:die Hecke~eine Hecke', 'Finn | essen | l:im Kino | i:Popcorn~das Popcorn', 'die Lehrerin | sprechen | t:heute | r:mit den Eltern', 'Lea | fahren | t:im Sommer | r:ans Meer', 'Max | treffen | l:am Bahnhof | o:den Trainer~seinen Trainer~einen Trainer', 'das Reh | fressen | l:im Wald | i:Blätter~die Blätter', 'Paul | schlagen | l:im Garten | i:ein Rad~das Rad',
    'der Maler | tragen | l:im Haus | i:eine Leiter~die Leiter', 'Anna | sehen | t:abends | i:einen Film~den Film', 'die Uhr | schlagen | t:um Mitternacht | a:zwölfmal', 'Papa | braten | t:am Freitag | i:Fisch~den Fisch~einen Fisch', 'Mia | gießen | t:täglich | o:die Blumen~ihre Blumen~Blumen',
  ];
  /** Vergangenheit */
  D.STICH3 = [
    'Max | verlieren | t:gestern | o:seinen Schlüssel', 'Familie Huber=sie | fahren | t:im letzten Sommer | r:nach Italien', 'Lea | finden | t:am Montag | i:einen Ring', 'wir | gehen | t:letzte Woche | r:ins Theater', 'Tom | schwimmen | t:vorgestern | r:über den See', 'der Dieb | stehlen | t:in der Nacht | i:ein Bild', 'Oma | singen | t:früher | l:im Chor',
    'Ben | fallen | t:gestern | r:vom Pferd', 'Emma | bekommen | t:zum Geburtstag | i:ein Zelt', 'der Zug | bleiben | t:am Freitag | x:stehen', 'Paul | essen | t:heute Morgen | i:drei Brote', 'Nele | schreiben | t:in den Ferien | i:eine Karte', 'der Wolf | beißen | t:im Winter | o:den Hirten', 'Papa | vergessen | t:gestern | o:den Termin',
    'Anna | trinken | t:nach dem Lauf | i:viel Wasser', 'das Schiff | sinken | t:vor hundert Jahren | l:im Sturm', 'Leon | springen | t:am Sonntag | r:ins Becken', 'Mia | helfen | t:am Samstag | d:ihrem Bruder', 'der Mann=er | tragen | t:damals | i:einen Hut', 'Sophie | gewinnen | t:im Mai | o:das Turnier', 'Finn | laufen | t:gestern | a:sehr schnell',
    'Opa | sehen | t:im Urlaub | i:einen Wal', 'die Vase | zerbrechen | t:gestern Abend', 'Jonas | werfen | t:beim Sportfest | o:den Ball | r:sehr weit', 'Mama | kommen | t:um sieben Uhr | r:nach Hause', 'der Hund | graben | t:am Nachmittag | i:ein Loch', 'Lena | schlafen | t:in der Hütte | a:schlecht', 'der König | sterben | t:im Jahr 1500',
    'Tom | treffen | t:gestern | i:einen Freund', 'die Katze | fangen | t:heute Nacht | i:eine Maus', 'wir | sitzen | t:am Abend | l:am Feuer', 'Paul | sprechen | t:am Telefon | r:mit Oma', 'der Schnee | liegen | t:im Januar | l:auf dem Dach', 'Lea | nehmen | t:am Morgen | o:den Bus', 'der Ritter | reiten | t:im Morgengrauen | r:zur Burg',
    'Ben | rufen | t:zweimal | x:um Hilfe', 'der Ballon | steigen | t:am Mittag | r:in die Wolken', 'Emma | denken | t:lange | r:an den Traum', 'die Gäste=+x | bleiben | t:bis Mitternacht', 'das Wasser | gefrieren | t:über Nacht | l:im Eimer', 'Nele | verstehen | t:sofort | o:den Witz', 'der Pilot | fliegen | t:letztes Jahr | r:um die Welt',
  ].map((x) => x.replace('die Gäste=+x', '+die Gäste'));
  /** Berichtssatz aus W-Fragen: Wann, Wer, Was, Wo */
  D.WFRAGEN = [
    'Leon | fallen | t:am Dienstag | l:auf dem Pausenhof | r:vom Klettergerüst', 'ein Autofahrer=er | rammen | t:um acht Uhr | l:in der Gartenstraße | i:eine Laterne', 'die Feuerwehr | retten | t:am Sonntag | l:im Stadtpark | i:eine Katze', 'ein Baum=er | stürzen | t:in der Nacht | l:am Bahnhof | r:auf die Gleise', 'die Klasse 4b=sie | finden | t:am Freitag | l:im Wald | i:eine alte Münze',
    'Nele | stolpern | t:in der Pause | l:im Treppenhaus | r:über eine Tasche', 'ein Dieb=er | stehlen | t:am Mittwoch | l:im Museum | i:ein Bild', 'der Bus | verlieren | t:um sieben Uhr | l:auf der Brücke | i:ein Rad', 'zwei Hunde=+sie | jagen | t:am Morgen | l:auf der Wiese | i:ein Schaf', 'Tom | brechen | p:sich | t:am Samstag | l:auf der Skipiste | o:den Arm',
    'ein Ball=er | treffen | t:um elf Uhr | l:im Schulhof | i:ein Fenster', 'die Polizei | anhalten | t:am Montag | l:vor der Schule | i:einen Raser', 'ein Storch=er | bauen | t:im April | l:auf dem Kirchturm | i:ein Nest', 'Emma | verlieren | t:am Donnerstag | l:im Schwimmbad | o:ihre Brille', 'ein Radfahrer=er | übersehen | t:um neun Uhr | l:an der Ampel | i:ein Kind',
    'der Hausmeister | entdecken | t:am Abend | l:im Keller | i:einen Wasserschaden', 'zwei Kinder=+sie | bemerken | t:um 15 Uhr | l:am Fluss | i:ein leeres Boot', 'ein Kran=er | umstürzen | t:am Freitag | l:auf der Baustelle', 'Paul | gewinnen | t:im Juli | l:auf dem Dorffest | i:ein Schwein', 'ein Blitz=er | treffen | t:um Mitternacht | l:in Neudorf | i:eine Scheune',
    'die Bäckerin | finden | t:am Morgen | l:vor der Tür | i:einen Geldbeutel', 'ein Pferd=es | ausreißen | t:am Sonntag | l:auf dem Reiterhof', 'Lea | ausrutschen | t:am Dienstag | l:auf dem Eis', 'ein Lastwagen=er | verlieren | t:am Mittag | l:auf der Autobahn | i:hundert Kürbisse', 'die Schüler=+sie | sammeln | t:im Oktober | l:im Park | i:zehn Säcke Müll',
    'ein Unbekannter=er | bemalen | t:in der Nacht | l:am Rathaus | i:eine Wand', 'Max | verletzen | p:sich | t:am Mittwoch | l:in der Turnhalle | r:am Knie', 'eine Kuh=sie | blockieren | t:um zehn Uhr | l:im Dorf | o:die Straße', 'der Schulchor=er | singen | t:im Dezember | l:im Altersheim | i:drei Lieder', 'ein Fuchs=er | fressen | t:am Samstag | l:in der Siedlung | i:zwei Hühner',
    'Jonas | retten | t:im August | l:am See | i:einen Schwan', 'ein Ast=er | fallen | t:um 14 Uhr | l:im Pausenhof | r:auf eine Bank', 'die Gemeinde=sie | eröffnen | t:im Mai | l:am Waldrand | i:einen Spielplatz', 'ein Kellner=er | verschütten | t:am Abend | l:im Gasthaus | i:heiße Suppe', 'Anna | finden | t:in den Ferien | l:in einer Höhle | i:einen Knochen',
    'ein Taxi=es | stoßen | t:um sechs Uhr | l:am Marktplatz | r:gegen einen Brunnen', 'der Sturm | abdecken | t:am Montag | l:in Oberau | i:drei Dächer', 'Finn | vergessen | t:am Freitag | l:im Zug | o:seinen Rucksack', 'ein Schwarm Bienen=er | setzen | p:sich | t:im Juni | l:im Schulgarten | r:auf einen Ast', 'die Taucher=+sie | finden | t:am Nachmittag | l:im Hafen | i:einen Anker',
  ].map((x) => x.replace(/^([^|=]+)=\+sie/, '+$1'));
  /** Beschreibung: [wer, Person?, drei Merkmale [Nomen mit Artikel, Mehrzahl?, Eigenschaften, gebeugt (4. Fall), Begleiter, Kleidung?]] */
  D.BESCHREIBUNG = [
    ['das Kaninchen', 0, ['das Fell', 0, 'braun weich', 'braunes weiches', 'ein'], ['die Ohren', 1, 'lang', 'lange', ''], ['der Schwanz', 0, 'kurz', 'kurzen', 'einen']],
    ['Tom', 1, ['die Haare', 1, 'kurz blond', 'kurze blonde', ''], ['die Jacke', 0, 'blau', 'blaue', 'eine', 1], ['die Schuhe', 1, 'neu', 'neue', '', 1]],
    ['der Fuchs', 0, ['das Fell', 0, 'rot dicht', 'rotes dichtes', 'ein'], ['die Schnauze', 0, 'spitz', 'spitze', 'eine'], ['die Beine', 1, 'dünn', 'dünne', '']],
    ['Lena', 1, ['die Haare', 1, 'lang schwarz', 'lange schwarze', ''], ['die Brille', 0, 'rund', 'runde', 'eine', 1], ['der Schal', 0, 'gelb', 'gelben', 'einen', 1]],
    ['die Eule', 0, ['die Augen', 1, 'groß rund', 'große runde', ''], ['der Schnabel', 0, 'krumm', 'krummen', 'einen'], ['das Gefieder', 0, 'grau', 'graues', 'ein']],
    ['Paul', 1, ['die Haare', 1, 'lockig rot', 'lockige rote', ''], ['die Mütze', 0, 'grün', 'grüne', 'eine', 1], ['der Rucksack', 0, 'schwer', 'schweren', 'einen', 1]],
    ['der Igel', 0, ['die Stacheln', 1, 'spitz braun', 'spitze braune', ''], ['die Nase', 0, 'feucht', 'feuchte', 'eine'], ['die Beine', 1, 'kurz', 'kurze', '']],
    ['Emma', 1, ['die Haare', 1, 'glatt braun', 'glatte braune', ''], ['das Kleid', 0, 'rot', 'rotes', 'ein', 1], ['die Stiefel', 1, 'schwarz', 'schwarze', '', 1]],
    ['der Elefant', 0, ['die Haut', 0, 'grau faltig', 'graue faltige', 'eine'], ['der Rüssel', 0, 'lang', 'langen', 'einen'], ['die Ohren', 1, 'riesig', 'riesige', '']],
    ['Opa', 1, ['der Bart', 0, 'weiß lang', 'weißen langen', 'einen'], ['der Hut', 0, 'schwarz', 'schwarzen', 'einen', 1], ['die Hände', 1, 'rau', 'raue', '']],
    ['der Frosch', 0, ['die Haut', 0, 'grün glatt', 'grüne glatte', 'eine'], ['die Beine', 1, 'lang', 'lange', ''], ['das Maul', 0, 'breit', 'breites', 'ein']],
    ['Nele', 1, ['die Haare', 1, 'kurz dunkel', 'kurze dunkle', ''], ['die Hose', 0, 'weit', 'weite', 'eine', 1], ['der Pullover', 0, 'gestreift', 'gestreiften', 'einen', 1]],
    ['die Giraffe', 0, ['der Hals', 0, 'lang dünn', 'langen dünnen', 'einen'], ['das Fell', 0, 'gefleckt', 'geflecktes', 'ein'], ['die Zunge', 0, 'blau', 'blaue', 'eine']],
    ['der Dackel', 0, ['die Beine', 1, 'kurz krumm', 'kurze krumme', ''], ['das Fell', 0, 'glatt', 'glattes', 'ein'], ['die Ohren', 1, 'hängend', 'hängende', '']],
  ];
  /** Vier Stichpunkte mit Uhrzeit; der Satz steht in der Reihenfolge der Zeit: [Überschrift, Uhrzeit, Satz, …] */
  D.ZEITPLAN = [
    [['10', 'wir | besichtigen | o:die Burg'], ['12', 'wir | essen | l:im Burghof'], ['14', 'wir | füttern | o:die Falken'], ['17', 'wir | zurückfahren']],
    [['14', 'ein Papierkorb=er | brennen'], ['14.05', 'der Hausmeister | rufen | o:die Feuerwehr'], ['14.20', 'die Feuerwehr | löschen | o:den Brand'], ['15', 'der Hausmeister | fegen | o:den Hof']],
    [['8', 'die Klasse | treffen | p:sich | l:am Bahnhof'], ['9', 'der Zug | ankommen | l:in Passau'], ['11', 'die Klasse | besuchen | o:den Dom'], ['16', 'die Klasse | heimfahren']],
    [['9', 'Lena | satteln | o:das Pferd'], ['10', 'Lena | reiten | r:durch den Wald'], ['12', 'Lena | tränken | o:das Pferd'], ['13', 'Lena | ausmisten | o:den Stall']],
    [['7', 'der Bäcker | öffnen | o:den Laden'], ['8', 'ein Kunde=er | kaufen | i:zwanzig Brezen'], ['12', 'der Bäcker | essen | i:eine Suppe'], ['18', 'der Bäcker | abschließen | o:die Tür']],
    [['15', 'ein Hund=er | springen | r:ins Wasser'], ['15.10', 'ein Mann=er | werfen | i:einen Rettungsring'], ['15.20', 'zwei Taucher=x | retten | o:den Hund'], ['16', 'der Hund | bekommen | i:eine Wurst']],
    [['6', 'die Bäuerin | melken | o:die Kühe'], ['8', 'die Bäuerin | sammeln | o:die Eier'], ['11', 'der Tierarzt | untersuchen | o:das Kalb'], ['19', 'die Bäuerin | schließen | o:das Tor']],
    [['13', 'Finn | aufbauen | o:das Zelt'], ['14', 'Finn | sammeln | i:Holz'], ['18', 'Finn | grillen | i:Würstchen'], ['21', 'Finn | kriechen | r:in den Schlafsack']],
    [['10', 'das Rennen | beginnen'], ['10.30', 'Emma | überholen | o:die Erste'], ['11', 'Emma | erreichen | o:das Ziel'], ['12', 'Emma | bekommen | o:den Pokal']],
    [['19', 'das Licht | ausgehen'], ['19.10', 'Papa | suchen | o:die Taschenlampe'], ['19.30', 'Papa | wechseln | o:die Sicherung'], ['20', 'das Licht | brennen | t:wieder']],
  ].map((l) => l.map(([u, s]) => [u, s.replace(/^([^|=]+)=x/, '+$1')]));
  /** Meinung, Grund, Beispiel: [worum es geht (4. Fall), 1. Fall („“ gleich, „+“ Mehrzahl), Urteil, Grund, zwei Beispiele] */
  D.MEINUNG = [
    ['ein Klassentier', '', 'gut', 'wir | lernen | i:Verantwortung', 'wir | säubern | o:den Käfig', 'wir | füttern | t:täglich | o:das Tier'], ['einen Pausenkiosk', 'ein Pausenkiosk', 'gut', 'niemand | bleiben | x:hungrig', 'wir | kaufen | l:dort | i:Brezen', 'der Kiosk | verkaufen | i:Obst'],
    ['einen Schulgarten', 'ein Schulgarten', 'toll', 'wir | lernen | i:viel | r:über Pflanzen', 'wir | ernten | i:eigene Tomaten', 'wir | beobachten | l:dort | i:Bienen'], ['Radhelme', '+', 'wichtig', '+sie | schützen | o:den Kopf', 'ein Helm=er | dämpfen | i:einen Sturz', 'ein Helm=er | retten | i:Leben'],
    ['eine Klassenfahrt', '', 'gut', 'alle=+x | kennenlernen | p:sich | a:besser', 'wir | wandern | a:gemeinsam', 'wir | kochen | a:zusammen'], ['eine Leseecke', '', 'schön', 'man | haben | l:dort | x:Ruhe', 'wir | lesen | l:dort | i:Comics', 'Mia | lesen | t:in der Pause | i:Krimis'],
    ['einen Zebrastreifen', 'ein Zebrastreifen', 'wichtig', 'die Straße | sein | x:gefährlich', '+die Autos | rasen | l:vor der Schule', 'viele Kinder=+x | überqueren | l:hier | o:die Straße'], ['den Sporttag', 'der Sporttag', 'super', 'wir | bewegen | p:uns | t:den ganzen Tag', 'wir | werfen | i:Bälle', 'wir | laufen | i:Staffeln'],
    ['eine Müllsammlung', '', 'sinnvoll', 'der Park | werden | x:sauber', 'wir | finden | l:dort | i:viele Dosen', 'wir | sammeln | i:altes Papier'], ['ein Schultheater', '', 'gut', 'man | werden | a:dadurch | x:mutiger', 'Max | sprechen | t:jetzt | x:lauter', 'wir | üben | i:lange Texte'],
    ['kurze Hausaufgaben', '+', 'besser', 'wir | haben | t:nachmittags | x:mehr Zeit', 'ich | spielen | t:dann | i:Fußball', 'ich | helfen | t:dann | d:meiner Oma'], ['eine Handypause', '', 'gut', 'wir | reden | a:mehr | r:miteinander', 'wir | spielen | t:in der Pause | i:Fangen', 'wir | erzählen | p:uns | i:Witze'],
    ['einen Trinkbrunnen', 'ein Trinkbrunnen', 'praktisch', 'jeder=er | bekommen | i:frisches Wasser', 'wir | füllen | l:dort | o:unsere Flaschen', 'wir | sparen | a:damit | i:Plastik'], ['das Sommerfest', '', 'schön', '+alle Familien | feiern | a:zusammen', '+die Eltern | grillen | i:Würstchen', 'der Chor | singen | i:lustige Lieder'],
    ['einen Kletterturm', 'ein Kletterturm', 'toll', 'Klettern=es | machen | p:uns | x:stark', 'wir | trainieren | l:dort | o:die Arme', 'wir | brauchen | l:dort | i:viel Kraft'], ['ein Museum', '', 'spannend', 'man | entdecken | l:dort | i:alte Dinge', 'wir | sehen | l:dort | i:Ritterhelme', 'wir | bestaunen | l:dort | i:Mumien'],
    ['einen Fahrradkeller', 'ein Fahrradkeller', 'nützlich', '+die Räder | werden | n:nicht | x:nass', 'mein Sattel=er | bleiben | t:dann | x:trocken', 'meine Kette | rosten | t:dann | n:nicht'], ['Tauschbörsen', '+', 'klug', 'man | sparen | l:dort | i:Geld', 'ich | tauschen | l:dort | i:Bücher', 'Ben | bekommen | l:dort | i:neue Spiele'],
    ['eine Patenklasse', '', 'gut', '+die Kleinen | fühlen | p:sich | a:sicherer', 'wir | zeigen | d:den Kleinen~ihnen | o:die Schule', 'wir | trösten | t:in der Pause | o:die Kleinen~sie'], ['gesundes Frühstück', '', 'wichtig', 'es | geben | p:uns | i:Kraft', 'wir | rechnen | t:danach | a:besser', 'wir | schneiden | t:morgens | i:Obst'],
  ].map((r) => r.map((x) => x.replace(/^([^|=]+)=\+x/, '+$1')));
  /** Nomen, die hier oft ohne Begleiter stehen: „Oma trinkt Tee“ und „Oma trinkt einen Tee“ sind beide richtig */
  D.NACKT = { den: 'Tee Kakao Fisch Käse Zucker Nudelsalat Salat Nektar Fußball', die: 'Suppe Milch Marmelade Musik Pizza Butter Erde Asche', das: 'Wasser Salz Obst Holz Popcorn Brot Eis Öl Mehl Geld Futter Plastik Papier' };
  /** dieselbe Sache in anderen Worten, Wort für Wort */
  D.GLEICH = { Fahrrad: 'Rad', selber: 'selbst', bäckt: 'backt', kriegt: 'bekommt', kriegen: 'bekommen', anhat: 'trägt', wehtut: 'schmerzt', Landkarte: 'Karte', möchte: 'will', vorne: 'vorn', möchten: 'wollen', nagele: 'nagle', sammele: 'sammle', tröpfele: 'tröpfle', Schwimmbecken: 'Becken' };
  /** Mehrzahlformen zu den Stichwörtern: nur fürs Wörterverzeichnis („Mia schreibt Briefe“ ist kein Tippfehler) */
  D.PLURAL = 'Bälle Briefe Äpfel Fische Taschen Autos Bücher Busse Sterne Tore Bilder Birnen Blumen Brote Leitern Löcher Treppen Eier Helme Karten Tische Suppen Schals Bären Äste Züge Mützen Hecken Filme Trompeten Trainer Mäuse Zeitungen Hunde'.split(' ');
  /** Wörter, die in den Anleitungen in der Mehrzahl stehen oder einen Stoff nennen: Sie brauchen keinen Begleiter. */
  D.MEHRZAHL = 'Eier Ecken Räder Stangen Schnüre Bretter Wände Figuren Karten Samen Bananen Stücke Tomaten'.split(' ');
  D.STOFF = 'Erde Wasser Öl Essig Milch Käse Wachs Teig Tomatensoße Kakao Pulver Obst Watte'.split(' ');
})();
