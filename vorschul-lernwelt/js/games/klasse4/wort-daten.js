/* ==========================================================================
   Station „Wortarten und Fälle“ (Klasse 4, LehrplanPLUS Bayern Deutsch 3/4): Daten. Alles von Hand geschrieben.
   LT.k4.wort.daten = { nomen, rahmen, geben, besitz, … }. Erzeuger und Erklärungen: wort-tasks.js. Prüfung: node tests/lint-wort4.js
   (eigene Beugung, eigene Verbliste, eigene Wortartenliste in tests/lib/wort4-regeln.js).

   Nomenlisten in den Satzrahmen: Wort = nur Einzahl, Wort+ = nur Mehrzahl, Wort* = beides. § = Platz der Wortgruppe, … = Platz des Frageworts.
   Regeln für neue Einträge:
     Fälle      Nie zwei Wortgruppen, die beide handeln könnten: Im Satz steht als zweite Gruppe etwas Männliches (der/den) oder ich, wir, er, du.
                Der 2. Fall steht direkt hinter seinem Nomen und vor dem gebeugten Verb. Kein wegen/trotz/während, kein in/auf/unter + Zielgruppe,
                kein zum/zur/beim/vom vor der Zielgruppe.
     Wortarten  Nur Personalpronomen (kein mein, dieser, sich, man). _- wird nie bewertet: im/am/zum, Adjektiv beim Verb (läuft schnell),
                abgetrennte Vorsilben, kein/viele/alle, zu + Grundform, als/wie im Vergleich.
     GROSS      In Sätzen und Karten in Großbuchstaben kein ß und kein Verb, dessen Grundform auch Nomenform ist (REISEN, SCHWÄCHEN).
     Steigern   Keine Wörter mit zwei Formen (gesund, nass, schmal …). Vergleiche sind wahr. Beim Schreiben kein ß.
     Wortbau    Falsche Bausteine ergeben kein Wort, das ebenfalls passt. Fremde in Wortfamilien sind nicht verwandt (Würfel gehört zu werfen).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const W = (LT.k4.wort = LT.k4.wort || {});
  const D = (W.daten = {});
  const lines = (s) => s.split('\n').map((x) => x.trim()).filter(Boolean);
  const words = (s) => (s ? s.split(',').map((x) => x.trim()).filter(Boolean) : []);
  const tabelle = (s) => lines(s).map((z) => z.split('|').map((x) => x.trim()));

  /* ======================= Nomen =======================
     Wort | Geschlecht (m* = -n/-en in allen Fällen außer dem ersten) | 2. Fall | Mehrzahl | 3. Fall Mehrzahl | passende Adjektive */
  D.nomen = {};
  tabelle(`
    Arzt | m | Arztes | Ärzte | Ärzten | jung, freundlich, erfahren
    Bäcker | m | Bäckers | Bäcker | Bäckern | fleißig, freundlich, müde
    Bauer | m* | Bauern | Bauern | Bauern | alt, fleißig, reich
    Briefträger | m | Briefträgers | Briefträger | Briefträgern | neu, freundlich, müde
    Busfahrer | m | Busfahrers | Busfahrer | Busfahrern | nett, geduldig, müde
    Enkel | m | Enkels | Enkel | Enkeln | klein, frech, neugierig
    Förster | m | Försters | Förster | Förstern | alt, erfahren, freundlich
    Freund | m | Freundes | Freunde | Freunden | neu, treu, alt
    Gast | m | Gastes | Gäste | Gästen | hungrig, fremd, nett
    Junge | m* | Jungen | Jungen | Jungen | klein, mutig, neugierig
    Koch | m | Kochs | Köche | Köchen | berühmt, dick, freundlich
    König | m | Königs | Könige | Königen | alt, reich, gerecht
    Lehrer | m | Lehrers | Lehrer | Lehrern | neu, streng, nett
    Nachbar | m* | Nachbarn | Nachbarn | Nachbarn | neu, freundlich, alt
    Onkel | m | Onkels | Onkel | Onkeln | lustig, jung, reich
    Pilot | m* | Piloten | Piloten | Piloten | erfahren, jung, müde
    Schüler | m | Schülers | Schüler | Schülern | neu, fleißig, klug
    Torwart | m | Torwarts | Torwarte | Torwarten | neu, mutig, jung
    Trainer | m | Trainers | Trainer | Trainern | neu, streng, geduldig
    Zauberer | m | Zauberers | Zauberer | Zauberern | alt, berühmt, geschickt
    Ärztin | f | Ärztin | Ärztinnen | Ärztinnen | jung, freundlich, erfahren
    Enkelin | f | Enkelin | Enkelinnen | Enkelinnen | klein, frech, neugierig
    Freundin | f | Freundin | Freundinnen | Freundinnen | neu, treu, alt
    Großmutter | f | Großmutter | Großmütter | Großmüttern | alt, lieb, lustig
    Köchin | f | Köchin | Köchinnen | Köchinnen | berühmt, jung, freundlich
    Königin | f | Königin | Königinnen | Königinnen | alt, reich, klug
    Lehrerin | f | Lehrerin | Lehrerinnen | Lehrerinnen | neu, streng, nett
    Nachbarin | f | Nachbarin | Nachbarinnen | Nachbarinnen | neu, freundlich, alt
    Sängerin | f | Sängerin | Sängerinnen | Sängerinnen | berühmt, jung, aufgeregt
    Schülerin | f | Schülerin | Schülerinnen | Schülerinnen | neu, fleißig, klug
    Tante | f | Tante | Tanten | Tanten | lustig, jung, reich
    Tochter | f | Tochter | Töchter | Töchtern | klein, müde, mutig
    Trainerin | f | Trainerin | Trainerinnen | Trainerinnen | neu, streng, geduldig
    Kind | n | Kindes | Kinder | Kindern | klein, müde, mutig
    Mädchen | n | Mädchens | Mädchen | Mädchen | klein, müde, mutig
    Dachs | m | Dachses | Dachse | Dachsen | alt, scheu, dick
    Esel | m | Esels | Esel | Eseln | grau, alt, störrisch
    Fisch | m | Fisches | Fische | Fischen | bunt, klein, frisch
    Frosch | m | Frosches | Frösche | Fröschen | grün, klein, dick
    Fuchs | m | Fuchses | Füchse | Füchsen | schlau, jung, rot
    Hamster | m | Hamsters | Hamster | Hamstern | klein, dick, braun
    Hund | m | Hundes | Hunde | Hunden | klein, treu, schwarz
    Igel | m | Igels | Igel | Igeln | klein, scheu, müde
    Papagei | m | Papageis | Papageien | Papageien | bunt, frech, alt
    Vogel | m | Vogels | Vögel | Vögeln | bunt, klein, scheu
    Ente | f | Ente | Enten | Enten | weiß, jung, frech
    Eule | f | Eule | Eulen | Eulen | klein, weiß, scheu
    Katze | f | Katze | Katzen | Katzen | schwarz, jung, scheu
    Kuh | f | Kuh | Kühe | Kühen | braun, alt, dick
    Maus | f | Maus | Mäuse | Mäusen | klein, grau, flink
    Schildkröte | f | Schildkröte | Schildkröten | Schildkröten | alt, langsam, klein
    Schnecke | f | Schnecke | Schnecken | Schnecken | langsam, klein, braun
    Ziege | f | Ziege | Ziegen | Ziegen | frech, weiß, jung
    Eichhörnchen | n | Eichhörnchens | Eichhörnchen | Eichhörnchen | rot, flink, jung
    Kaninchen | n | Kaninchens | Kaninchen | Kaninchen | weiß, klein, scheu
    Pferd | n | Pferdes | Pferde | Pferden | braun, jung, wild
    Reh | n | Rehs | Rehe | Rehen | scheu, jung, braun
    Schaf | n | Schafes | Schafe | Schafen | weiß, dick, alt
    Apfel | m | Apfels | Äpfel | Äpfeln | rot, süß, reif
    Ball | m | Balles | Bälle | Bällen | neu, bunt, rot
    Baum | m | Baumes | Bäume | Bäumen | alt, dick, krumm
    Brief | m | Briefes | Briefe | Briefen | lang, geheim, alt
    Brunnen | m | Brunnens | Brunnen | Brunnen | alt, tief, rund
    Bus | m | Busses | Busse | Bussen | gelb, neu, voll
    Drachen | m | Drachens | Drachen | Drachen | bunt, neu, leicht
    Film | m | Films | Filme | Filmen | neu, lang, spannend
    Hammer | m | Hammers | Hämmer | Hämmern | schwer, alt, klein
    Helm | m | Helms | Helme | Helmen | neu, rot, leicht
    Hof | m | Hofes | Höfe | Höfen | groß, alt, klein
    Hut | m | Hutes | Hüte | Hüten | schwarz, alt, spitz
    Käfig | m | Käfigs | Käfige | Käfigen | groß, neu, klein
    Kompass | m | Kompasses | Kompasse | Kompassen | alt, klein, neu
    Korb | m | Korbes | Körbe | Körben | schwer, voll, rund
    Koffer | m | Koffers | Koffer | Koffern | schwer, braun, alt
    Kuchen | m | Kuchens | Kuchen | Kuchen | süß, frisch, rund
    Roller | m | Rollers | Roller | Rollern | neu, rot, schnell
    Rucksack | m | Rucksacks | Rucksäcke | Rucksäcken | schwer, blau, neu
    Schlitten | m | Schlittens | Schlitten | Schlitten | alt, schnell, lang
    Schlüssel | m | Schlüssels | Schlüssel | Schlüsseln | klein, alt, rostig
    Schrank | m | Schrankes | Schränke | Schränken | alt, schwer, neu
    Stall | m | Stalles | Ställe | Ställen | alt, neu, groß
    Stift | m | Stiftes | Stifte | Stiften | blau, neu, spitz
    Teppich | m | Teppichs | Teppiche | Teppichen | bunt, alt, weich
    Topf | m | Topfes | Töpfe | Töpfen | groß, schwer, neu
    Trick | m | Tricks | Tricks | Tricks | neu, alt, schwierig
    Turm | m | Turmes | Türme | Türmen | alt, schief, breit
    Wald | m | Waldes | Wälder | Wäldern | groß, dicht, alt
    Tunnel | m | Tunnels | Tunnel | Tunneln | lang, neu, eng
    Zaun | m | Zaunes | Zäune | Zäunen | alt, neu, schief
    Zug | m | Zuges | Züge | Zügen | lang, neu, schnell
    Blume | f | Blume | Blumen | Blumen | gelb, frisch, klein
    Brille | f | Brille | Brillen | Brillen | neu, rund, alt
    Brücke | f | Brücke | Brücken | Brücken | alt, lang, schmal
    Fähre | f | Fähre | Fähren | Fähren | alt, neu, langsam
    Geschichte | f | Geschichte | Geschichten | Geschichten | lang, lustig, alt
    Gitarre | f | Gitarre | Gitarren | Gitarren | neu, alt, braun
    Jacke | f | Jacke | Jacken | Jacken | warm, blau, neu
    Karotte | f | Karotte | Karotten | Karotten | lang, frisch, dick
    Kiste | f | Kiste | Kisten | Kisten | schwer, alt, bunt
    Lampe | f | Lampe | Lampen | Lampen | hell, neu, alt
    Landkarte | f | Landkarte | Landkarten | Landkarten | alt, neu, bunt
    Postkarte | f | Postkarte | Postkarten | Postkarten | bunt, alt, lustig
    Regel | f | Regel | Regeln | Regeln | neu, wichtig, einfach
    Spur | f | Spur | Spuren | Spuren | frisch, lang, alt
    Stadt | f | Stadt | Städte | Städten | alt, groß, fremd
    Straßenbahn | f | Straßenbahn | Straßenbahnen | Straßenbahnen | voll, neu, alt
    Suppe | f | Suppe | Suppen | Suppen | heiß, dünn, frisch
    Tasche | f | Tasche | Taschen | Taschen | schwer, neu, blau
    Taschenlampe | f | Taschenlampe | Taschenlampen | Taschenlampen | hell, klein, neu
    Uhr | f | Uhr | Uhren | Uhren | alt, rund, neu
    Wiese | f | Wiese | Wiesen | Wiesen | grün, nass, bunt
    Zeitung | f | Zeitung | Zeitungen | Zeitungen | neu, alt, dick
    Auto | n | Autos | Autos | Autos | neu, rot, schnell
    Bild | n | Bildes | Bilder | Bildern | bunt, alt, klein
    Boot | n | Bootes | Boote | Booten | alt, klein, weiß
    Brot | n | Brotes | Brote | Broten | frisch, warm, rund
    Buch | n | Buches | Bücher | Büchern | dick, neu, alt
    Dorf | n | Dorfes | Dörfer | Dörfern | klein, alt, still
    Fahrrad | n | Fahrrads | Fahrräder | Fahrrädern | neu, rot, schnell
    Fenster | n | Fensters | Fenster | Fenstern | groß, alt, rund
    Fernglas | n | Fernglases | Ferngläser | Ferngläsern | klein, neu, schwer
    Foto | n | Fotos | Fotos | Fotos | alt, lustig, neu
    Haus | n | Hauses | Häuser | Häusern | alt, groß, neu
    Heft | n | Heftes | Hefte | Heften | blau, neu, dünn
    Messer | n | Messers | Messer | Messern | scharf, neu, klein
    Nest | n | Nestes | Nester | Nestern | klein, leer, rund
    Paket | n | Pakets | Pakete | Paketen | schwer, klein, bunt
    Spiel | n | Spiels | Spiele | Spielen | neu, spannend, schwierig
    Tor | n | Tores | Tore | Toren | alt, breit, neu
    Zelt | n | Zeltes | Zelte | Zelten | neu, klein, bunt
  `).forEach(([w, g, gen, pl, dpl, adj]) => { D.nomen[w] = { id: w, w, g: g[0], schwach: g === 'm*', gen, pl, dpl, adj: words(adj) }; });
  /** Nomenliste eines Rahmens: → [{ n: Nomen, pl: Mehrzahl? }] */
  const liste = (s) => [].concat(...words(s).map((x) => {
    const m = /^(.+?)([+*]?)$/.exec(x), n = D.nomen[m[1]];
    if (!n) throw new Error('wort-daten: Nomen fehlt: ' + x);
    return m[2] === '*' ? [{ id: n.w, n, pl: false }, { id: n.w + '+', n, pl: true }] : [{ id: x, n, pl: m[2] === '+' }];
  }));

  /* ======================= Satzrahmen für die Fälle =======================
     1. Fall: Zeit oder Ort | Verb Einzahl/Mehrzahl | Rest (- = keiner) | Nomen
     2. bis 4. Fall: Satz mit § | Frage ohne Fragewort | Nomen */
  D.rahmen = [];
  tabelle(`
    Am Nachmittag | repariert/reparieren | den Zaun | Nachbar, Onkel, Nachbarin, Förster, Kind+
    Im Hof | wartet/warten | - | Schüler*, Kind*, Lehrerin*, Hund, Freundin*, Gast*
    Am Abend | liest/lesen | einen Brief | Großmutter, Arzt, Ärztin, König, Königin
    Am Mittag | probiert/probieren | den Nachtisch | Koch, Köchin*, Kind*, Tante
    Am Morgen | verlässt/verlassen | den Stall | Esel*, Pferd*, Ziege*, Schaf*, Kuh*
    Nach dem Regen | kriecht/kriechen | aus dem Laub | Igel*, Schnecke*, Frosch*
    Vor dem Spiel | betritt/betreten | den Platz | Torwart, Trainer, Trainerin, Kind+
    Am Fenster | singt/singen | - | Vogel*, Sängerin, Kind*
    Auf dem Tisch | liegt/liegen | - | Schlüssel*, Brief*, Brille*, Heft*, Stift*, Zeitung*, Buch*, Apfel*
    Hinter dem Haus | steht/stehen | - | Roller*, Fahrrad*, Auto*, Baum*, Zelt*, Kiste*
    In der Pause | sucht/suchen | den Ball | Schüler*, Schülerin*, Kind*, Junge*
    Am Ufer | findet/finden | einen Krebs | Junge*, Hund, Freundin, Kind*
    Im Garten | pflückt/pflücken | einen Apfel | Onkel, Nachbarin, Enkel*, Enkelin*, Großmutter
    Nach der Reise | öffnet/öffnen | den Koffer | Pilot, Tante, Freund, Königin, Onkel
    Am Bahnhof | hält/halten | - | Bus*, Zug*, Auto*, Straßenbahn*
    Vor der Tür | schläft/schlafen | - | Hund*, Katze*, Kaninchen*
    Auf der Bühne | trägt/tragen | einen Hut | Zauberer, Sängerin*, Junge
    Im Herbst | versteckt/verstecken | einen Vorrat | Hamster*, Eichhörnchen*, Maus*
    Am Sonntag | besucht/besuchen | den Zoo | Enkel*, Tante, Kind*, Freund*, Freundin*
    In der Nacht | erschreckt/erschrecken | den Förster | Eule*, Fuchs*, Reh*
  `).forEach(([zeit, v, rest, n]) => {
    const [sg, pl] = v.split('/'), r = rest === '-' ? '' : ' ' + rest, ort = zeit[0].toLocaleLowerCase('de') + zeit.slice(1);
    // vorn: Wortgruppe am Satzanfang; hinten: Zeit oder Ort zuerst, dann ist „der/die“ kleingeschrieben und verrät nichts
    D.rahmen.push({ id: zeit + sg, fall: 1, sg, pl, vorn: `§ {v}${r || ' ' + ort}.`, hinten: `${zeit} {v} §${r}.`, frage: `… ${sg}${r || ' ' + ort}?`, wer: liste(n) });
  });
  const fall = (k, s) => tabelle(s).forEach(([text, frage, n]) => D.rahmen.push({ id: text, fall: k, text, frage: `… ${frage}?`, wer: liste(n) }));
  fall(2, `
    Das Fell § ist nass. | Fell ist nass | Hund*, Katze*, Fuchs*, Esel, Hamster, Pferd*
    Der Koffer § ist schwer. | Koffer ist schwer | Tante, Onkel, Pilot, Lehrer, Großmutter, Zauberer, Gast, Sängerin
    Der Napf § ist leer. | Napf ist leer | Hund*, Katze*, Hamster, Kaninchen*, Igel
    Die Farbe § gefällt mir. | Farbe gefällt mir | Auto*, Haus*, Zelt, Rucksack, Jacke, Teppich, Roller, Helm*, Lampe*, Boot
    Die Eltern § warten am Tor. | Eltern warten am Tor | Kind*, Junge, Schülerin*, Schüler*, Torwart, Freund
    Das Dach § ist undicht. | Dach ist undicht | Haus*, Zelt, Turm, Stall
    Der Griff § ist locker. | Griff ist locker | Koffer, Tasche, Messer, Hammer, Fenster, Schrank
    Die Stimme § klingt müde. | Stimme klingt müde | Sängerin, Lehrer, Trainer, König, Papagei, Nachbarin, Kind, Großmutter
    Das Nest § ist gut versteckt. | Nest ist gut versteckt | Vogel*, Eule*, Ente, Maus*, Hamster, Eichhörnchen
    Der Preis § ist gesunken. | Preis ist gesunken | Buch*, Zelt, Fernglas, Helm, Uhr*, Lampe*, Brille*, Fahrrad*, Jacke*, Kompass
    Das Ende § war spannend. | Ende war spannend | Film, Buch, Geschichte, Spiel
    Der Garten § ist riesig. | Garten ist riesig | Nachbar*, Nachbarin, König, Onkel, Tante, Ärztin
    Die Spuren § enden am Bach. | Spuren enden am Bach | Fuchs*, Dachs, Reh*, Katze, Förster
    Die Räder § quietschen. | Räder quietschen | Zug, Roller, Fahrrad*, Auto, Straßenbahn, Koffer
    Die Augen § leuchten. | Augen leuchten | Katze*, Eule*, Kind*, Fuchs, Frosch
    Der Hut § liegt im Gras. | Hut liegt im Gras | Zauberer, Förster, Lehrerin, Königin, Nachbar, Sängerin, Bauer
    Das Schloss § klemmt. | Schloss klemmt | Koffer, Kiste, Fahrrad, Schrank, Käfig
    Der Rand § ist rutschig. | Rand ist rutschig | Brunnen, Boot, Brücke
    Die Reifen § sind platt. | Reifen sind platt | Fahrrad*, Auto*, Bus, Roller
  `);
  fall(3, `
    Das Heft gehört §. | gehört das Heft | Schüler*, Junge, Schülerin*, Lehrerin, Kind, Nachbar
    Der Arzt hilft §. | hilft der Arzt | Nachbar*, Junge*, Kind*, Mädchen, Großmutter, Königin, Bäcker, Busfahrer, Sängerin
    Ich danke § für die Hilfe. | danke ich für die Hilfe | Arzt, Ärztin, Förster, Freund*, Nachbarin, Trainer, Busfahrer, Lehrerin
    Der Hund folgt § durch den Park. | folgt der Hund durch den Park | Junge, Kind*, Katze*, Briefträger, Nachbarin, Igel
    Der Hut passt §. | passt der Hut | Zauberer, Lehrerin, Königin, Kind, Onkel, Mädchen
    Wir gratulieren § herzlich. | gratulieren wir herzlich | Torwart, Trainerin, Sängerin, Freund*, Schülerin*, Kind+
    Das kalte Wasser gefällt §. | gefällt das kalte Wasser | Ente*, Frosch*, Kind+, Hund*
    Der Förster antwortet § sofort. | antwortet der Förster sofort | Kind*, Lehrer, Lehrerin, König, Freundin
    Wir hören § gespannt zu. | hören wir gespannt zu | Großmutter, Pilot, Lehrerin, Zauberer, Sängerin, Förster
    Der Kuchen schmeckt §. | schmeckt der Kuchen | Gast*, Enkel*, Enkelin*, Nachbarin, Onkel, Kind*, Tante
    Ich vertraue §. | vertraue ich | Arzt, Ärztin, Freund*, Freundin*, Pilot, Trainer
    Der Fuchs entkommt §. | entkommt der Fuchs | Hund*, Förster, Bauer
    Er begegnet § im Treppenhaus. | begegnet er im Treppenhaus | Nachbar*, Nachbarin*, Briefträger, Hund, Katze
    Der Roller gehört §. | gehört der Roller | Enkel, Enkelin, Briefträger, Tochter, Schüler, Freundin
    Der neue Stall gefällt §. | gefällt der neue Stall | Esel*, Pferd*, Kuh*, Ziege*, Kaninchen+
    Der Gast winkt § zu. | winkt der Gast zu | Koch, Köchin, Kind*, König, Hund
    Ich glaube §. | glaube ich | Förster, Freundin, Junge, Kind*, Ärztin
    Das Halsband gehört §. | gehört das Halsband | Hund, Katze
    Wir geben § Wasser. | geben wir Wasser | Hund*, Pferd*, Esel*, Schaf*, Kuh*, Hamster*
    Das Fahrrad gehört §. | gehört das Fahrrad | Briefträger, Lehrerin, Tante, Koch, Trainer
  `);
  fall(4, `
    Der Torwart fängt §. | fängt der Torwart | Ball, Hut
    Ich suche § schon lange. | suche ich schon lange | Schlüssel, Kompass, Brille, Fernglas, Helm, Heft*, Stift*, Landkarte
    Ich sehe § am Fenster. | sehe ich am Fenster | Vogel*, Katze*, Nachbar, Eichhörnchen, Nachbarin
    Der Vater weckt §. | weckt der Vater | Tochter, Junge*, Kind*, Hund, Enkel*, Mädchen
    Am Morgen füttert der Bauer §. | füttert der Bauer am Morgen | Esel*, Pferd*, Ziege*, Schaf*, Kuh*, Hund
    Der Onkel repariert §. | repariert der Onkel | Uhr*, Roller, Fahrrad*, Lampe*, Auto, Boot, Zaun
    Der Hund bewacht §. | bewacht der Hund | Hof, Haus, Schaf+, Korb, Kiste
    Wir treffen § am Bahnhof. | treffen wir am Bahnhof | Freund*, Freundin*, Onkel, Tante, Lehrerin, Trainer
    Der Tierarzt untersucht §. | untersucht der Tierarzt | Hund*, Katze*, Pferd*, Papagei, Schildkröte, Hamster*
    Ich lese § zweimal. | lese ich zweimal | Brief*, Buch, Zeitung, Geschichte*, Postkarte
    Der Trainer lobt §. | lobt der Trainer | Torwart, Schüler*, Junge*, Kind*, Schülerin*
    Im Wald hören wir §. | hören wir im Wald | Fuchs, Eule*, Vogel+, Förster, Hund
    Der Zauberer verwandelt §. | verwandelt der Zauberer | Frosch*, Maus*, Hut, Kaninchen*, Ball
    Er trägt § nach Hause. | trägt er nach Hause | Korb, Kiste*, Rucksack, Paket*, Koffer*, Tasche*
    Am Sonntag besuche ich §. | besuche ich am Sonntag | Großmutter, Freund, Freundin*, Onkel, Tante, Nachbar, Nachbarin
    Der Förster fotografiert §. | fotografiert der Förster | Dachs, Fuchs, Eule*, Reh*, Baum*, Igel*
    Wir verkaufen § auf dem Flohmarkt. | verkaufen wir auf dem Flohmarkt | Roller, Lampe*, Buch+, Fahrrad*, Jacke*, Teppich
    Du findest § im Keller. | findest du im Keller | Koffer, Kiste*, Zelt, Hammer, Schlitten, Taschenlampe
    Der Sturm beschädigt §. | beschädigt der Sturm | Baum*, Zelt*, Haus*, Boot*, Brücke, Turm
    Der Koch wäscht §. | wäscht der Koch | Apfel+, Topf*, Messer*, Karotte+
  `);
  /** Sätze nur für Stufe 1 und 2: Dort ist die Wortgruppe männlich, ein Name daneben stört nicht */
  D.leicht = tabelle(`
    4 | Morgens füttert Lena §. | … füttert Lena morgens? | Esel, Hund, Hamster
    4 | Heute streichelt Mia §. | … streichelt Mia heute? | Esel, Hund, Hamster
    4 | Jonas trägt §. | … trägt Jonas? | Korb, Koffer, Rucksack
    4 | Emma öffnet §. | … öffnet Emma? | Brief, Koffer, Schrank
    3 | Tom hilft §. | … hilft Tom? | Bäcker, Onkel, Trainer
    3 | Lena antwortet §. | … antwortet Lena? | Lehrer, Förster, Arzt
  `).map(([k, text, frage, n]) => ({ id: text, fall: Number(k), text, frage, wer: liste(n), leicht: true }));

  /** Wer | Verb | Wem | Wen oder was: „Der Onkel schenkt dem Enkel den Kompass.“ Eine der Gruppen im 1. und 4. Fall ist immer männlich. */
  D.geben = tabelle(`
    Onkel, Nachbar, Großmutter, Tante | schenkt | Junge, Enkel*, Enkelin*, Kind* | Drachen, Kompass, Ball, Buch, Uhr, Gitarre
    Lehrer, Förster, Lehrerin | zeigt | Kind*, Schüler*, Schülerin*, Junge | Igel, Fuchs, Nest, Spur*, Landkarte, Film
    Briefträger, Nachbar, Nachbarin | bringt | Großmutter, Arzt, Ärztin, Lehrer, Kind | Brief*, Paket*, Zeitung, Schlüssel
    Freund, Freundin, Lehrer | leiht | Nachbar, Schülerin, Junge, Onkel | Roller, Fahrrad, Taschenlampe, Helm, Buch, Hammer
    Bauer, Förster, Nachbarin | gibt | Pferd*, Esel*, Ziege*, Hamster | Apfel, Karotte*
    Trainer, Lehrerin, Pilot | erklärt | Torwart, Schüler*, Kind*, Enkelin | Trick, Regel*, Spiel, Kompass
    Onkel, Tante, Großmutter | kauft | Enkel, Tochter, Kind*, Enkelin | Helm, Jacke, Rucksack, Fernglas
    Bäcker, Köchin | verkauft | Gast*, Königin, Nachbar, Lehrerin | Kuchen, Brot*, Suppe
    Pilot, Sängerin, Onkel | schickt | Freund, Freundin*, Nachbarin, Kind+ | Brief, Paket, Postkarte*, Foto+
    Koch, Nachbarin | gibt | Katze* | Fisch
    Tante, Onkel | gibt | Ente*, Papagei | Apfel
  `).map(([s, v, d, a]) => ({ id: s + v, v, wer: liste(s), wem: liste(d), was: liste(a) }));
  /** Besitzstück | Besitzer (2. Fall) | Verb | Wen oder was */
  D.besitz = tabelle(`
    Hund | Förster, Nachbar, Tante, Bäcker, Nachbarin | findet | Dachs, Ball, Schlüssel, Korb
    Papagei | Pilot, Lehrerin, Zauberer, König | erschreckt | Gast*, Briefträger, Katze, Hund
    Freund | Torwart, Sängerin, Koch, Schülerin | repariert | Roller, Fahrrad, Uhr, Schrank
    Esel | Bauer, Nachbarin, Kind+ | trägt | Korb, Rucksack, Kiste, Koffer
    Enkel | Großmutter, König, Nachbarin, Gast | sucht | Schlüssel, Brille, Ball, Kompass
    Trainer | Freundin, Kind+, Torwart, Schülerin | lobt | Junge, Schüler+, Tochter
  `).map(([s, b, v, a]) => ({ id: s + v, v, wer: liste(s), wessen: liste(b), was: liste(a) }));
  /** Alle vier Fälle in einem Satz: Besitzstück | Besitzer | Verb | Wem | Wen oder was */
  D.alleVier = tabelle(`
    Hund | Förster, Nachbar, Lehrer | bringt | Junge, Kind, Enkel, Freundin | Ball, Hut, Korb
    Freund | Pilot, Torwart, Koch | zeigt | Kind+, Tante, Gast | Trick, Schlüssel, Brief
    Enkel | Bauer, König, Bäcker | schenkt | Lehrerin, Mädchen, Nachbar | Apfel, Kuchen, Kompass
    Trainer | Junge, Schüler, Kind | leiht | Torwart, Sängerin, Schüler+ | Helm, Roller, Rucksack
  `).map(([s, b, v, d, a]) => ({ id: s + v, v, wer: liste(s), wessen: liste(b), wem: liste(d), was: liste(a) }));

  /** Kleine Wörter davor (Stufe 7): Satz | Fall | Wort | Nomen */
  D.praep = tabelle(`
    Wir fahren mit § nach Nürnberg. | 3 | mit | Zug*, Bus*, Auto, Fahrrad+
    Mit § kommt man schnell über den Fluss. | 3 | mit | Fähre, Boot
    Ich schreibe den Text mit §. | 3 | mit | Stift
    Er spielt mit § im Garten. | 3 | mit | Hund*, Katze, Kind+, Freundin, Ball*
    Sie wohnt bei § in Passau. | 3 | bei | Großmutter, Onkel, Tante, Freundin
    Bei § riecht es nach frischem Brot. | 3 | bei | Bäcker, Nachbarin
    Von § bekomme ich eine Postkarte. | 3 | von | Freund*, Tante, Onkel, Freundin+, Lehrerin
    Am Abend gehen wir zu §. | 3 | zu | Nachbar+, Pferd+, Freund+, Schaf+, Esel+
    Wir backen einen Kuchen mit §. | 3 | mit | Apfel+, Kind+, Freund+
    Aus § hören wir laute Musik. | 3 | aus | Haus+, Zelt+, Boot+
    Wir suchen einen Platz für §. | 4 | für | Zelt*, Boot*, Fahrrad*, Pferd+, Schaf+
    Aus § springt ein Frosch. | 3 | aus | Korb, Kiste, Zelt, Koffer, Boot, Brunnen
    Nach § gehen wir ein Eis essen. | 3 | nach | Film, Spiel
    Seit § trägt er einen Verband. | 3 | seit | Spiel
    Ohne § kommen wir nicht hinein. | 4 | ohne | Schlüssel, Nachbar, Lehrerin
    Ohne § finden wir den Weg nicht. | 4 | ohne | Kompass, Landkarte, Taschenlampe, Förster
    Ich backe einen Kuchen für §. | 4 | für | Nachbar, Freundin*, Lehrer, Gast+, Tante, Kind*
    Für § brauchen wir eine Lampe. | 4 | für | Zelt, Stall, Käfig, Boot
    Der Ball fliegt gegen §. | 4 | gegen | Zaun, Lampe, Fenster, Baum, Haus, Auto
    Ich spiele Schach gegen §. | 4 | gegen | Onkel, Freundin, Großmutter, Nachbar, Lehrer
    Wir wandern durch §. | 4 | durch | Wald, Dorf*, Stadt, Wiese+, Tunnel
    Wir rennen um §. | 4 | um | Baum, Haus, Brunnen, Zelt*
  `).map(([text, k, wort, n]) => ({ id: text, text, fall: Number(k), wort, wer: liste(n) }));
  /** Zwei kleine Wörter in einem Satz: §1 und §2 mit Fall und Nomen, § = wer */
  D.praep2 = tabelle(`
    Mit §1 fährt § durch §2. | 3 | Bus, Auto, Fahrrad, Roller | Onkel, Nachbar, Förster | 4 | Wald, Stadt, Tunnel, Dorf
    Ohne §1 geht § nicht aus §2. | 4 | Jacke, Hut, Rucksack, Brille | Enkel, Lehrer, Nachbar | 3 | Haus, Zelt
    Nach §1 läuft § um §2. | 3 | Spiel, Film | Trainer, Hund, Junge | 4 | Haus, Brunnen, Zelt
    Mit §1 kämpft § gegen §2. | 3 | Hut, Tasche | Zauberer, König | 4 | Maus, Frosch, Ziege
    Bei §1 übt § für §2. | 3 | Trainerin, Tante, Lehrerin | Torwart, Junge, Enkel | 4 | Spiel, Film
  `).map(([text, k1, a, s, k2, b]) => ({ id: text, text, wer: liste(s), g1: { fall: Number(k1), wer: liste(a) }, g2: { fall: Number(k2), wer: liste(b) } }));

  /** Ein Nomen durch alle vier Fälle: Nomen | Adjektive | Satz 1. | 2. | 3. | 4. Fall */
  D.viererlei = tabelle(`
    Baum | alt, dick, krumm | § steht im Hof. | Die Blätter § sind gelb. | Wir geben § Wasser. | Der Sturm hat § umgeworfen.
    Eule | klein, scheu, weiß | § sitzt im Baum. | Das Nest § ist versteckt. | Der Tierarzt hilft §. | Am Abend hören wir §.
    Hund | klein, treu, schwarz | § schläft im Korb. | Der Napf § ist leer. | Ich werfe § einen Ball zu. | Nach der Schule bürste ich §.
    Katze | schwarz, jung, scheu | § jagt einen Schmetterling. | Die Augen § leuchten grün. | Wir folgen § bis zum Zaun. | Der Tierarzt impft §.
    Pferd | braun, jung, wild | § trabt über den Platz. | Die Mähne § ist lang. | Ich gebe § einen Apfel. | Der Bauer führt § in den Stall.
    Kaninchen | weiß, klein, scheu | § knabbert am Kohl. | Die Ohren § sind weich. | Wir bauen § einen Stall. | Der Zauberer versteckt § im Hut.
    König | alt, reich, gerecht | § sitzt auf dem Thron. | Die Krone § glänzt. | Der Ritter dient §. | Der Gast begrüßt §.
    Königin | klug, reich, alt | § wohnt im Schloss. | Der Mantel § ist rot. | Der Koch bringt § den Tee. | Der Maler malt §.
    Lehrer | neu, nett, streng | § kommt aus Kempten. | Die Stimme § klingt freundlich. | Wir hören § gern zu. | Am Montag treffen wir § im Museum.
    Trainerin | neu, streng, geduldig | § steht am Spielfeld. | Die Tasche § ist schwer. | Der Torwart dankt §. | Vor dem Spiel begrüßen wir §.
    Förster | alt, erfahren, freundlich | § kennt jeden Weg. | Der Hut § ist grün. | Wir begegnen § am Bach. | Im Wald sehen wir §.
    Nachbarin | neu, freundlich, alt | § züchtet Rosen. | Der Garten § ist bunt. | Ich trage § den Korb. | Am Samstag besuche ich §.
    Schiff | alt, klein, weiß | § liegt im Hafen. | Die Segel § sind zerrissen. | Der Sturm schadet §. | Der Kapitän verkauft §.
    Zelt | neu, klein, bunt | § steht auf der Wiese. | Die Stangen § sind verbogen. | Der Regen schadet § nicht. | Am Abend bauen wir § ab.
    Frosch | grün, klein, dick | § hockt am Teich. | Die Beine § sind lang. | Der Storch folgt §. | Der Junge fängt §.
    Ente | jung, weiß, frech | § watschelt über die Straße. | Der Schnabel § ist gelb. | Der Teich gehört §. | Am Ufer beobachten wir §.
    Kind | klein, müde, mutig | § sucht seinen Schuh. | Die Mütze § ist rot. | Der Arzt hilft §. | Der Vater trägt § nach Hause.
    Roboter | neu, klein, klug | § räumt den Keller auf. | Die Arme § sind aus Metall. | Ich gebe § einen Befehl. | Der Forscher repariert §.
    Maus | grau, klein, flink | § huscht durch die Küche. | Der Schwanz § ist lang. | Der Käse schmeckt §. | Der Kater jagt §.
    Dieb | schlau, jung, flink | § klettert über die Mauer. | Die Spuren § sind frisch. | Der Hund folgt §. | Der Polizist fängt §.
  `).map(([w, adj, ...s]) => ({ id: w, w, adj: words(adj), s }));
  // nur hier gebraucht
  D.nomen.Schiff = { id: 'Schiff', w: 'Schiff', g: 'n', gen: 'Schiffes', pl: 'Schiffe', dpl: 'Schiffen', adj: [] };
  D.nomen.Roboter = { id: 'Roboter', w: 'Roboter', g: 'm', gen: 'Roboters', pl: 'Roboter', dpl: 'Robotern', adj: [] };
  D.nomen.Dieb = { id: 'Dieb', w: 'Dieb', g: 'm', gen: 'Diebes', pl: 'Diebe', dpl: 'Dieben', adj: [] };

  /* ======================= Pronomen ======================= */
  D.pron = {
    /** Wer | Pronomen */
    gruppen: tabelle(`
      Tim und ich | wir
      Meine Schwester und ich | wir
      Opa und ich | wir
      Lena und ich | wir
      Mein Freund und ich | wir
      Du und Lea | ihr
      Du und dein Bruder | ihr
      Du und Emil | ihr
      Du und deine Freundin | ihr
      Paul und du | ihr
      Ben und Mia | sie
      Die Kinder | sie
      Meine Eltern | sie
      Die Zwillinge | sie
      Jana und ihr Bruder | sie
    `).map(([w, p]) => ({ id: w, w, p })),
    /** wir/sie-Form | ihr-Form | Rest */
    tun: tabelle(`
      bauen | baut | ein Floß
      sind | seid | heute dran
      spielen | spielt | am Fluss
      haben | habt | einen Plan
      suchen | sucht | den Eingang
      gehen | geht | ins Museum
      schreiben | schreibt | ein Theaterstück
      kommen | kommt | aus Passau
      backen | backt | einen Kuchen
      warten | wartet | an der Haltestelle
      üben | übt | einen Zaubertrick
      gewinnen | gewinnt | das Spiel
    `).map(([a, b, r]) => ({ id: a + r, a, b, r })),
    /** Bezug: Satz mit {Geschlecht:Wortgruppe} | Fortsetzungen, jede mit [Pronomen]; genau eine Gruppe hat das passende Geschlecht */
    bezug: tabelle(`
      {f:Die Katze} jagt {m:den Vogel} durch {n:das Gebüsch}. | m:Plötzlich fliegt [er] davon. | f:Danach legt [sie] sich müde ins Gras.
      {m:Der Trainer} lobt {f:die Spielerin} im Bus. | f:Danach bekommt [sie] einen Pokal.
      {m:Der Junge} stellt {f:die Vase} auf {n:das Regal}. | f:Leider fällt [sie] sofort herunter. | m:Danach geht [er] in die Küche.
      {f:Die Forscherin} findet {n:das Skelett} neben {m:dem Fluss}. | n:[Es] ist fast vollständig. | f:Vorsichtig gräbt [sie] weiter. | m:[Er] ist an dieser Stelle sehr breit.
      {m:Der Hund} trägt {f:die Zeitung} in {n:das Haus}. | m:Dafür bekommt [er] einen Keks. | f:Leider ist [sie] ganz nass. | n:[Es] steht am Ende der Straße.
      {f:Die Köchin} nimmt {n:das Messer} aus {m:dem Schrank}. | n:[Es] ist frisch geschliffen. | f:Dann schneidet [sie] die Zwiebeln. | m:[Er] steht neben dem Herd.
      {n:Das Kind} malt {m:den Drachen} auf {f:die Wand}. | m:[Er] spuckt grünes Feuer. | f:Nun muss [sie] neu gestrichen werden. | n:Danach wäscht [es] sich die Hände.
      {m:Der Kapitän} steuert {n:das Schiff} in {f:die Bucht}. | n:[Es] hat drei Masten. | m:Dann weckt [er] die Mannschaft. | f:[Sie] liegt geschützt hinter Felsen.
      {f:Die Maus} versteckt {m:den Käse} unter {n:dem Sofa}. | m:Nach einer Woche stinkt [er]. | f:In der Nacht holt [sie] ihren Vorrat wieder heraus.
      {m:Der Pilot} vergisst {n:das Fernglas} in {f:der Tasche}. | n:Am Abend vermisst er [es]. | m:Beim Aussteigen ist [er] in Eile.
      {f:Die Tante} schenkt {n:dem Kind} {m:einen Drachen}. | m:Im Wind steigt [er] hoch hinauf. | n:Vor Freude hüpft [es] durch den Garten. | f:Dafür hat [sie] lange gespart.
      {m:Der Förster} entdeckt {n:das Reh} auf {f:der Lichtung}. | n:Erschrocken springt [es] davon. | m:Leise holt [er] die Kamera heraus. | f:[Sie] liegt mitten im Wald.
      {f:Die Lehrerin} hängt {m:den Kalender} neben {n:das Fenster}. | m:[Er] zeigt Bilder von Pinguinen. | f:Dann beginnt [sie] mit dem Unterricht. | n:[Es] steht weit offen.
      {m:Der Zauberer} holt {n:das Kaninchen} aus {f:der Kiste}. | n:Munter knabbert [es] an einer Karotte. | f:Danach ist [sie] leer. | m:Am Ende verbeugt [er] sich.
      {n:Das Pferd} springt mit {f:der Reiterin} über {m:den Graben}. | f:Im Ziel jubelt [sie]. | m:[Er] ist zwei Meter breit. | n:Zur Belohnung bekommt [es] einen Apfel.
      {m:Der Wind} weht {f:die Mütze} in {n:das Wasser}. | f:Langsam geht [sie] unter. | n:[Es] ist eiskalt. | m:Seit gestern bläst [er] aus Norden.
      {f:Die Eule} sitzt auf {m:dem Ast} über {n:dem Haus}. | f:Lautlos breitet [sie] die Flügel aus. | m:Plötzlich bricht [er] ab.
    `).map(([s, ...f]) => ({ id: s, s, f: f.map((x) => ({ g: x[0], t: x.slice(2) })) })),
    /** mir/mich, dir/dich: Satz | Fall | Frage. Passt für „ich“ und „du“ */
    person: tabelle(`
      Der Hund folgt ___ bis nach Hause. | 3 | … folgt der Hund?
      Oma hat ___ einen Brief geschrieben. | 3 | … hat Oma einen Brief geschrieben?
      Der Nebel macht ___ Angst. | 3 | … macht der Nebel Angst?
      Die Lehrerin hat ___ gelobt. | 4 | … hat die Lehrerin gelobt?
      Mia hat ___ eingeladen. | 4 | … hat Mia eingeladen?
      Niemand hat ___ gesehen. | 4 | … hat niemand gesehen?
      Das rote Buch gehört ___. | 3 | … gehört das rote Buch?
      Der neue Pullover passt ___ gut. | 3 | … passt der neue Pullover gut?
      Paul will ___ morgen besuchen. | 4 | … will Paul morgen besuchen?
      Die Mücke hat ___ gestochen. | 4 | … hat die Mücke gestochen?
      Der Trainer vertraut ___. | 3 | … vertraut der Trainer?
      Die Suppe schmeckt ___ nicht. | 3 | … schmeckt die Suppe nicht?
      Tim fragt ___ nach dem Weg. | 4 | … fragt Tim nach dem Weg?
      Das laute Geräusch hat ___ geweckt. | 4 | … hat das laute Geräusch geweckt?
      Lena leiht ___ den Zirkel. | 3 | … leiht Lena den Zirkel?
      Der Arzt untersucht ___ gründlich. | 4 | … untersucht der Arzt gründlich?
      Ben antwortet ___ sofort. | 3 | … antwortet Ben sofort?
      Die Wespe ärgert ___ schon wieder. | 4 | … ärgert die Wespe schon wieder?
      Opa zeigt ___ seine Münzen. | 3 | … zeigt Opa seine Münzen?
      Papa holt ___ vom Bahnhof ab. | 4 | … holt Papa vom Bahnhof ab?
      Dieser Film gefällt ___ sehr. | 3 | … gefällt dieser Film sehr?
      Jana erzählt ___ einen Witz. | 3 | … erzählt Jana einen Witz?
      Die Sonne blendet ___. | 4 | … blendet die Sonne?
      Emil hat ___ gefoult. | 4 | … hat Emil gefoult?
    `).map(([s, k, f]) => ({ id: s, s, fall: Number(k), f })),
    /** mit festem Zusammenhang: Satz | Lösung | Frage */
    fest: tabelle(`
      Kannst du ___ helfen? Ich schaffe das nicht allein. | mir | … kannst du helfen?
      Du hast gewonnen! Ich gratuliere ___. | dir | … gratuliere ich?
      Ich habe Fieber. Der Arzt gibt ___ Tropfen. | mir | … gibt der Arzt Tropfen?
      Du warst nicht zu Hause. Ich habe ___ überall gesucht. | dich | … habe ich gesucht?
      Ich sitze hinter dem Vorhang. Findest du ___? | mich | … findest du?
      Du brauchst einen Stift? Ich leihe ___ meinen. | dir | … leihe ich meinen Stift?
      Ich bin müde. Bitte weckt ___ morgen nicht. | mich | … weckt ihr nicht?
      Du kennst den Weg. Wir folgen ___. | dir | … folgen wir?
    `).map(([s, a, f]) => ({ id: s, s, a, f })),
    /** zwei Lücken: Satz | Fälle | Frage 1 | Frage 2 */
    zwei: tabelle(`
      Der Hund hat [[0]] gesehen und folgt [[1]] nach Hause. | 43 | … sieht er? | … folgt er?
      Tante Eva besucht [[0]] und schenkt [[1]] ein Buch. | 43 | … besucht sie? | … schenkt sie ein Buch?
      Ben hilft [[0]] und lobt [[1]]. | 34 | … hilft er? | … lobt er?
      Die Lehrerin fragt [[0]], und ein Kind flüstert [[1]] die Antwort zu. | 43 | … fragt sie? | … flüstert das Kind etwas zu?
      Mia winkt [[0]] zu und ruft [[1]]. | 34 | … winkt sie zu? | … ruft sie?
      Opa hört [[0]] nicht und antwortet [[1]] nicht. | 43 | … hört er nicht? | … antwortet er nicht?
      Der Regen stört [[0]] nicht, aber die Kälte schadet [[1]]. | 43 | … stört der Regen nicht? | … schadet die Kälte?
      Paul glaubt [[0]] und verteidigt [[1]]. | 34 | … glaubt er? | … verteidigt er?
      Die Ärztin untersucht [[0]] und gibt [[1]] ein Pflaster. | 43 | … untersucht sie? | … gibt sie ein Pflaster?
      Emil vertraut [[0]] und lädt [[1]] zu einer Radtour ein. | 34 | … vertraut er? | … lädt er ein?
    `).map(([s, k, a, b]) => ({ id: s, s, k: [Number(k[0]), Number(k[1])], f: [a, b] })),
    /** Kleine Texte: {A} ist ein Kind mit Namen, {B} eine andere Person oder ein Tier: männlich ; weiblich ; Mehrzahl. [[A1]] = Pronomen für A im 1. Fall */
    namen: { m: ['Ben', 'Emil', 'Jonas'], f: ['Mia', 'Lea', 'Jana'] },
    texte: tabelle(`
      {A} trifft {B} am Bahnhof. [[A1]] umarmt [[B4]] und trägt [[B3]] den Koffer. | den Onkel ; die Tante ; die Großeltern
      {A} besucht {B} im Krankenhaus. Dort tröstet [[A1]] [[B4]] und schenkt [[B3]] einen Strauß Tulpen. | den Opa ; die Oma ; die Zwillinge
      {A} findet {B} hinter dem Schuppen. [[A1]] beobachtet [[B4]] leise und stellt [[B3]] eine Schale Wasser hin. | den Igel ; die Katze ; die Kätzchen
      {A} zeltet mit {B} am See. Am Abend erzählt [[A1]] [[B3]] eine Gruselgeschichte und erschreckt [[B4]] damit. | dem Cousin ; der Cousine ; den Eltern
      {A} begegnet {B} im Wald. Sofort erkennt [[A1]] [[B4]] und winkt [[B3]] zu. | dem Förster ; der Försterin ; den Nachbarn
      {A} spielt gegen {B} Schach. Leider kann [[A1]] [[B4]] nicht schlagen und gratuliert [[B3]] zum Sieg. | den Großvater ; die Großmutter ; die Zwillinge
      {A} schreibt {B} eine Karte. Darin dankt [[A1]] [[B3]] für das Paket und lädt [[B4]] in den Zirkus ein. | dem Paten ; der Patin ; den Großeltern
      {A} hilft {B} im Garten. Danach wäscht [[A1]] [[B3]] noch das Auto und überrascht [[B4]] mit einem Kuchen. | dem Nachbarn ; der Nachbarin ; den Eltern
      {A} führt {B} auf die Weide. Zuerst bürstet [[A1]] [[B4]] gründlich und bringt [[B3]] danach einen Eimer Karotten. | den Esel ; die Ziege ; die Ponys
      {A} wartet auf {B}. Endlich sieht [[A1]] [[B4]] kommen und läuft [[B3]] entgegen. | den Vater ; die Mutter ; die Freunde
    `).map(([s, b]) => { const [m, f, p] = b.split(';').map((x) => x.trim()); return { id: s, s, b: { m, f, p } }; }),
    /** Texte mit fester Lösung: Text | richtig/falsch/falsch je Lücke */
    lueckentexte: tabelle(`
      Ben trifft seine Tante am Bahnhof. Er umarmt [[0]] und trägt [[1]] den Koffer. Dafür schenkt sie [[2]] ein Eis. | sie/ihr/ihn | ihr/sie/ihm | ihm/ihn/ihr
      Meine Brüder haben ein Zelt. [[0]] bauen [[1]] im Garten auf. Ich helfe [[2]] dabei. | Sie/Er/Es | es/ihn/sie | ihnen/sie/ihm
      Der Papagei gehört Frau Berger. [[0]] gibt [[1]] jeden Morgen eine Nuss. Dann krächzt [[2]] fröhlich. | Sie/Ihr/Ihm | ihm/ihn/ihr | er/ihn/ihm
      Unsere Klasse baut ein Boot. Die Lehrerin hilft [[0]] dabei. Am Freitag tragen wir [[1]] zum Bach. Zum Glück geht [[2]] nicht unter. | uns/wir/euch | es/ihn/ihm | es/ihm/ihn
      Du hast deinen Schirm vergessen. Ich habe [[0]] gefunden und bringe [[1]] morgen mit. Hast du [[2]] schon vermisst? | ihn/ihm/er | ihn/es/ihm | ihn/ihr/er
      Tom und ich üben ein Lied. Oma hört [[0]] zu. Danach lobt sie [[1]], und [[2]] freuen uns. | uns/wir/euch | uns/wir/ihr | wir/uns/ihr
    `).map(([s, ...g]) => ({ id: s, s, g: g.map((x) => x.split('/')) })),
  };

  /* ======================= Wortarten =======================
     N Nomen  V Verb  A Adjektiv  R Artikel  P Pronomen  K Bindewort  X sonstiges Wort  - wird nicht bewertet */
  D.karten = {
    N: words('Löffel, Wolke, Brücke, Freundin, Lampe, Garten, Stiefel, Vulkan, Rucksack, Insel, Schublade, Gewitter, Kapitän, Nachbar, Pinsel, Teppich, Kastanie, Turnhalle, Geschenk, Bahnhof, Fahrrad, Schatten, Trompete, Zirkus, Känguru, Hammer, Kissen, Regenbogen, Zeltlager, Wecker'),
    V: words('klettern, schreiben, lesen, tauchen, flüstern, bauen, schwimmen, zeichnen, lachen, werfen, putzen, stolpern, suchen, gießen, wandern, backen, singen, kleben, rechnen, träumen, niesen, öffnen, schenken, turnen, winken, reiten, kochen, trommeln, sammeln, wohnen'),
    A: words('mutig, rund, eckig, hungrig, weich, traurig, bunt, schnell, lustig, kalt, feucht, neugierig, glatt, freundlich, schwer, langsam, spitz, hell, gemütlich, sauer, fleißig, durstig, krumm, leise, stark, müde, giftig, tief, frech, reif'),
  };
  /** Wortstamm in drei Wortarten, für Karten in Großbuchstaben */
  D.staemme = tabelle(`
    Mut | mutig | ermutigen
    Wärme | warm | erwärmen
    Länge | lang | verlängern
    Kürze | kurz | verkürzen
    Schärfe | scharf | verschärfen
    Angst | ängstlich | ängstigen
    Glück | glücklich | beglücken
    Ruhe | ruhig | beruhigen
    Schmutz | schmutzig | verschmutzen
    Gefahr | gefährlich | gefährden
    Gift | giftig | vergiften
    Salz | salzig | versalzen
    Stärke | stark | verstärken
    Höhe | hoch | erhöhen
    Dunkelheit | dunkel | verdunkeln
    Wunder | wunderbar | bewundern
    Kraft | kräftig | bekräftigen
    Freude | freudig | erfreuen
  `).map(([N, A, V]) => ({ id: N, N, A, V }));
  const satz = (set, s) => lines(s).map((z) => ({
    id: z.replace(/_./g, ''), set,
    tok: z.split(' ').map((x) => { const m = /^(.+)_([NVARPKX-])([.,!?]*)$/.exec(x); if (!m) throw new Error('wort-daten: ' + x); return { w: m[1], c: m[2], p: m[3] }; }),
  }));
  D.saetze = [].concat(
    /* 1: ein Verb, Adjektive vor dem Nomen */
    satz(1, `
      Morgens_X füttert_V Lena_N die_R hungrigen_A Enten_N.
      Der_R kleine_A Igel_N frisst_V eine_R fette_A Raupe_N.
      Ein_R frecher_A Affe_N klaut_V die_R reife_A Banane_N.
      Die_R junge_A Reiterin_N striegelt_V das_R braune_A Pony_N.
      Der_R müde_A Wanderer_N sucht_V einen_R trockenen_A Platz_N.
      Das_R dicke_A Nilpferd_N gähnt_V.
      Die_R neue_A Schülerin_N malt_V ein_R lustiges_A Plakat_N.
      Der_R kalte_A Wind_N rüttelt_V an_X dem_R alten_A Fenster_N.
      Ein_R grüner_A Papagei_N knabbert_V harte_A Kerne_N.
      Die_R schnelle_A Läuferin_N überholt_V den_R Radfahrer_N.
      Der_R Bäcker_N knetet_V den_R weichen_A Teig_N.
      Das_R rostige_A Tor_N quietscht_V.
      Die_R alte_A Kastanie_N verliert_V braune_A Blätter_N.
      Ein_R mutiges_A Mädchen_N klettert_V auf_X den_R steilen_A Felsen_N.
      Der_R schlaue_A Fuchs_N gräbt_V einen_R langen_A Gang_N.
      Die_R hungrige_A Spinne_N baut_V ein_R feines_A Netz_N.
      Der_R Elektriker_N prüft_V das_R defekte_A Kabel_N.
      Ein_R lauter_A Knall_N weckt_V das_R ganze_A Dorf_N.
      Der_R freundliche_A Kapitän_N begrüßt_V die_R neuen_A Gäste_N.
      Das_R schwere_A Paket_N enthält_V eine_R bunte_A Lampe_N.
      Der_R Gärtner_N schneidet_V die_R wilden_A Rosen_N.
      Ein_R kräftiger_A Regen_N löscht_V das_R gefährliche_A Feuer_N.
      Die_R kluge_A Detektivin_N entdeckt_V frische_A Spuren_N.
      Das_R scheue_A Reh_N frisst_V saftiges_A Gras_N.
      Der_R helle_A Mond_N beleuchtet_V den_R schmalen_A Pfad_N.
      Ein_R fremder_A Hund_N bewacht_V das_R leere_A Haus_N.
    `),
    /* 2: Pronomen, Artikel, Adjektive auch hinter „ist“ */
    satz(2, `
      Sie_P legt_V einen_R alten_A Schlüssel_N auf_X den_R Tisch_N.
      Wir_P suchen_V den_R Ball_N, aber_K er_P liegt_V nicht_X mehr_- im_- Garten_N.
      Die_R Suppe_N ist_V heiß_A, aber_K der_R frische_A Saft_N ist_V kalt_A.
      Ich_P leihe_V dir_P den_R blauen_A Stift_N.
      Du_P zeigst_V mir_P das_R neue_A Spiel_N.
      Er_P bringt_V ihr_P eine_R warme_A Decke_N.
      Wir_P schreiben_V euch_P einen_R langen_A Brief_N.
      Sie_P findet_V ihn_P hinter_X der_R dicken_A Eiche_N.
      Das_R Wasser_N ist_V klar_A, und_K der_R Sand_N ist_V weich_A.
      Ihr_P helft_V uns_P, und_K wir_P danken_V euch_P.
      Der_R alte_A Film_N ist_V lustig_A, aber_K er_P ist_V lang_A.
      Die_R Wege_N sind_V steil_A und_K steinig_A.
      Ich_P kenne_V ihn_P, aber_K er_P kennt_V mich_P nicht_X.
      Es_P ist_V dunkel_A, aber_K wir_P haben_V eine_R helle_A Lampe_N.
      Sie_P gibt_V ihm_P das_R kleine_A Paket_N.
      Der_R neue_A Trainer_N ist_V streng_A, aber_K gerecht_A.
      Du_P findest_V mich_P in_X der_R kleinen_A Hütte_N.
      Das_R Zelt_N ist_V alt_A, aber_K es_P ist_V dicht_A.
      Mia_N sucht_V den_R Hund_N, und_K sie_P ruft_V ihn_P.
      Die_R Birne_N ist_V saftig_A, die_R Zitrone_N ist_V sauer_A.
      Er_P erzählt_V uns_P eine_R gruselige_A Geschichte_N.
      Wir_P folgen_V ihr_P durch_X den_R engen_A Gang_N.
      Der_R junge_A Hund_N ist_V wild_A, der_R alte_A Kater_N ist_V ruhig_A.
      Ich_P male_V dich_P, und_K du_P malst_V mich_P.
      Das_R Eis_N ist_V dünn_A und_K gefährlich_A.
      Sie_P besuchen_V ihn_P, aber_K er_P schläft_V.
      Ihr_P tragt_V schwere_A Kisten_N, und_K ich_P trage_V die_R leichte_A Tasche_N.
      Die_R Nacht_N ist_V kühl_A und_K still_A.
      Er_P wartet_V, aber_K sie_P kommt_V nicht_X.
      Der_R Turm_N ist_V hoch_A, und_K die_R Treppe_N ist_V eng_A.
      Wir_P brauchen_V dich_P, denn_K du_P kennst_V den_R geheimen_A Eingang_N.
      Das_R Buch_N ist_V dick_A, aber_K es_P ist_V spannend_A.
      Ich_P glaube_V dir_P, aber_K er_P glaubt_V dir_P nicht_X.
      Der_R kleine_A Laden_N ist_V bunt_A und_K gemütlich_A.
      Du_P hörst_V uns_P, aber_K wir_P hören_V dich_P nicht_X.
      Der_R Koffer_N ist_V schwer_A, denn_K er_P ist_V voll_A.
      Ich_P zeige_V euch_P den_R steilen_A Weg_N.
      Du_P leihst_V ihm_P das_R rote_A Fahrrad_N.
      Sie_P schickt_V uns_P eine_R bunte_A Karte_N.
      Wir_P sehen_V euch_P hinter_X der_R hohen_A Hecke_N.
      Ich_P rufe_V dich_P, aber_K du_P antwortest_V mir_P nicht_X.
      Ihr_P fragt_V mich_P, und_K ich_P erkläre_V euch_P den_R neuen_A Plan_N.
      Ein_R kleiner_A Junge_N trägt_V einen_R schweren_A Rucksack_N.
      Die_R junge_A Ärztin_N hilft_V dem_R kranken_A Kind_N.
      Das_R dünne_A Seil_N hält_V den_R schweren_A Eimer_N.
    `),
    /* 3: Bindewörter; je Satz mindestens eines außer und, oder, aber */
    satz(3, `
      Mia_N wartet_V, weil_K der_R Bus_N noch_X nicht_X kommt_V, und_K liest_V ein_R Heft_N.
      Wir_P bleiben_V im_- Haus_N, denn_K es_P regnet_V.
      Wenn_K der_R Schnee_N schmilzt_V, blühen_V die_R bunten_A Krokusse_N.
      Ich_P weiß_V, dass_K du_P den_R Trick_N kennst_V.
      Der_R Hund_N bellt_V, weil_K er_P Hunger_N hat_V.
      Bevor_K wir_P essen_V, waschen_V wir_P die_R Hände_N.
      Obwohl_K es_P schneit_V, trägt_V er_P eine_R kurze_A Hose_N.
      Sie_P ist_V müde_A, aber_K sie_P wartet_V, bis_K der_R Zug_N kommt_V.
      Als_K das_R Licht_N erlosch_V, schrie_V ein_R Kind_N.
      Tim_N übt_V, damit_K er_P das_R Spiel_N gewinnt_V.
      Nachdem_K die_R Glocke_N geläutet_V hat_V, rennen_V die_R Kinder_N in_X den_R Hof_N.
      Ich_P öffne_V das_R Fenster_N, weil_K die_R Luft_N schlecht_A ist_V.
      Lea_N fragt_V, ob_K der_R Zug_N pünktlich_A ist_V.
      Wir_P nehmen_V den_R Bus_N, wenn_K es_P regnet_V, oder_K wir_P laufen_V.
      Ben_N friert_V, denn_K er_P hat_V die_R Jacke_N vergessen_V.
      Sie_P weiß_V, dass_K der_R Weg_N lang_A ist_V, aber_K sie_P geht_V.
      Obwohl_K der_R Berg_N steil_A ist_V, klettern_V sie_P und_K singen_V.
      Papa_N kocht_V, und_K ich_P decke_V den_R Tisch_N, bevor_K die_R Gäste_N klingeln_V.
      Der_R Clown_N stolpert_V, doch_K er_P lacht_V.
      Als_K der_R Regen_N kam_V, liefen_V wir_P und_K lachten_V.
      Bring_V das_R Seil_N oder_K die_R Leiter_N, damit_K wir_P den_R Ball_N erreichen_V.
      Weil_K der_R Akku_N leer_A ist_V, suchen_V wir_P das_R Kabel_N.
      Ich_P frage_V ihn_P, ob_K er_P Zeit_N hat_V und_K mitkommt_V.
      Während_K Oma_N liest_V, spielen_V wir_P Karten_N.
      Er_P rennt_V, damit_K er_P den_R Bus_N erreicht_V, aber_K der_R Fahrer_N wartet_V nicht_X.
      Wenn_K du_P Hunger_N hast_V, gibt_V es_P Nudeln_N oder_K Reis_N.
      Sobald_K die_R Sonne_N scheint_V, schmilzt_V das_R Eis_N und_K tropft_V.
      Mia_N lacht_V, obwohl_K sie_P nass_A und_K müde_A ist_V.
      Wir_P warten_V, bis_K der_R Regen_N aufhört_V, denn_K der_R Schirm_N ist_V kaputt_A.
      Sie_P glaubt_V, dass_K der_R Hund_N schläft_V, doch_K er_P bellt_V.
      Bevor_K das_R Spiel_N beginnt_V, prüft_V der_R Trainer_N die_R Tore_N und_K den_R Ball_N.
    `),
    /* 4: sonstige Wörter */
    satz(4, `
      Heute_X sitzt_V ein_R kleiner_A Vogel_N auf_X dem_R Dach_N, und_K er_P singt_V dort_X.
      Gestern_X lag_V der_R Brief_N unter_X dem_R Sofa_N.
      Ich_P kenne_V einen_R geheimen_A Weg_N durch_X den_R dunklen_A Wald_N.
      Morgen_X fahren_V wir_P mit_X dem_R Zug_N nach_X Bamberg_N.
      Der_R Kater_N schläft_V immer_X auf_X der_R weichen_A Decke_N.
      Bald_X kommt_V der_R Winter_N, denn_K es_P schneit_V schon_X.
      Hinter_X dem_R Schuppen_N wohnt_V jetzt_X ein_R Igel_N.
      Oft_X wartet_V sie_P vor_X der_R Schule_N.
      Die_R Tasche_N steht_V dort_X neben_X dem_R Schrank_N.
      Wir_P treffen_V euch_P nachher_X an_X der_R alten_A Brücke_N.
      Er_P wirft_V den_R Ball_N über_X die_R hohe_A Mauer_N.
      Draußen_X stürmt_V es_P, aber_K hier_X ist_V es_P warm_A.
      Abends_X läuft_V ein_R Reh_N über_X die_R Wiese_N.
      Nie_X findet_V er_P die_R Brille_N ohne_X Hilfe_N.
      Vielleicht_X liegt_V der_R Ring_N zwischen_X den_R Steinen_N.
      Unter_X dem_R Bett_N versteckt_V sie_P ein_R kleines_A Geheimnis_N.
      Gleich_X beginnt_V das_R Spiel_N, und_K wir_P sitzen_V noch_X hier_X.
      Links_X steht_V der_R Turm_N, rechts_X liegt_V ein_R breiter_A Fluss_N.
      Seit_X gestern_X fehlt_V der_R bunte_A Schirm_N.
      Leider_X passt_V der_R neue_A Schuh_N nicht_X.
      Sie_P tanzt_V mit_X ihm_P durch_X den_R leeren_A Saal_N.
      Nachts_X leuchten_V die_R Sterne_N über_X dem_R stillen_A Dorf_N.
      Ich_P stelle_V die_R Blumen_N hierhin_X, weil_K dort_X die_R Sonne_N scheint_V.
      Überall_X hängen_V bunte_A Lampen_N in_X den_R Bäumen_N.
      Für_X dich_P trage_V ich_P gern_- den_R schweren_A Korb_N.
      Drinnen_X liegt_V die_R Katze_N neben_X dem_R warmen_A Ofen_N.
      Manchmal_X hilft_V er_P ihr_P in_X der_R Werkstatt_N.
      Jetzt_X öffnet_V der_R Zauberer_N den_R leeren_A Kasten_N.
      Oben_X wartet_V ein_R hungriger_A Adler_N auf_X Beute_N.
      Von_X dem_R Hügel_N sehen_V wir_P heute_X das_R Meer_N.
      Zuerst_X schält_V sie_P die_R Äpfel_N, danach_X backt_V er_P den_R Kuchen_N.
      Neben_X der_R Tür_N steht_V immer_X ein_R nasser_A Schirm_N.
      Vorhin_X flog_V ein_R Storch_N über_X das_R Haus_N.
      Nachts_X bleibt_V sie_P bei_X dem_R kranken_A Hund_N.
      Bei_X Regen_N spielen_V wir_P drinnen_X.
      Dort_X gräbt_V er_P mit_X einer_R rostigen_A Schaufel_N ein_R tiefes_A Loch_N.
      Morgens_X kriecht_V eine_R langsame_A Schnecke_N über_X den_R nassen_A Weg_N.
      Nach_X dem_R langen_A Rennen_N trinkt_V sie_P sofort_X einen_R kalten_A Saft_N.
      Hier_X verkauft_V der_R alte_A Bäcker_N ein_R rundes_A Brot_N.
      Wir_P rudern_V gegen_X den_R starken_A Wind_N, denn_K das_R sichere_A Ufer_N ist_V nah_A.
    `));
  /** gleiches Wort, zwei Wortarten: Wort | Satz als Nomen | andere Wortart | Satz dazu */
  D.doppel = tabelle(`
    Arm | DER GIPS AN DEM [ARM] JUCKT. | A | DER RITTER IST REICH, DER MÜLLER IST [ARM].
    Fliege | AM FENSTER SUMMT EINE DICKE [FLIEGE]. | V | MORGEN [FLIEGE] ICH NACH ROM.
    Reise | DIE LANGE [REISE] DAUERT EINE WOCHE. | V | IM SOMMER [REISE] ICH MIT DEM ZUG.
    Stimme | DIE SÄNGERIN HAT EINE KLARE [STIMME]. | V | VOR DEM KONZERT [STIMME] ICH DIE GITARRE.
    Ernte | NACH DER [ERNTE] FEIERT DAS DORF. | V | HEUTE [ERNTE] ICH DIE BOHNEN.
    Pflege | DIE [PFLEGE] DER TIERE MACHT ARBEIT. | V | ICH [PFLEGE] DAS KRANKE PFERD.
    Rolle | EMIL SPIELT DIE [ROLLE] DES RIESEN. | V | DAS SCHWERE FASS [ROLLE] ICH IN DEN KELLER.
    Decke | UNTER DER WARMEN [DECKE] SCHLÄFT DER KATER. | V | MIT STROH [DECKE] ICH DAS DACH.
    Frage | DIE LETZTE [FRAGE] WAR SCHWIERIG. | V | MORGEN [FRAGE] ICH DEN BUSFAHRER.
    Suche | DIE [SUCHE] NACH DEM RING DAUERT LANGE. | V | SEIT EINER STUNDE [SUCHE] ICH DEN AUSGANG.
    Rede | DER BÜRGERMEISTER HÄLT EINE KURZE [REDE]. | V | NACH DEM SPIEL [REDE] ICH MIT DEM TRAINER.
    Falte | DAS HEMD HAT EINE [FALTE]. | V | AUS DEM ZETTEL [FALTE] ICH EIN BOOT.
    Laut | DAS TIER GAB KEINEN [LAUT] VON SICH. | A | DIE MUSIK IST MIR ZU [LAUT].
    Band | DAS GELBE [BAND] AN DEM GESCHENK IST NEU. | V | GESTERN [BAND] ER DEN HUND AN DEN ZAUN.
    Dichter | DER [DICHTER] SCHREIBT EINE BALLADE. | A | DER NEBEL WIRD IMMER [DICHTER].
    Säge | DIE ALTE [SÄGE] IST STUMPF. | V | NACH DER SCHULE [SÄGE] ICH EIN BRETT IN STÜCKE.
    Hefte | IM SCHRANK LIEGEN NEUE [HEFTE]. | V | DEN ZETTEL [HEFTE] ICH AN DIE WAND.
    Reif | AUF DEN WIESEN GLITZERT [REIF]. | A | DIE BIRNE IST SCHON [REIF].
    Fest | NACH DEM [FEST] RÄUMEN ALLE GÄSTE AUF. | A | DER KNOTEN IST ZU [FEST].
    Dusche | DIE [DUSCHE] IM KELLER TROPFT. | V | NACH DEM TRAINING [DUSCHE] ICH KALT.
    Bremse | DIE [BREMSE] AN MEINEM RAD QUIETSCHT. | V | VOR JEDER KURVE [BREMSE] ICH.
    Plane | EINE [PLANE] SCHÜTZT DAS BOOT. | V | FÜR SAMSTAG [PLANE] ICH EINEN AUSFLUG.
    Bürste | DIE [BÜRSTE] LIEGT IM BAD. | V | JEDEN ABEND [BÜRSTE] ICH DAS PONY.
    Lüge | DIE [LÜGE] KAM SCHNELL ANS LICHT. | V | ICH [LÜGE] DICH NICHT AN.
    Rasen | AUF DEM [RASEN] LIEGT EIN BALL. | V | DIE AUTOS [RASEN] ÜBER DIE BRÜCKE.
    Essen | DAS [ESSEN] STEHT AUF DEM TISCH. | V | AM ABEND [ESSEN] WIR SUPPE.
    Leben | DAS [LEBEN] DER BIENEN IST KURZ. | V | IN DIESEM TEICH [LEBEN] VIELE FRÖSCHE.
    Rennen | DAS [RENNEN] BEGINNT UM DREI. | V | IN DER PAUSE [RENNEN] WIR UM DAS SCHULHAUS.
    Spitze | DIE [SPITZE] DES TURMS GLÄNZT. | A | DIE SCHNEIDERIN NIMMT EINE [SPITZE] NADEL.
    Runde | NACH DER ERSTEN [RUNDE] FÜHRT LEA. | A | AUF DEM TISCH LIEGT EINE [RUNDE] SCHEIBE.
    Weiche | AN DER [WEICHE] WECHSELT DER ZUG DAS GLEIS. | A | DAS BABY BEKOMMT EINE [WEICHE] DECKE.
    Junge | DER [JUNGE] ANGELT AM BACH. | A | DER [JUNGE] HUND BELLT LAUT.
  `).map(([w, n, c, s]) => ({ id: w, w, N: n, c, s }));

  /* ======================= Steigern =======================
     Adjektiv | 1. Vergleichsstufe | 2. (ohne „am“) | falsche 1. | falsche 2. | Art (r regelmäßig, u Umlaut, x unregelmäßig) */
  D.steigern = {};
  tabelle(`
    schnell | schneller | schnellsten | schnäller | schnellesten | r
    klein | kleiner | kleinsten | kleinerer | kleinesten | r
    schwer | schwerer | schwersten | schwärer | schweresten | r
    leicht | leichter | leichtesten | leichterer | leichtsten | r
    weich | weicher | weichsten | weicherer | weichesten | r
    hell | heller | hellsten | häller | hellesten | r
    tief | tiefer | tiefsten | tieferer | tiefesten | r
    breit | breiter | breitesten | breiterer | breitsten | r
    dick | dicker | dicksten | dickerer | dickesten | r
    dünn | dünner | dünnsten | dünnerer | dünnesten | r
    leise | leiser | leisesten | leiserer | leisten | r
    laut | lauter | lautesten | läuter | lautsten | r
    langsam | langsamer | langsamsten | längsamer | langsamesten | r
    steil | steiler | steilsten | steilerer | steilesten | r
    süß | süßer | süßesten | süßerer | süßten | r
    früh | früher | frühesten | früherer | - | r
    spät | später | spätesten | späterer | spätsten | r
    schön | schöner | schönsten | schönerer | schönesten | r
    lang | länger | längsten | langer | langsten | u
    kurz | kürzer | kürzesten | kurzer | kurzesten | u
    alt | älter | ältesten | alter | altesten | u
    jung | jünger | jüngsten | junger | jungsten | u
    kalt | kälter | kältesten | kalter | kaltesten | u
    warm | wärmer | wärmsten | warmer | warmsten | u
    stark | stärker | stärksten | starker | starksten | u
    schwach | schwächer | schwächsten | schwacher | schwachsten | u
    hart | härter | härtesten | harter | hartesten | u
    scharf | schärfer | schärfsten | scharfer | scharfsten | u
    klug | klüger | klügsten | kluger | klugsten | u
    groß | größer | größten | großer | großten | u
    gut | besser | besten | guter, güter | gutesten, gütesten | x
    viel | mehr | meisten | vieler, mehrer | vielsten, mehrsten | x
    hoch | höher | höchsten | hocher, höcher | hochsten, höhsten | x
    nah | näher | nächsten | naher, nächer | nahsten, nähsten | x
  `).forEach(([w, k, s, fk, fs, art]) => { D.steigern[w] = { id: w, w, k, s, fk: words(fk), fs: fs === '-' ? [] : words(fs), art }; });
  /** Reihen: Von links nach rechts trifft das Adjektiv immer mehr zu. Ding:Geschlecht, ! = mit „der/die/das“, :0 = ohne Artikel */
  D.reihen = tabelle(`
    schnell | Schnecke:f, Radfahrer:m, Rennwagen:m, Flugzeug:n
    klein | Elefant:m, Pferd:n, Hund:m, Maus:f
    schwer | Feder:f, Apfel:m, Schultasche:f, Klavier:n
    leicht | Klavier:n, Fahrrad:n, Buch:n, Feder:f
    weich | Brett:n, Turnmatte:f, Kissen:n
    hell | Kerze:f, Taschenlampe:f, Scheinwerfer:m
    tief | Pfütze:f, Planschbecken:n, Schwimmbecken:n, Ozean:m
    breit | Trampelpfad:m, Radweg:m, Landstraße:f, Autobahn:f
    dick | Zahnstocher:m, Bleistift:m, Besenstiel:m, Baumstamm:m
    dünn | Baumstamm:m, Besenstiel:m, Bleistift:m, Haar:n
    leise | Presslufthammer:m, Staubsauger:m, Flüstern:n
    laut | Flüstern:n, Staubsauger:m, Presslufthammer:m
    langsam | Rennwagen:m, Pferd:n, Igel:m, Schnecke:f
    spät | Frühstück:n!, Mittagessen:n!, Abendessen:n!
    lang | Bleistift:m, Besen:m, Bus:m, Güterzug:m
    kurz | Güterzug:m, Bus:m, Besen:m, Bleistift:m
    alt | Baby:n, Schulkind:n, Großmutter:f
    jung | Großmutter:f, Schulkind:n, Baby:n
    kalt | Dampf:0, Wasser:0, Eis:0
    kalt | Juli:m!, April:m!, Januar:m!
    warm | Januar:m!, April:m!, Juli:m!
    stark | Maus:f, Hund:m, Pferd:n, Elefant:m
    schwach | Elefant:m, Pferd:n, Hund:m, Maus:f
    hart | Butter:0, Holz:0, Stahl:0
    groß | Maus:f, Hund:m, Pferd:n, Elefant:m
    hoch | Stuhl:m, Haustür:f, Kirchturm:m
  `).map(([adj, d], i) => ({ id: adj + i, adj, d: words(d).map((x) => { const m = /^(.+):([mfn0])(!?)$/.exec(x); return { w: m[1], g: m[2], best: !!m[3] }; }) }));
  /** weitere Vergleichssätze: Satz | Adjektiv | Stufe (k = 1., s = 2. Vergleichsstufe) */
  D.vergleiche = tabelle(`
    Die Nacht im Dezember ist ___ als die im Juni. | lang | k
    Der Elefant ist ___ als der Esel. | stark | k
    Der Weg durch den Tunnel ist ___ als der über den Berg. | kurz | k
    Heute ist das Wetter ___ als gestern. | gut | k
    Mit der neuen Brille sehe ich ___ als vorher. | gut | k
    Ein Auto hat ___ Räder als ein Fahrrad. | viel | k
    Eine Spinne hat ___ Beine als ein Käfer. | viel | k
    Ein Jahr hat ___ Tage als ein Monat. | viel | k
    Zu zweit macht das Spiel ___ Freude als allein. | viel | k
    Der Kirchturm ist ___ als das Rathaus. | hoch | k
    Der höchste Berg der Welt ist viel ___ als die Zugspitze. | hoch | k
    Der Bäcker ist ___ als der Bahnhof. | nah | k
    Der Mond ist der Erde ___ als die Sonne. | nah | k
    Ein Blauwal ist ___ als ein Hai. | groß | k
    Bayern ist ___ als das Saarland. | groß | k
    Von allen Bergen in Deutschland ist die Zugspitze am ___. | hoch | s
    Von allen Planeten ist der Merkur der Sonne am ___. | nah | s
    Von allen Planeten der Sonne ist der Jupiter am ___. | groß | s
    Von allen Suppen schmeckt mir die Nudelsuppe am ___. | gut | s
    Nach dem Üben klappt der Trick am ___. | gut | s
    Wer im Quiz am ___ weiß, gewinnt. | viel | s
    Im Sommer trinke ich am ___. | viel | s
    Von den drei Schaukeln schwingt die linke am ___. | hoch | s
    Von allen Läden liegt der Bäcker am ___. | nah | s
  `).map(([s, adj, st]) => ({ id: s, s, adj, st }));
  /** gleich: „so/genauso … wie“ */
  D.gleich = tabelle(`
    Meine Tasche ist genauso schwer | deine
    Mein Rad ist so schnell | deines
    Lea ist genauso alt | ihre Freundin
    Der Tee ist so heiß | der Kaffee
    Dieser Turm ist genauso hoch | der andere
    Unser Hund ist so groß | ein Schaf
    Der Zwilling ist genauso frech | sein Bruder
    Das Seil ist so lang | der Flur
    Mein Koffer ist genauso voll | deiner
    Heute ist es so kalt | gestern
    Der Turnbeutel ist so leicht | das Heft
    Die neue Lehrerin ist genauso nett | die alte
  `).map(([s, r]) => ({ id: s, s, r }));
  /** Eigene Vergleiche mit „als“ aus dem Alltag: Anfang | Adjektiv | Rest */
  D.alltag = tabelle(`
    Mein Bruder ist | groß | ich
    Dein Schulweg ist | lang | meiner
    Die Suppe ist | warm | der Tee
    Unsere Katze ist | alt | der Hund
    Mein Zimmer ist | klein | deines
    Der Roman ist | dick | das Heft
    Der zweite Versuch war | gut | der erste
    Opa schnarcht | laut | Papa
    Der neue Koffer ist | leicht | der alte
    Der neue Weg ist | steil | der alte
  `).map(([a, adj, b]) => ({ id: a + b, a, adj, b }));
  /** Nomen mit Adjektiven, für „Das ist der … Weg.“ */
  D.stufenNomen = tabelle(`
    Weg | m | kurz, lang, steil, breit
    Stein | m | schwer, hart, klein
    Fluss | m | tief, breit, lang
    Zug | m | schnell, lang, alt
    Tee | m | stark, kalt, warm
    Berg | m | steil, groß
    Nacht | f | kalt, kurz, lang
    Decke | f | warm, weich, dünn
    Lampe | f | hell, alt, klein
    Stimme | f | laut, leise, schön
    Seil | n | dünn, stark, lang
    Messer | n | scharf, klein, alt
    Lied | n | schön, alt, kurz
    Zimmer | n | hell, klein, warm
  `).map(([w, g, adj]) => ({ id: w, w, g, adj: words(adj) }));
  /** Grundform endet schon auf -er */
  D.endeEr = tabelle(`
    Der Tee | bitter
    Das Hemd | sauber
    Das Baby | munter
    Der Weg | sicher
    Die Höhle | finster
    Der Ritter | tapfer
    Der Pudding | lecker
    Der Knoten | locker
    Der Himmel | heiter
    Die Katze | mager
    Die Uhr | teuer
    Die Zitrone | sauer
  `).map(([a, w]) => ({ id: w, s: `${a} ist ${w}.`, w }));
  /** 1. Vergleichsstufe ohne „als“ */
  D.ohneAls = tabelle(`
    Der Saft | süß
    Der Weg | kurz
    Das Seil | dünn
    Die Lampe | hell
    Der Fluss | breit
    Die Decke | warm
    Das Kissen | weich
    Die Musik | laut
    Der Koffer | leicht
    Der Hund | jung
    Das Messer | scharf
    Der Turm | hoch
  `).map(([a, w]) => ({ id: a + w, a, w }));
  /** Gesteigert vor einem Nomen: Satz | Adjektiv | Endung | Stufe */
  D.vorNomen = tabelle(`
    Das ist der ___ Baum im ganzen Park. | alt | e | s
    Der Januar ist oft der ___ Monat des Jahres. | kalt | e | s
    Der Gepard ist das ___ Landtier der Welt. | schnell | e | s
    Die Giraffe hat den ___ Hals von allen Tieren. | lang | en | s
    Wir nehmen den ___ Weg von allen. | kurz | en | s
    Heute war der ___ Tag des Jahres. | warm | e | s
    Der Blauwal ist das ___ Tier der Welt. | schwer | e | s
    Das ist die ___ Stelle im ganzen See. | tief | e | s
    Mein Opa erzählt die ___ Geschichten der Welt. | schön | en | s
    Lina ist das ___ Kind in der Familie. | jung | e | s
    Der Diamant ist der ___ Stein der Welt. | hart | e | s
    Sie sucht sich das ___ Kissen von allen aus. | weich | e | s
    Paul hat die ___ Stimme im Chor. | laut | e | s
    Wir wählen das ___ Seil im Laden. | stark | e | s
    Dort steht der ___ Turm der Stadt. | hoch | e | s
    Das war der ___ Film, den ich kenne. | gut | e | s
    Ich brauche einen ___ Stift als diesen. | dünn | en | k
    Wir brauchen ein ___ Seil als dieses. | lang | es | k
    Gibt es hier einen ___ Weg als diesen? | kurz | en | k
    Im Keller steht eine ___ Kiste als diese. | schwer | e | k
    Ich möchte ein ___ Zimmer als meines. | hell | es | k
    Der Laden hat eine ___ Jacke als diese. | warm | e | k
    Er kauft einen ___ Koffer als den alten. | leicht | en | k
    Sie sucht ein ___ Messer als dieses. | scharf | es | k
    Wir finden eine ___ Stelle als diese. | tief | e | k
    Ich kenne einen ___ Trick als deinen. | gut | en | k
    Hier wächst ein ___ Baum als dort. | alt | er | k
    Das war ein ___ Winter als der letzte. | kalt | er | k
    Leo braucht eine ___ Leiter als diese. | lang | e | k
    Wir suchen ein ___ Versteck als dieses. | gut | es | k
  `).map(([s, adj, e, st]) => ({ id: s, s, adj, e, st }));

  /* ======================= Wortbau ======================= */
  /** Wortfamilien: Stammwort | Stufe | Mitglieder | ähnlich aussehende Fremde. Stufe 5: Der Vokal wechselt, das erste Mitglied ist das gesuchte Nomen. */
  D.familien = tabelle(`
    fahren | 1 | Fahrer, Abfahrt, fahrbar, Fahrrad, Einfahrt | Farbe, Faden, Vater, Falle
    lesen | 1 | Leser, lesbar, vorlesen, Lesebuch, Leseratte | Lehm, Esel, Leder, Besen
    spielen | 1 | Spieler, Spielzeug, verspielt, Spielplatz, mitspielen | Spiegel, Spinne, spitz, Speise
    malen | 1 | Maler, Malkasten, bemalen, Malbuch, ausmalen | Mantel, mahlen, Marder, Mais
    kochen | 1 | Koch, Kochtopf, Köchin, verkochen, Kochlöffel | Knochen, Woche, Koffer, Kohle
    Freund | 1 | freundlich, Freundschaft, befreundet, Freundin, unfreundlich | Freude, Friseur, fremd, Frosch
    wohnen | 1 | Wohnung, bewohnen, Bewohner, Wohnzimmer, bewohnbar | Bohne, Wolle, Woche, Wort
    Schule | 1 | Schüler, Schulhof, schulfrei, Schulbus, einschulen | Schulter, Schuh, Schuld, Schal
    lernen | 1 | Lernspiel, verlernen, lernbereit, Lernziel, erlernen | Lärm, leer, Laterne, leihen
    Sonne | 1 | sonnig, Sonnenschirm, Sonnenbrand, besonnt, Sonnenblume | Sonde, sondern, Sohn, Sorte
    baden | 1 | Badewanne, Badehose, Bademeister, Bad, Freibad | Bandage, Bagger, Ballon, Boden
    Wind | 1 | windig, Windrad, windstill, Windmühle, Gegenwind | Winter, Winkel, wild, Wunde
    danken | 1 | dankbar, Dankbarkeit, bedanken, Dankeschön, undankbar | Decke, Tank, Dampf, dunkel
    Farbe | 1 | farbig, färben, Farbstift, farblos, Farbkasten | Farm, Fahrt, Fabrik, fahren
    Garten | 1 | Gärtner, Gartenzaun, Gärtnerei, Gartentor, Gemüsegarten | Garage, Garderobe, Karte, Gabel
    Salz | 1 | salzig, versalzen, Salzstreuer, gesalzen, Salzwasser | Salamander, Salbe, Saal, Schatz
    springen | 5 | Sprung, Springer, gesprungen, Absprung, sprunghaft | Spruch, Sprache, Spannung, Spange
    werfen | 5 | Wurf, Werfer, geworfen, Einwurf, Würfel | Wurm, Wurst, Warnung, Wurzel
    singen | 5 | Gesang, Sänger, gesungen, Singvogel, Sängerin | Gesicht, Segen, Sand, Sieg
    trinken | 5 | Getränk, Trinker, getrunken, trinkbar, Trinkflasche | Gedränge, Treppe, Trauer, Truhe
    fliegen | 5 | Flug, Flieger, geflogen, Abflug, Flugzeug | Fluch, Fleck, Fliese, Floß
    schreiben | 5 | Schrift, Schreiber, geschrieben, Schriftsteller, Schreibtisch | Schraube, Schritt, Schrank, Schrei
    ziehen | 5 | Zug, gezogen, Umzug, Anzug, erziehen | Ziel, Zeh, Zange, Ziege
    finden | 5 | Fund, Finder, gefunden, Erfindung, Fundbüro | Pfund, Feind, Hund, Finger
    binden | 5 | Band, gebunden, Verband, Bindfaden, Binde | Bad, Wand, Bild, Birne
    brechen | 5 | Bruch, gebrochen, zerbrechlich, Bruchstück, Einbrecher | Brücke, Brust, Buch, Brille
    sprechen | 5 | Gespräch, Sprecher, gesprochen, Sprache, Spruch | Sprung, Spur, Spritze, Sperre
    schneiden | 5 | Schnitt, Schneider, geschnitten, Abschnitt, Schneide | Schnee, Schnur, Schnabel, Schnecke
    schießen | 5 | Schuss, geschossen, Schütze, Torschuss, abschießen | Schüssel, Schuh, Schatz, Schule
    schließen | 5 | Schluss, Schloss, geschlossen, Schlüssel, abschließen | Schlitten, Schlaf, Schlange, Schluck
    helfen | 5 | Hilfe, Helfer, geholfen, hilflos, behilflich | Hälfte, Hafen, Hof, Halm
    wachsen | 5 | Gewächs, Wachstum, gewachsen, Gewächshaus, bewachsen | Gewicht, Wäsche, Wechsel, Wespe
    backen | 5 | Gebäck, Bäcker, gebacken, Bäckerei, Backofen | Gepäck, Bach, Bauch, Becken
    bauen | 5 | Gebäude, Bauwerk, gebaut, Baustelle, Umbau | Gebirge, Bauch, Beule, Gebet
    messen | 5 | Maß, gemessen, Messgerät, Maßband, abmessen | Masche, Moos, Maus, Messing
    raten | 5 | Rätsel, erraten, Ratgeber, Ratespiel, rätselhaft | Rettich, Rettung, Ritze, Ratte
    reiten | 5 | Ritt, Reiter, geritten, Reitpferd, Ausritt | Rettung, Rinde, Reifen, Reihe
    gießen | 5 | Guss, gegossen, Gießkanne, Regenguss, begießen | Gasse, Gast, Genuss, Geiß
    treiben | 5 | Trieb, getrieben, Antrieb, vertreiben, Treibholz | Treppe, Traube, Trick, Treue
    stehlen | 5 | Diebstahl, gestohlen, stiehlt, bestehlen, wegstehlen | Stall, Stiel, Stuhl, Stelle
  `).map(([w, st, m, f]) => ({ id: w, w, st: Number(st), m: words(m), f: words(f) }));

  /** Vorsilbe nach Bedeutung: Satz | richtig | falsch */
  D.vorsilben = tabelle(`
    Wir haben den falschen Weg genommen und uns ___laufen. | ver | be, ent, zer
    Die Vase fällt auf den Boden und ___bricht. | zer | ent, be, ver
    Der Hund ist durch ein Loch im Zaun ___laufen. | ent | be, er, zer
    Ich wollte den Zettel aufheben, aber Leo hat ihn in viele Stücke ___rissen. | zer | be, er, miss
    Das Ergebnis ist falsch. Ich habe mich ___rechnet. | ver | ent, zer, er
    Ich wollte „Haus“ schreiben, habe mich aber ___tippt. | ver | be, er, zer
    Der Sturm hat die alte Hütte völlig ___stört. | zer | be, er, miss
    Nach drei Stunden haben wir den Gipfel ___reicht. | er | ver, be, zer
    Der Zauberer lässt das Kaninchen ___schwinden. | ver | be, er, zer
    Im Wald haben wir eine geheime Höhle ___deckt. | ent | er, zer, miss
    Ich ___spreche dir, pünktlich zu sein. | ver | be, zer, er
    Der Fuchs war schneller als die Hunde und ist ihnen ___kommen. | ent | be, zer, er
    Der Akku ist leer. Ich muss ihn ___laden. | auf | ab, aus, um
    Es ist kalt, du solltest eine Jacke ___ziehen. | an | ab, be, ver
    Bevor du schläfst, musst du das Licht ___machen. | aus | ab, um, vor
    Der Zug hält in unserem Ort. Hier müssen wir ___steigen. | aus | be, ver, er
    Der Berg ist steil, aber wir wollen ihn ___steigen. | be | ver, aus, ent
    Kannst du mir das Bild genau ___schreiben? | be | ver, er, ent
    Ich habe mein Passwort ___gessen. | ver | be, er, ent
    Der Luftballon ist mit einem Knall ___platzt. | zer | be, ver, ent
    Die Lehrerin hat mir die Aufgabe noch einmal ___klärt. | er | ver, ent, zer
    Unsere Mannschaft hat das Spiel leider ___loren. | ver | be, er, zer
    Der Hund hat den Knochen im Garten ___graben. | ver | er, ent, zer
    Die Feuerwehr hat den Brand schnell ___kämpft. | be | ver, ent, zer
    Die Raupe hat sich in einen Schmetterling ___wandelt. | ver | be, ent, er
    Ich habe dich an der Stimme ___kannt. | er | ent, zer, miss
    Ich glaube ihm nicht, ich ___traue ihm. | miss | be, er, zer
    Mit diesem Mittel kann man den Fleck ___fernen. | ent | be, ver, er
    Für die Pfannkuchen haben wir das ganze Mehl ___braucht. | ver | be, er, ent
    Die Königin ___lohnt den mutigen Ritter. | be | ver, er, zer
    Die Ärztin hat die Wunde sauber ___bunden. | ver | be, er, miss
    Wir kamen zu spät und haben den Bus ___passt. | ver | be, er, ent
    Es war so laut, dass das Baby ___wacht ist. | er | ver, ent, zer
    Der Ritter hat den Drachen ___siegt. | be | er, ent, zer
    Wer hat eigentlich das Telefon ___funden? | er | ver, ent, zer
    Zum Geburtstag hat sie ein Paket ___halten. | er | ver, ent, zer
    Nach dem Umzug müssen wir die Kisten ___packen. | aus | ab, er, zer
    Kannst du ein Geheimnis für dich ___halten? | be | ver, er, ent
    Der Koch hat die Kartoffeln zu Brei ___stampft. | zer | be, er, ent
    Für das Fest haben wir den Saal mit Girlanden ___ziert. | ver | be, ent, zer
    Der Löffel ist weich, man kann ihn leicht ___biegen. | ver | be, er, ent
    Der Weg war gesperrt, deshalb mussten wir einen ___weg nehmen. | Um | Be, Zer, Ent
  `).map(([s, a, f]) => ({ id: s, s, a, f: words(f) }));

  /** Aus einem Wort ein Nomen machen: Wort | Nomen | falsche Bildungen (es gibt sie nicht) */
  D.nachNomen = tabelle(`
    frei | Freiheit | Freikeit, Freischaft, Freinis
    krank | Krankheit | Krankkeit, Krankung, Kranknis
    klug | Klugheit | Klugkeit, Klugung, Klugnis
    schön | Schönheit | Schönkeit, Schönnis, Schönschaft
    dunkel | Dunkelheit | Dunkelkeit, Dunkelschaft, Dunkelnis
    frech | Frechheit | Frechkeit, Frechung, Frechnis
    faul | Faulheit | Faulkeit, Faulschaft, Faultum
    gesund | Gesundheit | Gesundkeit, Gesundnis, Gesundschaft
    sicher | Sicherheit | Sicherkeit, Sichernis, Sicherschaft
    zufrieden | Zufriedenheit | Zufriedenkeit, Zufriedenung, Zufriedennis
    sauber | Sauberkeit | Sauberheit, Sauberung, Saubernis
    tapfer | Tapferkeit | Tapferheit, Tapferung, Tapfernis
    fröhlich | Fröhlichkeit | Fröhlichheit, Fröhlichung, Fröhlichnis
    ehrlich | Ehrlichkeit | Ehrlichheit, Ehrlichung, Ehrlichschaft
    einsam | Einsamkeit | Einsamheit, Einsamung, Einsamnis
    dankbar | Dankbarkeit | Dankbarheit, Dankbarung, Dankbarnis
    heizen | Heizung | Heizheit, Heizkeit, Heiznis
    landen | Landung | Landheit, Landkeit, Landnis
    wohnen | Wohnung | Wohnheit, Wohnkeit, Wohnnis
    üben | Übung | Übheit, Übkeit, Übnis
    zeichnen | Zeichnung | Zeichenheit, Zeichenkeit, Zeichennis
    hoffen | Hoffnung | Hoffheit, Hoffkeit, Hoffschaft
    erleben | Erlebnis | Erlebung, Erlebheit, Erlebkeit
    geheim | Geheimnis | Geheimkeit, Geheimung, Geheimschaft
    finster | Finsternis | Finsterkeit, Finsterung, Finsterschaft
    reich | Reichtum | Reichheit, Reichkeit, Reichung
    Freund | Freundschaft | Freundheit, Freundkeit, Freundung
    Nachbar | Nachbarschaft | Nachbarheit, Nachbarkeit, Nachbarung
  `).map(([w, a, f]) => ({ id: w, w, a, f: words(f) }));
  /** Neues Wort und Wortart: Wort | Nachsilbe | neues Wort | Wortart | Probe */
  D.nachArt = tabelle(`
    Sand | ig | sandig | A | ein … Schuh
    Wolke | ig | wolkig | A | ein … Himmel
    Salz | ig | salzig | A | eine … Suppe
    Mut | ig | mutig | A | ein … Ritter
    Freund | lich | freundlich | A | ein … Gruß
    Sport | lich | sportlich | A | ein … Kind
    Ende | los | endlos | A | eine … Straße
    Fehler | los | fehlerlos | A | ein … Text
    Wunder | bar | wunderbar | A | ein … Tag
    essen | bar | essbar | A | ein … Pilz
    lesen | bar | lesbar | A | eine … Schrift
    sparen | sam | sparsam | A | ein … Mensch
    heilen | sam | heilsam | A | ein … Tee
    Kind | isch | kindisch | A | ein … Streit
    heizen | ung | Heizung | N | die … im Zimmer
    klug | heit | Klugheit | N | die … der Eule
    tapfer | keit | Tapferkeit | N | die … des Ritters
    geheim | nis | Geheimnis | N | das … der Höhle
    Freund | schaft | Freundschaft | N | die … der beiden
    reich | tum | Reichtum | N | der … des Königs
    backen | er | Bäcker | N | der … im Dorf
    malen | er | Maler | N | der … im Atelier
  `).map(([w, e, neu, c, probe]) => ({ id: w + e, w, e, neu, c, probe }));
  /** Nomen bauen: Satz mit {} | Wortstamm | Nachsilbe | andere Stämme | andere Nachsilben | Hinweis */
  D.nomenBau = tabelle(`
    Alle freuen sich über die {}. | Sauber | keit | Mut, Kraft | heit, ung | Das Nomen gehört zu einem Adjektiv, das „ohne Schmutz“ bedeutet.
    Zum Glück ist die {} bald vorbei. | Krank | heit | Arzt, Bett | keit, ung | Das Nomen gehört zu dem Gegenteil von „gesund“.
    Das Flugzeug setzt zur {} an. | Land | ung | Pilot, Wolke | heit, nis | Was macht ein Flugzeug am Ende des Flugs?
    Im Winter wärmt uns die {}. | Heiz | ung | Ofen, Kamin | heit, keit | Was tut man, wenn es im Zimmer kalt ist?
    In der {} sieht man die Sterne gut. | Dunkel | heit | Mond, Stern | keit, ung | Das Nomen gehört zu dem Gegenteil von „hell“.
    Für seine {} bekommt der Ritter einen Orden. | Tapfer | keit | Ritter, Schwert | ung, nis | Wie ist jemand, der viel wagt?
    Unsere {} hält schon seit der ersten Klasse. | Freund | schaft | Schul, Spiel | heit, nis | Was verbindet zwei, die sich gern mögen?
    Verrate niemandem unser {}! | Geheim | nis | Flüster, Leise | heit, ung | Das Nomen gehört zu einem Adjektiv, das „niemand soll es wissen“ bedeutet.
    Die {} hat vier Zimmer. | Wohn | ung | Haus, Zimmer | heit, nis | Was macht man in einem Zuhause?
    Der Ritt auf dem Kamel war ein tolles {}. | Erleb | nis | Kamel, Reis | keit, heit | Es gehört zu einem Verb: Was macht man bei einem Abenteuer?
    Oma lobt meine {}. | Ehrlich | keit | Lüge, Lob | heit, ung | Das Nomen gehört zu einem Adjektiv, das „ohne zu lügen“ bedeutet.
    Nach der Reise genießt sie die {} zu Hause. | Gemütlich | keit | Sofa, Kissen | heit, nis | Wie ist es in einem Zimmer mit Sofa und Kerzen?
    Der Forscher hat eine kluge {} gebaut. | Erfind | ung | Labor, Klug | keit, nis | Was macht jemand, der sich etwas Neues ausdenkt?
    Auf der {} siehst du ein altes Schloss. | Zeichn | ung | Schloss, Pinsel | heit, keit | Was macht man mit einem Bleistift auf Papier?
    Der König teilt seinen {} mit den Armen. | Reich | tum | Gold, Krone | heit, keit | Das Nomen gehört zu dem Gegenteil von „arm“.
    Die ganze {} feiert ein Straßenfest. | Nachbar | schaft | Haus, Zaun | heit, nis | Wer wohnt gleich nebenan?
    Nach dem Unfall geht es um seine {}. | Gesund | heit | Pflaster, Arzt | keit, nis | Das Nomen gehört zu dem Gegenteil von „krank“.
    Nach drei Stunden {} klappt das Kunststück. | Üb | ung | Spiel, Trick | heit, keit | Was macht man, um etwas besser zu können?
    Die {} der Pfauenfedern verzaubert alle. | Schön | heit | Feder, Pfau | keit, ung | Das Nomen gehört zu dem Gegenteil von „hässlich“.
  `).map(([s, a, e, st, en, tipp]) => ({ id: s, s, a, e, st: words(st), en: words(en), tipp }));

  /** Vorsilbe ändert die Bedeutung: Satz | richtig | falsch | Hinweis */
  D.bedeutung = tabelle(`
    Tim hat lange nicht geübt und das Jonglieren ___. | verlernt | erlernt, gelernt, angelernt | Kann Tim es jetzt noch?
    Der Sommer ist vorbei, die Rosen sind längst ___. | verblüht | aufgeblüht, erblüht, angeblüht | Sieht man die Blüten jetzt noch?
    Ich habe die Tür ___. Jetzt kommt niemand mehr herein. | verschlossen | aufgeschlossen, erschlossen, angeschlossen | Ist die Tür jetzt offen oder zu?
    Oma hat für die Feier ___. Sie kann leider nicht kommen. | abgesagt | zugesagt, angesagt, vorgesagt | Kommt Oma oder kommt sie nicht?
    Der Händler hat uns das alte Rad ___. Jetzt gehört es uns. | verkauft | abgekauft, eingekauft, aufgekauft | Wer hatte das Rad vorher, wer hat es jetzt?
    Ich habe mich beim Vorlesen ___ und beginne die Zeile noch einmal. | verlesen | vorgelesen, durchgelesen, ausgelesen | War das Lesen richtig oder ist ein Fehler passiert?
    Gestern sind wir in die neue Wohnung ___. | eingezogen | ausgezogen, angezogen, abgezogen | Wohnen wir ab jetzt darin oder nicht mehr?
    Der Vogel hatte Angst und ist ___. | weggeflogen | hergeflogen, angeflogen, eingeflogen | Ist der Vogel noch da?
    Das Licht blendet. Kannst du es bitte ___? | ausschalten | einschalten, anschalten, verschalten | Soll es danach hell sein oder dunkel?
    Das Baby ist endlich ___. Bitte seid leise! | eingeschlafen | ausgeschlafen, verschlafen, überschlafen | Beginnt der Schlaf gerade oder endet er?
    Ich habe den Wecker nicht gehört und leider ___. | verschlafen | eingeschlafen, vorgeschlafen, überschlafen | Ist das Aufstehen gelungen oder ging etwas schief?
    Die Fahrt war lang, aber jetzt sind wir endlich ___. | angekommen | verkommen, vorgekommen, aufgekommen | Sind wir noch unterwegs oder am Ziel?
    Der Verkäufer hat sich ___ und mir zu wenig Geld zurückgegeben. | verzählt | gezählt, abgezählt, aufgezählt | War das Zählen richtig?
    Wir haben den Ausflug ___, weil es stürmt. Wir fahren nächste Woche. | verschoben | geschoben, angeschoben, weggeschoben | Findet der Ausflug heute statt oder später?
    Das Ei ist auf den Boden gefallen und ___. | zerbrochen | eingebrochen, ausgebrochen, abgebrochen | Das Ei liegt in vielen Stücken da.
  `).map(([s, a, f, h]) => ({ id: s, s, a, f: words(f), h }));
  /** „ohne …“: Umschreibung | richtig | falsch */
  /* + = auch zum Selbstschreiben: Dort gibt es kein zweites Wort (endlos und unendlich, geräuschlos und lautlos) */
  D.los = tabelle(`
    ohne Wolken | wolkenlos+ | wolkig, bewölkt
    ohne Fehler | fehlerlos+ | fehlerhaft, verfehlt
    ohne Worte | wortlos+ | wörtlich, wortreich
    ohne Schlaf | schlaflos+ | schläfrig, verschlafen
    ohne Ende | endlos | endlich, beendet
    ohne Hilfe | hilflos+ | hilfreich, behilflich
    ohne Farbe | farblos+ | farbig, gefärbt
    ohne Haare | haarlos+ | haarig, behaart
    ohne Zähne | zahnlos+ | gezahnt, verzahnt
    ohne Geschmack | geschmacklos | geschmackvoll, schmackhaft
    ohne Mühe | mühelos+ | mühsam, bemüht
    ohne Grenzen | grenzenlos+ | begrenzt, angrenzend
    ohne Mut | mutlos+ | mutig, ermutigt
    ohne Kraft | kraftlos+ | kräftig, kraftvoll
    ohne Geräusch | geräuschlos | geräuschvoll, rauschend
    ohne Schmerzen | schmerzlos+ | schmerzhaft, schmerzlich
  `).map(([w, a, f]) => ({ id: a.replace('+', ''), w, a: a.replace('+', ''), tippen: /\+$/.test(a), f: words(f) }));
  /** Gegenteil mit un- */
  D.un = words('glücklich, sichtbar, freundlich, bekannt, ehrlich, sicher, pünktlich, gerecht, fair, vorsichtig, zufrieden, höflich, reif, klar, wichtig, beliebt, bequem, deutlich, geduldig, schuldig');

  /** Zusammensetzungen: Teil 1 | Teil 2 | Wort | Geschlecht oder A oder V | Geschlecht von Teil 1 (v = Verb, a = Adjektiv) */
  D.zusammen = tabelle(`
    Garten | Tor | Gartentor | n | m
    Haus | Tür | Haustür | f | n
    Schule | Hof | Schulhof | m | f
    Hand | Tuch | Handtuch | n | f
    Fußball | Mannschaft | Fußballmannschaft | f | m
    Regen | Jacke | Regenjacke | f | m
    Sonne | Schirm | Sonnenschirm | m | f
    Zahn | Bürste | Zahnbürste | f | m
    Buch | Handlung | Buchhandlung | f | n
    Tasche | Messer | Taschenmesser | n | f
    Apfel | Kompott | Apfelkompott | n | m
    Suppe | Teller | Suppenteller | m | f
    Brief | Marke | Briefmarke | f | m
    Wasser | Hahn | Wasserhahn | m | n
    Straße | Schild | Straßenschild | n | f
    Schnee | Kugel | Schneekugel | f | m
    Bild | Schirm | Bildschirm | m | n
    Käse | Brot | Käsebrot | n | m
    Eis | Diele | Eisdiele | f | n
    Woche | Tag | Wochentag | m | f
    Winter | Nacht | Winternacht | f | m
    Papier | Korb | Papierkorb | m | n
    Kartoffel | Feuer | Kartoffelfeuer | n | f
    Mond | Licht | Mondlicht | n | m
    hoch | Haus | Hochhaus | n | a
    schreiben | Tisch | Schreibtisch | m | v
    kühl | Schrank | Kühlschrank | m | a
    schwimmen | Bad | Schwimmbad | n | v
    rennen | Strecke | Rennstrecke | f | v
    alt | Papier | Altpapier | n | a
    parken | Platz | Parkplatz | m | v
    braten | Pfanne | Bratpfanne | f | v
    Zucker | süß | zuckersüß | A | m
    Haus | hoch | haushoch | A | n
    Feder | leicht | federleicht | A | f
    Stein | hart | steinhart | A | m
    Eis | kalt | eiskalt | A | n
    Gras | grün | grasgrün | A | n
    Blitz | schnell | blitzschnell | A | m
    Butter | weich | butterweich | A | f
    Himmel | blau | himmelblau | A | m
    Kugel | rund | kugelrund | A | f
    Glas | klar | glasklar | A | n
    Bär | stark | bärenstark | A | m
    Messer | scharf | messerscharf | A | n
    Riese | groß | riesengroß | A | m
    Stock | dunkel | stockdunkel | A | m
    hoch | heben | hochheben | V | a
    fest | halten | festhalten | V | a
    Heim | kommen | heimkommen | V | n
    Teil | nehmen | teilnehmen | V | m
    frei | lassen | freilassen | V | a
    still | sitzen | stillsitzen | V | a
    kennen | lernen | kennenlernen | V | v
    wach | rütteln | wachrütteln | V | a
    krank | melden | krankmelden | V | a
    schief | gehen | schiefgehen | V | a
  `).map(([a, b, w, g, g1]) => ({ id: w, a, b, w, g, g1 }));
  /** Was ist …? Frage | richtig | falsch | falsch */
  D.wasIst = tabelle(`
    eine Hausschuhtasche | eine Tasche für Hausschuhe | ein Schuh mit einer Tasche | ein Haus für Taschen
    ein Blumentopf | ein Topf für Blumen | eine Blume aus Ton | eine Blume, die im Topf wächst
    eine Topfblume | eine Blume, die im Topf wächst | ein Topf für Blumen | ein Topf mit Blumenmuster
    eine Spielkarte | eine Karte zum Spielen | ein Spiel mit vielen Karten | ein Plan vom Spielplatz
    ein Kartenspiel | ein Spiel mit Karten | eine einzelne Karte | ein Halter für Karten
    eine Hühnersuppe | eine Suppe aus Huhn | ein Huhn, das Suppe frisst | ein Teller für Hühner
    eine Taschenuhr | eine Uhr für die Tasche | eine Tasche für Uhren | eine Tasche mit einem Zifferblatt
    ein Fensterputzer | jemand, der Fenster putzt | ein Fenster, das sauber ist | ein Putz neben dem Fenster
    eine Holzkiste | eine Kiste aus Holz | Holz in einer Kiste | ein Holz, das wie eine Kiste aussieht
    ein Vogelhaus | ein Haus für Vögel | ein Vogel, der im Haus lebt | ein Haus, das fliegen kann
    ein Hausschuh | ein Schuh für das Haus | ein Haus für Schuhe | ein Haus in Form eines Schuhs
    eine Turmuhr | eine Uhr an einem Turm | ein Turm aus Uhren | ein kleiner Turm auf einer Uhr
    ein Uhrturm | ein Turm mit einer Uhr | eine Uhr in Form eines Turms | eine Uhr, die turmhoch hängt
    ein Milchzahn | ein Zahn, der bei Kindern ausfällt | eine Milch für die Zähne | ein Becher für Milch
  `).map(([w, a, b, c]) => ({ id: w, w, a, f: [b, c] }));

  /** Wort aus drei Bausteinen: Satz | Vorsilbe Stamm Nachsilbe | andere Vorsilben | andere Stämme | andere Nachsilben | Hinweis */
  D.dreiteilig = tabelle(`
    Was man bezahlen kann, ist {}. | be zahl bar | ver, ent | zeig, lauf | lich, ung | Eine Nachsilbe bedeutet „das kann man machen“.
    Wer nicht aufpasst, ist {}. | un aufmerk sam | ver, be | aufsteh, aufräum | lich, bar | Bilde zuerst das Wort für jemanden, der gut aufpasst. Dann kehre es um.
    Was man kaum glauben kann, ist {}. | un glaub lich | ver, be | trau, wahr | sam, ig | Eine Vorsilbe bedeutet „nicht“.
    Ein Tag, den man nie vergisst, ist {}. | un vergess lich | be, ent | denk, erinner | sam, ig | Eine Vorsilbe bedeutet „nicht“.
    Was man nicht sehen kann, ist {}. | un sicht bar | be, ent | blick, seh | lich, sam | Bilde zuerst das Wort für etwas, das man sehen kann.
    Zwei Freunde, die immer zusammen sind, sind {}. | un trenn bar | zer, be | reiß, kleb | lich, sam | Kann man die beiden auseinanderbringen?
    Unsere Mannschaft gewinnt jedes Spiel, sie ist {}. | un schlag bar | zer, be | sieg, lauf | lich, sam | Kann jemand diese Mannschaft schlagen?
    Der Torwart konnte den Schuss nicht fangen, der Ball war {}. | un halt bar | ver, be | wurf, schuss | lich, sam | Kann man diesen Ball halten?
    Vorsicht mit dem Glas, es ist {}. | zer brech lich | un, ent | reiß, fall | sam, ig | Was passiert mit dem Glas, wenn es hinfällt?
    Wer immer hält, was er verspricht, ist {}. | ver läss lich | zer, ent | halt, sprech | bar, sam | Auf so jemanden kann man sich verlassen.
    Wer ständig zu spät kommt, ist {}. | un pünkt lich | be, ver | uhr, spät | sam, bar | Bilde zuerst das Wort für jemanden, der rechtzeitig kommt.
    Wer nie grüßt und immer schimpft, ist {}. | un freund lich | be, ent | gruß, feind | sam, bar | Bilde zuerst das Wort für jemanden, der nett ist.
    Ein Regenwurm beißt nicht, er ist {}. | un gefähr lich | be, ver | wurm, droh | sam, bar | Droht hier eine Gefahr?
    Wer beim Spielen mogelt, ist {}. | un ehr lich | ver, ent | spiel, lüg | sam, bar | Bilde zuerst das Wort für jemanden, der die Wahrheit sagt.
    Vor der Prüfung schläft Lea schlecht, sie ist {}. | un ruh ig | be, zer | schlaf, still | bar, lich | Bilde zuerst das Wort für jemanden, der ganz gelassen ist.
    Wer nicht warten kann, ist {}. | un geduld ig | be, ver | eil, wart | sam, bar | Bilde zuerst das Wort für jemanden, der gut warten kann.
    Wer rennt, ohne auf den Weg zu achten, ist {}. | un vorsicht ig | be, ent | renn, stolper | sam, lich | Bilde zuerst das Wort für jemanden, der gut aufpasst.
    Der Gärtner war es nicht, er ist {}. | un schuld ig | be, ver | tat, dieb | sam, bar | Hat der Gärtner es getan oder nicht?
    Diese Schrift ist ganz krakelig, sie ist {}. | un les bar | ver, zer | schreib, buchstab | sam, ig | Kann man diese Schrift lesen?
    Wer hingefallen ist, hat vielleicht eine {}. | Ver letz ung | Be, Ent | knie, schmerz | heit, nis | Es gehört zu einem Verb: Was ist mit dem Knie passiert?
    Wer jemandem wehgetan hat, bittet um {}. | Ent schuldig ung | Zer, Ver | fehler, streit | heit, nis | Was sagt man, wenn einem etwas leidtut?
    Das Telefon war eine wichtige {}. | Er find ung | Ver, Zer | denk, mach | heit, nis | Was macht jemand, der sich etwas Neues ausdenkt?
    Wer den Hund findet, bekommt eine {}. | Be lohn ung | Ver, Zer | geld, dank | heit, nis | Man bekommt sie, weil man etwas Gutes getan hat.
    Der Zug kommt zu spät, er hat {}. | Ver spät ung | Be, Zer | früh, uhr | heit, nis | Der Wortstamm sagt, wie der Zug kommt.
    Die Forscherin macht eine wichtige {}. | Ent deck ung | Zer, Miss | seh, forsch | heit, nis | Was macht man, wenn man etwas Unbekanntes findet?
    Das Geschenk steckt in einer bunten {}. | Ver pack ung | Zer, Miss | papier, schenk | heit, nis | Was macht man mit einem Geschenk, bevor man es übergibt?
    Mit einer genauen {} findest du das Haus. | Be schreib ung | Zer, Miss | zeig, such | heit, nis | Was macht man, wenn man genau sagt, wie etwas aussieht?
    Ich verstehe das nicht. Kannst du mir eine {} geben? | Er klär ung | Zer, Miss | versteh, sag | heit, nis | Was hilft, wenn man etwas nicht verstanden hat?
    Im Theater beginnt um acht Uhr die {}. | Vor stell ung | Zer, Miss | bühn, spiel | heit, nis | So heißt das, was die Zuschauer auf der Bühne sehen.
    Wer lange sitzt, braucht danach {}. | Be weg ung | Zer, Miss | renn, sport | heit, nis | Was fehlt dem Körper, wenn man lange stillsitzt?
    Wir haben uns falsch verstanden, es war ein {}. | Miss verständ nis | Ent, Zer | irr, fehler | ung, heit | Eine Vorsilbe drückt aus, dass etwas schiefgeht.
    Ohne {} der Eltern darf ich nicht mitfahren. | Er laub nis | Zer, Miss | darf, wunsch | heit, keit | Die Eltern müssen vorher Ja sagen.
    Der Ritt auf dem Kamel war ein tolles {}. | Er leb nis | Zer, Miss | reit, kamel | heit, keit | Es gehört zu einem Verb: Was macht man bei einem Abenteuer?
    Er zittert vor {}. | Un sicher heit | Ent, Zer | mut, angst | keit, ung | Wie fühlt man sich, wenn man nicht weiß, was richtig ist?
    Ein Rätsel, das niemand lösen kann, ist {}. | un lös bar | be, zer | frag, knack | sam, ig | Kann man es lösen?
    Ein Pilz, den man nicht essen darf, ist {}. | un genieß bar | be, ver | koch, pflück | lich, sam | Kann man ihn genießen?
    Wer sich nichts merken kann, ist {}. | ver gess lich | zer, ent | denk, merk | bar, sam | Was passiert mit den Dingen, die man sich merken wollte?
    Schmutziges Wasser ist {}. | un trink bar | be, ver | saft, schlamm | lich, sam | Kann man dieses Wasser trinken?
    Wer im Bus für niemanden aufsteht, ist {}. | un höf lich | be, ver | sitz, bus | sam, bar | Bilde zuerst das Wort für jemanden, der sich gut benimmt.
    Die Nachbarn vertragen sich wieder. Endlich gibt es eine {}. | Ver söhn ung | Zer, Miss | streit, frieden | heit, nis | Was folgt auf einen Streit, wenn sich alle wieder vertragen?
    Meine {} an den Urlaub ist noch frisch. | Er inner ung | Zer, Miss | denk, foto | heit, nis | Was bleibt im Kopf, wenn etwas lange vorbei ist?
  `).map(([s, w, v, st, n, tipp]) => ({ id: s, s, t: w.split(' '), v: words(v), st: words(st), n: words(n), tipp }));

  /** Wortfamilie im Text: je Wort ein Satz, in den nur dieses Wort der Familie passt. Das erste Wort gibt der Familie den Namen.
      wort! = auch zum Selbstschreiben, dahinter Wörter der Familie, die dort ebenso richtig sind */
  D.bautexte = lines(`
    Glück = Wir wünschen dir viel § für die Prüfung. | glücklich!überglücklich = Lea strahlt vor Freude, sie ist §. | unglücklich! = Nach der Niederlage weint Tom, er ist §. | beglücken = Mit dem Lied will Paul seine Oma §.
    Kraft = Mit letzter § erreicht sie das Ziel. | kräftig!kraftvoll = Der Ringer hat starke Muskeln, er ist §. | kraftlos!entkräftet = Der kranke Vogel ist müde und §. | bekräftigen = Mit einem Handschlag § wir unser Versprechen.
    Mut = Für den Sprung vom Turm braucht sie viel §. | mutig! = Die Ritterin hat keine Angst, sie ist §. | mutlos!entmutigt = Nach vier Niederlagen ist das Team traurig und §. | ermutigen! = Vor dem Auftritt will ich meinen Freund §.
    Freund = Paul ist mein bester §. | freundlich! = Die Verkäuferin lächelt, sie ist §. | unfreundlich! = Der Mann schimpft und grüßt nie, er ist §. | Freundschaft! = Unsere § hält schon viele Jahre.
    Schlaf = Ein Baby braucht viel §. | schläfrig = Mia gähnt, ihr fallen die Augen zu, sie ist §. | schlaflos! = Er machte kein Auge zu und lag § im Bett. | einschlafen!schlafen/durchschlafen = Ohne Nachtlicht kann mein Bruder nicht §.
    Wolke = Vor der Sonne steht eine dunkle §. | wolkig!bewölkt = Heute sieht man kaum blauen Himmel, es ist §. | wolkenlos!unbewölkt = Der Himmel ist überall strahlend blau, er ist §. | bewölken = Am Abend soll sich der Himmel wieder §.
    Farbe = Welche § hat dein Rad? | farbig! = Das Foto ist nicht schwarz-weiß, sondern §. | farblos! = Wasser ist durchsichtig und §. | färben! = Vor Ostern § wir Eier.
    Hilfe = Er rief laut um §. | hilfsbereit = Nina packt immer mit an, sie ist §. | hilflos! = Der Käfer liegt auf dem Rücken und zappelt §. | helfen! = Kannst du mir heute §?
    Gefahr = Auf dem dünnen Eis droht §. | gefährlich! = Spiele nicht mit Feuer, das ist §. | ungefährlich! = Die Schlange hat kein Gift, sie ist §. | gefährden! = Wer Steine wirft, kann andere §.
    Ruhe = Im Lesezimmer herrscht §. | ruhig! = Das Meer hat heute keine Wellen, es ist §. | unruhig!beunruhigt = Vor dem Gewitter laufen die Pferde hin und her, sie sind §. | beruhigen! = Der Vater will das weinende Baby §.
    Durst = Nach dem Rennen habe ich großen §. | durstig! = Die Pferde trinken gierig, sie sind §. | verdursten! = Ohne Regen würden die Tiere in der Wüste §. | durstlöschend = Kalter Tee ist im Sommer §.
    Gift = In diesem Pilz steckt §. | giftig! = Iss diese Beeren nicht, sie sind §. | ungiftig! = Diese Farbe darf sogar ein Baby in den Mund nehmen, sie ist §. | vergiften! = Im Märchen will die Königin das Mädchen §.
    Wunder = Niemand wurde verletzt, das ist ein §. | wunderbar!wundervoll/wunderschön = Der Urlaub war herrlich, einfach §. | bewundern! = Alle Zuschauer § die Turnerin. | verwundert = Tim macht große Augen und schaut § auf das leere Glas.
    Zahl = Die Sieben ist meine liebste §. | zählen! = Der Papagei kann schon bis drei §. | bezahlen!zahlen = An der Kasse müssen wir das Buch §. | zahllos = Die Sterne am Himmel sind §.
    Spiel = Das § endete drei zu zwei. | Spieler! = Der beste § schoss drei Tore. | spielen! = Nach der Schule wollen wir Karten §. | verspielt! = Das Kätzchen jagt jeden Ball, es ist §.
    Dank = Nimm als § diese Blumen. | dankbar! = Sie freut sich über die Hilfe und ist sehr §. | undankbar! = Er nimmt das Geschenk und mault nur, er ist §. | bedanken! = Für das Paket will ich mich §.
  `).map((z) => { const s = z.split('|').map((x) => x.split('=').map((y) => y.trim())).map(([w, t]) => { const [wort, auch] = w.split('!'); return { w: wort, t, auch: auch == null ? null : auch.split('/').filter(Boolean) }; }); return { id: s[0].w, s }; });
})();
