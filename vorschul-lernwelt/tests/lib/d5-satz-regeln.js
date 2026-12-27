/* Unabhängiger Satzprüfer für die Station „Satzglied-Werkstatt“ (js/games/gym/d5-satz-*.js): zerlegt einen GEZEIGTEN Satz nur aus seinen
   Wörtern, mit eigenem Wörterverzeichnis (Geschlecht und Zahl der Nomen, Verbformen, Präpositionen) und eigenen Regeln. Er liest weder die
   gespeicherten Gliedergrenzen noch die Rollen der Station; tests/lib/d5-satz-props.js vergleicht danach beides.

   zerlege(Wörter, form) → { glieder: [{ von, bis, r, text }], fehler: [Text] }
     r: S P D A L(Wo) Lw(Wohin) Lh(Woher) T M K; form: 'aussage' | 'frage'
   Geprüft wird dabei: gebeugtes Verb an zweiter (Frage: erster) Stelle; vor dem Verb genau EIN Satzglied; Artikel, Adjektivendung und Nomen
   passen zusammen; Fall nach der Präposition; Subjekt und Verb in der Zahl; ein Objekt am Satzanfang ist an der Form zu erkennen; keine Angabe,
   die als Beifügung des Nomens davor gelesen werden könnte. Nicht geprüft: ob ein Satz schön und sinnvoll ist (dafür: gegenlesen).
   Ein neues Wort in den Daten meldet der Prüfer als „unbekannt“: dann hier eintragen. */
'use strict';
const W = (s) => new Set(s.trim().split(/\s+/));

/* ---------------- Nomen: M/F/N Einzahl, P Mehrzahl (Nominativ/Akkusativ), PD Mehrzahl Dativ, G Genitiv Einzahl M/N ---------------- */
const M = W(`Abend Abfall Abschied Adler Affe Akrobat Anfang Anführer Angeber Angeklagte Angler Angriff Ansager Anschlusszug Anwalt Apfel Apfelbaum Apfelkuchen Arm Arzt
 Ast Astronaut Astronom Aufbau Auftritt Augenblick Augenzeuge August Außenseiter Austauschschüler Autofahrer Autoschlüssel Auwald Bach Bademeister Badesee Bagger Bahnhof Balkon Ball
 Bär Bären Bauer Bauern Baum Berg Berghang Besen Besitzer Besuch Boten Brief Briefträger Bruder Brunnen Burggraben Bürgermeister Bus Busfahrer Bäcker Campingplatz Chiemsee Chor Clown Code
 Computer Cousin Dachboden Damm Delfin Detektiv Dezember Dichter Dieb Diebstahl Dienstag Direktor Donner Donnerstag Drache Drachen Duft Einbrecher Eingang Eintopf Eisvogel Elefanten Enkel
 Entdecker Erdrutsch Ermittler Esel Euro Fahrer Fahrradkeller Falke Fall Fantasyroman Favoriten Fehler Felsen Festsaal Festtag Film Fisch Fischer Fischotter Flohmarkt Flugdrachen Flughafen
 Flur Fluss Forscher Freitag Freizeitpark Fremde Fremden Fremder Freund Frost Frühling Fuchs Förderverein Förster Futterplatz Fünftklässler Garten Gartenzaun Gast Geburtstag Geburtstagskuchen Gefangene
 Geheimagent Gegner Gehweg Geiger Geldbeutel General Geruch Gipfel Globus Glockenschlag Gong Großonkel Großvater Grund Gärtner Hafen Hamster Handschuh Handstand Hang Hausmeister Hecht Heißluftballon
 Helden Helfer Helm Hengst Herbst Herrn Himmel Hinweis Hirsch Hirten Hochzeitsmarsch Hof Hofhund Honig Hund Hunger Hut Händler Hügel Igel Igelunterschlupf Imker Innenhof Jahrmarkt Jungen Junge Juli Juni
 Kaktus Kamin Kapitän Kater Kaufmann Keller Kellner Kindergarten Kiosk Kirchturm Klavierspieler Klassensprecher Besucher Sanitäter Tagesanbruch Eifer Assistenten Kletterer Knopf Koch Kommissar Kompass Konditor Kopf Kranich Krimi Kritiker Kuchen Kummer Kurs Käfer König
 Lachs Lastwagen Lehrer Lehrling Leuchtturm Lokführer Luftballon Luftdruck Läufer Löwe Löwen Mai Mais Mann Mantel Markt Marktplatz Mars Mast Matrose März Meeresgrund Mechaniker Mittag Mittwoch Monat Mond Mondflug
 Montag Morgen Motor Museumsleiter Mut Müller Nachbar Nachbarjungen Nachbarn Nachmittag Nachtwächter Nachtzug Nachwuchs Nebel Neujahrstag Notfall Obstkorb Oktober Oldtimer Onkel Pantoffel Papagei Papierdrachen Park
 Partner Pazifik Pianist Pilot Plan Planeten Pokal Postbote Preis Prinz Professor Projektor Putzroboter Radfahrer Radweg Raketenantrieb Ranger Rasenmäher Regen Reiseführer Reiter Rekordmeister Reporter Retter
 Rettungshubschrauber Riese Riesen Ritter Roboter Roman Rosenbusch Rucksack Rundgang Rücken Rückzug Samstag Sand Sarg Schal Schatten Schatz Schauspieler Schiedsrichter Schleier Schlitten Schlosser Schlosshof Schluss
 Schlusspfiff Schlüssel Schlüsselbund Schmuck Schmuggler Schnee Schneemann Schrank Schreibtisch Schritt Schuh Schulhof Schulleiter Schultag Schulzaun Schuppen Schäfer Schüler Seeadler Seehund Seemann See Seiltänzer Silberlöffel Sitznachbar
 Sockensortierer Sohn Soldat Sommer Sonnenaufgang Sonnenuntergang Sonntag Spaß Spielplatz Sportplatz Stadtpark Stadtplan Staudamm Stein Sternenhimmel Stock Stolz Strand Straßenkehrer Straßenmusiker Straßenrand
 Strickpullover Strohhut Student Sturm Sturz Suchtrupp Süden Tag Tanz Taucher Teich Teller Teppich Tierarzt Tierpfleger Tiger Tisch Ton Topf Torwart Touristen Trainer Traktor Tresor Trick Trotz Trödler Tunnel Turm Tagebucheintrag
 Uhrmacher Umbau Umhang Umzug Unfall Unterricht Unterstand Urlauber Vater Veranstalter Verein Verkehr Vogel Vollmond Vormittag Vorschlag Vortrag Wachhund Wachmann Wald Waldrand Wanderer Wanderpokal Waschbär Waschbären Weg Wegrand Welpe
 Wettkampf Wind Winter Wirt Witz Wolkenbruch Wächter Zauberer Zeltplatz Zeuge Zeugen Zielort Zirkus Zufall Zug Bräutigam Pharao Spätsommer Zoo Schornstein Fußboden Zaun Brunnen Schulgarten Apfelbaum Flohmarkt Ohrring Sänger Nationalpark Steinbock Knochen Chor Specht Dachs`);
