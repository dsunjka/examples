/* ==========================================================================
   Station „Rechtschreib-Detektiv 5“ (D5.3): Sätze und Texte (alle selbst geschrieben). Reine Daten: LT.gym.d5recht.SAETZE, TEXTE.

   Marke hinter einem Wort:  Wort{Art:falsch1,falsch2~Beleg}   mehrere Marken mit | getrennt: große{sz:grosse~größer|k}
     Art     ie h aa l (Dehnung)   dk ck tz z k (Schärfung)   ss sz s (s-Laute)   ae aeu (Ableiten)   bdg (Verlängern)
             k ohne Doppelpunkt = Verb, Adjektiv oder anderes Wort, das kleingeschrieben wird (falsch: großer Anfangsbuchstabe)
             nv = Verb als Nomen (beim Klettern), na = Adjektiv als Nomen (etwas Neues), n = Eigenname (wird nie zum Fehler gemacht)
             Alle übrigen großgeschriebenen Wörter mitten im Satz gelten als Nomen (falsch: kleiner Anfangsbuchstabe).
     falsch  Schreibungen, die das Spiel als Fehler zeigt (nie ein anderes gültiges Wort)     Beleg  verwandtes oder verlängertes Wort
   Prüfung: tests/lib/d5-recht-props.js (Wortliste, Fehlerart passt zum Unterschied, keine Doppelschreibungen).
   ========================================================================== */
