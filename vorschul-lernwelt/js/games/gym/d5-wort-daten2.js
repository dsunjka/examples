/* ==========================================================================
   Station „Wortarten-Sortierer“ (D5.1): Daten Teil 2 – Formen (Deklination, Steigerung, Zeitenfolge), Wortbildung, Wortfamilien, Wortschatz.
   Nach d5-wort-daten.js einbinden. Alles von Hand geschrieben.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const D = LT.gym.d5wort.daten;
  const lines = (s) => s.split('\n').map((x) => x.trim()).filter(Boolean);
  const words = (s) => s.split(/[\s,]+/).filter(Boolean);
  const cells = (s) => lines(s).map((x) => x.split('|').map((y) => y.trim()));

  /* ======================= Nomen =======================
     Nominativ Sg. | Genus | Klasse | Genitiv Sg. (weitere übliche Form nach /) | Dativ Sg. | Akkusativ Sg. | Nominativ Pl. | Dativ Pl. | passende Adjektive
     Klasse: P Person, T Tier, G großes Ding, K kleines Ding. Im Plural sind Nominativ, Genitiv und Akkusativ gleich. */
  D.nomen = cells(`
    Bruder | m | P | Bruders | Bruder | Bruder | Brüder | Brüdern | klein, lustig, klug, stolz, müde
    Neffe | m | P | Neffen | Neffen | Neffen | Neffen | Neffen | klein, lustig, neugierig, nett
    Junge | m | P | Jungen | Jungen | Jungen | Jungen | Jungen | klein, mutig, klug, müde, schüchtern
    Held | m | P | Helden | Helden | Helden | Helden | Helden | mutig, jung, müde, stolz
    Prinz | m | P | Prinzen | Prinzen | Prinzen | Prinzen | Prinzen | jung, stolz, faul, schüchtern
    Riese | m | P | Riesen | Riesen | Riesen | Riesen | Riesen | alt, müde, freundlich, wütend
    Kapitän | m | P | Kapitäns | Kapitän | Kapitän | Kapitäne | Kapitänen | alt, mutig, müde, klug
    Zauberer | m | P | Zauberers | Zauberer | Zauberer | Zauberer | Zauberern | alt, klug, geheimnisvoll, stolz
    Detektiv | m | P | Detektivs | Detektiv | Detektiv | Detektive | Detektiven | jung, klug, neugierig, berühmt
    Schwester | f | P | Schwester | Schwester | Schwester | Schwestern | Schwestern | klein, lustig, klug, müde
    Freundin | f | P | Freundin | Freundin | Freundin | Freundinnen | Freundinnen | neu, lustig, klug, nett
    Königin | f | P | Königin | Königin | Königin | Königinnen | Königinnen | alt, klug, stolz, freundlich
    Ärztin | f | P | Ärztin | Ärztin | Ärztin | Ärztinnen | Ärztinnen | jung, freundlich, müde, klug
    Pilotin | f | P | Pilotin | Pilotin | Pilotin | Pilotinnen | Pilotinnen | jung, mutig, berühmt, müde
    Hexe | f | P | Hexe | Hexe | Hexe | Hexen | Hexen | alt, klug, wütend, geheimnisvoll
    Kind | n | P | Kindes/Kinds | Kind | Kind | Kinder | Kindern | klein, müde, lustig, schüchtern
    Mädchen | n | P | Mädchens | Mädchen | Mädchen | Mädchen | Mädchen | klein, mutig, klug, lustig
    Hund | m | T | Hundes/Hunds | Hund | Hund | Hunde | Hunden | alt, klein, hungrig, schwarz, neugierig
    Löwe | m | T | Löwen | Löwen | Löwen | Löwen | Löwen | alt, hungrig, wild, müde
    Bär | m | T | Bären | Bären | Bären | Bären | Bären | groß, hungrig, braun, müde
    Affe | m | T | Affen | Affen | Affen | Affen | Affen | klein, frech, neugierig, wild
    Elefant | m | T | Elefanten | Elefanten | Elefanten | Elefanten | Elefanten | groß, alt, durstig, grau
    Hase | m | T | Hasen | Hasen | Hasen | Hasen | Hasen | klein, scheu, braun, schnell
    Wolf | m | T | Wolfes/Wolfs | Wolf | Wolf | Wölfe | Wölfen | grau, hungrig, jung, scheu
    Vogel | m | T | Vogels | Vogel | Vogel | Vögel | Vögeln | bunt, klein, scheu, selten
    Igel | m | T | Igels | Igel | Igel | Igel | Igeln | klein, hungrig, müde, scheu
    Katze | f | T | Katze | Katze | Katze | Katzen | Katzen | schwarz, neugierig, faul, klein
    Maus | f | T | Maus | Maus | Maus | Mäuse | Mäusen | klein, grau, scheu, frech
    Eule | f | T | Eule | Eule | Eule | Eulen | Eulen | alt, klug, weiß, scheu
    Ziege | f | T | Ziege | Ziege | Ziege | Ziegen | Ziegen | weiß, frech, hungrig, jung
    Pferd | n | T | Pferdes/Pferds | Pferd | Pferd | Pferde | Pferden | braun, schnell, scheu, alt
    Kamel | n | T | Kamels | Kamel | Kamel | Kamele | Kamelen | alt, durstig, müde, braun
    Turm | m | G | Turmes/Turms | Turm | Turm | Türme | Türmen | alt, hoch, schief, grau
    Baum | m | G | Baumes/Baums | Baum | Baum | Bäume | Bäumen | alt, hoch, krumm, riesig
    Palast | m | G | Palastes/Palasts | Palast | Palast | Paläste | Palästen | alt, weiß, riesig, prächtig
    Brücke | f | G | Brücke | Brücke | Brücke | Brücken | Brücken | alt, neu, schmal, hoch
    Insel | f | G | Insel | Insel | Insel | Inseln | Inseln | klein, einsam, grün, geheimnisvoll
    Burg | f | G | Burg | Burg | Burg | Burgen | Burgen | alt, riesig, geheimnisvoll, grau
    Höhle | f | G | Höhle | Höhle | Höhle | Höhlen | Höhlen | dunkel, riesig, geheimnisvoll, alt
    Schiff | n | G | Schiffes/Schiffs | Schiff | Schiff | Schiffe | Schiffen | alt, neu, weiß, riesig
    Haus | n | G | Hauses | Haus | Haus | Häuser | Häusern | alt, klein, schief, gelb
    Schloss | n | G | Schlosses | Schloss | Schloss | Schlösser | Schlössern | alt, prächtig, riesig, weiß
    Zelt | n | G | Zeltes/Zelts | Zelt | Zelt | Zelte | Zelten | neu, grün, klein, rot
    Schlüssel | m | K | Schlüssels | Schlüssel | Schlüssel | Schlüssel | Schlüsseln | alt, klein, rostig, schwer
    Koffer | m | K | Koffers | Koffer | Koffer | Koffer | Koffern | alt, schwer, rot, neu
    Truhe | f | K | Truhe | Truhe | Truhe | Truhen | Truhen | alt, schwer, klein, geheimnisvoll
    Trompete | f | K | Trompete | Trompete | Trompete | Trompeten | Trompeten | alt, neu, laut, teuer
    Buch | n | K | Buches/Buchs | Buch | Buch | Bücher | Büchern | alt, dick, neu, geheimnisvoll
    Fahrrad | n | K | Fahrrads/Fahrrades | Fahrrad | Fahrrad | Fahrräder | Fahrrädern | neu, rot, alt, schnell
  `).map((c) => ({ id: c[0], nom: c[0], g: c[1], cls: c[2], gen: c[3].split('/'), dat: c[4], akk: c[5], pl: c[6], dpl: c[7], adj: words(c[8]) }));
  /** Adjektive, deren Stamm sich beim Beugen ändert */
  D.adjStamm = { müde: 'müd', dunkel: 'dunkl', hoch: 'hoh', teuer: 'teur' };

  /** Satzrahmen: Kasus | Klassen | Satz mit § | Frage, mit der man den Kasus findet | (Nomen, die nicht passen). {a/b}: Einzahl/Mehrzahl des Verbs. */
  D.rahmen = cells(`
    Nominativ | P | § {öffnet/öffnen} die schwere Tür. | Wer oder was öffnet die schwere Tür?
    Nominativ | P | § {sucht/suchen} einen Ausweg. | Wer oder was sucht einen Ausweg?
    Nominativ | P | § {lacht/lachen} über den Witz. | Wer oder was lacht über den Witz?
    Nominativ | P | Am Fenster {steht/stehen} §. | Wer oder was steht am Fenster?
    Nominativ | P | Das Geheimnis {kennt/kennen} nur §. | Wer oder was kennt das Geheimnis?
    Nominativ | P | Morgen {kommt/kommen} § zu Besuch. | Wer oder was kommt zu Besuch?
    Nominativ | T | § {schläft/schlafen} unter dem Baum. | Wer oder was schläft unter dem Baum?
    Nominativ | T | § {trinkt/trinken} aus dem Bach. | Wer oder was trinkt aus dem Bach?
    Nominativ | T | Hinter dem Busch {sitzt/sitzen} §. | Wer oder was sitzt hinter dem Busch?
    Nominativ | T | § {läuft/laufen} über die Wiese. | Wer oder was läuft über die Wiese?
    Nominativ | T | Dort drüben {frisst/fressen} §. | Wer oder was frisst dort drüben?
    Nominativ | G | Im Nebel {erscheint/erscheinen} §. | Wer oder was erscheint im Nebel?
    Nominativ | G | Auf dem Foto {ist/sind} § zu sehen. | Wer oder was ist auf dem Foto zu sehen?
    Nominativ | K | § {gehört/gehören} meiner Tante. | Wer oder was gehört meiner Tante?
    Nominativ | K | Im Schuppen {verstaubt/verstauben} §. | Wer oder was verstaubt im Schuppen?
    Genitiv | P | Die Stimme § klingt heiser. | Wessen Stimme klingt heiser?
    Genitiv | P | Das ist der Rucksack §. | Wessen Rucksack ist das?
    Genitiv | P | Die Schuhe § stehen im Flur. | Wessen Schuhe stehen im Flur?
    Genitiv | P | Der Plan § ist genial. | Wessen Plan ist genial?
    Genitiv | P | Niemand kennt den Namen §. | Wessen Namen kennt niemand?
    Genitiv | T | Die Augen § leuchten im Dunkeln. | Wessen Augen leuchten im Dunkeln?
    Genitiv | T | Die Spuren § führen in den Wald. | Wessen Spuren führen in den Wald?
    Genitiv | T | Das Futter § steht im Stall. | Wessen Futter steht im Stall?
    Genitiv | T | Der Schatten § bewegt sich. | Wessen Schatten bewegt sich?
    Genitiv | G | Niemand kennt das Alter §. | Wessen Alter kennt niemand?
    Genitiv | G | Ich zeichne die Umrisse §. | Wessen Umrisse zeichne ich?
    Genitiv | G K | Die Besitzerin § wohnt in Rom. | Wessen Besitzerin wohnt in Rom? | Höhle, Brücke, Baum
    Genitiv | G K | Die Größe § überrascht uns. | Wessen Größe überrascht uns?
    Dativ | P | Wir helfen §. | Wem helfen wir?
    Dativ | P | Dieser Hut gehört §. | Wem gehört dieser Hut?
    Dativ | P | Ich schreibe § einen Brief. | Wem schreibe ich einen Brief?
    Dativ | P | Die Suppe schmeckt §. | Wem schmeckt die Suppe?
    Dativ | P | Du kannst § vertrauen. | Wem kannst du vertrauen?
    Dativ | P | Der kleine Hund folgt §. | Wem folgt der kleine Hund?
    Dativ | T | Ich bringe § etwas Wasser. | Wem bringe ich etwas Wasser?
    Dativ | T | Die Tierärztin hilft §. | Wem hilft die Tierärztin?
    Dativ | T | Der Lärm schadet §. | Wem schadet der Lärm?
    Dativ | T G | Langsam nähern wir uns §. | Wem nähern wir uns langsam?
    Dativ | G | Der Sturm schadet §. | Wem schadet der Sturm? | Höhle, Insel
    Akkusativ | P | Ich treffe § am Bahnhof. | Wen oder was treffe ich am Bahnhof?
    Akkusativ | P | Alle bewundern §. | Wen oder was bewundern alle?
    Akkusativ | P | Morgen besuche ich §. | Wen oder was besuche ich morgen?
    Akkusativ | P T | Wir suchen §. | Wen oder was suchen wir?
    Akkusativ | P T | Das Geräusch weckt §. | Wen oder was weckt das Geräusch?
    Akkusativ | T | Wir beobachten §. | Wen oder was beobachten wir?
    Akkusativ | T | Die Kinder füttern §. | Wen oder was füttern die Kinder?
    Akkusativ | T G | Ich fotografiere §. | Wen oder was fotografiere ich?
    Akkusativ | G | Von hier oben sehen wir §. | Wen oder was sehen wir von hier oben?
    Akkusativ | G | Der Nebel verdeckt §. | Wen oder was verdeckt der Nebel?
    Akkusativ | K | Ich suche §. | Wen oder was suche ich?
    Akkusativ | K | Onkel Theo verkauft §. | Wen oder was verkauft Onkel Theo?
    Akkusativ | K | Wir tragen § in den Keller. | Wen oder was tragen wir in den Keller?
  `).map((c) => ({ id: c[2], k: c[0], cls: words(c[1]), text: c[2], frage: c[3], ohne: words(c[4] || '') }));
  /** Rahmen mit Präposition: Kasus | Klassen | Satz | Erklärung | (Nomen, die nicht passen) */
  D.rahmenPraep = cells(`
    Dativ | P T | Ich spiele mit §. | „mit“ verlangt immer den Dativ.
    Dativ | P | Der Brief kommt von §. | „von“ verlangt immer den Dativ.
    Dativ | P | Heute Abend essen wir bei §. | „bei“ verlangt immer den Dativ.
    Dativ | G | Der Rauch kommt aus §. | „aus“ verlangt immer den Dativ. | Baum, Brücke, Insel, Höhle
    Dativ | P T G | Ich stehe neben §. | „neben“ mit der Frage „Wo?“ verlangt den Dativ. | Insel
    Dativ | G | In § wohnt eine Eule. | „in“ mit der Frage „Wo?“ verlangt den Dativ. | Brücke, Insel
    Dativ | K | Unter § sitzt eine Spinne. | „unter“ mit der Frage „Wo?“ verlangt den Dativ.
    Dativ | K | Der Zettel klebt an §. | „an“ mit der Frage „Wo?“ verlangt den Dativ.
    Akkusativ | P T | Das Geschenk ist für §. | „für“ verlangt immer den Akkusativ.
    Akkusativ | P K | Ohne § gehe ich nicht aus dem Haus. | „ohne“ verlangt immer den Akkusativ.
    Akkusativ | P | Gegen § habe ich noch nie gewonnen. | „gegen“ verlangt immer den Akkusativ.
    Akkusativ | G | Der Wind pfeift durch §. | „durch“ verlangt immer den Akkusativ. | Brücke, Insel
    Akkusativ | P T G | Wir gehen langsam um § herum. | „um“ verlangt immer den Akkusativ. | Brücke
    Akkusativ | P T G | Ich stelle mich neben §. | „neben“ mit der Frage „Wohin?“ verlangt den Akkusativ. | Insel
    Akkusativ | G | Der Storch setzt sich auf §. | „auf“ mit der Frage „Wohin?“ verlangt den Akkusativ. | Insel, Höhle
    Akkusativ | K | Ich lege den Zettel unter §. | „unter“ mit der Frage „Wohin?“ verlangt den Akkusativ.
    Genitiv | P T K | Wegen § kommen wir zu spät. | „wegen“ verlangt im geschriebenen Deutsch den Genitiv.
    Genitiv | G | Außerhalb § ist es windig. | „außerhalb“ verlangt den Genitiv. | Brücke, Baum, Insel
    Genitiv | G | Innerhalb § ist es still. | „innerhalb“ verlangt den Genitiv. | Brücke, Baum, Insel
  `).map((c) => ({ id: c[2], k: c[0], cls: words(c[1]), text: c[2], frage: c[3], ohne: words(c[4] || ''), praep: true }));

  /* ======================= Steigerung =======================
     Positiv | Stamm im Komparativ | Stamm im Superlativ | Endung im Superlativ (sten/esten/ten) | Stämme, die falsch sind */
  D.steigern = cells(`
    klein | klein | klein | sten |
    schnell | schnell | schnell | sten |
    langsam | langsam | langsam | sten | langsäm
    dick | dick | dick | sten |
    dünn | dünn | dünn | sten | dunn
    tief | tief | tief | sten |
    schön | schön | schön | sten | schon
    mutig | mutig | mutig | sten | mütig
    fleißig | fleißig | fleißig | sten |
    gefährlich | gefährlich | gefährlich | sten |
    wichtig | wichtig | wichtig | sten |
    steil | steil | steil | sten |
    hell | hell | hell | sten |
    neugierig | neugierig | neugierig | sten |
    leicht | leicht | leicht | esten |
    laut | laut | laut | esten | läut
    breit | breit | breit | esten |
    bunt | bunt | bunt | esten | bünt
    wild | wild | wild | esten |
    schlecht | schlecht | schlecht | esten |
    weit | weit | weit | esten |
    heiß | heiß | heiß | esten |
    süß | süß | süß | esten |
    stolz | stolz | stolz | esten | stölz
    leise | leis | leis | esten |
    müde | müd | müd | esten |
    alt | ält | ält | esten | alt
    kalt | kält | kält | esten | kalt
    hart | härt | härt | esten | hart
    kurz | kürz | kürz | esten | kurz
    schwarz | schwärz | schwärz | esten | schwarz
    jung | jüng | jüng | sten | jung
    lang | läng | läng | sten | lang
    warm | wärm | wärm | sten | warm
    stark | stärk | stärk | sten | stark
    schwach | schwäch | schwäch | sten | schwach
    scharf | schärf | schärf | sten | scharf
    klug | klüg | klüg | sten | klug
    arm | ärm | ärm | sten | arm
    grob | gröb | gröb | sten | grob
    groß | größ | größ | ten | groß
    hoch | höh | höch | sten | hoch, hoh
    nah | näh | näch | sten | nah, nach
    gut | bess | bes | ten | gut, güt
    dunkel | dunkl | dunkel | sten | dünkl
    teuer | teur | teuer | sten |
  `).map((c) => ({ id: c[0], pos: c[0], ks: c[1], ss: c[2], se: c[3], falsch: words(c[4] || '') }));

  /** wahre Vergleiche: Stufe | Satz mit ___ | Adjektiv */
  D.vergleiche = cells(`
    K | Ein Elefant ist ___ als ein Nashorn. | groß
    K | Der Rhein ist ___ als die Isar. | lang
    K | Im Januar ist es bei uns meist ___ als im Mai. | kalt
    K | Ein Diamant ist ___ als Glas. | hart
    K | Eine Feder ist ___ als ein Stein. | leicht
    K | Die Zugspitze ist ___ als der Brocken. | hoch
    K | Ein Kilometer ist ___ als eine Meile. | kurz
    K | Eine Schnecke ist ___ als ein Hase. | langsam
    K | Der Mond ist ___ als die Erde. | klein
    K | Die Sonne scheint uns viel ___ als der Mond. | hell
    K | Ein Flüstern ist ___ als ein Schrei. | leise
    K | Der Atlantik ist ___ als der Bodensee. | tief
    K | Ein Enkel ist ___ als sein Großvater. | jung
    K | Die Pyramiden sind ___ als der Eiffelturm. | alt
    K | Ein Seil ist ___ als ein Faden. | dick
    K | Ein Haar ist ___ als ein Bleistift. | dünn
    K | Eine Autobahn ist ___ als ein Feldweg. | breit
    K | Der Merkur ist der Sonne ___ als die Erde. | nah
    K | Ein Ring aus Gold ist ___ als ein Ring aus Plastik. | teuer
    K | Um Mitternacht ist es ___ als am Mittag. | dunkel
    K | Im Juli ist das Wasser im See ___ als im März. | warm
    K | Honig ist ___ als Milch. | süß
    K | Ein Presslufthammer ist ___ als eine Säge. | laut
    K | Ein Gorilla ist ___ als ein Mensch. | stark
    S | Von allen Landtieren ist der Gepard am ___. | schnell
    S | Im Winter sind die Tage am ___. | kurz
    S | Im Juni sind die Tage am ___. | lang
    S | Unter allen Bergen der Erde ist der Mount Everest am ___. | hoch
    S | Von allen Planeten der Sonne ist Jupiter am ___. | groß
    S | Von allen Planeten der Sonne ist Merkur am ___. | klein
    S | Unter allen Edelsteinen ist der Diamant am ___. | hart
    S | Der Sonne ist unter allen Planeten Merkur am ___. | nah
    S | Von Oma, Papa und mir ist Oma am ___. | alt
    S | Von Oma, Papa und mir bin ich am ___. | jung
    S | Frisch geschliffen ist das Messer am ___. | scharf
    S | Von Schnecke, Hase und Pferd ist die Schnecke am ___. | langsam
    S | Von Pfütze, Teich und Ozean ist der Ozean am ___. | tief
    S | Von Pfad, Straße und Autobahn ist die Autobahn am ___. | breit
    S | Um Mitternacht ist es im Wald am ___. | dunkel
    S | Von Flüstern, Reden und Schreien ist Schreien am ___. | laut
  `).map((c) => ({ id: c[1], stufe: c[0], text: c[1], adj: c[2] }));

  /** Steigerungsstufe in einer Wortgruppe bestimmen: Nomen mit Genus und passenden Adjektiven */
  D.stufenNomen = [
    { nom: 'Tier', g: 'n', adj: words('klein schnell langsam alt jung stark schwach klug wild gefährlich neugierig groß') },
    { nom: 'Weg', g: 'm', adj: words('lang kurz steil breit gefährlich schön leicht gut weit') },
    { nom: 'Geschichte', g: 'f', adj: words('lang kurz schön gut wild alt') },
    { nom: 'Suppe', g: 'f', adj: words('heiß kalt gut scharf süß dünn') },
    { nom: 'Turm', g: 'm', adj: words('alt schön klein breit') },
    { nom: 'Messer', g: 'n', adj: words('scharf lang kurz klein teuer groß gut') },
  ];
  /** Eigenschaften, die sich nicht sinnvoll steigern lassen */
  D.absolut = [['viereckig', 'viereckig ist etwas ganz oder gar nicht'], ['tot', 'tot ist man ganz oder gar nicht'], ['täglich', '„täglich“ heißt jeden Tag, mehr geht nicht'],
    ['schriftlich', 'schriftlich ist etwas oder eben nicht'], ['jährlich', '„jährlich“ heißt einmal im Jahr, mehr geht nicht'], ['dreibeinig', 'drei Beine sind drei Beine'],
    ['einzig', 'einzig heißt: Es gibt nur eines davon'], ['schwanger', 'schwanger ist man oder eben nicht'], ['halb', 'halb ist genau die Hälfte'], ['mündlich', 'mündlich ist etwas oder eben nicht'],
    ['dreieckig', 'drei Ecken sind drei Ecken'], ['wöchentlich', '„wöchentlich“ heißt jede Woche, mehr geht nicht'], ['monatlich', '„monatlich“ heißt jeden Monat, mehr geht nicht'], ['heutig', '„heutig“ heißt „von heute“, mehr geht nicht'],
    ['gestrig', '„gestrig“ heißt „von gestern“, mehr geht nicht'], ['verheiratet', 'verheiratet ist man oder eben nicht'], ['kostenlos', 'weniger als nichts kann es nicht kosten'], ['unsterblich', 'unsterblich ist man ganz oder gar nicht'],
    ['fehlerfrei', 'mehr als ganz richtig geht nicht'], ['zweirädrig', 'zwei Räder sind zwei Räder'], ['einäugig', 'ein Auge ist ein Auge'], ['unendlich', 'mehr als unendlich geht nicht'], ['rechteckig', 'rechteckig ist etwas ganz oder gar nicht'],
    ['vierstellig', 'vier Stellen sind vier Stellen']]
    .map((x) => ({ id: x[0], adj: x[0], why: x[1] }));

  /** Verben für die Zeitenfolge, die in LT.k4.vd fehlen (gleiche Form wie dort; „–“ = zwei übliche Formen, wird nie abgefragt) */
  const six = (x) => x.split(' ').map((y) => (y === '–' ? null : y));
  const verb = (inf, typ, aux, kind, pr, pt, pii) => ({ inf, typ, aux, f: 2, pr: six(pr), pt: six(pt), pii, pre: '', kind });
  D.verben = [
    verb('erreichen', 'schwach', 'h', 'u', 'erreiche erreichst erreicht erreichen erreicht erreichen', 'erreichte erreichtest erreichte erreichten erreichtet erreichten', 'erreicht'),
    verb('packen', 'schwach', 'h', '', 'packe packst packt packen packt packen', 'packte packtest packte packten packtet packten', 'gepackt'),
    verb('danken', 'schwach', 'h', '', 'danke dankst dankt danken dankt danken', 'dankte danktest dankte dankten danktet dankten', 'gedankt'),
    verb('landen', 'schwach', 's', '', 'lande landest landet landen landet landen', 'landete landetest landete landeten landetet landeten', 'gelandet'),
    verb('verlassen', 'stark', 'h', 'u', 'verlasse verlässt verlässt verlassen verlasst verlassen', 'verließ – verließ verließen verließt verließen', 'verlassen'),
  ];

  /* ======================= Zeitenfolge mit „nachdem“ =======================
     Subjekt im Nebensatz | Person | Rest | Verb 1 | Verb 2 | Subjekt im Hauptsatz | Person | Rest. Verben: LT.k4.vd und D.verben. */
  D.nachdem = cells(`
    Mia | 3 | den Schlüssel | finden | öffnen | sie | 3 | die Truhe
    wir | 4 | den Gipfel | erreichen | essen | wir | 4 | unsere Brote
    der Zug | 3 | pünktlich | ankommen | aussteigen | die Fahrgäste | 6 |
    Tom | 3 | den Brief | lesen | anrufen | er | 3 | seine Tante
    die Kinder | 6 | das Zimmer | aufräumen | gehen | sie | 6 | in den Garten
    der Hund | 3 | den Knochen | fressen | einschlafen | er | 3 | auf dem Teppich
    ich | 1 | die Hausaufgaben | machen | treffen | ich | 1 | meine Freunde
    Lena | 3 | die Suppe | kochen | rufen | sie | 3 | ihre Brüder
    wir | 4 | lange auf den Bus | warten | gehen | wir | 4 | zu Fuß
    die Mannschaft | 3 | das Spiel | gewinnen | feiern | sie | 3 | bis zum Abend
    Paul | 3 | vom Baum | fallen | weinen | er | 3 | vor Schreck
    du | 2 | die Tür | aufmachen | sehen | du | 2 | das Chaos
    das Gewitter | 3 | endlich | aufhören | gehen | wir | 4 | nach draußen
    Opa | 3 | die Zeitung | lesen | trinken | er | 3 | seinen Tee
    die Forscher | 6 | die Höhle | entdecken | zeichnen | sie | 6 | eine Karte
    ihr | 5 | die Aufgabe | verstehen | machen | ihr | 5 | eine Pause
    Emma | 3 | ihre Mütze | verlieren | suchen | sie | 3 | überall
    der Vogel | 3 | aus dem Nest | fallen | rufen | ich | 1 | die Tierärztin
    wir | 4 | die Koffer | packen | abfahren | wir | 4 | sofort
    Jonas | 3 | das Geschenk | bekommen | danken | er | 3 | seiner Patin
    die Gäste | 6 | nach Hause | gehen | putzen | wir | 4 | die Küche
    der Koch | 3 | die Zwiebeln | schneiden | waschen | er | 3 | seine Hände
    ich | 1 | die Prüfung | schreiben | schlafen | ich | 1 | zehn Stunden
    Nele | 3 | auf den Berg | steigen | machen | sie | 3 | ein Foto
    die Katze | 3 | die Milch | trinken | springen | sie | 3 | auf den Ofen
    wir | 4 | über den See | schwimmen | liegen | wir | 4 | in der Sonne
    der Wächter | 3 | das Tor | schließen | gehen | er | 3 | nach Hause
    Ben | 3 | das Rätsel | lesen | nachdenken | er | 3 | lange
    Oma | 3 | die Blumen | gießen | kaufen | sie | 3 | frisches Brot
    das Baby | 3 | endlich | einschlafen | sprechen | alle | 6 | ganz leise
    die Piraten | 6 | das Schiff | verlassen | bauen | sie | 6 | eine Hütte
    ich | 1 | den Fahrplan | vergessen | fragen | ich | 1 | eine Frau
    der Ballon | 3 | über die Stadt | fliegen | landen | er | 3 | auf einer Wiese
    Lea | 3 | die Geschichte | erzählen | lachen | alle | 6 | laut
    wir | 4 | das Floß | bauen | singen | wir | 4 | alte Lieder
  `).map((c) => ({ id: c[0] + ' ' + c[2] + ' ' + c[3], s1: c[0], p1: Number(c[1]), r1: c[2], v1: c[3], v2: c[4], s2: c[5], p2: Number(c[6]), r2: c[7] || '' }));

  /* ======================= Wortbildung ======================= */
  /** Zusammensetzungen: Bestimmungswort | Artikel + Grundwort | Zusammensetzung | was es ist */
  D.komposita = cells(`
    die Sonne | der Schirm | Sonnenschirm
    das Haus | die Tür | Haustür
    der Schnee | die Flocke | Schneeflocke
    die Hand | der Schuh | Handschuh
    der Regen | die Jacke | Regenjacke
    die Suppe | der Löffel | Suppenlöffel
    der Fuß | die Matte | Fußmatte
    die Nacht | das Hemd | Nachthemd
    der Garten | das Tor | Gartentor
    die Küche | der Tisch | Küchentisch
    das Gold | die Münze | Goldmünze
    der Wald | das Tier | Waldtier
    die Schule | der Hof | Schulhof
    das Meer | die Schildkröte | Meeresschildkröte
    der Zahn | die Bürste | Zahnbürste
    die Stadt | der Plan | Stadtplan
    der Berg | die Hütte | Berghütte
    das Pferd | der Stall | Pferdestall
    der Mond | das Licht | Mondlicht
    die Insel | das Volk | Inselvolk
    das Eis | der Bär | Eisbär
    der Vogel | das Nest | Vogelnest
    die Geburt | der Tag | Geburtstag
    das Land | die Karte | Landkarte
    der Schatz | die Truhe | Schatztruhe
    die Zeit | der Punkt | Zeitpunkt
    der Kopf | das Kissen | Kopfkissen
    die Freiheit | der Kampf | Freiheitskampf
    der König | die Krone | Königskrone
    das Ohr | der Ring | Ohrring
    die Rakete | der Start | Raketenstart
    der Winter | die Zeit | Winterzeit
    das Papier | der Flieger | Papierflieger
    die Arbeit | das Blatt | Arbeitsblatt
    der Apfel | die Schale | Apfelschale
    das Klavier | die Lehrerin | Klavierlehrerin
    der Donner | das Wetter | Donnerwetter
    die Burg | der Graben | Burggraben
    das Tier | die Ärztin | Tierärztin
    der Wind | das Rad | Windrad
  `).map((c) => ({ id: c[2], best: c[0], grund: c[1], wort: c[2] }));
  /** gleiche Teile, andere Reihenfolge: [Beschreibung, richtig, vertauscht] */
  D.reihenfolge = [
    ['ein Topf für Blumen', 'Blumentopf', 'Topfblume'], ['eine Blume, die im Topf wächst', 'Topfblume', 'Blumentopf'],
    ['ein Fenster aus Glas', 'Glasfenster', 'Fensterglas'], ['das Glas, aus dem man Fenster macht', 'Fensterglas', 'Glasfenster'],
    ['ein Boot, in dem man wohnt', 'Hausboot', 'Bootshaus'], ['ein Haus für Boote', 'Bootshaus', 'Hausboot'],
    ['ein Spiel mit dem Ball', 'Ballspiel', 'Spielball'], ['ein Ball zum Spielen', 'Spielball', 'Ballspiel'],
    ['eine Kuh, die Milch gibt', 'Milchkuh', 'Kuhmilch'], ['die Milch von einer Kuh', 'Kuhmilch', 'Milchkuh'],
    ['eine Suppe mit Huhn', 'Hühnersuppe', 'Suppenhuhn'], ['ein Huhn, aus dem man Suppe kocht', 'Suppenhuhn', 'Hühnersuppe'],
    ['ein Rad für Rennen', 'Rennrad', 'Radrennen'], ['ein Rennen mit Rädern', 'Radrennen', 'Rennrad'],
    ['ein Schrank, der in die Wand eingebaut ist', 'Wandschrank', 'Schrankwand'], ['eine ganze Wand aus Schränken', 'Schrankwand', 'Wandschrank'],
    ['eine Uhr für die Tasche', 'Taschenuhr', 'Uhrentasche'], ['eine Flasche für Wasser', 'Wasserflasche', 'Flaschenwasser'],
    ['Wasser, das in Flaschen verkauft wird', 'Flaschenwasser', 'Wasserflasche'], ['Salat mit Kartoffeln', 'Kartoffelsalat', 'Salatkartoffel'],
    ['ein Buch voller Bilder', 'Bilderbuch', 'Buchbild'], ['Eis mit einer Waffel darum', 'Waffeleis', 'Eiswaffel'], ['eine Waffel für das Eis', 'Eiswaffel', 'Waffeleis'],
    ['eine Mauer um eine Stadt', 'Stadtmauer', 'Mauerstadt'], ['Honig von Bienen', 'Bienenhonig', 'Honigbiene'], ['eine Biene, die Honig macht', 'Honigbiene', 'Bienenhonig'],
    ['ein Kuchen mit Käse', 'Käsekuchen', 'Kuchenkäse'], ['eine Lampe für die Tasche', 'Taschenlampe', 'Lampentasche'],
    ['ein Korb für Brot', 'Brotkorb', 'Korbbrot'], ['ein Stuhl aus Holz', 'Holzstuhl', 'Stuhlholz'], ['die Tür an einem Auto', 'Autotür', 'Türauto'], ['ein Schuh zum Tanzen', 'Tanzschuh', 'Schuhtanz'],
    ['eine Schachtel für einen Hut', 'Hutschachtel', 'Schachtelhut'], ['Saft aus Obst', 'Obstsaft', 'Saftobst'],
  ].map((x) => ({ id: x[1], text: x[0], a: x[1], b: x[2] }));

  /** Wortfamilien: Stamm (auf dem Baumstamm), Mitglieder, klare Fremde (fremd) und ähnlich klingende Fremde (falle) */
  D.familien = [
    ['fahr', 'fahren', 'Fahrer Abfahrt Fahrrad befahrbar Fähre Gefährte Vorfahrt überfahren', 'Farbe Farn fahl Pfarrer faul'],
    ['lauf', 'laufen', 'Läufer Laufbahn verlaufen geläufig Ablauf Wettlauf Laufrad', 'laut Laub Laune Lauch lauschen'],
    ['spiel', 'spielen', 'Spieler Spielplatz verspielt Vorspiel spielerisch Spielzeug abspielen', 'Spiegel Spieß Spinat spitz spülen'],
    ['freund', 'Freund', 'Freundin befreundet freundlich Freundschaft anfreunden Brieffreund unfreundlich', 'fremd Front Frucht frech Freude'],
    ['back', 'backen', 'Bäcker Gebäck Backofen Backblech Bäckerei Zwieback', 'Bach Balken Becken Bagger packen'],
    ['schreib', 'schreiben', 'Schrift Schreiber beschriften Abschrift schriftlich Schreibtisch unterschreiben', 'schreien Schreiner Schritt Schrank schräg'],
    ['les', 'lesen', 'Leser leserlich Lesebuch vorlesen lesbar Vorlesung belesen', 'leise Lehm lösen Leiste lassen'],
    ['koch', 'kochen', 'Koch Köchin Kochtopf gekocht Kocher Kochbuch überkochen', 'Kuchen Knochen Köcher Koffer Kachel'],
    ['wohn', 'wohnen', 'Wohnung Bewohner Wohnzimmer bewohnbar wohnlich Einwohner Wohnwagen', 'Wolle Bohne Lohn Wolke wohl'],
    ['glück', 'Glück', 'glücklich Unglück verunglücken beglückwünschen Glückspilz glücken missglücken', 'Glocke Blick Lücke pflücken Glucke'],
    ['zahl', 'zahlen', 'bezahlen zählen Zähler unzählig Zahlung Anzahl abzählen', 'Zahn zahm zäh Zaun Zange'],
    ['kauf', 'kaufen', 'Käufer Verkauf einkaufen käuflich Kaufhaus Verkäuferin unverkäuflich', 'kauen Kauz Haufen taufen Kaulquappe'],
    ['trag', 'tragen', 'Träger erträglich Vertrag beitragen tragbar unerträglich Tragetasche', 'träge traben Traum trauen Tragödie'],
    ['schlaf', 'schlafen', 'Schläfer verschlafen Schlafanzug einschläfern schläfrig schlaflos Mittagsschlaf', 'schlau Schlauch Schlange schlagen Schal'],
    ['bind', 'binden', 'Band Bund Verband Bündel verbinden Verbindung verbunden', 'Bank bunt blind Biene Birne'],
    ['spring', 'springen', 'Sprung Springer Sprungbrett entspringen sprunghaft Springseil Vorsprung', 'Spritze Spruch Spur sparen Sprosse'],
    ['flieg', 'fliegen', 'Flug Flugzeug Flieger Flügel überfliegen Abflug Fliege', 'fließen Pflug flink Fliese pflegen'],
    ['sing', 'singen', 'Sänger Gesang Singvogel Sängerin besingen vorsingen Singstimme', 'Sinn sinken Sand Säge sanft'],
    ['helf', 'helfen', 'Hilfe hilfsbereit Helfer behilflich Gehilfe hilflos unbeholfen', 'Helm Hälfte Hülle hell Hügel'],
    ['mut', 'Mut', 'mutig entmutigen Mutprobe ermutigen mutlos Mutmacher', 'Mutter Mütze Motte Muster müde'],
    ['kraft', 'Kraft', 'kräftig entkräften kraftvoll Kraftwerk bekräftigen kraftlos Windkraft', 'Krach krank Kragen krass Krapfen'],
    ['wander', 'wandern', 'Wanderung Wanderer auswandern Wanderweg Einwanderer Wanderstock Wanderschuh', 'Wanne Wunder Wange anders wund'],
    ['grab', 'graben', 'Grab Grube ausgraben begraben Ausgrabung vergraben Burggraben', 'Gras Gramm grau grob Graf'],
    ['lieb', 'lieben', 'verliebt lieblich Liebling beliebt Liebe Vorliebe liebevoll', 'Lied Leib Libelle liegen Sieb'],
    ['denk', 'denken', 'Gedanke nachdenklich Denkmal bedenken Andenken gedankenlos undenkbar', 'Decke dehnen Delle decken Dünger'],
    ['wasch', 'waschen', 'Wäsche Waschbecken abwaschen Wäscherei waschbar Waschmaschine Abwasch', 'wach Wachs Masche Asche naschen'],
    ['fang', 'fangen', 'Fang Gefängnis gefangen empfangen Fänger einfangen Umfang', 'Fahne Falle Pfanne Zange fade'],
    ['salz', 'Salz', 'salzig versalzen Salzstreuer Salzwasser gesalzen Salzbrezel salzlos', 'Saft Samt Salbe sanft Satz'],
    ['brenn', 'brennen', 'Brand verbrennen Brennholz Waldbrand brennbar abbrennen Brandstifter', 'bremsen Brett Brei bringen Brise'],
    ['reis', 'reisen', 'Reise verreisen Reisebus Anreise reiselustig Rundreise Reisepass', 'Reis reißen Kreis reif Preis'],
    ['kling', 'klingen', 'Klang Klingel verklingen klangvoll klingeln Wohlklang Klingelton', 'klein Klinke kleben Klippe klug'],
  ].map((x) => ({ id: x[0], stamm: x[0], wort: x[1], ja: words(x[2]), nein: words(x[3]) }));

  /** Präfixe im Satz: Satz mit ___ (Präfix) + Rest | richtig | falsch */
  D.praefixe = cells(`
    Im Nebel haben wir uns ___laufen. | ver | ent, be, zer
    Unser Kater ist gestern ___laufen. | ent | ver, be, zer
    Die Vase fiel herunter und ___brach. | zer | be, ent, miss
    Morgen ___suchen wir meine Großeltern. | be | ver, zer, ent
    Die Ärztin ___sucht das verletzte Knie. | unter | ver, zer, ent
    Kannst du mir die Aufgabe ___klären? | er | ver, be, zer
    Das alte Haus wurde endlich ___kauft. | ver | be, ent, zer
    Lena hat die weiße Wand bunt ___malt. | be | ent, zer, miss
    Unten auf dem Brief fehlt etwas: Papa hat nicht ___schrieben. | unter | ent, zer, miss
    Die Hexe ___wandelte den Prinzen in einen Frosch. | ver | be, ent, zer
    Auf der Insel haben Forscher eine neue Tierart ___deckt. | ent | be, ver, zer
    Dicker Schnee ___deckt die ganze Wiese. | be | ent, zer, miss
    Ich habe deinen Namen leider ___gessen. | ver | be, ent, zer
    Am Mittag ___reichten wir den Gipfel. | er | ver, be, ent
    Du darfst niemandem unser Geheimnis ___raten! | ver | be, ent, zer
    Kannst du ___raten, was in dem Paket ist? | er | ent, zer, miss
    Ein Feuer ___störte die alte Scheune. | zer | be, ent, miss
    Im Herbst ___lieren die Bäume ihre Blätter. | ver | be, ent, zer
    Die Polizei ___folgte den Dieb bis zum Hafen. | ver | be, er, ent
    Alle Spieler müssen die Regeln ___folgen. | be | ver, ent, er
    Leider ist das Experiment ___lungen. | miss | be, ent, zer
    Da habe ich dich wohl falsch ___standen. | ver | be, ent, zer
    Den Müll ___sorgen wir in der richtigen Tonne. | ent | be, ver, zer
    Die Pfleger ___sorgen die Affen täglich mit Futter. | ver | ent, be, zer
    Die Rakete ___fernt sich immer weiter von der Erde. | ent | be, ver, zer
    Der Dieb ___kam durch das Fenster. | ent | be, ver, zer
    Zum Geburtstag ___kam ich ein Teleskop. | be | ent, ver, zer
    Am Abend ___zählt Opa von früher. | er | be, ent, zer
    Das Auto ___braucht zu viel Benzin. | ver | be, ent, zer
    Der Hund hat das Kissen in tausend Stücke ___fetzt. | zer | be, ent, miss
    Wer hat das Telefon ___funden? | er | be, ent, zer
    Die Löwin ___teidigt ihre Jungen. | ver | be, ent, zer
  `).map((c) => ({ id: c[0], text: c[0], a: c[1], no: words(c[2]) }));

  /** Nomen mit Suffix: Ausgangswort | Stamm im Nomen | Suffix */
  D.suffixNomen = cells(`
    frei | Frei | heit
    krank | Krank | heit
    schön | Schön | heit
    klug | Klug | heit
    gesund | Gesund | heit
    dunkel | Dunkel | heit
    frech | Frech | heit
    wahr | Wahr | heit
    faul | Faul | heit
    schlau | Schlau | heit
    ehrlich | Ehrlich | keit
    freundlich | Freundlich | keit
    fröhlich | Fröhlich | keit
    traurig | Traurig | keit
    einsam | Einsam | keit
    pünktlich | Pünktlich | keit
    sauber | Sauber | keit
    höflich | Höflich | keit
    ähnlich | Ähnlich | keit
    tapfer | Tapfer | keit
    langsam | Langsam | keit
    wohnen | Wohn | ung
    üben | Üb | ung
    heizen | Heiz | ung
    erfinden | Erfind | ung
    prüfen | Prüf | ung
    entdecken | Entdeck | ung
    meinen | Mein | ung
    sich verspäten | Verspät | ung
    verletzen | Verletz | ung
    landen | Land | ung
    erzählen | Erzähl | ung
    bewegen | Beweg | ung
    lösen | Lös | ung
    der Freund | Freund | schaft
    der Nachbar | Nachbar | schaft
    der Meister | Meister | schaft
    bereit | Bereit | schaft
    verwandt | Verwandt | schaft
    erleben | Erleb | nis
    hindern | Hinder | nis
    geheim | Geheim | nis
    finster | Finster | nis
    wagen | Wag | nis
    ärgern | Ärger | nis
    reich | Reich | tum
    irren | Irr | tum
  `).map((c) => ({ id: c[0], von: c[0], stamm: c[1], suf: c[2] }));
  D.genusSuffix = { heit: 'die', keit: 'die', ung: 'die', schaft: 'die', nis: '', tum: 'der' };

  /** Adjektive mit Suffix: Umschreibung | Stamm | Suffix | falsche Suffixe (keins davon ergibt ein passendes Wort) */
  D.suffixAdj = cells(`
    ohne Farbe | farb | los | ig, bar, isch
    voller Sand | sand | ig | los, bar, isch
    so, dass man es essen kann | ess | bar | los, ig, isch
    ohne Ende | end | los | ig, bar, isch
    so, dass man es trinken kann | trink | bar | los, ig, sam
    ohne Zähne | zahn | los | ig, bar, isch
    jeden Tag | täg | lich | los, bar, sam
    jeden Monat | monat | lich | los, bar, sam
    jedes Jahr | jähr | lich | los, bar, sam
    wenn man sich nicht zu helfen weiß | hilf | los | ig, bar, isch
    so, dass man es waschen kann | wasch | bar | los, ig, sam
    voller Staub | staub | ig | los, bar, isch
    ohne eine einzige Wolke | wolken | los | bar, sam, isch
    mit viel Mut | mut | ig | los, bar, isch
    mit leerem Magen | hungr | ig | los, bar, isch
    so, dass man es lesen kann | les | bar | los, ig, isch
    voller Angst | ängst | lich | los, bar, sam
    wie ein Freund | freund | lich | los, bar, sam
    wenn man nicht schlafen kann | schlaf | los | ig, bar, isch
    wenn man wenig Geld ausgibt | spar | sam | los, bar, isch
    mit viel Salz | salz | ig | los, bar, isch
    ohne Arbeit | arbeits | los | ig, bar, isch
    so, dass man es heilen kann | heil | bar | los, ig, isch
    wenn man anderen nichts gönnt | neid | isch | los, bar, sam
    wenn man niemandem traut | misstrau | isch | los, bar, sam
    ohne Sinn | sinn | los | bar, isch, ig
    so, dass man es hören kann | hör | bar | los, isch, sam
    voller Rost | rost | ig | los, bar, isch
    ganz ohne Furcht | furcht | los | bar, ig, isch
    aus England | engl | isch | los, bar, ig
    ohne jedes Geräusch | geräusch | los | bar, ig, sam
    mit viel Wind | wind | ig | los, bar, isch
    so, dass man es drehen kann | dreh | bar | los, ig, isch
    ohne Heimat | heimat | los | bar, ig, sam
  `).map((c) => ({ id: c[0], text: c[0], stamm: c[1], suf: c[2], no: words(c[3]) }));
  /** wirkliche Wörter, die mit einem falschen Suffix entstehen: Bedeutung für die Erklärung */
  D.suffixSinn = { heilig: 'von Gott geweiht', mutlos: 'ohne Mut', salzlos: 'ohne Salz', farbig: 'mit Farbe', heillos: 'sehr schlimm', neidlos: 'ohne Neid', furchtbar: 'schrecklich', freundlos: 'ohne Freunde', windlos: 'ohne Wind' };

  /** Wörter aus Präfix, Stamm und Suffix */
  D.bausteine = words(`un-glück-lich Ver-letz-ung be-wohn-bar Ent-deck-ung un-freund-lich Ver-spät-ung un-sicht-bar Be-lohn-ung miss-trau-isch Er-find-ung un-halt-bar un-ehr-lich
    be-weg-lich Zer-stör-ung un-ruh-ig Ver-wandl-ung Be-schreib-ung Er-zähl-ung un-mög-lich un-glaub-lich ver-gess-lich Er-leb-nis Be-dien-ung un-denk-bar un-trenn-bar Ver-pack-ung Be-zahl-ung
    Er-hol-ung un-schuld-ig un-art-ig zer-brech-lich er-träg-lich Be-grüß-ung Un-wahr-heit Un-frei-heit un-dank-bar un-brauch-bar ver-käuf-lich er-reich-bar Ver-bind-ung Ent-fern-ung un-günst-ig`)
    .map((x) => ({ id: x.replace(/-/g, ''), wort: x.replace(/-/g, ''), teile: x.split('-') }));
  /** Ableitungen ohne Präfix und Adjektiv-Zusammensetzungen für „Ableitung oder Zusammensetzung?“ */
  D.adjKomposita = words('steinhart hellblau eiskalt federleicht himmelblau zuckersüß blitzschnell dunkelgrün messerscharf riesengroß kinderleicht nagelneu');

  /** Nomen mit Vokalwechsel zum Verb, Eingabe mit der Tastatur: Satz mit ___ | Verb | Lösung(en) */
  D.ablaut = cells(`
    Mit einem weiten ___ überquerte das Reh den Bach. | springen | Sprung
    Der ___ nach New York dauert acht Stunden. | fliegen | Flug, Hinflug, Rückflug
    Oma hat eine schöne ___. | schreiben | Schrift, Handschrift
    Die ___ mit der Achterbahn hat mir gefallen. | fahren | Fahrt, Rundfahrt, Abfahrt
    Mit einem einzigen ___ traf sie die Dose. | werfen | Wurf
    Der ___ einer Schlange kann gefährlich sein. | beißen | Biss
    Der ___ in den Daumen musste genäht werden. | schneiden | Schnitt
    Ein lauter ___ beendete das Spiel. | pfeifen | Pfiff, Pfeifton
    Der ___ auf dem Kamel war sehr wackelig. | reiten | Ritt, Ausritt
    Der ___ des Chores erfüllte die Kirche. | singen | Gesang
    Tee ist ein heißes ___. | trinken | Getränk
    Um das Knie trägt er einen weißen ___. | verbinden | Verband
    Der Jäger gab einen ___ in die Luft ab. | schießen | Schuss
    Am ___ des Films weinten alle. | schließen | Schluss
    Die Donau ist ein langer ___. | fließen | Fluss
    Der ___ von frischem Brot lockt uns in die Küche. | riechen | Geruch
    Ohne deine ___ hätte ich es nicht geschafft. | helfen | Hilfe, Mithilfe
    Diese ___ glaubt dir kein Mensch. | lügen | Lüge
    Der alte Schuh war der wichtigste ___ der Forscher. | finden | Fund
    Der helle ___ der Glocke war weit zu hören. | klingen | Klang
    Der ___ mit dem Hammer ging daneben. | schlagen | Schlag
    Am Sonntag ist ___, dann bestimmen alle die neue Bürgermeisterin. | wählen | Wahl, Wahltag
    Auf dem Teller liegt süßes ___. | backen | Gebäck, Backwerk
    Der ___ des Schlüssels ärgert mich sehr. | verlieren | Verlust
    Hier gilt ein strenges ___: Niemand darf rauchen. | verbieten | Verbot, Rauchverbot
    Die ___ des Zuges ist um neun Uhr. | ankommen | Ankunft
    Die ___ des Zuges ist um zehn Uhr. | abfahren | Abfahrt
    Der ___ des Meeresspiegels beunruhigt die Forscher. | ansteigen | Anstieg
    Mit einem festen ___ hielt sie das Seil. | greifen | Griff
    Beim Fahrradrennen war der ___ von Tim zum Glück harmlos. | stürzen | Sturz
    Spanisch ist die ___, die man in Mexiko am häufigsten hört. | sprechen | Sprache
    Der ___ des Museums hat uns gefallen. | besuchen | Besuch
    Nach langem Streit half mir der ___ meiner Freundin. | raten | Rat, Ratschlag
    Der ___ des Diamanten wurde erst am Morgen bemerkt. | rauben | Raub
  `).map((c) => ({ id: c[0], text: c[0], verb: c[1], a: c[2].split(',').map((x) => x.trim()) }));

  /* ======================= Bedeutung ======================= */
  /** Wortart | Wort | Synonym | Antonym | Bereich (Ablenker kommen immer aus anderen Bereichen) */
  D.sinn = cells(`
    A | mutig | tapfer | feige | mut
    A | traurig | betrübt | fröhlich | stimmung
    A | klug | schlau | dumm | geist
    A | schnell | flink | langsam | arbeit
    A | reich | wohlhabend | arm | geld
    A | schmutzig | dreckig | sauber | putz
    A | hübsch | schön | hässlich | aussehen
    A | kaputt | defekt | heil | zustand
    A | schwierig | knifflig | einfach | mühe
    A | faul | träge | fleißig | arbeit
    A | merkwürdig | seltsam | gewöhnlich | art
    A | lecker | köstlich | ungenießbar | essen
    A | riesig | gewaltig | winzig | kraft
    A | gefährlich | riskant | ungefährlich | gefahr
    A | ehrlich | aufrichtig | verlogen | wahr
    A | geizig | knauserig | großzügig | geben
    A | neugierig | wissbegierig | gleichgültig | stimmung
    A | müde | schläfrig | wach | arbeit
    A | berühmt | bekannt | unbekannt | ruhm
    A | zornig | wütend | gelassen | stimmung
    A | frech | unverschämt | höflich | benehmen
    A | schwach | kraftlos | stark | kraft
    A | wirklich | tatsächlich | erfunden | wahr
    A | biegsam | elastisch | starr | form
    V | beginnen | anfangen | aufhören | ablauf
    V | erlauben | gestatten | verbieten | regel
    V | finden | entdecken | verlieren | fund
    V | weinen | heulen | lachen | stimmung
    V | antworten | erwidern | fragen | laut
    V | schließen | zumachen | öffnen | ablauf
    V | loben | rühmen | tadeln | urteil
    V | reden | sprechen | schweigen | laut
    V | siegen | gewinnen | unterliegen | fund
    V | bauen | errichten | abreißen | haus
    V | heben | anheben | senken | höhe
    V | bemerken | feststellen | übersehen | fund
    V | helfen | unterstützen | behindern | hilfe
    V | eilen | hasten | trödeln | tempo
    V | hassen | verabscheuen | lieben | gefühl
    V | erhalten | bekommen | verschenken | fund
    N | Anfang | Beginn | Ende | ablauf
    N | Streit | Zank | Frieden | laut
    N | Lärm | Krach | Stille | laut
    N | Sieg | Triumph | Niederlage | spiel
    N | Mut | Tapferkeit | Feigheit | mut
    N | Gegner | Rivale | Freund | person
    N | Dunkelheit | Finsternis | Helligkeit | licht
    N | Freude | Vergnügen | Trauer | stimmung
    N | Eile | Hast | Ruhe | laut
    N | Lüge | Schwindel | Wahrheit | wahr
    N | Armut | Not | Reichtum | geld
    N | Klugheit | Schlauheit | Dummheit | geist
    D | oft | häufig | selten | zeit1
    D | sofort | unverzüglich | später | zeit2
    D | immer | stets | nie | zeit1
    D | zuerst | zunächst | zuletzt | zeit2
    D | überall | allerorts | nirgends | ort1
  `).map((c) => ({ id: c[1], wa: c[0], wort: c[1], syn: c[2], ant: c[3], feld: c[4] }));

  /** Synonym im Satz: Satz mit GROSS geschriebenem Wort | passt | passt nur in anderen Sätzen */
  D.imSatz = cells(`
    Der Bus fährt durch eine SCHARFE Kurve. | enge | würzige, pikante, geschliffene
    Das Curry ist SCHARF. | stark gewürzt | frisch geschliffen, sehr eng, gut erkennbar
    Das Foto ist SCHARF. | gut erkennbar | stark gewürzt, frisch geschliffen, sehr eng
    Der Richter verhängt eine HARTE Strafe. | strenge | steinige, robuste, trockene
    Die Sängerin hat eine HELLE Stimme. | hohe | sonnige, leuchtende, blonde
    Wir essen in einem FEINEN Restaurant. | vornehmen | dünnen, zarten, pulvrigen
    Das war ein SCHWERER Fehler. | schlimmer | breiter, massiger, klobiger
    Die Prüfung war SCHWER. | schwierig | massig, klobig, wuchtig
    Er ist ein ALTER Freund von mir. | langjähriger | antiker, verdorbener, abgenutzter
    Im Museum steht eine ALTE Vase aus Rom. | antike | betagte, langjährige, ehemalige
    Unser ALTER Trainer arbeitet jetzt in Köln. | ehemaliger | antiker, abgenutzter, verdorbener
    Der Wind bläst heute STARK. | kräftig | muskulös, sportlich, robust
    Unser Hund HÖRT aufs Wort. | gehorcht | vernimmt, erfährt, belauscht
    Nach der Reparatur LÄUFT die Maschine wieder. | funktioniert | rennt, joggt, tropft
    Ich bin erkältet, meine Nase LÄUFT. | tropft | rennt, funktioniert, eilt
    Jetzt habe ich den Witz BEGRIFFEN. | verstanden | angefasst, ergriffen, berührt
    Dieser Zug HÄLT auch in Ulm. | stoppt | trägt, behält, bewahrt
    Lara LÖST das Rätsel. | knackt | schmilzt, lockert, trennt
    Tim LÖST die Schraube. | lockert | enträtselt, klärt, schmilzt
    Der Dieb NAHM die Uhr. | stahl | erhielt, benutzte, schluckte
    Heute NEHMEN wir den Bus. | benutzen | stehlen, ergreifen, schlucken
    Ich NEHME das Eis mit Kirschen, nicht das mit Nüssen. | wähle | stehle, ergreife, erbeute
    Die Preise für Erdbeeren FALLEN. | sinken | stolpern, kippen, plumpsen
    Man sieht jeden Stein im KLAREN Bach. | durchsichtigen | eindeutigen, verständlichen, logischen
    Der Koch war es, das ist ein KLARER Fall. | eindeutiger | gläserner, wolkenloser, sauberer
    Heute Nacht ist der Himmel KLAR. | wolkenlos | verständlich, eindeutig, logisch
    Sie gab mir nur eine KURZE Antwort. | knappe | kleine, winzige, niedrige
    Heute ist das Meer RUHIG. | glatt | schweigsam, stumm, gelassen
    Sie liest ein DICKES Buch. | umfangreiches | beleibtes, rundliches, geschwollenes
    Nach dem Stich war mein Finger ganz DICK. | geschwollen | umfangreich, beleibt, breit gebaut
    Das FRISCHE Brot duftet herrlich. | ofenwarme | kühle, ausgeruhte, saubere
    Zieh dir bitte ein FRISCHES Hemd an. | sauberes | ofenwarmes, ausgeruhtes, kühles
    Am Meer weht ein FRISCHER Wind. | kühler | sauberer, ofenwarmer, ausgeruhter
    Heute ist der Eintritt FREI. | kostenlos | unbesetzt, unabhängig, leer
    Ist der Platz neben dir noch FREI? | unbesetzt | kostenlos, unabhängig, selbstständig
    Vorsicht, die Straße ist GLATT! | rutschig | faltenlos, gebügelt, gekämmt
    Nach dem Bügeln ist das Hemd GLATT. | faltenlos | rutschig, vereist, glitschig
  `).map((c) => ({ id: c[0], text: c[0], a: c[1], no: c[2].split(',').map((x) => x.trim()) }));

  /** Gegenteil in der Wortgruppe: Wortgruppe | Gegenteil hier | Gegenteil in anderen Wortgruppen */
  D.gruppen = cells(`
    das ALTE Brot | das frische Brot | das junge Brot, das moderne Brot, das kurze Brot
    der ALTE Mann | der junge Mann | der neue Mann, der frische Mann, der moderne Mann
    das ALTE Auto | das neue Auto | das junge Auto, das frische Auto, das unreife Auto
    der LEICHTE Koffer | der schwere Koffer | der schwierige Koffer, der dichte Koffer, der starke Koffer
    das LEICHTE Rätsel | das schwierige Rätsel | das dicke Rätsel, das volle Rätsel, das steile Rätsel
    der SÜSSE Apfel | der saure Apfel | der salzige Apfel, der scharfe Apfel, der dunkle Apfel
    das SÜSSE Popcorn | das salzige Popcorn | das scharfe Popcorn, das hässliche Popcorn, das nasse Popcorn
    der STARKE Tee | der dünne Tee | der kraftlose Tee, der arme Tee, der kleine Tee
    der STARKE Ringer | der schwache Ringer | der dünne Ringer, der leise Ringer, der milde Ringer
    die HOHE Stimme | die tiefe Stimme | die niedrige Stimme, die flache Stimme, die untere Stimme
    die HOHE Mauer | die niedrige Mauer | die tiefe Mauer, die leise Mauer, die geringe Mauer
    der HARTE Keks | der weiche Keks | der milde Keks, der leichte Keks, der leise Keks
    die HARTE Strafe | die milde Strafe | die weiche Strafe, die zarte Strafe, die lockere Strafe
    der TROCKENE Kuchen | der saftige Kuchen | der nasse Kuchen, der regnerische Kuchen, der flüssige Kuchen
    die TROCKENEN Socken | die nassen Socken | die saftigen Socken, die süßen Socken, die flüssigen Socken
    das SCHARFE Messer | das stumpfe Messer | das milde Messer, das süße Messer, das runde Messer
    die SCHARFE Soße | die milde Soße | die stumpfe Soße, die leise Soße, die runde Soße
    das SCHARFE Foto | das unscharfe Foto | das stumpfe Foto, das milde Foto, das saure Foto
    das VOLLE Glas | das leere Glas | das hungrige Glas, das dünne Glas, das freie Glas
    die RICHTIGE Antwort | die falsche Antwort | die linke Antwort, die kranke Antwort, die krumme Antwort
    das FRISCHE Obst | das verdorbene Obst | das warme Obst, das müde Obst, das gebrauchte Obst
    der FREIE Platz | der besetzte Platz | der gefangene Platz, der teure Platz, der strenge Platz
    die GLATTE Haut | die raue Haut | die trübe Haut, die spitze Haut, die steile Haut
    die GERADE Linie | die krumme Linie | die schmale Linie, die falsche Linie, die hohle Linie
    die GERADE Zahl | die ungerade Zahl | die flache Zahl, die schiefe Zahl, die schräge Zahl
    das FLACHE Wasser | das tiefe Wasser | das kurze Wasser, das steile Wasser, das dicke Wasser
    der STEILE Hang | der flache Hang | der tiefe Hang, der platte Hang, der dünne Hang
    die DICKE Suppe | die dünne Suppe | die schlanke Suppe, die schmale Suppe, die magere Suppe
    der ECHTE Schmuck | der falsche Schmuck | der erlogene Schmuck, der verlogene Schmuck, der untreue Schmuck
    das HELLE Zimmer | das dunkle Zimmer | das tiefe Zimmer, das dumme Zimmer, das trübsinnige Zimmer
    der REIFE Pfirsich | der unreife Pfirsich | der junge Pfirsich, der neue Pfirsich, der kindische Pfirsich
    das GEKOCHTE Ei | das rohe Ei | das kalte Ei, das wilde Ei, das trockene Ei
  `).map((c) => ({ id: c[0], text: c[0], a: c[1], no: c[2].split(',').map((x) => x.trim()) }));

  /** Artikel der Homonyme, wenn nicht nur „der“ (für die Eingabe mit Artikel) */
  const HOMART = {};
  words('Bank Birne Maus Mutter Note Schale Linse Decke Fliege Karte Krone Scheibe Schlange Tafel Bremse Kapelle Nadel Zelle').forEach((w) => { HOMART[w] = ['die']; });
  words('Schloss Blatt Tor Pflaster Gericht Horn').forEach((w) => { HOMART[w] = ['das']; });
  words('Kiefer Leiter').forEach((w) => { HOMART[w] = ['der', 'die']; });
  words('Tau Pony Schild').forEach((w) => { HOMART[w] = ['der', 'das']; });
  /** Einträge, deren Bedeutungen sich überschneiden: nie als falsche Antwort beieinander (eine Nadel ist auch „Teil einer Pflanze“, eine Bremse auch „Insekt“) */
  const HOMNAH = { Blatt: 'Nadel, Krone, Schale, Zelle, Stock, Linse, Birne, Karte, Strauß, Pass, Kiefer', Bremse: 'Fliege', Nagel: 'Nadel', Scheibe: 'Linse', Boxer: 'Rock, Läufer', Tafel: 'Schild', Karte: 'Schild, Pass', Birne: 'Linse', Kiefer: 'Krone', Flügel: 'Horn' };
  /** Homonyme: Wort | Bedeutung 1 | Bedeutung 2 | Satz zu 1 | Satz zu 2 */
  D.homonyme = cells(`
    Bank | Sitzgelegenheit im Park | Ort, an dem man Geld abhebt | Auf der Bank saßen zwei alte Männer und fütterten Tauben. | Die Bank schließt um vier Uhr, dann bleibt nur der Automat.
    Schloss | großes Gebäude eines Königs | Vorrichtung zum Abschließen | Im Schloss gibt es einen Saal mit hundert Spiegeln. | Das Schloss am Fahrrad klemmt schon wieder.
    Blatt | Teil einer Pflanze | Stück Papier | Ein gelbes Blatt segelte vom Baum. | Schreibe deinen Namen oben auf das Blatt.
    Ball | rundes Sportgerät | Fest, auf dem getanzt wird | Der Ball rollte unter das Auto. | Zum Ball trug die Prinzessin ein grünes Kleid.
    Birne | Obst | Leuchtmittel für eine Lampe | Die Birne ist saftig und süß. | Die Birne ist durchgebrannt, darum ist es im Flur dunkel.
    Maus | kleines Nagetier | Gerät am Computer | Die Maus verschwand in einem Loch. | Klicke mit der Maus auf das Bild.
    Flügel | Körperteil zum Fliegen | großes Klavier | Der Schwan breitete seine Flügel aus. | Auf der Bühne steht ein schwarzer Flügel, die Pianistin setzt sich davor.
    Hahn | männliches Huhn | Teil der Wasserleitung | Der Hahn kräht bei Sonnenaufgang. | Dreh bitte den Hahn zu, das Wasser läuft noch.
    Kiefer | Nadelbaum | Knochen im Gesicht | Unter der Kiefer liegen viele Zapfen. | Beim Kauen bewegt sich der untere Kiefer.
    Leiter | Gerät mit Sprossen | Chef oder Chefin | Papa klettert auf die Leiter und pflückt Kirschen. | Der Leiter der Schule begrüßt die neuen Kinder.
    Tau | dickes Seil | Tropfen auf der Wiese am Morgen | Die Matrosen ziehen an einem Tau. | Am Morgen glitzert der Tau im Gras.
    Tor | großer Eingang | Treffer beim Fußball | Das Tor der Burg war geschlossen. | In der letzten Minute fiel das entscheidende Tor.
    Mutter | Elternteil | Gegenstück zur Schraube | Meine Mutter arbeitet im Krankenhaus. | Zu dieser Schraube fehlt die passende Mutter.
    Nagel | spitzer Stift aus Metall | harte Platte am Finger | Schlag den Nagel mit dem Hammer in das Brett. | Mein Nagel am Daumen ist eingerissen.
    Note | Zeichen für einen Ton | Bewertung in der Schule | Diese Note spielst du mit dem Zeigefinger. | Für das Referat bekam sie eine gute Note.
    Pass | Ausweis für Reisen | Weg über ein Gebirge | An der Grenze zeigte er seinen Pass. | Im Winter liegt auf dem Pass meterhoch Schnee.
    Pflaster | Schutz für eine kleine Wunde | Straßenbelag aus Steinen | Auf mein Knie kommt ein buntes Pflaster. | Die Hufe klappern auf dem Pflaster der alten Gasse.
    Pony | kleines Pferd | Haare über der Stirn | Das Pony frisst eine Möhre. | Ihr Pony hängt ihr in die Augen, sie muss zum Friseur.
    Schale | Außenhaut von Obst | flache Schüssel | Die Schale der Banane kommt auf den Kompost. | In der Schale liegen Nüsse und Kekse.
    Schalter | Knopf für Licht oder Geräte | Verkaufsstelle im Bahnhof | Der Schalter für das Licht ist neben der Tür. | Am Schalter kaufen wir zwei Fahrkarten.
    Schimmel | weißes Pferd | Belag auf altem Brot | Der König ritt auf einem Schimmel. | Auf dem Toast ist Schimmel, wirf ihn weg!
    Strauß | großer Laufvogel | zusammengebundene Blumen | Ein Strauß kann nicht fliegen, aber schnell rennen. | Zum Geburtstag bekam Oma einen Strauß mit Tulpen.
    Strom | elektrische Energie | sehr breiter Fluss | Ohne Strom geht der Kühlschrank nicht. | Der Strom führt nach dem Regen viel Wasser und trägt Schiffe bis ins Meer.
    Ton | etwas, das man hört | Erde zum Töpfern | Die Flöte gab einen schrillen Ton von sich. | Aus feuchtem Ton formt sie eine Tasse.
    Zug | Eisenbahn | Bewegung einer Spielfigur | Der Zug fährt von Gleis drei ab. | Beim Schach ist jetzt dein Zug.
    Linse | kleine Hülsenfrucht | gewölbtes Glas | In der Suppe schwimmt eine Linse. | Die Linse der Kamera ist zerkratzt.
    Decke | wärmendes Tuch | obere Seite eines Zimmers | Leg dir die Decke um die Schultern. | Eine Spinne krabbelt über die Decke, hol die Leiter!
    Fliege | Insekt | Schleife am Hemdkragen | Die Fliege summt am Fenster. | Zum Anzug trägt Opa eine rote Fliege.
    Gericht | gekochte Speise | Ort, an dem ein Richter arbeitet | Mein liebstes Gericht sind Spätzle mit Soße. | Vor Gericht muss der Zeuge die Wahrheit sagen.
    Horn | spitzer Auswuchs am Kopf eines Tieres | Musikinstrument aus Blech | Das Nashorn rammte sein Horn in den Baum. | Im Orchester bläst sie das Horn.
    Karte | Zeichnung einer Landschaft | Stück eines Spiels | Auf der Karte ist der Fluss blau eingezeichnet. | Zieh eine Karte und lege sie offen auf den Tisch.
    Krone | Schmuck auf dem Kopf eines Königs | oberer Teil eines Baumes | Der König setzte die goldene Krone auf. | Hoch oben in der Krone der Eiche nistet ein Specht.
    Läufer | Sportler auf der Laufbahn | langer, schmaler Teppich | Der Läufer erreichte als Erster das Ziel. | Im Flur liegt ein roter Läufer.
    Löffel | Teil des Bestecks | Ohr eines Hasen | Die Suppe isst man mit dem Löffel. | Der Hase stellt einen Löffel auf und lauscht.
    Rock | Kleidungsstück | Musikrichtung | Ihr Rock reicht bis zu den Knien. | Die Band spielt lauten Rock mit drei Gitarren.
    Scheibe | Fensterglas | abgeschnittenes Stück Brot | Der Ball flog durch die Scheibe des Nachbarn. | Ich esse eine Scheibe mit Honig.
    Schild | Tafel mit einem Hinweis | Schutz eines Ritters | Auf dem Schild steht „Baden verboten“. | Der Ritter wehrte den Hieb mit seinem Schild ab.
    Schirm | Schutz vor Regen | Abdeckung einer Lampe | Es regnet, spann den Schirm auf! | Der Schirm der Lampe ist verstaubt.
    Schlange | Kriechtier ohne Beine | Reihe wartender Menschen | Die Schlange häutet sich mehrmals im Jahr. | An der Kasse ist die Schlange heute besonders lang.
    Stock | gerader Ast | Etage eines Hauses | Der Hund bringt den Stock zurück. | Wir wohnen im dritten Stock.
    Tafel | Schreibfläche im Klassenzimmer | flaches Stück Schokolade | Die Lehrerin schreibt das Datum an die Tafel. | Er aß eine ganze Tafel Schokolade.
    Bremse | Teil zum Anhalten | Insekt, das sticht | Vor der Kurve drückte er auf die Bremse. | Auf der Weide hat mich eine Bremse gestochen.
    Boxer | Kampfsportler | Hunderasse | Der Boxer steigt mit roten Handschuhen in den Ring. | Unser Boxer bellt, wenn es klingelt.
    Kapelle | kleine Kirche | Gruppe von Musikern | In der Kapelle brennt eine Kerze vor dem Altar. | Auf dem Dorffest spielte die Kapelle Marschmusik.
    Gang | schmaler Flur | Stufe beim Fahrrad | Am Ende des Ganges ist das Lehrerzimmer. | Am Berg schalte ich in einen kleinen Gang.
    Nadel | spitzes Werkzeug zum Nähen | Blatt eines Tannenbaums | Fädle den Faden in die Nadel ein. | Vom Weihnachtsbaum ist schon jede Nadel abgefallen.
    Zelle | Raum im Gefängnis | kleinster Baustein von Lebewesen | Der Dieb sitzt in seiner Zelle und wartet auf Besuch. | Unter dem Mikroskop erkennt man jede Zelle der Zwiebelhaut.
    Satz | Wörter bis zum Punkt | weiter Sprung | Der letzte Satz der Geschichte ist sehr lang. | Mit einem großen Satz sprang die Katze auf die Mauer.
    Star | Singvogel | sehr berühmte Person | Im Nistkasten brütet ein Star. | Der Star gab nach dem Konzert Autogramme.
  `).map((c) => ({ id: c[0], wort: c[0], b: [c[1], c[2]], s: [c[3], c[4]], art: HOMART[c[0]] || ['der'], nah: words(HOMNAH[c[0]] || '') }));

  /** Wortfelder: Titel | Wortart | Wörter | Felder, mit denen es Überschneidungen gibt (pfeffern: werfen oder würzen; schmieren: schreiben oder Brote schmieren) */
  D.felder = cells(`
    gehen | V | schlendern, rennen, schleichen, humpeln, spazieren, marschieren, trippeln, stolzieren, bummeln |
    sprechen | V | flüstern, murmeln, plaudern, stottern, tuscheln, erwidern, behaupten, berichten, brüllen | weinen, lachen
    sehen | V | blicken, starren, beobachten, spähen, gucken, betrachten, mustern, blinzeln, anschauen |
    lachen | V | kichern, grinsen, schmunzeln, lächeln, prusten, feixen | weinen, sprechen
    weinen | V | schluchzen, wimmern, jammern, heulen, plärren, greinen | sprechen, lachen
    essen | V | kauen, schmatzen, naschen, futtern, schlemmen, knabbern, speisen, verschlingen |
    putzen | V | wischen, schrubben, fegen, kehren, polieren, abstauben, spülen |
    Haus | N | Villa, Hütte, Palast, Bungalow, Hochhaus, Burg, Iglu, Schloss |
    Gewässer | N | Bach, Fluss, Teich, Meer, Tümpel, Ozean, Kanal, Weiher |
    Wetter | N | Nebel, Hagel, Regen, Sturm, Gewitter, Schnee, Frost, Sonnenschein |
    Gefühle | N | Freude, Wut, Trauer, Angst, Neid, Stolz, Eifersucht, Liebe |
    Werkzeug | N | Hammer, Zange, Säge, Feile, Bohrer, Schraubenzieher, Meißel, Spaten |
    Musikinstrumente | N | Geige, Trommel, Flöte, Trompete, Klavier, Gitarre, Harfe, Tuba |
    Berufe | N | Schreinerin, Bäcker, Pilotin, Maurer, Ärztin, Friseur, Gärtnerin, Kellner |
    groß | A | riesig, gewaltig, enorm, hünenhaft, mächtig, gigantisch | schön
    mutig | A | tapfer, furchtlos, kühn, unerschrocken, beherzt, verwegen |
    schön | A | hübsch, prächtig, herrlich, reizend, bezaubernd, wunderbar | groß
    schnell | A | flink, rasch, eilig, blitzartig, flott, hastig |
    müde | A | schläfrig, erschöpft, matt, schlapp, übermüdet, verschlafen |
    kalt | A | eisig, frostig, kühl, frisch, winterlich, eiskalt |
    schlafen | V | schlummern, dösen, einnicken, pennen, schnarchen |
    schneiden | V | hacken, sägen, schnippeln, raspeln, hobeln, zerteilen | kochen
    werfen | V | schleudern, schmeißen, pfeffern, katapultieren, schnippen | kochen, essen, schneiden
    schreiben | V | kritzeln, notieren, tippen, verfassen, unterzeichnen, schmieren | sprechen, essen, kochen
    kochen | V | braten, dünsten, grillen, backen, sieden, schmoren, rösten | essen, schneiden
    Fahrzeuge | N | Lastwagen, Traktor, Motorrad, Bus, Fahrrad, Straßenbahn, Kutsche, Roller |
    Möbel | N | Tisch, Stuhl, Schrank, Kommode, Regal, Sofa, Sessel, Hocker |
    Kleidung | N | Mantel, Pullover, Rock, Hose, Mütze, Weste, Bluse, Jacke |
    Gemüse | N | Karotte, Gurke, Spinat, Lauch, Kohlrabi, Brokkoli, Radieschen, Zucchini |
    klein | A | winzig, zierlich, zwergenhaft, mickrig, klitzeklein | schön
    wütend | A | zornig, aufgebracht, verärgert, empört, erbost, grimmig |
    klug | A | schlau, gescheit, intelligent, weise, clever, gewitzt |
  `).map((c) => ({ id: c[0], titel: c[0], wa: c[1], ja: words(c[2]), nah: words(c[3] || '') }));
})();