const F = W(`Abenteuergeschichte Abfahrt Achterbahn Alm Almhütte Altstadt Angel Angst Antenne Arbeit Armee Aufgabe Aula Ausrede Autobahn Band Bärenspur Baustelle Bekannte Bibliothek Blume Braut Bremse Brieffreundin Brille Brise Brücke Burg Burgruine Bühne Böe
 Cousine Dame Dürre Eifersucht Eile Elster Entenfamilie Erde Ernte Eule Fackel Fahrerin Familie Feier Feuerwehr Fischart Flasche Flugmaschine Flut Forschungssonde Frage Frau Freude Fähre Gans Geduld Geige Geschichte Gestalt Gießmaschine
 Girlande Gitarre Gondel Grabkammer Gräfin Grenze Grippe Grippewelle Großmutter Großtante Grube Gruppe Gruselgeschichte Halbzeit Halle Haltestelle Hand Haselmaus Herde Hexe Hilfe Hitze Hochzeitstorte Honigernte Hornisse Höhle Hütte Idee Igelmutter
 Inschrift Insel Jugendherberge Kanone Karawane Karte Katze Kellertreppe Kette Kiste Klasse Klingel Komödie Kraft Krone Krähe Kugel Kutsche Kälte Köchin Küche Küste Küstenwache Landstraße Langeweile Laterne Lawinengefahr Leiter Limousine
 List Marmelade Maschine Maske Mauer Medaille Melodie Melone Minute Mitternacht Morgendämmerung Musik Mutter Mücke Mühe Mühle Münze Mütze Nachbarschule Nacht Nachricht Nase Neugier Nordwand Parallelklasse Partie Passstraße Patentante Pause Pfütze Pizza Polizei Postkarte
 Presse Rache Radtour Rakete Raumkapsel Regel Regenjacke Reisegruppe Reisende Reparatur Robbe Route Räuberbande Runde Sage Scham Schatzkammer Schafherde Scheune Schildkröte Schlucht Schnecke Schreibmaschine Schubkarre Schulband Schulbibliothek Schule Schulklasse
 Schutzhaube Schwerkraft Schwester Seide Seifenblase Seifenkiste Seilbahn Seite Silbermedaille Skizze Sonde Sonne Sonnenbrille Sorgfalt Sporthalle Stadt Stadtbücherei Startnummer Staubschicht Sternwarte Stimme Straße Straßenbahn Strecke Stunde Suche Suppe
 Tante Taschenlampe Temperatur Terrasse Theater-AG Theatergruppe Tiefgarage Tochter Treppe Trommel Truhe Tür Turnhalle U-Bahn Überfahrt Uhr Umweltgruppe Urgroßmutter Verwandte Villa Vogelscheuche Vorsitzende Wandergruppe Weile Werkstatt Wetterstation Wiese Wildkatze Windeseile
 Wissenschaft Woche Wurzel Wäsche Wüste Zeit Zutat Welle Eitelkeit Gemeinde Fledermaus Oma Lina Wut Weise Arktis Manteltasche Haustür Garage Eiche Lichtung Kirche Kontaktlinse Bäckerei Schlussszene`);
const N = W(`Abendessen Abendlied Atmen Auge Auto Baby Baden Basteln Baumhaus Bett Betteln Boot Brot Burgtor Dach Dorf Ende Endspiel Erdbeben Erlebnis Erntefest Essen Eis Experiment Fahrrad Fauchen Fenster Fensterbrett Fest Finale Flugzeug Flussufer Fohlen Freibad
 Frühjahr Frühstück Gähnen Gebirge Gebrüll Gebäude Gebüsch Gedicht Gehege Geheimnis Geld Gelände Gemälde Gepäck Gericht Geräusch Geschenk Geschick Gespräch Getreide Geweih Glück Grab Gras Gruselstück Hallenbad Handy Haus Hochwasser Holz Hörspiel Husten Jahr Kamel Kapitel Kind Kino Klassentier
 Klassenzimmer Kleid Klettern Klingeln Klopfen Knarren Konzert Krokodil Labyrinth Lachen Lagerfeuer Lama Land Leittier Licht Lied Lächeln Maisfeld Meer Mehl Mikrofon Mitleid Mittagessen Mittelalter Modell Monatsende Moos Moped Motorrad Murmeltier Museum Musikstück Märchen Mädchen Nachbardorf Nashorn
 Nest Nordmeer Orakel Orchester Paket Pferd Plakat Planetarium Publikum Puzzleteil Rad Radio Rathaus Raumschiff Regal Reh Rehkitz Rennen Rezept Ruderboot Rufen Rätsel Schiff Schiffswrack Schild Schlafen Schlauchboot Schloss Schulfest Schulhaus Schulorchester Schultor Schwimmbad Schwimmen Seeufer Segelflugzeug Seil
 Singen Smartphone Sofa Sommerfest Sonnensystem Spiel Spielfeld Steuerrad Storchenpaar Stück Suchen Summen Tal Tauchen Team Tempo Theaterstück Tierheim Tor Training Treppenhaus Turnier Ufer Üben Versteck Volksfest Volkslied Wasser Wettrennen Wildschwein Wochenende Wort Wrack Zahlenrätsel Zeichnen Zelt Zimmer Schwein Becken Schlafengehen Stadion Feuerwerk Lehrerzimmer Skateboard
 Kätzchen Küken Eichhörnchen`);