(function () {
  'use strict';
  const D = window.LT.gym.d5recht;

  D.SAETZE = {
    dehnung: `
Der alte Stuhl{h:Stul} wackelt schon seit Jahren{h:Jaren}.
Im Moor{aa:Mor} wächst weiches Moos{aa:Mos,Mohs}.
Unser Zahnarzt{h:Zanarzt~Zahn} bohrt{h:bort~bohren} zum Glück nur selten.
Die Fähre{h:Färe~fahren} bringt uns über den breiten Fluss.
Ohne Sahne{h:Sane} schmeckt mir der Erdbeerkuchen{aa:Erdberkuchen,Erdbehrkuchen~Beere} nur halb so gut.
Das Krokodil{l:Krokodiel} liegt reglos am Ufer{l:Uhfer}.
In der Kantine{l:Kantiene} gibt es heute eine scharfe Suppe.
Eine Lawine{l:Lawiene} hat die Straße zur Hütte verschüttet.
Der Igel{l:Iegel} frisst am liebsten Käfer und Würmer.
Die Gärtnerin sortiert{ie:sortirt~Sorte} die Blumen{l:Bluhmen} nach ihrer Farbe.
Der Schiedsrichter{ie:Schidsrichter~entschied} pfeift das Spiel{ie:Spil~spielen} pünktlich an.
Die Batterie{ie:Batteri,Batterih~Batterien} der Taschenlampe ist leer{aa:ler}.
Niemand{ie:Nimand~nie} kannte den Weg zur Höhle{h:Höle~hohl}.
Der Dieb{ie:Dib} wollte das Gemälde stehlen{h:stelen~stahl}.
Wir frieren{ie:friren~fror}, weil die Heizung nicht läuft.
Der Tiger{l:Tieger} schleicht seit ungefähr{h:ungefär~Gefahr} einer Stunde um das Lager.
Während{h:Wärend} der Fahrt{h:Fart~fahren} darf man nicht mit dem Fahrer sprechen.
Der Förster kennt jedes Tier{ie:Tir} in seinem Revier{ie:Revir}.
Im Frühling{h:Früling~früh} brüten viele Vögel in unserer Allee{aa:Alleh}.
Das Kamel{l:Kamehl,Kameel} kann tagelang ohne{h:one} Wasser auskommen.
Der Kapitän steuert sein Boot{aa:Boht} sicher in den Hafen{l:Hahfen}.
Zum Frühstück{h:Früstück~früh} gibt es frisches Brot{l:Broht} mit Gelee{aa:Geleh}.
Unsere Nachbarin bewahrt{h:bewart~bewahren} ihren Schmuck in einer Truhe auf.
Der König{l:Köhnig} belohnte{h:belonte~Lohn} den mutigen Boten.
Auf der Bühne{h:Büne} stand ein riesiger{ie:risiger~Riese} Drache.
Die Kohlmeise{h:Kolmeise} baut ihr Nest in einer alten Gießkanne.
Im Stadion schwenken die Fans ihre Fahnen{h:Fanen}.
Die Ziege{ie:Zige} meckert, bis sie eine Möhre{h:Möre} bekommt.
Vor der Prüfung{l:Prühfung} war ich ziemlich{ie:zimlich} aufgeregt.
Der Zug fährt{h:färt~fahren} allmählich{h:allmälich} langsamer.
Wir hören{l:höhren} das Dröhnen{h:Drönen} der Motoren schon aus der Ferne.
Das Museum zeigt alte Waagen{aa:Wahgen} und Uhren{h:Uren}.
Im Winter sparen{l:spahren} die Murmeltiere{ie:Murmeltire~Tier} viel Energie{ie:Energi~Energien}.
Die Medizin{l:Medizien} schmeckt bitter, aber sie hilft.
Ein Biber{l:Bieber} hat am Ufer{l:Uhfer} einen Baum gefällt.
Im Zoo{aa:Zoh} dürfen wir die Seehunde{aa:Sehunde~See} füttern.
Meine Oma strickt mir einen Schal{l:Schahl,Schaal} aus grüner Wolle.
Das Kaninchen verschwindet blitzschnell in der Wiese{ie:Wise}.
Die Maschine{l:Maschiene} zählt{h:zält~Zahl} die Münzen ganz allein.
Die Lehrerin{h:Lererin~lehren} lobt{l:lohbt} unsere gute Idee{aa:Ideh}.
Für das Turnier{ie:Turnir} haben wir lange trainiert{ie:trainirt}.
Auf dem Kleefeld{aa:Klefeld,Klehfeld} summen unzählige Bienen{ie:Binen}.
Mein Bruder isst die Rosinen{l:Rosienen} immer zuerst.
Der Lohn{h:Lon} für unsere Mühe{h:Müe} war ein großes Eis.
Die Piraten vergruben{l:vergruhben} ihre Beute unter einer Palme.
Das Orchester spielt{ie:spilt~Spiel} eine fröhliche{h:fröliche~froh} Melodie{ie:Melodi~Melodien}.
Wir mieten{ie:miten~Miete} für die Ferien ein kleines Haus am See{aa:Seh}.
Der Fahrer{h:Farer~fahren} tankt Benzin{l:Benzien} und prüft das Öl{l:Öhl}.
Ein Kran{l:Krahn} hebt die schweren{l:schwehren} Stahlträger{h:Stalträger~stählern}.
Nach dem Regen{l:Rehgen} kriechen{ie:krichen~kroch} viele Schnecken über den Weg.
`,
    schaerfung: `
Der Schmetterling{dk:Schmeterling} landet auf einer Distel.
Im Keller{dk:Keler} brennt{dk:brent~brennen} noch Licht.
Die Mannschaft{dk:Manschaft~Männer} jubelt nach dem dritten Treffer{dk:Trefer~treffen}.
Ein Blitz{tz:Bliz~Blitze} zuckte{ck:zukte~zucken} über den dunklen{k:duncklen~dunkel} Himmel{dk:Himel}.
Der Bäcker{ck:Bäker~backen} knetet den Teig mit beiden Händen.
Wir klettern{dk:kletern} auf den höchsten Felsen der Insel.
Meine Katze{tz:Kaze} schläft am liebsten auf der Decke{ck:Deke~decken}.
Unter der Brücke{ck:Brüke} rauscht das Wasser.
Zum Geburtstag bekam er eine Trompete und eine Trommel{dk:Tromel}.
Die Ärztin untersucht das verletzte{tz:verlezte~verletzen} Knie.
Im Herbst sammeln{dk:sameln} wir Nüsse und bunte Blätter{dk:Bläter~Blatt}.
Die Suppe{dk:Supe} dampft im Topf.
Der Detektiv entdeckt{ck:entdekt~entdecken} einen Schatten{dk:Schaten} hinter dem Vorhang.
Auf dem Gipfel steht eine kleine Kapelle{dk:Kapele}.
Das Kind versteckt{ck:verstekt~verstecken} sich hinter einer dicken{ck:diken} Eiche.
Im Tennis{dk:Tenis} gewinnt{dk:gewint~gewinnen} sie fast jedes Spiel.
Der Zirkus{k:Zirckus} schlägt sein Zelt auf dem Festplatz{tz:Festplaz~Plätze} auf.
Die Wolken{k:Wolcken} ziehen schnell{dk:schnel~schneller} über das Tal.
Kannst{dk:Kanst~können} du mir beim Abtrocknen{ck:Abtroknen~trocken} helfen?
Der Gärtner setzt{tz:sezt~setzen} die jungen Pflanzen{z:Pflantzen} ins Beet.
An der Kreuzung{z:Kreutzung} müssen alle Autos halten.
Der Hund knurrt{dk:knurt~knurren}, sobald es an der Tür klingelt.
Mein Wecker{ck:Weker~wecken} klingelt jeden Morgen um sechs.
Die Kapitänin steuert das Schiff{dk:Schif~Schiffe} sicher durch die Klippen{dk:Klipen}.
Auf der Wippe{dk:Wipe} sitzen{tz:sizen} zwei Spatzen{tz:Spazen}.
Der Ritter{dk:Riter} nimmt{dk:nimt~genommen} den Helm ab.
Zum Nachtisch gibt es Kompott{dk:Kompot~Kompotte} aus reifen Äpfeln.
Im Gewitter{dk:Gewiter} sollte man nicht unter Bäumen stehen.
Die Sonne{dk:Sone} blendet, deshalb trägt er eine Mütze{tz:Müze}.
Der Affe{dk:Afe} schnappt{dk:schnapt~schnappen} sich blitzschnell die Banane.
Das Programm{dk:Program~Programme} beginnt{dk:begint~beginnen} um acht Uhr.
Die Quelle{dk:Quele} liegt verborgen hinter einem Hügel.
Sie schüttelt{dk:schütelt~schütteln} den Kopf und lacht.
Der Koch würzt{z:würtzt~würzen} die Kartoffeln{dk:Kartofeln} mit Paprika.
Auf der Treppe{dk:Trepe} stolperte er über einen Koffer{dk:Kofer}.
Die Schnecke{ck:Schneke} kriecht über ein großes Salatblatt{dk:Salatblat~Blätter}.
Der Tischler hobelt die Bretter{dk:Breter~Brett} glatt{dk:glat~glatter}.
Im Schrank{k:Schranck} stehen sechs Teller{dk:Teler} und eine Kanne{dk:Kane}.
Der Bagger{dk:Bager} gräbt ein tiefes Loch.
Plötzlich{tz:Plözlich} flackert{ck:flakert~flackern} die Kerze{z:Kertze}.
Ohne Brille{dk:Brile} kann{dk:kan~können} Opa die Zeitung nicht lesen.
Der Lehrer hat sich nur ein einziges Mal geirrt{dk:geirt~irren}.
Das Rätsel ist ganz{z:gantz} schön knifflig{dk:kniflig~Kniffe}.
Wir packen{ck:paken} die Zelte zusammen{dk:zusamen} und wandern weiter.
Am Sonntag{dk:Sontag~Sonne} essen wir oft Schnitzel{tz:Schnizel}.
Die Trinkflasche{k:Trinckflasche~trinken} im Rucksack{ck:Ruksack~Rücken} ist undicht.
Der Esel trägt zwei schwere Säcke{ck:Säke~Sack} den Berg hinauf.
Im Winter heizen{z:heitzen} wir das Wohnzimmer{dk:Wohnzimer} mit Holz{z:Holtz}.
`,
    slaute: `
Das Wasser{ss:Waser,Waßer} im Fluss{ss:Fluß,Flus~Flüsse} ist eiskalt.
Draußen{sz:Draussen~außen} ist es heute viel zu heiß{sz:heiss,heis~heißer}.
Der Fußballer{sz:Fussballer~Füße} schießt{sz:schiesst,schiest~schießen} knapp am Tor vorbei.
Die Gänse{s:Gänße} fressen{ss:freßen,fresen} das Gras{s:Graß~Gräser} am Ufer.
Im Schloss{ss:Schloß~Schlösser} gab es früher einen geheimen Gang.
Der Riese{s:Rieße} trug einen großen{sz:grossen~größer} Sack auf dem Rücken.
Wir essen{ss:eßen,esen} heute Nudeln mit Gemüse{s:Gemüße}.
Vergiss{ss:Vergiß,Vergis~vergessen} bitte deinen Schlüssel{ss:Schlüßel,Schlüsel} nicht.
Die Straße{sz:Strasse,Strase} ist nach dem Regen nass{ss:naß,nas~nasser}.
Mit dem scharfen Messer{ss:Meßer,Meser} teilt er den Käse{s:Käße}.
Der Hase{s:Haße} saß{sz:sass~saßen} still im hohen Gras{s:Graß~Gräser}.
Zum Nachtisch gibt es süße{sz:süsse} Klöße{sz:Klösse,Klöse~Kloß} mit Pflaumen.
Sie weiß{sz:weiss} genau, wo der Ausweis{s:Ausweiß~Ausweise} liegt.
Meine Großmutter{sz:Grossmutter~größer} gießt{sz:giesst,giest~gießen} jeden Abend ihre Rosen{s:Roßen}.
Im Museum{s:Mußeum,Musseum} darf man nichts anfassen{ss:anfaßen}.
Das Schiff verlässt{ss:verläßt,verläst~verlassen} pünktlich den Hafen.
Der Fleiß{sz:Fleiss,Fleis~fleißig} der Kinder hat sich gelohnt.
Ein bisschen{ss:bißchen,bischen~Bissen} Salz gehört in jeden Teig.
Vor dem Haus{s:Hauß~Häuser} steht eine riesige{s:rießige~Riese} Tanne.
Die Ameisen{s:Ameißen} schleppen Blätter über den Kies{s:Kieß~Kiesel}.
Er ließ{sz:liess~ließen} den Drachen steigen und musste{ss:mußte,muste~müssen} lachen.
Das Floß{sz:Flos~Flöße} treibt langsam flussabwärts{ss:flußabwärts~Flüsse}.
Auf dem Fußboden{sz:Fussboden~Füße} liegt ein Kissen{ss:Kißen,Kisen}.
Der Professor{ss:Profeßor,Profesor} löst{s:lößt~lösen} jedes Rätsel.
Wir müssen{ss:müßen,müsen} den Karton gut verschließen{sz:verschliessen~schließen}.
Die Maus{s:Mauß~Mäuse} beißt{sz:beisst,beist~beißen} ein Loch in den Karton.
Der Kessel{ss:Keßel,Kesel} pfeift, sobald das Wasser{ss:Waßer,Waser} kocht.
Barfuß{sz:Barfuss,Barfus~Füße} laufen wir über den warmen Rasen{s:Raßen}.
Der Zug fährt auf Gleis{s:Gleiß~Gleise} drei ein.
Niemand wusste{ss:wußte,wuste~wissen} die Lösung{s:Lößung~lösen} der letzten Aufgabe.
Die Kinder begrüßen{sz:begrüssen,begrüsen~Grüße} den neuen Lehrer.
Am Imbiss{ss:Imbiß,Imbis~Imbisse} gibt es gebratene Nudeln mit viel Gemüse{s:Gemüße}.
Der Wal stößt{sz:stösst~stoßen} eine hohe Fontäne aus.
Im Karussell{ss:Karußell,Karusell} wird mir immer schwindelig.
Der Rüssel{ss:Rüßel,Rüsel} des Elefanten ist stark und beweglich.
Außerdem{sz:Ausserdem~außer} brauchen wir noch Nüsse{ss:Nüße~Nuss} für den Kuchen.
Die Läuferin genießt{sz:geniesst~genießen} den Jubel am Ziel.
Der Fels{s:Felß~Felsen} ist größer{sz:grösser,gröser~groß} als ein Auto.
Kannst du mir bitte deine Adresse{ss:Adreße} aufschreiben?
Der Schlosser{ss:Schloßer,Schloser} repariert die Tür.
Das Fass{ss:Faß~Fässer} ist bis zum Rand gefüllt.
Das Eis{s:Eiß~eisig} schmilzt, wenn die Sonne scheint.
In der Pause{s:Pauße} tauschen wir Sticker auf dem Schulhof.
Der Kompass{ss:Kompaß,Kompas~Kompasse} zeigt immer nach Norden.
Die Wiese{s:Wieße} hinter dem Hotel ist frisch gemäht.
Zum Schluss{ss:Schluß,Schlus~Schlüsse} verneigen sich alle Schauspieler.
Dreißig{sz:Dreissig} Kinder passen{ss:paßen,pasen} in den Bus.
Der Preis{s:Preiß~Preise} für das beste Bild ist ein dickes Buch.
Die Bremse quietscht, als der Bus um die Straßenecke{sz:Strassenecke~Straßen} biegt.
`,
    gross: `
Beim Klettern{nv} braucht man gute{k} Schuhe.
Das laute{k} Lachen{nv} der Kinder hört man bis zur Straße.
Im Urlaub haben wir viel Schönes{na} erlebt{k}.
Zum Lesen{nv} setze{k} ich mich ans Fenster.
Heute gibt es nichts Süßes{na} zum Nachtisch.
Das Rauschen{nv} des Meeres macht mich müde{k}.
Mit etwas Mut und Geduld gelingt{k} fast alles.
Ihre Freundschaft ist mir sehr wichtig{k}.
Der alte{k} Leuchtturm warnt{k} die Schiffe vor den Klippen.
Vor lauter Freude sprang{k} sie in die Luft.
Beim Kochen{nv} hilft{k} mir mein großer{k} Bruder.
Die Wahrheit ist manchmal unbequem{k}.
Auf dem Heimweg überraschte{k} uns ein heftiger{k} Regen.
Die Dunkelheit im Wald machte{k} ihm Angst.
Meine Schwester erzählt{k} gern etwas Lustiges{na}.
Nach langem{k} Suchen{nv} fand{k} er endlich seinen Schlüssel.
Der schnelle{k} Läufer gewann{k} eine Medaille.
Das Betreten{nv} der Baustelle ist verboten{k}.
In der Ferne leuchten{k} die Lichter der Stadt.
Zum Geburtstag wünschen{k} wir dir alles Gute{na}.
Die Ärztin gab{k} mir einen klugen{k} Rat.
Die Hoffnung auf Schnee haben wir längst aufgegeben{k}.
Der kleine{k} Junge hat großen{k} Hunger.
Zum Schreiben{nv} nehme{k} ich am liebsten einen Bleistift.
Im Keller riecht{k} es nach Feuchtigkeit.
Das Wichtigste{na} steht{k} auf der ersten Seite.
Wir haben im Museum viel Neues{na} gelernt{k}.
Unsere Klasse plant{k} einen Ausflug nach Regensburg{n}.
Beim Wandern{nv} entdeckten{k} wir eine tiefe{k} Schlucht.
Die Krankheit dauerte{k} zum Glück nur wenige Tage.
Sein freundliches{k} Lächeln{nv} steckt{k} alle an.
Das Geheimnis bleibt{k} unter uns.
Vom schnellen{k} Rennen{nv} bekam{k} ich Durst.
Auf dem Dachboden liegt{k} viel Altes{na}.
Die Schönheit der Berge begeistert{k} jeden Besucher.
Das ständige{k} Klopfen{nv} stört{k} mich beim Einschlafen{nv}.
Der Fuchs ist ein schlaues{k} Tier.
Ich habe dir etwas Spannendes{na} mitgebracht{k}.
Mit lautem{k} Krachen{nv} stürzte{k} der Baum um.
Der Bürgermeister begrüßt{k} die Gäste aus Italien{n}.
Zum Trocknen{nv} hängen{k} wir die nassen{k} Jacken an die Leine.
Das Ergebnis der Rechnung stimmt{k} nicht.
Ihre Ehrlichkeit hat ihn überrascht{k}.
Es war nichts Gefährliches{na} in der Kiste.
Das Schwimmen{nv} im kalten{k} See kostet{k} Überwindung.
Am Abend erzählt{k} Opa Geschichten aus seiner Kindheit.
Der Zauberer verwandelt{k} ein Tuch in eine weiße{k} Taube.
Die Mannschaft feierte{k} ihren Sieg mit lautem{k} Jubel.
Beim Aufräumen{nv} fand{k} ich eine alte{k} Postkarte.
Durch ihre Tapferkeit rettete{k} die Prinzessin das Königreich.
`,
    strategie: `
Im Herbst färben{ae:ferben~Farbe} sich die Wälder{ae:Welder~Wald} bunt.
Der Räuber{aeu:Reuber~rauben} versteckte die Beute im Wald{bdg:Walt~Wälder}.
Der Wind pfiff durch alle Räume{aeu:Reume~Raum}.
Auf den Dächern{ae:Dechern~Dach} sitzen die Krähen.
Der Urlaub{bdg:Urlaup~Urlaube} war viel zu kurz.
Die Gläser{ae:Gleser~Glas} stehen im oberen Fach.
Wir träumen{aeu:treumen~Traum} von einem Baumhaus.
Das Rätsel{ae:Retsel~raten} war gar nicht schwer.
Im Korb{bdg:Korp~Körbe} liegen drei rote Äpfel{ae:Epfel~Apfel}.
Der Verkäufer{aeu:Verkeufer~kaufen} erklärt{ae:erklert~klar} uns das Gerät.
Der Berg{bdg:Berk,Berch~Berge} ist fast dreitausend Meter hoch.
Die Bäckerin{ae:Beckerin~backen} formt kleine Kränze{ae:Krenze~Kranz} aus Teig.
Nach dem Umzug{bdg:Umzuk~Umzüge} standen überall Kartons.
Das Flugzeug{bdg:Flugzeuk~Flugzeuge} landet pünktlich.
Sie lächelt{ae:lechelt~lachen} und winkt uns zu.
Der Hund{bdg:Hunt~Hunde} bellt, sobald die Mäuse{aeu:Meuse~Maus} rascheln.
Auf dem Feld{bdg:Felt~Felder} wachsen Kräuter{aeu:Kreuter~Kraut} und Rüben.
Im Wind{bdg:Wint~Winde} flattern lange Bänder{ae:Bender~Band}.
Der Käfig{bdg:Käfich~Käfige} steht seit Wochen leer.
Das Geräusch{aeu:Gereusch~rauschen} kam aus dem Keller.
Im Juli gibt es häufig{aeu:heufig~Haufen} Gewitter.
Die Verräter{ae:Verreter~Verrat} flohen über das Meer.
Der König{bdg:Könich~Könige} trug einen roten Mantel.
Die Säure{aeu:Seure~sauer} der Zitrone brennt auf der Zunge.
Der Zwerg{bdg:Zwerk~Zwerge} bewacht den Schatz.
Er kämpft{ae:kempft~Kampf} bis zum Schluss um jeden Punkt.
Die Nächte{ae:Nechte~Nacht} in der Wüste sind eisig.
Unser Erfolg{bdg:Erfolk~Erfolge} hat alle überrascht.
Wir räumen{aeu:reumen~Raum} das Zimmer gemeinsam auf.
Der Strand{bdg:Strant~Strände} ist am Morgen menschenleer.
Die Blätter{ae:Bletter~Blatt} fallen lautlos zu Boden.
Im Gebäude{aeu:Gebeude~bauen} gibt es keinen Aufzug{bdg:Aufzuk~Aufzüge}.
Der Sänger{ae:Senger~Gesang} verbeugt sich vor dem Publikum.
Sie fand das Geld{bdg:Gelt~Gelder} unter der Fußmatte.
Ein Dieb{bdg:Diep~Diebe} hat mein Rad gestohlen.
Die Wäsche{ae:Wesche~waschen} hängt noch an der Leine.
Der Läufer{aeu:Leufer~laufen} überquert erschöpft die Ziellinie.
Der Abend{bdg:Abent~Abende} war mild{bdg:milt~milde} und windstill.
Die Bäume{aeu:Beume~Baum} biegen sich im Sturm.
Das Bild{bdg:Bilt~Bilder} zeigt einen Hafen bei Nacht.
Die Geschäfte{ae:Geschefte~schaffen} öffnen um neun Uhr.
Nach einer Woche war das Pferd{bdg:Pfert~Pferde} wieder gesund{bdg:gesunt~gesunde}.
Das Kleid{bdg:Kleit~Kleider} ist mir viel zu lang{bdg:lank~lange}.
Die Gärtnerin{ae:Gertnerin~Garten} gießt die jungen Bäume{aeu:Beume~Baum}.
Der Vogel pickt an einem Zweig{bdg:Zweik~Zweige}.
Der Weg{bdg:Wek~Wege} führt steil bergauf.
Das Kalb{bdg:Kalp~Kälber} steht auf wackligen Beinen.
Die Länder{ae:Lender~Land} am Äquator sind sehr warm.
Ein Kind{bdg:Kint~Kinder} hat das Paket gefunden.
Die Verkäuferin{aeu:Verkeuferin~kaufen} schneidet den Käse in dünne Scheiben.
Das Schild warnt vor Steinschlag{bdg:Steinschlak~Schläge}.
Der Trainer war mit dem Ergebnis nur halb{bdg:halp~halbe} zufrieden.
`,
  };

  D.TEXTE = `
Nacht im Museum | Als das Licht ausging, saß{sz:sass~saßen} Paul{n} noch immer{dk:imer} im Museum{s:Mußeum}. Er hatte die letzte{tz:lezte} Führung{h:Fürung~führen} verpasst{ss:verpaßt,verpast~verpassen}. Im dunklen{k} Saal knarrte{dk:knarte~knarren} der Boden. Vorsichtig schlich{k} er an den Rüstungen vorbei. Da hörte{l:höhrte} er ein leises{s:leißes|k} Geräusch{aeu:Gereusch~rauschen}. Hinter dem Vorhang stand der Wächter{ae:Wechter~wachen} mit einer Kanne{dk:Kane} Tee{aa:Teh} und lachte{k}.
Der Ausflug zur Burg | Am Montag fuhr{h:fur~fahren} unsere{s:unßere} Klasse{ss:Klaße,Klase} mit dem Zug{bdg:Zuk~Züge} zu einer alten{k} Burg{bdg:Burk~Burgen}. Der Weg nach oben war steil und steinig{k}. Im Hof zeigte uns ein Ritter{dk:Riter} seinen schweren{l:schwehren} Helm. Danach durften{k} wir in den Keller{dk:Keler} hinunter. Dort war es kühl{h:kül}, und an den Wänden hingen Fackeln{ck:Fakeln}. Zum Schluss{ss:Schluß,Schlus~Schlüsse} aßen{sz:assen~aß} wir auf der Wiese{ie:Wise} unsere Brote{l:Brohte}.
Der verschwundene Hamster | Unser Hamster liebt{ie:libt~lieb} frischen Klee{aa:Kleh}. Gestern war sein Käfig{bdg:Käfich~Käfige} plötzlich{tz:plözlich} leer{aa:ler}. Wir suchten unter dem Sofa, hinter dem Schrank{k:Schranck} und sogar in den Schuhen{h:Schuen}. Meine Schwester weinte{k} schon fast. Dann raschelte{k} es in der Küche. Dort saß{sz:sass~saßen} der kleine{k} Ausreißer{sz:Ausreisser~reißen} in einer Tüte und knabberte{dk:knaberte~knabbern} an den Nüssen{ss:Nüßen~Nuss}. Jetzt{tz:Jezt} hat die Tür ein neues{k} Schloss{ss:Schloß~Schlösser}.
Ein Tag im Zirkus | Das Zelt{bdg:Zeld~Zelte} war bis auf den letzten{tz:lezten} Platz{tz:Plaz~Plätze} besetzt{tz:besezt~besetzen}. Zuerst ritt eine Artistin auf einem weißen{sz:weissen|k} Pferd{bdg:Pfert~Pferde} durch die Manege. Danach balancierte{ie:balancirte} ein Clown{n} auf einer Leiter und fiel{ie:fil~fallen} ins Wasser{ss:Waßer,Waser}. Alle lachten{k}. Am besten gefiel mir die Nummer{dk:Numer} mit den Seehunden{aa:Sehunden~See}. Sie warfen sich gegenseitig einen großen{sz:grossen~größer} Ball{dk:Bal~Bälle} zu. Zum Abschied{ie:Abschid~scheiden} spielte{ie:spilte~Spiel} das Orchester.
Sturm auf See | Der Kapitän sah{h:sa~sehen} besorgt{k} zum Himmel{dk:Himel}. Dunkle{k:Dunckle} Wolken{k:Wolcken} zogen{l:zohgen} auf, und das Meer{aa:Mer} wurde{k} unruhig{h:unruig~Ruhe}. Schon bald schlugen die ersten Wellen{dk:Welen} über das Deck{ck:Dek~Decks}. Die Matrosen banden{k} alle Fässer{ss:Fäßer~Fass} fest. Ein Blitz{tz:Bliz~Blitze} traf den Mast. Stundenlang kämpfte{ae:kempfte~Kampf} die Mannschaft{dk:Manschaft~Männer} gegen den Wind{bdg:Wint~Winde}. Erst am nächsten{ae:nechsten~nah} Morgen erreichte das Schiff{dk:Schif~Schiffe} den Hafen.
Das Baumhaus | In den Sommerferien{dk:Somerferien} bauten{k} wir ein Baumhaus aus alten{k} Brettern{dk:Bretern~Brett}. Mein Opa besorgte{k} die Nägel{ae:Negel~Nagel} und eine Säge. Zuerst mussten{ss:mußten,musten~müssen} wir die Äste messen{ss:meßen,mesen}. Ich hielt{ie:hilt~halten} die Leiter, während{h:wärend} mein Bruder nach oben kletterte{dk:kleterte~klettern}. Am Abend{bdg:Abent~Abende} war das Dach endlich fertig{k}. Nun sitzen{tz:sizen} wir fast täglich{ae:teglich~Tag} dort und lesen{s:leßen}. Nur bei Gewitter{dk:Gewiter} bleiben wir unten.
Besuch beim Imker | Die Imkerin öffnete{dk:öfnete~offen} vorsichtig den Bienenstock{ie:Binenstock~Biene}. Unzählige Insekten summten{dk:sumten~summen} um ihren Hut. Sie erklärte{ae:erklerte~klar} uns, dass jede Biene{ie:Bine} eine Aufgabe hat. Manche holen Nektar, andere füttern{dk:fütern} die Larven. Wir durften den Honig{bdg:Honich~Honige} direkt{k} aus der Wabe probieren{ie:probiren~Probe}. Er schmeckte{ck:schmekte~schmecken} süß{sz:süss~süßer} und nach Blumen{l:Bluhmen}. Zum Abschied schenkte{k:schenckte~Geschenk} sie jedem Kind{bdg:Kint~Kinder} eine kleine{k} Kerze{z:Kertze}.
Die Schatzkarte | Beim Aufräumen{nv} fand{bdg:fant~fanden} Lena{n} eine vergilbte{k} Karte. Darauf war ein rotes{k} Kreuz{z:Kreutz} zu sehen{h:seen~sah}. Der Weg führte{h:fürte~Führung} an drei Felsen{s:Felßen} vorbei bis zur großen{sz:grossen~größer} Eiche. Mit einem Spaten im Rucksack{ck:Ruksack~Rücken} machte{k} sie sich auf den Weg{bdg:Wek~Wege}. Eine Stunde lang{bdg:lank~lange} grub sie im harten Boden. Dann stieß{sz:stiess~stießen} sie auf eine Kiste. Darin lagen{l:lahgen} alte{k} Münzen{z:Müntzen} und ein Brief{ie:Brif}.
Winter im Tierpark | Im Winter ist der Tierpark{ie:Tirpark~Tier} fast leer{aa:ler}. Die Affen{dk:Afen} bleiben im warmen{k} Haus{s:Hauß~Häuser}, aber die Pinguine toben{k} im Schnee{aa:Schneh}. Ein Wärter bringt{k} ihnen Fische. Die Bären schlafen{k} in ihrer Höhle{h:Höle~hohl}. Vor dem Gehege der Wölfe treffen{dk:trefen~Treffer} wir eine Tierärztin{ie:Tirärztin~Tier}. Sie muss{ss:muß~müssen} heute die Zähne{h:Zäne} eines Tigers{l:Tiegers} untersuchen{k}. Danach trinken{k:trincken} wir heißen{sz:heissen,heisen} Kakao und wärmen{ae:wermen~warm} uns auf.
Der neue Nachbar | Letzte{tz:Lezte} Woche zog{bdg:zok~zogen} ein alter{k} Mann in unser Haus{s:Hauß~Häuser}. Er trug{bdg:truk~trugen} immer{dk:imer} einen schwarzen{z:schwartzen|k} Mantel und grüßte{sz:grüsste~Gruß} kaum. Wir hielten ihn für einen Spion. Heimlich folgten wir ihm bis zum Bahnhof{h:Banhof~Bahn}. Dort kaufte er Futter{dk:Futer} und ging{k} in den Park. Auf einer Bank{k:Banck} öffnete{dk:öfnete~offen} er die Tüte. Sofort liefen{ie:lifen~laufen} drei Enten herbei. Seitdem helfen{k} wir ihm beim Füttern{nv}.
Das Fußballspiel | Kurz{z:Kurtz} vor Schluss{ss:Schluß,Schlus~Schlüsse} stand{bdg:stant~standen} es noch unentschieden{ie:unentschiden~entschied}. Der Regen{l:Rehgen} hatte den Platz{tz:Plaz~Plätze} in eine Wiese voller{dk:voler} Pfützen{tz:Pfüzen} verwandelt{k}. Da schnappte{dk:schnapte~schnappen} sich Mira{n} den Ball{dk:Bal~Bälle} und lief{ie:lif~laufen} los. Sie spielte{ie:spilte~Spiel} zwei Gegnerinnen aus und schoss{ss:schoß~schossen} mit dem linken Fuß{sz:Fuss~Füße}. Der Ball prallte{k} an den Pfosten und rollte{dk:rolte~rollen} langsam{k} über die Linie. Unser Jubel{l:Juhbel} war riesig{s:rießig~Riese}.
Kochen mit Oma | Heute kocht Oma mit uns eine Suppe{dk:Supe}. Zuerst schälen wir die Kartoffeln{dk:Kartofeln} und die Möhren{h:Mören}. Mein Bruder schneidet die Zwiebeln{ie:Zwibeln} und weint{k} dabei. Oma gibt noch Salz{z:Saltz} und Kräuter{aeu:Kreuter~Kraut} in den Topf. Nach einer halben{k} Stunde riecht{ie:richt~riechen} es herrlich{dk:herlich}. Der Tisch ist schon gedeckt{ck:gedekt~decken}. Jeder bekommt{dk:bekomt~bekommen} einen vollen{k} Teller{dk:Teler}. Zum Nachtisch gibt es süße{sz:süsse} Erdbeeren{aa:Erdberen~Beere} mit Sahne{h:Sane}.
Unterwegs im Regenwald | Im Regenwald{bdg:Regenwalt~Wälder} ist es das ganze{z:gantze} Jahr{h:Jar} über heiß{sz:heiss,heis~heißer} und feucht{k}. Bunte Papageien sitzen{tz:sizen} in den Kronen der Bäume{aeu:Beume~Baum}. Am Boden suchen Ameisen{s:Ameißen} nach Nahrung{h:Narung~ernähren}. Ein Faultier{ie:Faultir~Tier} hängt{ae:hengt~Hang} reglos an einem Ast. In der Nacht jagt der Jaguar. Seine Flecken{ck:Fleken} machen{k} ihn fast unsichtbar{k}. Viele{ie:Vile} Pflanzen{z:Pflantzen} wachsen nur hier. Forscher entdecken{ck:entdeken} jedes Jahr{h:Jar} neue{k} Arten.
Die Zeitmaschine | Der Professor{ss:Profeßor} drückte{ck:drükte~drücken} auf den roten{l:rohten|k} Knopf. Die Maschine{l:Maschiene} begann{dk:began~beginnen} zu brummen{dk:brumen}, und alles drehte sich. Als die Tür aufging, standen wir mitten{k} in einem alten{k} Dorf. Kühe{h:Küe} liefen{ie:lifen~laufen} über den Marktplatz{tz:Marktplaz~Plätze}. Eine Frau trug{bdg:truk~trugen} einen Korb{bdg:Korp~Körbe} voller{dk:voler} Eier. Niemand{ie:Nimand~nie} kannte hier Handys oder Autos. Ein Junge starrte uns neugierig{k} an. Schnell{dk:Schnel~schneller} stiegen{ie:stigen~steigen} wir wieder ein.
Wanderung zum Gipfel | Um sechs{k} Uhr klingelte{k} der Wecker{ck:Weker~wecken}. Nach dem Frühstück{h:Früstück~früh} packten{ck:pakten~packen} wir Brote{l:Brohte} und Wasser{ss:Waßer,Waser} ein. Der Pfad{bdg:Pfat~Pfade} führte{h:fürte~Führung} durch einen dunklen{k} Wald{bdg:Walt~Wälder} und später über Geröll{dk:Geröl}. Kurz unter dem Gipfel lag noch Schnee{aa:Schneh}. Mein Vater reichte{k} mir die Hand{bdg:Hant~Hände}. Oben blies{ie:blis~blasen} ein kräftiger{ae:kreftiger~Kraft} Wind. Wir aßen{sz:assen~aß} unsere Brote und genossen{ss:genoßen,genosen} die Aussicht.
Flaschenpost | Am Strand{bdg:Strant~Strände} fand{bdg:fant~fanden} ich eine grüne{k} Flasche. Sie steckte{ck:stekte~stecken} tief{ie:tif} im nassen{ss:naßen|k} Sand{bdg:Sant~sandig}. Im Hals klemmte{dk:klemte~klemmen} ein Korken. Mit einem Messer{ss:Meßer,Meser} zog{bdg:zok~zogen} mein Vater ihn heraus. Auf dem Zettel{dk:Zetel} stand{bdg:stant~standen} eine Adresse{ss:Adreße} aus Norwegen. Ein Mädchen hatte die Post vor zwei Jahren{h:Jaren} ins Meer{aa:Mer} geworfen{k}. Ich schrieb{ie:schrib~schreiben} ihr sofort{k} zurück{ck:zurük}. Seitdem sind wir Brieffreundinnen.
Stromausfall | Plötzlich{tz:Plözlich} war es im ganzen{z:gantzen} Haus{s:Hauß~Häuser} dunkel{k:dunckel}. Der Kühlschrank{h:Külschrank~kühl} brummte{dk:brumte~brummen} nicht mehr{h:mer~Mehrheit}. Mein Vater suchte{k} im Schrank{k:Schranck} nach einer Kerze{z:Kertze}. Ich holte{k} die Taschenlampe aus dem Keller{dk:Keler}. Bald saßen{sz:sassen~saß} wir alle im Wohnzimmer{dk:Wohnzimer} und erzählten{h:erzälten~Zahl} uns Geschichten. Draußen{sz:Draussen~außen} leuchteten{k} nur die Sterne. Nach zwei Stunden ging{k} das Licht wieder an. Eigentlich fand ich das fast schade.
Das Schulfest | Zum Schulfest{l:Schuhlfest} schmückten{ck:schmükten~Schmuck} wir die Aula mit bunten{k} Bändern{ae:Bendern~Band}. Die Theatergruppe{dk:Theatergrupe} zeigte{k} ein kurzes{z:kurtzes|k} Stück{ck:Stük~Stücke}. Eine Schülerin{l:Schühlerin} spielte{ie:spilte~Spiel} dazu Klavier{ie:Klavir}. An einem Stand{bdg:Stant~Stände} gab{bdg:gap~gaben} es Waffeln{dk:Wafeln} und Limonade. Der Schulleiter begrüßte{sz:begrüsste~Gruß} alle Gäste. Zum Schluss{ss:Schluß,Schlus~Schlüsse} ließen{sz:liessen~ließ} wir Luftballons steigen. Das Aufräumen{nv} am nächsten Tag{bdg:Tak~Tage} dauerte{k} lange{k}.
Ein Fall für die Detektive | Auf dem Schulhof{l:Schuhlhof} fehlten{h:felten~Fehler} drei Fahrräder{h:Farräder~fahren}. Emil{n} und Zoe{n} untersuchten{k} jede Spur{l:Spuhr}. Im weichen{k} Boden entdeckten{ck:entdekten} sie einen Abdruck{ck:Abdruk~drücken}. Er stammte{dk:stamte~stammen} von einem großen{sz:grossen~größer} Stiefel{ie:Stifel}. Die Spur endete{k} vor dem Schuppen{dk:Schupen}. Dort hörten{l:höhrten} sie ein Hämmern{nv}. Der Hausmeister lachte{k}, als er die beiden{k} Kinder sah{h:sa~sehen}. Er reparierte{ie:reparirte} gerade{l:gerahde} die platten{k} Reifen. Der Fall{dk:Fal~Fälle} war gelöst{s:gelößt~lösen}.
Besuch im Planetarium | Im Planetarium lehnten{h:lenten~Lehne} wir uns weit zurück{ck:zurük}. Langsam wurde es dunkel{k:dunckel}, und über uns erschienen{ie:erschinen~scheinen} unzählige{k} Sterne. Eine Stimme{dk:Stime} erklärte{ae:erklerte~klar} uns die Planeten. Der Jupiter{n} ist viel größer{sz:grösser~groß} als die Erde. Auf dem Mars{n} ist es eiskalt{k}. Ein Komet zog{bdg:zok~zogen} einen langen{k} Schweif hinter sich her. Am Ende durften{k} wir Fragen stellen. Ich wollte{dk:wolte~wollen} wissen{ss:wißen,wisen}, warum der Mond manchmal verschwindet.
Der Schneemann | Über Nacht hatte es kräftig{ae:kreftig~Kraft} geschneit{k}. Noch vor dem Frühstück{h:Früstück~früh} liefen{ie:lifen~laufen} wir in den Garten. Wir rollten{dk:rolten~rollen} drei große{sz:grosse~größer|k} Kugeln{l:Kuhgeln}. Als Nase{s:Naße} diente{ie:dinte~Dienst} eine Möhre{h:Möre}, als Hut ein alter{k} Topf. Mein Bruder band{bdg:bant~banden} dem Schneemann{aa:Schnemann~Schnee} seinen Schal{l:Schahl} um. Am Nachmittag{dk:Nachmitag~Mitte} kam die Sonne{dk:Sone}. Nun tropfte{k} es von der Nase{s:Naße}. Am Abend{bdg:Abent~Abende} war von unserem Kunstwerk nur ein nasser{ss:naßer|k} Fleck{ck:Flek~Flecken} übrig.
Der Papagei | Meine Tante besitzt{tz:besizt~besitzen} einen Papagei. Er sitzt{tz:sizt~sitzen} den ganzen{z:gantzen} Tag{bdg:Tak~Tage} am Fenster und beobachtet{k} die Straße{sz:Strasse}. Kommt{dk:Komt~kommen} der Briefträger{ie:Brifträger~Brief}, so bellt{dk:belt~bellen} er wie ein Hund{bdg:Hunt~Hunde}. Klingelt das Telefon, ruft{k} er laut nach meinem Onkel{k:Onckel}. Am liebsten{ie:libsten~lieb} frisst{ss:frißt~fressen} er süße{sz:süsse|k} Trauben und Nüsse{ss:Nüße~Nuss}. Einmal hat er sogar{k} eine Brille{dk:Brile} versteckt{ck:verstekt~verstecken}. Wir suchten{k} sie eine Woche lang{bdg:lank~lange}.
Radtour am Fluss | Am Samstag machten{k} wir eine Radtour. Der Weg{bdg:Wek~Wege} führte{h:fürte~Führung} immer{dk:imer} am Fluss{ss:Fluß,Flus~Flüsse} entlang. Auf den Wiesen{ie:Wisen} grasten Schafe. Nach zehn{h:zen} Kilometern hatte meine Schwester einen Platten{dk:Platen}. Zum Glück{ck:Glük~glücklich} hatte Papa Werkzeug{bdg:Werkzeuk~Werkzeuge} dabei. Während{h:Wärend} er den Reifen flickte{ck:flikte~flicken}, badeten{k} wir unsere Füße{sz:Füsse~Fuß} im kalten{k} Wasser{ss:Waßer,Waser}. Müde, aber zufrieden{ie:zufriden~Frieden} kamen{l:kahmen} wir am Abend{bdg:Abent~Abende} an.
Die alte Mühle | Am Rand{bdg:Rant~Ränder} des Dorfes steht eine alte{k} Mühle{h:Müle}. Seit vielen Jahren{h:Jaren} dreht sich ihr Rad nicht mehr{h:mer~Mehrheit}. Die Kinder erzählen{h:erzälen~Zahl} sich, dass dort ein Gespenst wohnt{h:wont~wohnen}. Gestern wagten{l:wahgten} wir uns hinein. Es war still und staubig{k}. Plötzlich{tz:Plözlich} flatterte{dk:flaterte~flattern} etwas über unsere Köpfe. Mein Freund{bdg:Freunt~Freunde} ließ{sz:liess~ließen} vor Schreck{ck:Schrek~erschrecken} die Lampe fallen{dk:falen}. Das Gespenst war nur eine Eule und hatte genauso{k} viel Angst wie wir.
Der Marathon | Schon am frühen{h:früen~früh} Morgen drängten{ae:drengten~Drang} sich die Läufer{aeu:Leufer~laufen} am Start. Meine Mutter{dk:Muter} trug{bdg:truk~trugen} die Nummer{dk:Numer} siebzig{k}. Als der Schuss{ss:Schuß~Schüsse} fiel{ie:fil~fallen}, setzte{tz:sezte~setzen} sich die Menge in Bewegung. Wir standen an der Straße{sz:Strasse} und feuerten{k} sie an. Nach vier{ie:vir} Stunden bog{bdg:bok~bogen} sie um die letzte{tz:lezte} Ecke{ck:Eke}. Ihr Gesicht war rot vor Anstrengung. Im Ziel{ie:Zil} bekam sie eine Medaille und einen dicken{ck:diken|k} Kuss{ss:Kuß~Küsse}.
Im Hallenbad | Mittwochs trainiert{ie:trainirt} unsere{s:unßere} Gruppe{dk:Grupe} im Hallenbad{dk:Halenbad}. Zuerst schwimmen{dk:schwimen} wir zehn{h:zen} Bahnen{h:Banen}. Danach üben wir das Tauchen{nv}. Unser Trainer wirft{k} Ringe ins Becken{ck:Beken}, und wir holen{k} sie vom Grund{bdg:Grunt~Gründe}. Am Ende dürfen wir auf die große{sz:grosse~größer|k} Rutsche. Ich habe mich lange nicht getraut{k}. Heute bin ich zum ersten Mal vom Dreimeterbrett{dk:Dreimeterbret~Bretter} gesprungen. Es war ein tolles{dk:toles~toll} Gefühl{h:Gefül~fühlen}. Mein Bauch kribbelt{dk:kribelt~kribbeln} noch jetzt{tz:jezt}.
Das Gewitter | Den ganzen{z:gantzen} Tag{bdg:Tak~Tage} war es drückend{ck:drükend~Druck} heiß{sz:heiss,heis~heißer} gewesen. Am Abend türmten sich Wolken{k:Wolcken} am Himmel{dk:Himel}. Die Vögel verstummten{dk:verstumten~stumm}. Dann zuckte{ck:zukte~zucken} der erste{k} Blitz{tz:Bliz~Blitze}. Wir zählten{h:zälten~Zahl} die Sekunden bis zum Donner{dk:Doner}. Der Hund{bdg:Hunt~Hunde} verkroch{k} sich unter dem Tisch. Dicke{ck:Dike} Tropfen klatschten{k} gegen das Fenster. Nach einer Stunde war alles vorbei. Die Luft roch{k} frisch, und auf den Wegen{l:Wehgen} standen{k} tiefe{ie:tife} Pfützen{tz:Pfüzen}.
Unser Schulgarten | Hinter der Turnhalle{dk:Turnhale} liegt{k} unser Schulgarten{l:Schuhlgarten}. Im Frühjahr{h:Früjahr~früh} graben{l:grahben} wir die Beete{aa:Behte} um. Danach säen{k} wir Radieschen{ie:Radischen}, Salat und Bohnen{h:Bonen}. Das Gießen{nv} übernimmt{dk:übernimt~übernommen} jede Woche eine andere{k} Gruppe{dk:Grupe}. Leider mögen auch Schnecken{ck:Schneken} frischen{k} Salat. Wir sammeln{dk:sameln} sie ein und setzen{tz:sezen} sie in den Wald{bdg:Walt~Wälder}. Im Sommer{dk:Somer} dürfen wir endlich ernten{k}. Unsere{s:Unßere} Tomaten schmecken{ck:schmeken} besser{ss:beßer} als alle aus dem Geschäft{ae:Gescheft~schaffen}.
Das Floß | Aus Baumstämmen{dk:Baumstämen~Stamm} und Seilen bauten{k} wir ein Floß{sz:Flos~Flöße}. Mein Cousin prüfte{l:prühfte} jeden Knoten zweimal. Dann schoben{l:schohben} wir es vorsichtig{k} ins Wasser{ss:Waßer,Waser}. Es schwamm{dk:schwam~schwimmen} tatsächlich{ae:tatsechlich~Tatsache}! Mit langen{k} Stangen stießen{sz:stiessen~stieß} wir uns vom Ufer{l:Uhfer} ab. In der Mitte{dk:Mite} des Sees{aa:Sehs} löste{s:lößte~lösen} sich leider{k} ein Seil. Zum Glück{ck:Glük~glücklich} trugen{l:truhgen} wir alle Schwimmwesten{dk:Schwimwesten~schwimmen}. Nass{ss:Naß,Nas~nasser}, aber fröhlich{h:frölich~froh} schwammen wir zurück{ck:zurük}.
Der Flohmarkt | Samstags ist auf dem Festplatz{tz:Festplaz~Plätze} Flohmarkt{h:Flomarkt~Flöhe}. Ich breite{k} meine alten{k} Spiele{ie:Spile~spielen} auf einer Decke{ck:Deke~decken} aus. Ein Mädchen interessiert{ie:interessirt~Interesse} sich für das Puzzle mit dem Schloss{ss:Schloß~Schlösser}. Sie bietet mir vier{ie:vir} Euro. Wir handeln{k} ein wenig{bdg:wenich~wenige} und einigen uns auf fünf. Am Mittag{dk:Mitag~Mitte} habe ich fast alles verkauft{k}. Von dem Geld{bdg:Gelt~Gelder} kaufe{k} ich mir am Stand gegenüber eine Kamera. Der Verkäufer{aeu:Verkeufer~kaufen} schenkt{k:schenckt~Geschenk} mir sogar die passende{ss:paßende,pasende} Tasche dazu.
Nachts im Zelt | Mitten{dk:Miten~Mitte} in der Nacht wachte{k} ich auf. Etwas kratzte{tz:krazte~kratzen} an der Zeltwand{bdg:Zeltwant~Wände}. Mein Herz schlug{bdg:schluk~schlugen} bis zum Hals{s:Halß~Hälse}. Leise{s:Leiße} weckte{ck:wekte~wecken} ich meinen Bruder. Er knipste{k} die Lampe an, und wir sahen{h:saen} einen Schatten{dk:Schaten}. War das ein Bär? Mutig zog er den Reißverschluss{sz:Reissverschluss~reißen} auf. Draußen{sz:Draussen~außen} saß{sz:sass~saßen} ein kleiner{k} Igel{l:Iegel} und schmatzte{tz:schmazte~schmatzen}. Er hatte unsere Kekse gefunden.
Der Theaterbesuch | Im Theater suchten{k} wir unsere Plätze{ae:Pletze~Platz} in der dritten{dk:driten} Reihe{h:Reie}. Langsam ging{k} das Licht aus, und der Vorhang{bdg:Vorhank~Vorhänge} hob sich. Auf der Bühne{h:Büne} stand{bdg:stant~standen} ein König{bdg:Könich~Könige} ohne{h:one} Krone{l:Krohne}. Ein Dieb{bdg:Diep~Diebe} hatte sie gestohlen{h:gestolen~stehlen}. Der Narr{dk:Nar~Narren} versprach{k}, ihm zu helfen{k}. Er stolperte{k} über jede Treppe{dk:Trepe} und brachte alle zum Lachen{nv}. Am Schluss{ss:Schluß,Schlus~Schlüsse} fand er die Krone im Suppentopf{dk:Supentopf~Suppe}. Das Publikum klatschte{k} begeistert{k}.
Im Tropfsteinschloss | Tief{ie:Tif} unter der Erde liegt{ie:ligt~liegen} eine Höhle{h:Höle~hohl}. Unsere{s:Unßere} Führerin{h:Fürerin~führen} schaltete{k} ihre Lampe ein. Überall glitzerten{tz:glizerten~glitzern} Steine wie Zucker{ck:Zuker}. Manche hingen von der Decke{ck:Deke~decken}, andere wuchsen aus dem Boden. Es dauert{k} etwa hundert Jahre{h:Jare}, bis ein Zapfen um einen Zentimeter wächst{ae:wechst~wachsen}. Ein kalter{k} Bach rauschte{k} durch die Dunkelheit. Wir mussten{ss:mußten,musten~müssen} uns bücken. Zurück{ck:Zurük} im Tageslicht kniffen{dk:knifen~Kniffe} wir geblendet die Augen zusammen{dk:zusamen}.
Die Erfinderin | Schon als Kind{bdg:Kint~Kinder} zerlegte{k} Ida{n} jeden Wecker{ck:Weker~wecken}. Heute arbeitet{k} sie in einer großen{sz:grossen~größer} Werkstatt mit vielen{ie:vilen} Maschinen{l:Maschienen}. Ihre neueste{k} Idee{aa:Ideh} ist ein Besen{s:Beßen}, der von allein kehrt. Beim ersten Versuch fegte er leider{k} die Katze{tz:Kaze} vom Stuhl{h:Stul}. Beim zweiten fraß{sz:frass~fraßen} er einen Teppich. Ida gab{bdg:gap~gaben} nicht auf. Sie baute{k} eine Bremse ein und prüfte{l:prühfte} jede Schraube. Nun fährt{h:färt~fahren} er brav um alle Möbel{l:Möhbel} herum.
Eine Woche ohne Handy | Unsere{s:Unßere} Klasse{ss:Klaße,Klase} hat gewettet{dk:gewetet~Wette}: eine Woche ohne{h:one} Handy! Am ersten Tag{bdg:Tak~Tage} griff{dk:grif~Griffe} ich ständig{ae:stendig~Stand} in meine leere Tasche. Am zweiten wurde mir langweilig{k}. Dann holte{k} ich mein altes{k} Fahrrad{h:Farrad~fahren} aus dem Keller{dk:Keler}. Mit Freunden baute ich einen Damm{dk:Dam~Dämme} im Bach. Abends las ich ein spannendes{dk:spanendes~Spannung|k} Buch bis zum Ende. Am Sonntag{dk:Sontag~Sonne} hatte ich das Gerät fast vergessen{ss:vergeßen,vergesen}. Den Preis{s:Preiß~Preise}, ein Frühstück{h:Früstück~früh} in der Schule{l:Schuhle}, gewannen{dk:gewanen~gewinnen} wir alle.
Der Drache Willibald | Der Drache Willibald{n} hatte ein Problem: Er konnte{dk:konte~können} kein Feuer spucken. Die anderen{k} Drachen lachten{k} ihn aus. In einem kalten Winter fror{k} der See{aa:Seh} zu. Die Fische bekamen{l:bekahmen} keine Luft mehr{h:mer~Mehrheit}. Willibald setzte{tz:sezte~setzen} sich aufs Eis{s:Eiß~eisig} und pustete{k}. Aus seinem Maul kam{k} nur warmer{k} Dampf. Langsam schmolz{z:schmoltz~schmelzen} ein großes{sz:grosses~größer|k} Loch. Die Fische streckten{ck:strekten~strecken} glücklich{ck:glüklich~Glück} ihre Köpfe heraus. Seitdem ist Willibald ein Held{bdg:Helt~Helden}.
Zugfahrt mit Hindernissen | Unser Zug{bdg:Zuk~Züge} sollte{dk:solte~sollen} um neun Uhr fahren{h:faren~Fahrt}. Auf dem Bahnsteig{h:Bansteig~Bahn} drängten{ae:drengten~Drang} sich viele{ie:vile} Reisende. Dann kam die Durchsage: Verspätung! Wir setzten{tz:sezten~setzen} uns auf die Koffer{dk:Kofer} und spielten{ie:spilten~Spiel} Karten. Nach einer Stunde rollte{dk:rolte~rollen} der Zug{bdg:Zuk~Züge} endlich ein. Leider waren unsere Sitze{tz:Size} besetzt{tz:besezt~besetzen}. Ein freundlicher{k} Schaffner{dk:Schafner} half{k} uns weiter. Er fand{bdg:fant~fanden} vier{ie:vir} freie{k} Plätze{ae:Pletze~Platz} im Speisewagen{s:Speißewagen~Speise}. Dort gab es heiße{sz:heisse|k} Schokolade.
Das Geheimnis der Bibliothek | In der alten{k} Bibliothek roch{k} es nach Leder und Staub{bdg:Staup~staubig}. Nina{n} zog{bdg:zok~zogen} ein dickes{ck:dikes|k} Buch aus dem Regal. Da knackte{ck:knakte~knacken} es in der Wand, und eine Tür{l:Tühr} sprang{k} auf. Dahinter lag{bdg:lak~lagen} ein schmaler{l:schmahler|k} Gang{bdg:Gank~Gänge}. Auf einem Tisch brannte{dk:brante~brennen} eine Kerze{z:Kertze}. Daneben{l:Danehben} stand eine Tasse{ss:Taße} mit heißem{sz:heissem|k} Kaffee{aa:Kaffeh}. Jemand musste{ss:mußte,muste~müssen} gerade erst hier gewesen{k} sein. Nina hielt{ie:hilt~halten} den Atem{l:Ahtem} an.
Der Wettlauf | Hase{s:Haße} und Schildkröte wollten{dk:wolten~wollen} wissen{ss:wißen}, wer schneller{dk:schneler~schnell} ist. Der Hase lachte{k} nur und rannte{dk:rante~rennen} los. Nach der ersten Kurve legte{k} er sich unter einen Baum und schlief{ie:schlif~schlafen} ein. Die Schildkröte kroch{k} Schritt für Schritt{dk:Schrit~Schritte} weiter. Sie ließ{sz:liess~ließen} sich von niemandem{ie:nimandem~nie} stören{l:stöhren}. Als der Hase{s:Haße} erwachte{k}, sah{h:sa~sehen} er sie kurz{z:kurtz} vor dem Ziel{ie:Zil}. Er sprang{k} auf und raste{k} hinterher. Doch es war zu spät{k}. Die Schildkröte hatte gewonnen{dk:gewonen~gewinnen}, weil sie nicht aufgab{bdg:aufgap~aufgaben}.
Im Bäckerladen | Um vier{ie:vir} Uhr morgens{k} beginnt{dk:begint~beginnen} die Arbeit in der Backstube{ck:Bakstube~backen}. Der Meister wiegt{ie:wigt~Waage} das Mehl{h:Mel} ab und gibt Hefe, Salz{z:Saltz} und Wasser{ss:Waßer,Waser} dazu. Eine Maschine{l:Maschiene} knetet{k} den Teig. Danach muss{ss:muß~müssen} er lange ruhen{h:ruen~Ruhe}. Ein Lehrling{h:Lerling~lehren} formt{k} die Brötchen{l:Bröhtchen}, ein anderer bestreut{k} sie mit Mohn{h:Mon}. Im Ofen{l:Ohfen} wird es über zweihundert Grad heiß{sz:heiss,heis~heißer}. Bald duftet{k} die ganze{z:gantze} Straße{sz:Strasse}. Die ersten Kunden warten{k} schon vor der Tür{l:Tühr}.
Klassenfahrt an die Nordsee | Im Mai fuhren{h:furen~fahren} wir mit dem Bus an die Nordsee{aa:Nordseh}. Die Jugendherberge lag{bdg:lak~lagen} direkt{k} hinter dem Deich. Am ersten Abend{bdg:Abent~Abende} machten{k} wir eine Wanderung durch das Watt. Der Boden war weich und schmatzte{tz:schmazte~schmatzen} bei jedem Schritt{dk:Schrit~Schritte}. Unsere Füße{sz:Füsse~Fuß} waren schwarz{z:schwartz}. Der Führer{h:Fürer~führen} zeigte{k} uns Krebse, Würmer und Muscheln. Er wusste{ss:wußte,wuste~wissen} genau, wann das Wasser{ss:Waßer,Waser} zurückkommt{ck:zurükkommt}. Nachts hörten{l:höhrten} wir das Rauschen{nv} der Wellen{dk:Welen}.
`;
})();