const P = W(`Ameisen Angestellten Angler Augen Badegäste Bauarbeiten Bergsteiger Beeren Besucher Bewohner Biber Bienen Blumen Boote Briefmarken Bäume Baumstämme Bären Clowns Comics Cousins Dachse Eier Einbrecher Eltern Enziane Erstklässler Erwachsene Esel Fackeln Fans Fensterrahmen Ferien Fische Flaschen
 Fledermäuse Flugzeuge Forellen Forscher Freiwillige Freunde Fünftklässler Gegner Geschwister Gewürze Girlanden Glocken Gäste Gänge Gänse Handballer Handys Hefte Helfer Hüte Häuser Jungen Jahre Kaninchen Kinder Kirchenglocken Kirschen Klassensprecher Kletterer Kraniche Krieger Kriminalgeschichten Küken Kürbisse Lampen Lose Läden
 Mechaniker Mitglieder Minuten Modelle Männer Mädchen Mütter Münzen Nachbarn Nachbarskinder Naturschützer Noten Orchideen Passagiere Pelzhändler Pfadfinder Pferde Pinguine Radfahrer Reisenden Retter Ringe Sanitäter Scheinwerfer Schiffbrüchigen Schlittenhunde Schuhe Schüler Schwestern Segelschiffe Spieler
 Stifte Sträucher Stunden Säcke Schafe Tage Taucher Teilnehmer Teller Termiten Theaterkarten Titelverteidiger Tomaten Tulpen Urlauber Uhren Vokabeln Waffeln Wanderer Weintrauben Wespen Wildgänse Wochen Ziegen Zuhörer Zuschauer Zwillinge Zaubertricks Zelte Familien Fischer Schwimmflügel Schmerzen Rennen Fenster Zimmer Euro Decken Pantoffeln Vögel Nudeln Austauschschüler Dächer Füchse Sonnenblumen Kerzen Gläser Steine`);
const PD = W(`Bauarbeitern Besuchern Bergen Detektiven Enkeln Fingern Fischern Fremden Großeltern Gästen Händen Helfern Jahren Jahrhunderten Jahrzehnten Kindern Köchen Köpfen Urlaubern Touristen Kräften Läufern Mahlsteinen Matrosen Monaten Musikern Obstbäumen Räubern Schmerzen Felsen Schwimmflügel Kürbissen Schülern Schwimmern Sekunden Sohlen Soldaten Steinen Tagen
 Tiermotiven Versuchen Waisenkindern Wanderern Wellen Worten Zuschauern Zwillingen Dünen Perlen Eltern Murmeltieren`);
/** Nomen, zu denen eine Zeitangabe als Beifügung passt (Ereignisse, Wetter, Geräusche, Fahrten) */
const EREIGNIS = W('Schnee Wolkenbruch Frost Trockenheit Wind Brise Hochwasser Erdbeben Donner Nebel Dunkelheit Eis Duft Geruch Klopfen Summen Musik Geräusch Lachen Husten Gähnen Rufen Klingeln Singen Üben Wettrennen Glocken Kirchenglocken Schulfest Flohmarkt Konzert Vorstellung Ausstellung Film Führung Rundgang Unterricht Spiel Experiment Zufall Nachtzug Zug U-Bahn Bus Straßenbahn Schiff Flugzeug');
const G = W(`Onkels Räubertrupps Grafen Wildschweins Fischers Bräutigams Bäckers Dauerregens Defekts Dichters Donners Dorfes Eises Elchs Erdrutsches Fernrohrs Feueralarms Forschungsschiffs Frachters Freundes Försters Gartenvereins Gewitters Hauses Hindernisses Hirsches Hochwassers Hotels Hüttenwirts Kaisers Kindes Kiosks Kletterers Königs Ladens Landes Leuchtturmwärters Lärms
 Müllers Nebels Notfalls Palastes Pharaos Professors Regens Rehs Rohrbruchs Schatzes Sees Staus Steines Stromausfalls Sturms Tages Telefons Tierheims Unwetters Vereins Vulkanausbruchs Wettbewerbs Wetters Windes Zauberers Zoos Zwergenkönigs Gewinns Autos Saturns`);
const NAME = W(`Ada Amira Aylin Bello Ben Clara Clemens Edda Elif Emil Emma Fabio Ferdinand Finn Frieda Fritz Greta Hannah Hannes Ida Jakob Jannis Johanna Jonas Karl Kilian Kim Konstantin Lena Leo Levi Lina Luis Lukas Malte Mara Mehmet Mia Mila Moritz Nele Nils Nina Nora Olga Oma Opa Oskar Papa Mama Paula Pauline Rosa Samir Selina
 Selma Stella Tarik Theo Theresa Till Tim Valentin Vincent Zoe Albers Bauer Engel Fuchs Huber Kaya Kern Klein Lindner Morgenstern Novak Nowak Sommer Winter Yilmaz
 Frida Elena Rex Noah Linus Jule Ayla Rosalie Finja Jaro Ole Tilda Merle Rosa Karl Jo Roth Yusuf Luisa Marlene`);
const PLACE = W('Afrika Augsburg China Italien Kairo Marokko München Norwegen Nürnberg Regensburg Spanien Island Ostern');
const TITLE = W('Frau Herr Onkel Tante Familie');
const plusEnd = { F: /(ung|heit|keit|schaft|ion|in)$/, N: /chen$/, P: /innen$/ };
const notIn = W('Delfin');
const nounForms = (w) => {
  const o = new Set();
  if (M.has(w)) o.add('M');
  if (F.has(w) || (plusEnd.F.test(w) && !notIn.has(w) && !M.has(w) && !N.has(w) && w.length > 4)) o.add('F');
  if (N.has(w) || plusEnd.N.test(w)) o.add('N');
  if (P.has(w) || plusEnd.P.test(w)) o.add('P');
  if (PD.has(w) || ((P.has(w) || plusEnd.P.test(w)) && /[ns]$/.test(w))) o.add('PD');
  return o;
};

/* ---------------- Verben ---------------- */
const SG = W(`antwortet backt bedeckt bedient befiehlt begeistert beginnt begleitet begrüßt beobachtet beschreibt besteigt besucht bewacht blockiert bremst bricht bringt dankt darf endet entdeckt entziffert erklärt erreicht errötete erscheint erschreckt erzählt fegt fehlt feiert findet fing fliegt folgt fotografiert fährt fällt fängt füttert
 gefällt gehört gelingt gewann gewinnt gibt gießt gratuliert gähnt hat hatte hilft holt hält hängt hört ist jongliert kann kauft kippt kommt konnte kriecht landet legt lehnt leiht lernt liegt liest lockt lächelt lädt läuft löst lügt macht misst muss musste möchte nützt pflegt probiert putzt reicht repariert rettet rollt ruft räumt sagt sammelt
 schadet schaltet schaut schenkt schleicht schließt schläft schmeckt schreibt schreit schwebt schweigt setzt singt sitzt soll sperrt spricht springt steckt steht steigt stellt streicht stört taucht traf trainiert treibt trocknet trägt umarmt unterbricht untersucht verbietet verkauft verliert vermisst verrät verschiebt verschluckt versperrt
 versteckt verteidigt vertraut vertrocknet verziert wacht wandert war weckt weht weicht weint will winkt winkte wird wirft wohnt wächst wäscht zeigt zerstört zittert zündet öffnet überquert überrascht überreicht übt verzieht zeichnet pflanzt filmt sucht trifft begegnet probt`);
const PLV = W(`bauen befahlen begegnen begeistern beobachten bewundern bringen dürfen erreichten fahren finden haben hatten hängen jubeln kehren laufen lernen läuten malen mussten müssen pflanzen rennen stehen steigen suchen tanzen tragen verließen wachsen werden wohnen ziehen zählen übernachten sammeln`);
const ICH = W('verstehe'), DU = W('triffst'), IHR = W('vermisst');
const isFin = (w) => SG.has(w) || PLV.has(w) || ICH.has(w) || DU.has(w);
const PREFIX = W('ab an auf aus ein fest los mit nach um vor weg zu zurück zusammen');
const TAIL = W(`abgeben abholen anhalten antworten aufbauen aufführen aufgegessen aufgewacht aufstehen auftreten ausgebrochen ausprobieren auspumpen begegnet beginnen besiegt besuchen besänftigen beweisen bleiben dürfen erfunden finden fliehen füttern gebaut gefahren gefallen gefangen gefunden gehen geholfen gekocht gelandet gelaufen gelernt geliehen
 geprobt geputzt geschlossen geschmolzen geschrieben gestohlen gewonnen gezeigt helfen können landen lösen mitnehmen mitspielen müssen pflanzen reparieren repariert schenken schlagen schwimmen sehen spielen sprechen stattfinden tragen umkehren untersuchen vergessen verlassen verloren verpasst verraten verschieben verschlafen verschwunden versprochen
 verstehen vertrauen vorlesen warten wollen zeigen ändern öffnen überholen übernachten überqueren`);

/* ---------------- Adverbien, Präpositionen, Artikel ---------------- */
const ADV_T = ['immer wieder', 'noch einmal', 'heute', 'gestern', 'morgen', 'sofort', 'bald', 'jetzt', 'abends', 'oft', 'selten', 'zuerst', 'inzwischen', 'tagsüber', 'dreimal', 'zweimal', 'diesmal', 'zurzeit'];
const ADV_M = ['Schritt für Schritt', 'laut und deutlich', 'langsam und deutlich', 'spielend leicht', 'sorgfältig', 'freundlich', 'herzlich', 'vorsichtig', 'leise', 'laut', 'blitzschnell', 'langsam', 'ausführlich', 'behutsam', 'höflich', 'ruhig', 'kunstvoll', 'ausgelassen', 'anmutig', 'stockend', 'geräuschlos', 'heimlich', 'flink', 'fleißig',
  'schwerelos', 'sanft', 'mutig', 'gründlich', 'hastig', 'mühsam', 'genau', 'lautlos', 'gespannt', 'aufmerksam', 'geschickt', 'elegant', 'mühelos', 'fehlerfrei', 'fröhlich'];
const PRON = { ich: 'ich', du: 'du', er: 'sg', sie: 'sg pl', wir: 'pl', ihr: 'ihr', niemand: 'sg', jemand: 'sg', es: 'sg' };
const DAT = W('aus bei mit nach seit von zu am im beim vom zum zur'), AKK = W('durch für gegen ohne um ins ans'), GENP = W('wegen während'), TWO = W('an auf hinter in neben über unter vor zwischen');
const isPrep = (w) => DAT.has(w) || AKK.has(w) || GENP.has(w) || TWO.has(w);
const FUSED = W('am im beim vom zum zur ins ans');
const DEF = { der: ['nM', 'dF', 'gF', 'gP'], die: ['nF', 'aF', 'nP', 'aP'], das: ['nN', 'aN'], dasselbe: ['nN', 'aN'], den: ['aM', 'dP'], dem: ['dM', 'dN'], des: ['gM', 'gN'] };
const EINLIKE = /^(ein|kein|mein|dein|sein|ihr|unser|euer|eur)(e|en|em|er|es|)$/;
const DERLIKE = /^(dies|jed|all|ander)(e|en|em|er|es)$/;
const COUNT = W('zwei drei vier fünf sechs zehn elf zwanzig dreißig hundert achthundert viele mehrere einige beide');
/** Artikelwort → { zahl: [Fall+Form …], art: 'def' | 'ein' | 'count' } */
function det(w) {
  if (DEF[w]) return { f: DEF[w], art: 'def' };
  let m = EINLIKE.exec(w);
  if (m) {
    const e = m[2], pl = m[1] !== 'ein';
    const f = { '': ['nM', 'nN', 'aN'], e: ['nF', 'aF'].concat(pl ? ['nP', 'aP'] : []), en: ['aM'].concat(pl ? ['dP'] : []), em: ['dM', 'dN'], er: ['dF', 'gF'].concat(pl ? ['gP'] : []), es: ['gM', 'gN'] }[e];
    return { f, art: e === '' ? 'ein0' : 'def' };
  }
  m = DERLIKE.exec(w);
  if (m) return { f: { e: ['nF', 'aF', 'nP', 'aP'], en: ['aM', 'dP'], em: ['dM', 'dN'], er: ['nM', 'dF', 'gF', 'gP'], es: ['nN', 'aN', 'gN', 'gM'] }[m[2]], art: 'def' };
  if (COUNT.has(w)) return { f: ['nP', 'aP', 'dP'], art: 'count' };
  if (['einigen', 'vielen', 'wenigen', 'vielen', 'beiden'].includes(w)) return { f: ['dP'], art: 'count' };
  return null;
}
/** Passt die Adjektivendung zu Artikelart und Fall+Form? */
function adjOk(adj, art, f) {
  const e = /(em|en|er|es|e)$/.exec(adj);
  if (!e) return false;
  const [c, g] = f;
  let want;
  if (art === 'def') want = (c === 'n' && g !== 'P') || (c === 'a' && (g === 'F' || g === 'N')) ? ['e'] : ['en'];
  else if (art === 'ein0') want = g === 'M' ? ['er'] : ['es'];
  else want = { nM: ['er'], aM: ['en'], dM: ['em'], gM: ['en'], nF: ['e'], aF: ['e'], dF: ['er'], gF: ['er'], nN: ['es'], aN: ['es'], dN: ['em'], gN: ['en'], nP: ['e'], aP: ['e'], dP: ['en'], gP: ['er'] }[f];
  return want.includes(e[1]);
}
const FUSE_DET = { am: 'dem', im: 'dem', beim: 'dem', vom: 'dem', zum: 'dem', zur: 'der', ins: 'das', ans: 'das' };

/* ---------------- Zeit, Grund, Art ---------------- */
const TIMEN = W(`Abend Abendessen Anfang Arbeit Augenblick August Dämmerung Dezember Dienstag Donnerstag Ende Erdrutsch Essen Feier Ferien Fest Festtag Frage Freitag Frost Frühjahr Frühling Frühstück Führung Fütterung Glockenschlag Gong Halbzeit Herbst Honigernte Jahr Jahren Jahrhunderten Jahrzehnten Juli Juni Konzert Mai März Minute Minuten Mittag Mittagessen
 Mittelalter Mitternacht Mittwoch Monat Monaten Monatsende Montag Morgen Morgendämmerung Nacht Nachmittag Neujahrstag Oktober Operation Ostern Pause Regen Rennen Runde Baden Betteln Auftritt Abschied Sturz Umbau Samstag Schlafen Schlafengehen Schlusspfiff Schluss Schule Schultag Sekunden Sommer Sonnenaufgang Sonnenuntergang Sonntag Spätsommer Stunde Stunden Sturm Suche Suchen Tag Tagen
 Tagesanbruch Tor Training Uhr Unterricht Versuchen Vollmond Vormittag Vorstellung Vortrag Weile Wettkampf Winter Woche Wochen Wochenende Zeit Tage Jahre Mahlzeit`);
const FEEL = W('Angst Aufregung Begeisterung Bescheidenheit Dankbarkeit Eifersucht Eitelkeit Freude Freundlichkeit Glück Hunger Kummer Kälte Langeweile Mitleid Müdigkeit Neugier Rache Rührung Scham Schmerzen Stolz Trotz Verlegenheit Wut');
const MODEN = W('Eile Windeseile Ton Tempo Sohlen Weise');
/** Nomen, an die sich eine Ortsangabe NICHT als Beifügung hängen kann, wenn sie als Zeitangabe davorstehen (Kalender und Uhr) */
const CLOCK = W(`Abend August Dämmerung Dezember Dienstag Donnerstag Ende Anfang Freitag Frühjahr Frühling Herbst Jahr Jahren Jahrhunderten Jahrzehnten Juli Juni Mai März Mittag Mittelalter Mitternacht Mittwoch Monat Monaten Monatsende Montag Morgen Morgendämmerung Nacht Nachmittag Neujahrstag Oktober Ostern Samstag Minute Minuten Sekunden
 Schultag Sommer Sonnenaufgang Sonnenuntergang Sonntag Spätsommer Stunde Stunden Tag Tagen Tage Tagesanbruch Uhr Vollmond Vormittag Weile Winter Woche Wochen Wochenende Zeit Augenblick`);
/** Beifügungen mit Präposition, die zum Nomen davor gehören (bewusst eine Liste: sonst könnte der Prüfer Umstandsangaben verschlucken) */
const PPATTR = W(`mit_der_roten_Mütze aus_der_Parallelklasse aus_Marokko aus_dem_Nachbardorf mit_Brille aus_München aus_dem_Dorf mit_dunklem_Mantel aus_vier_Mädchen aus_Holz mit_Holz aus_dem_Publikum aus_Norwegen vom_kleinen_Gespenst über_den_Mondflug mit_den_drei_Köpfen mit_Tiermotiven
 vom_versunkenen_Dorf mit_essbaren_Beeren aus_Italien mit_den_Mahlsteinen aus_Kairo aus_weißer_Seide mit_Strohhut aus_China`);

const low0 = (w, i) => (i === 0 ? w.charAt(0).toLowerCase() + w.slice(1) : w);
const cap = (w) => /^[A-ZÄÖÜ]/.test(w);

/** Nominalgruppe ab Stelle i → { bis, faelle: ['nM' …], kopf, name } | null */
function np(ws, i, fused) {
  let k = i, d = null;
  const start = low0(ws[i] || '', i === 0 ? 0 : 1);
  if (fused) d = det(fused);
  else if (det(start) && !(start === 'ihr' && isFin(ws[i + 1] || ''))) { d = det(start); k++; if (['all', 'alle', 'allen', 'aller', 'die', 'das', 'den', 'der', 'dem'].includes(start) && ws[k] && COUNT.has(ws[k])) k++; }
  const adjs = [];
  if (i === 0 && ws[0] === 'Selbst') k++;
  while (ws[k] && !cap(ws[k]) && !(k === i && k === 0 && cap(ws[k])) && (/(em|en|er|es|e|unser)$/.test(ws[k]) || /^\d+$/.test(ws[k]) || ws[k] === 'selbst' || ws[k] === 'viel') && !isPrep(ws[k]) && k < ws.length) { if (!/^\d+$/.test(ws[k]) && ws[k] !== 'selbst' && ws[k] !== 'viel') adjs.push(ws[k]); k++; }
  let w = ws[k];
  // Satzanfang: „Frische Eier …“, „Seltene Orchideen …“: das erste Wort ist trotz Großschreibung ein Adjektiv
  if (!d && k === i && i === 0 && w && !NAME.has(w) && !TITLE.has(w) && nounForms(ws[1] || '').size) { adjs.push(w); k++; w = ws[k]; }
  if (!w || !cap(w)) return null;
  if (!d && (NAME.has(w) || TITLE.has(w))) {
    if (TITLE.has(w) && w !== 'Familie' && !NAME.has(ws[k + 1])) return null;
    let e = TITLE.has(w) ? k + 1 : k, zahl = 'S';
    if (ws[e + 1] === 'und' && NAME.has(ws[e + 2])) { e += 2; zahl = 'P'; }
    return { bis: e, faelle: ['n' + zahl, 'a' + zahl, 'd' + zahl], kopf: ws[e], name: true };
  }
  if (PLACE.has(w)) return { bis: k, faelle: ['dN', 'aN', 'nN'], kopf: w, name: true };
  const forms = nounForms(w), isGen = G.has(w);
  if (!forms.size && !isGen) return { bis: k, faelle: [], kopf: w, unbekannt: w };
  let faelle = [];
  if (d) d.f.forEach((f) => { if (f[0] === 'g' && f[1] !== 'F' && f[1] !== 'P' ? isGen : f === 'dP' ? forms.has('PD') : f[0] === 'g' && f[1] === 'P' ? forms.has('P') : forms.has(f[1])) faelle.push(f); });
  else {
    if (forms.has('P')) faelle.push('nP', 'aP', 'gP');
    if (forms.has('PD')) faelle.push('dP');
    ['M', 'F', 'N'].forEach((x) => { if (forms.has(x)) faelle.push('n' + x, 'a' + x, 'd' + x); });
    if (forms.has('F')) faelle.push('gF');
    if (isGen) faelle.push('gM', 'gN');
  }
  const art = d ? d.art : 'count';
  faelle = faelle.filter((f) => adjs.every((x) => adjOk(low0(x, 0), art, f)));
  let e = k, kopf = w;
  if (/^\d+[a-z]$/.test(ws[e + 1] || '')) e++;
  if (w === 'Topf' && ws[e + 1] === 'Nudeln') e++;
  // Beifügungen: Genitiv, Liste der Präpositionalgruppen
  for (;;) {
    const n1 = ws[e + 1];
    if (!n1) break;
    if (!cap(n1)) {
      const dg = det(n1);
      const genAdj = !dg && /(er)$/.test(n1) && cap(ws[e + 2] || '') && !isPrep(n1) && nounForms(ws[e + 2]).has('P');
      if ((dg && dg.f.some((f) => f[0] === 'g')) || genAdj) {
        const g = np(ws, e + 1);
        if (g && g.faelle.some((f) => f[0] === 'g')) { e = g.bis; continue; }
      }
      if (isPrep(n1)) {
        let hit = 0;
        for (let L = 2; L <= 4 && e + L < ws.length; L++) if (PPATTR.has(ws.slice(e + 1, e + 1 + L).join('_'))) hit = L;
        if (hit) { e += hit; continue; }
      }
    }
    break;
  }
  return { bis: e, faelle, kopf, det: d ? (fused || low0(ws[i], i === 0 ? 0 : 1)) : null };
}

/** nächstes Satzglied ab i → { von, bis, art: 'np' | 'pp' | 'adv' | 'pron', … } | null */
function glied(ws, i) {
  const at = (list) => list.find((x) => { const p = x.split(' '); return p.every((w, j) => (i + j === 0 && !(j === 0 && cap(w)) ? low0(ws[0], 0) : ws[i + j]) === w); });
  for (const [l, r] of [[ADV_M, 'M'], [ADV_T, 'T']]) {
    const x = at(l);
    if (x) return { von: i, bis: i + x.split(' ').length - 1, art: 'adv', r };
  }
  let k = i;
  const w0 = low0(ws[i], i === 0 ? 0 : 1);
  if (['kurz', 'mitten'].includes(w0) && isPrep(ws[i + 1] || '')) k++;
  const p = k === i ? w0 : ws[k];
  if (isPrep(p)) {
    if (p === 'zu' && ws[k + 1] === 'Hause') return { von: i, bis: k + 1, art: 'pp', prep: p, r: 'L', kopf: 'Hause', faelle: ['dN'] };
    if (p === 'nach' && ws[k + 1] === 'Hause') return { von: i, bis: k + 1, art: 'pp', prep: p, r: 'Lw', kopf: 'Hause', faelle: ['dN'] };
    if (p === 'gegen' && ws[k + 2] === 'Uhr') return { von: i, bis: k + 2, art: 'pp', prep: p, r: 'T', kopf: 'Uhr' };
    if (p === 'um' && ws[k + 2] === 'Uhr') return { von: i, bis: k + 2, art: 'pp', prep: p, r: 'T', kopf: 'Uhr' };
    if (ws[k + 2] === 'Uhr') return { von: i, bis: k + 2, art: 'pp', prep: p, r: 'T', kopf: 'Uhr' };
    if (p === 'seit' && ADV_T.includes(ws[k + 1])) return { von: i, bis: k + 1, art: 'pp', prep: p, r: 'T', kopf: ws[k + 1] };
    if (p === 'vor' && ws[k + 1] === 'lauter') { return { von: i, bis: k + 2, art: 'pp', prep: p, r: 'K', kopf: ws[k + 2] }; }
    // „in all den Jahren“
    if (p === 'in' && ws[k + 1] === 'all') { const n = np(ws, k + 2); return n ? { von: i, bis: n.bis, art: 'pp', prep: p, r: 'T', kopf: n.kopf } : null; }
    const n = np(ws, FUSED.has(p) ? k + 1 : k + 1, FUSED.has(p) ? FUSE_DET[p] : null);
    if (!n) return null;
    if (n.unbekannt) return { von: i, bis: n.bis, art: 'pp', unbekannt: n.unbekannt };
    const has = (c) => n.faelle.some((f) => f[0] === c);
    const need = DAT.has(p) ? ['d'] : AKK.has(p) ? ['a'] : GENP.has(p) ? ['g'] : ['d', 'a'];
    const ok = need.filter(has);
    const h = n.kopf;
    let r;
    if (p === 'wegen') r = 'K';
    else if ((p === 'aus' || p === 'vor') && FEEL.has(h)) r = 'K';
    else if (p === 'mit' || p === 'ohne' || ((p === 'in' || p === 'auf') && MODEN.has(h))) r = 'M';
    else if (p === 'seit' || p === 'während' || (TIMEN.has(h) && !(h === 'Tor' && p === 'am') && !(h === 'Ende' && ws[k + 2] === 'der' && ws[k + 3] === 'Straße'))) r = 'T';
    else if (p === 'aus' || p === 'von' || p === 'vom') r = 'Lh';
    else if (p === 'nach' || p === 'zum' || p === 'zur' || p === 'zu') r = 'Lw';
    else if (AKK.has(p)) r = 'Lw';
    else if (TWO.has(p) || FUSED.has(p) || p === 'bei') r = ok.includes('d') && ok.includes('a') ? 'L?' : ok.includes('a') ? 'Lw' : 'L';
    else r = 'L';
    return { von: i, bis: n.bis, art: 'pp', prep: p, r, kopf: h, falsch: ok.length ? null : `Fall nach „${p}“: ${ws.slice(i, n.bis + 1).join(' ')}`, name: n.name };
  }
  if (PRON[w0] && !(w0 === 'ihr' && cap(ws[i + 1] || ''))) return { von: i, bis: i, art: 'pron', zahl: PRON[w0].split(' '), kopf: w0 };
  const n = np(ws, i);
  if (!n) return null;
  if (n.unbekannt) return { von: i, bis: n.bis, art: 'np', unbekannt: n.unbekannt };
  const lang = ws[n.bis + 1] === 'lang';
  const zeitArtikel = /^(jeden|jede|jedes|letztes|letzten|nächste|nächsten|vergangenen|diesen|mehrere|viele|drei|sechs|zwei)$/.test(w0) || /^(ganzen?|halben?)$/.test(ws[i + 1] || '');
  if (lang || (CLOCK.has(n.kopf) && zeitArtikel && n.faelle.some((f) => f[0] === 'a'))) return { von: i, bis: n.bis + (lang ? 1 : 0), art: 'zeit', r: 'T', kopf: n.kopf };
  return { von: i, bis: n.bis, art: 'np', faelle: n.faelle, kopf: n.kopf, name: n.name, det: n.det, falsch: n.faelle.length ? null : 'Artikel, Adjektiv und Nomen passen nicht: ' + ws.slice(i, n.bis + 1).join(' ') };
}

function zerlege(ws, form) {
  const fehler = [];
  const no = (s) => { fehler.push(s); return { glieder: [], fehler }; };
  let v = -1;
  const gl = [];
  if (form === 'frage') { v = 0; if (!isFin(low0(ws[0], 0))) return no('Frage beginnt nicht mit dem gebeugten Verb: ' + ws[0]); } else {
    const g = glied(ws, 0);
    if (!g) return no('erstes Satzglied nicht erkannt');
    if (g.unbekannt) return no('unbekanntes Nomen: ' + g.unbekannt);
    gl.push(g);
    v = g.bis + 1;
    if (!isFin(ws[v] || '')) return no(`nach dem ersten Satzglied „${ws.slice(0, v).join(' ')}“ kommt kein gebeugtes Verb: ${ws[v]}`);
  }
  // Satzende: Vorsilbe oder Partizip/Infinitiv
  let e = ws.length;
  if (PREFIX.has(ws[e - 1])) e--;
  else while (e - 1 > v && TAIL.has(ws[e - 1])) e--;
  gl.push({ von: v, bis: v, r: 'P', fin: low0(ws[v], v === 0 ? 0 : 1) });
  for (let i = v + 1; i < e;) {
    const g = glied(ws.slice(0, e), i);
    if (!g) return no(`Satzglied nicht erkannt ab „${ws.slice(i, i + 4).join(' ')}“`);
    if (g.unbekannt) return no('unbekanntes Nomen: ' + g.unbekannt);
    gl.push(g);
    i = g.bis + 1;
  }
  if (e < ws.length) gl.push({ von: e, bis: ws.length - 1, r: 'P', nonfin: true });
  gl.forEach((g) => { if (g.falsch) fehler.push(g.falsch); });
  /* Rollen der Nominalgruppen */
  const fin = low0(ws[v], v === 0 ? 0 : 1);
  const zahl = (g) => (g.art === 'pron' ? g.zahl : [...new Set(g.faelle.filter((f) => f[0] === 'n').map((f) => (f[1] === 'P' ? 'pl' : 'sg')))]);
  const passt = (z) => (z === 'pl' ? PLV.has(fin) : z === 'sg' ? SG.has(fin) : z === 'ich' ? ICH.has(fin) : z === 'du' ? DU.has(fin) : IHR.has(fin));
  const nps = gl.filter((g) => g.art === 'np' || g.art === 'pron');
  const cand = nps.filter((g) => zahl(g).some(passt));
  if (!cand.length) return no('kein Subjekt, das zum Verb passt: ' + ws.join(' '));
  const nurN = cand.filter((g) => (g.art === 'pron' && g.kopf !== 'sie') || (g.faelle && !g.faelle.some((f) => f[0] === 'a' || f[0] === 'd')));
  if (nurN.length > 1) fehler.push('zwei Nominative');
  const s = nurN[0] || cand[0];
  if (nps.indexOf(s) > 0 && !nurN.length && nps[0].faelle && nps[0].faelle.some((f) => f[0] === 'n')) fehler.push('Subjekt nicht eindeutig');
  s.r = 'S';
  nps.forEach((g) => {
    if (g === s) return;
    const a = g.faelle && g.faelle.some((f) => f[0] === 'a'), d = g.faelle && g.faelle.some((f) => f[0] === 'd');
    g.r = a && d ? 'A/D' : a ? 'A' : d ? 'D' : '?';
    if (g.r === '?') fehler.push('Objekt ohne passenden Fall: ' + ws.slice(g.von, g.bis + 1).join(' '));
    if (g.r === 'A/D' && !g.name) g.r = ws[g.von] === 'den' || ws[g.von] === 'Den' ? (nounForms(g.kopf).has('PD') && !nounForms(g.kopf).has('M') ? 'D' : nounForms(g.kopf).has('M') && !nounForms(g.kopf).has('PD') ? 'A' : 'A/D') : g.r;
  });
  // Form allein lässt den Fall offen („drei Comics“, „den Touristen“, Eigennamen): dann entscheidet das andere Objekt, sonst das Verb
  nps.filter((g) => g.r === 'A/D').forEach((g) => {
    const andere = nps.filter((x) => x !== g).map((x) => x.r);
    g.r = andere.includes('A') ? 'D' : andere.includes('D') ? 'A' : [fin].concat(ws.slice(e)).some((w) => DATIVVERB.test(w)) ? 'D' : 'A';
  });
  if (nps.filter((g) => g.r === 'A').length > 1) fehler.push('zwei Akkusativobjekte');
  if (nps.filter((g) => g.r === 'D').length > 1) fehler.push('zwei Dativobjekte');
  /* Beifügung oder eigenes Satzglied? Ortsangabe direkt nach einem Nomen, das kein Kalenderwort und kein Name ist */
  gl.forEach((g, i) => {
    const b = gl[i - 1];
    if (!b || g.art !== 'pp' || b.r === 'P') return;
    // „der erste Schnee im Oktober“, „die laute Musik in der Nacht“: Zeitangabe mit Präposition direkt nach einem Nomen
    if (g.r === 'T' && /^(am|an|auf|bei|gegen|im|in|kurz|mitten|nach|um|vor|während|zu)$/i.test(ws[g.von]) && b.art === 'np' && ws.slice(b.von, b.bis + 1).some((w) => EREIGNIS.has(w))) fehler.push(`„${ws.slice(g.von, g.bis + 1).join(' ')}“ könnte Beifügung sein`);
    if ((g.r === 'L' || g.r === 'Lh') && ((b.art === 'np' && !b.name) || ((b.art === 'pp' || b.art === 'zeit') && b.r === 'T' && !CLOCK.has(b.kopf) && !ADV_T.includes(b.kopf)))) fehler.push(`„${ws.slice(g.von, g.bis + 1).join(' ')}“ könnte Beifügung sein`);
    if (/^L[h]?$/.test(g.r) && b.r === 'T' && b.prep === 'nach' && /^(Sekunden?|Minuten?|Stunden?|Tagen?|Wochen?|Monaten?|Jahren?|Zeit|Weile)$/.test(b.kopf)) fehler.push(`„${ws.slice(b.von, g.bis + 1).join(' ')}“ ist doppeldeutig`);
    if (g.r === 'M' && b.art === 'np' && !b.name && ['mit', 'ohne'].includes(g.prep)) fehler.push(`„${ws.slice(g.von, g.bis + 1).join(' ')}“ könnte Beifügung sein`);
  });
  gl.forEach((g) => { g.text = ws.slice(g.von, g.bis + 1).join(' '); });
  return { glieder: gl, fehler };
}

/** Verben, die allein mit einem Dativobjekt stehen */
const DATIVVERB = /^(ge)?(hilf|half|helf|holf|folg|dank|gratulier|begegne|gehorch|gehör|gefäll|gefiel|gefall|schmeck|zuhör|zugehört|hört|widersprech|widerspr|antworte|vertrau|traut|entkomm|entkam|entwisch|ähnel|gleich|glich|droh|schade|geschadet|nütz|pass|fehl|gelang|geling|gelungen|zusch|zugeschau|zugewink|wink|nachlauf|läuf|lauf|nachgelauf|lausch|imponier|verzeih|verzieh|dien|zustimm|stimm|nachlief|lief|ausweich|weich|wich|ausgewich|einfall|fäll|fiel)/;

module.exports = { zerlege, np, glied, isFin, SG, PLV, TIMEN, FEEL, nounForms, NAME };
