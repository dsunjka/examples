/* ==========================================================================
   Verben-Daten für „Zeitreise der Verben“ (Deutsch Klasse 4, LehrplanPLUS Bayern: Sprache untersuchen – Verb, Zeitformen).
   Alles von Hand geschrieben und prüfbar: LT.k4.vd = { VERBS, byInf, FRAMES, SUBJ, ADV, … }.

   Verbtabelle (eine Zeile je Verb):
     V(Grundform, Typ, Hilfsverb, Häufigkeit, „ich du er wir ihr sie“ im Präsens, dieselben sechs im Präteritum, Partizip II [, Zusatz])
     Typ:        'schwach' | 'stark' | 'gemischt' (unregelmäßig wie bringen – brachte – gebracht)
     Hilfsverb:  'h' = haben, 's' = sein, 'b' = beides üblich (regional verschieden: sitzen, stehen, liegen, ziehen) – solche Verben
                 kommen NIE im Perfekt eines Satzes oder einer Hilfsverb-Aufgabe vor.
     Häufigkeit: 1 = sehr häufig in der Grundschule, 2 = häufig, 3 = seltener
     Zusatz:     'u' = untrennbare Vorsilbe (be-, ver-, er-, ent-: Partizip ohne ge-), 'i' = Verb auf -ieren (Partizip ohne ge-),
                 sonst die trennbare Vorsilbe (ein, auf, mit …): dann stehen die sechs Formen OHNE Vorsilbe (wie sie im Satz vorn stehen:
                 „ich steige ein“ = steige + ein), das Partizip II aber vollständig (eingestiegen).
     „–“: diese Form ist zweifach üblich und wird nie abgefragt (Präteritum, du, bei Stamm auf s, ß, x, z, sch: du last/lasest, du aßt/aßest;
         Präsens, du, bei waschen: du wäschst/wäscht).
   Prüfung: tests/lint-verben.js (unabhängiger Regelkonjugator für schwache Verben, zweite, getrennt geschriebene Liste und
   Abgleich mit einer Online-Quelle für starke und unregelmäßige Verben).

   Satzrahmen (FRAMES): [Verb, Rest, Subjekte] – „Rest“ steht zwischen gebeugtem Verb und Satzklammer-Ende und passt zu JEDER Person.
   Subjekte: 'h' = Mensch (ich, du, Mia, wir …), sonst ein Schlüssel aus SUBJ (Hund, Zug …). Sätze entstehen in zeit-tasks.js.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const K = LT.k4;
  const VD = (K.vd = {});

  const six = (s) => s.split(' ').map((x) => (x === '–' ? null : x));
  const VERBS = [];
  const V = (inf, typ, aux, f, pr, pt, pii, extra) => {
    const v = { inf, typ, aux, f, pr: six(pr), pt: six(pt), pii, pre: '', kind: '' };
    if (extra === 'u' || extra === 'i') v.kind = extra; else if (extra) v.pre = extra;
    VERBS.push(v);
  };

  /* ---------------- schwache Verben (regelmäßig: -te, ge-…-t) ---------------- */
  V('machen', 'schwach', 'h', 1, 'mache machst macht machen macht machen', 'machte machtest machte machten machtet machten', 'gemacht');
  V('spielen', 'schwach', 'h', 1, 'spiele spielst spielt spielen spielt spielen', 'spielte spieltest spielte spielten spieltet spielten', 'gespielt');
  V('lernen', 'schwach', 'h', 1, 'lerne lernst lernt lernen lernt lernen', 'lernte lerntest lernte lernten lerntet lernten', 'gelernt');
  V('kaufen', 'schwach', 'h', 1, 'kaufe kaufst kauft kaufen kauft kaufen', 'kaufte kauftest kaufte kauften kauftet kauften', 'gekauft');
  V('wohnen', 'schwach', 'h', 1, 'wohne wohnst wohnt wohnen wohnt wohnen', 'wohnte wohntest wohnte wohnten wohntet wohnten', 'gewohnt');
  V('fragen', 'schwach', 'h', 1, 'frage fragst fragt fragen fragt fragen', 'fragte fragtest fragte fragten fragtet fragten', 'gefragt');
  V('sagen', 'schwach', 'h', 1, 'sage sagst sagt sagen sagt sagen', 'sagte sagtest sagte sagten sagtet sagten', 'gesagt');
  V('hören', 'schwach', 'h', 1, 'höre hörst hört hören hört hören', 'hörte hörtest hörte hörten hörtet hörten', 'gehört');
  V('lachen', 'schwach', 'h', 1, 'lache lachst lacht lachen lacht lachen', 'lachte lachtest lachte lachten lachtet lachten', 'gelacht');
  V('malen', 'schwach', 'h', 1, 'male malst malt malen malt malen', 'malte maltest malte malten maltet malten', 'gemalt');
  V('zeigen', 'schwach', 'h', 1, 'zeige zeigst zeigt zeigen zeigt zeigen', 'zeigte zeigtest zeigte zeigten zeigtet zeigten', 'gezeigt');
  V('suchen', 'schwach', 'h', 1, 'suche suchst sucht suchen sucht suchen', 'suchte suchtest suchte suchten suchtet suchten', 'gesucht');
  V('holen', 'schwach', 'h', 1, 'hole holst holt holen holt holen', 'holte holtest holte holten holtet holten', 'geholt');
  V('brauchen', 'schwach', 'h', 1, 'brauche brauchst braucht brauchen braucht brauchen', 'brauchte brauchtest brauchte brauchten brauchtet brauchten', 'gebraucht');
  V('legen', 'schwach', 'h', 1, 'lege legst legt legen legt legen', 'legte legtest legte legten legtet legten', 'gelegt');
  V('stellen', 'schwach', 'h', 1, 'stelle stellst stellt stellen stellt stellen', 'stellte stelltest stellte stellten stelltet stellten', 'gestellt');
  V('kochen', 'schwach', 'h', 1, 'koche kochst kocht kochen kocht kochen', 'kochte kochtest kochte kochten kochtet kochten', 'gekocht');
  V('tanzen', 'schwach', 'h', 2, 'tanze tanzt tanzt tanzen tanzt tanzen', 'tanzte tanztest tanzte tanzten tanztet tanzten', 'getanzt');
  V('bauen', 'schwach', 'h', 1, 'baue baust baut bauen baut bauen', 'baute bautest baute bauten bautet bauten', 'gebaut');
  V('wandern', 'schwach', 's', 2, 'wandere wanderst wandert wandern wandert wandern', 'wanderte wandertest wanderte wanderten wandertet wanderten', 'gewandert');
  V('arbeiten', 'schwach', 'h', 1, 'arbeite arbeitest arbeitet arbeiten arbeitet arbeiten', 'arbeitete arbeitetest arbeitete arbeiteten arbeitetet arbeiteten', 'gearbeitet');
  V('warten', 'schwach', 'h', 1, 'warte wartest wartet warten wartet warten', 'wartete wartetest wartete warteten wartetet warteten', 'gewartet');
  V('baden', 'schwach', 'h', 2, 'bade badest badet baden badet baden', 'badete badetest badete badeten badetet badeten', 'gebadet');
  V('reisen', 'schwach', 's', 2, 'reise reist reist reisen reist reisen', 'reiste reistest reiste reisten reistet reisten', 'gereist');
  V('regnen', 'schwach', 'h', 1, 'regne regnest regnet regnen regnet regnen', 'regnete regnetest regnete regneten regnetet regneten', 'geregnet');
  V('zeichnen', 'schwach', 'h', 1, 'zeichne zeichnest zeichnet zeichnen zeichnet zeichnen', 'zeichnete zeichnetest zeichnete zeichneten zeichnetet zeichneten', 'gezeichnet');
  V('rechnen', 'schwach', 'h', 1, 'rechne rechnest rechnet rechnen rechnet rechnen', 'rechnete rechnetest rechnete rechneten rechnetet rechneten', 'gerechnet');
  V('öffnen', 'schwach', 'h', 1, 'öffne öffnest öffnet öffnen öffnet öffnen', 'öffnete öffnetest öffnete öffneten öffnetet öffneten', 'geöffnet');
  V('antworten', 'schwach', 'h', 2, 'antworte antwortest antwortet antworten antwortet antworten', 'antwortete antwortetest antwortete antworteten antwortetet antworteten', 'geantwortet');
  V('sammeln', 'schwach', 'h', 1, 'sammle sammelst sammelt sammeln sammelt sammeln', 'sammelte sammeltest sammelte sammelten sammeltet sammelten', 'gesammelt');
  V('klettern', 'schwach', 's', 2, 'klettere kletterst klettert klettern klettert klettern', 'kletterte klettertest kletterte kletterten klettertet kletterten', 'geklettert');
  V('basteln', 'schwach', 'h', 2, 'bastle bastelst bastelt basteln bastelt basteln', 'bastelte basteltest bastelte bastelten basteltet bastelten', 'gebastelt');
  V('füttern', 'schwach', 'h', 2, 'füttere fütterst füttert füttern füttert füttern', 'fütterte füttertest fütterte fütterten füttertet fütterten', 'gefüttert');
  V('putzen', 'schwach', 'h', 2, 'putze putzt putzt putzen putzt putzen', 'putzte putztest putzte putzten putztet putzten', 'geputzt');
  V('duschen', 'schwach', 'h', 2, 'dusche duschst duscht duschen duscht duschen', 'duschte duschtest duschte duschten duschtet duschten', 'geduscht');
  V('feiern', 'schwach', 'h', 2, 'feiere feierst feiert feiern feiert feiern', 'feierte feiertest feierte feierten feiertet feierten', 'gefeiert');
  V('schicken', 'schwach', 'h', 2, 'schicke schickst schickt schicken schickt schicken', 'schickte schicktest schickte schickten schicktet schickten', 'geschickt');
  V('schenken', 'schwach', 'h', 2, 'schenke schenkst schenkt schenken schenkt schenken', 'schenkte schenktest schenkte schenkten schenktet schenkten', 'geschenkt');
  V('träumen', 'schwach', 'h', 2, 'träume träumst träumt träumen träumt träumen', 'träumte träumtest träumte träumten träumtet träumten', 'geträumt');
  V('lächeln', 'schwach', 'h', 2, 'lächle lächelst lächelt lächeln lächelt lächeln', 'lächelte lächeltest lächelte lächelten lächeltet lächelten', 'gelächelt');
  V('glauben', 'schwach', 'h', 2, 'glaube glaubst glaubt glauben glaubt glauben', 'glaubte glaubtest glaubte glaubten glaubtet glaubten', 'geglaubt');
  V('weinen', 'schwach', 'h', 2, 'weine weinst weint weinen weint weinen', 'weinte weintest weinte weinten weintet weinten', 'geweint');
  V('zählen', 'schwach', 'h', 2, 'zähle zählst zählt zählen zählt zählen', 'zählte zähltest zählte zählten zähltet zählten', 'gezählt');
  V('bellen', 'schwach', 'h', 2, 'belle bellst bellt bellen bellt bellen', 'bellte belltest bellte bellten belltet bellten', 'gebellt');
  V('turnen', 'schwach', 'h', 2, 'turne turnst turnt turnen turnt turnen', 'turnte turntest turnte turnten turntet turnten', 'geturnt');
  /* schwache Verben mit untrennbarer Vorsilbe oder auf -ieren: Partizip II ohne ge- */
  V('besuchen', 'schwach', 'h', 1, 'besuche besuchst besucht besuchen besucht besuchen', 'besuchte besuchtest besuchte besuchten besuchtet besuchten', 'besucht', 'u');
  V('erzählen', 'schwach', 'h', 1, 'erzähle erzählst erzählt erzählen erzählt erzählen', 'erzählte erzähltest erzählte erzählten erzähltet erzählten', 'erzählt', 'u');
  V('erklären', 'schwach', 'h', 2, 'erkläre erklärst erklärt erklären erklärt erklären', 'erklärte erklärtest erklärte erklärten erklärtet erklärten', 'erklärt', 'u');
  V('bezahlen', 'schwach', 'h', 2, 'bezahle bezahlst bezahlt bezahlen bezahlt bezahlen', 'bezahlte bezahltest bezahlte bezahlten bezahltet bezahlten', 'bezahlt', 'u');
  V('erleben', 'schwach', 'h', 2, 'erlebe erlebst erlebt erleben erlebt erleben', 'erlebte erlebtest erlebte erlebten erlebtet erlebten', 'erlebt', 'u');
  V('entdecken', 'schwach', 'h', 2, 'entdecke entdeckst entdeckt entdecken entdeckt entdecken', 'entdeckte entdecktest entdeckte entdeckten entdecktet entdeckten', 'entdeckt', 'u');
  V('telefonieren', 'schwach', 'h', 2, 'telefoniere telefonierst telefoniert telefonieren telefoniert telefonieren', 'telefonierte telefoniertest telefonierte telefonierten telefoniertet telefonierten', 'telefoniert', 'i');
  V('probieren', 'schwach', 'h', 2, 'probiere probierst probiert probieren probiert probieren', 'probierte probiertest probierte probierten probiertet probierten', 'probiert', 'i');

  /* ---------------- starke Verben (Vokalwechsel im Stamm: ging, gegangen) ---------------- */
  V('gehen', 'stark', 's', 1, 'gehe gehst geht gehen geht gehen', 'ging gingst ging gingen gingt gingen', 'gegangen');
  V('kommen', 'stark', 's', 1, 'komme kommst kommt kommen kommt kommen', 'kam kamst kam kamen kamt kamen', 'gekommen');
  V('laufen', 'stark', 's', 1, 'laufe läufst läuft laufen lauft laufen', 'lief liefst lief liefen lieft liefen', 'gelaufen');
  V('essen', 'stark', 'h', 1, 'esse isst isst essen esst essen', 'aß – aß aßen aßt aßen', 'gegessen');
  V('lesen', 'stark', 'h', 1, 'lese liest liest lesen lest lesen', 'las – las lasen last lasen', 'gelesen');
  V('fahren', 'stark', 's', 1, 'fahre fährst fährt fahren fahrt fahren', 'fuhr fuhrst fuhr fuhren fuhrt fuhren', 'gefahren');
  V('sehen', 'stark', 'h', 1, 'sehe siehst sieht sehen seht sehen', 'sah sahst sah sahen saht sahen', 'gesehen');
  V('geben', 'stark', 'h', 1, 'gebe gibst gibt geben gebt geben', 'gab gabst gab gaben gabt gaben', 'gegeben');
  V('nehmen', 'stark', 'h', 1, 'nehme nimmst nimmt nehmen nehmt nehmen', 'nahm nahmst nahm nahmen nahmt nahmen', 'genommen');
  V('sprechen', 'stark', 'h', 2, 'spreche sprichst spricht sprechen sprecht sprechen', 'sprach sprachst sprach sprachen spracht sprachen', 'gesprochen');
  V('helfen', 'stark', 'h', 2, 'helfe hilfst hilft helfen helft helfen', 'half halfst half halfen halft halfen', 'geholfen');
  V('schwimmen', 'stark', 's', 1, 'schwimme schwimmst schwimmt schwimmen schwimmt schwimmen', 'schwamm schwammst schwamm schwammen schwammt schwammen', 'geschwommen');
  V('singen', 'stark', 'h', 1, 'singe singst singt singen singt singen', 'sang sangst sang sangen sangt sangen', 'gesungen');
  V('trinken', 'stark', 'h', 1, 'trinke trinkst trinkt trinken trinkt trinken', 'trank trankst trank tranken trankt tranken', 'getrunken');
  V('finden', 'stark', 'h', 1, 'finde findest findet finden findet finden', 'fand fandest fand fanden fandet fanden', 'gefunden');
  V('schreiben', 'stark', 'h', 1, 'schreibe schreibst schreibt schreiben schreibt schreiben', 'schrieb schriebst schrieb schrieben schriebt schrieben', 'geschrieben');
  V('bleiben', 'stark', 's', 1, 'bleibe bleibst bleibt bleiben bleibt bleiben', 'blieb bliebst blieb blieben bliebt blieben', 'geblieben');
  V('schlafen', 'stark', 'h', 1, 'schlafe schläfst schläft schlafen schlaft schlafen', 'schlief schliefst schlief schliefen schlieft schliefen', 'geschlafen');
  V('fallen', 'stark', 's', 1, 'falle fällst fällt fallen fallt fallen', 'fiel fielst fiel fielen fielt fielen', 'gefallen');
  V('tragen', 'stark', 'h', 2, 'trage trägst trägt tragen tragt tragen', 'trug trugst trug trugen trugt trugen', 'getragen');
  V('waschen', 'stark', 'h', 2, 'wasche – wäscht waschen wascht waschen', 'wusch – wusch wuschen wuscht wuschen', 'gewaschen');
  V('halten', 'stark', 'h', 2, 'halte hältst hält halten haltet halten', 'hielt hieltest hielt hielten hieltet hielten', 'gehalten');
  V('lassen', 'stark', 'h', 2, 'lasse lässt lässt lassen lasst lassen', 'ließ – ließ ließen ließt ließen', 'gelassen');
  V('rufen', 'stark', 'h', 2, 'rufe rufst ruft rufen ruft rufen', 'rief riefst rief riefen rieft riefen', 'gerufen');
  V('heißen', 'stark', 'h', 2, 'heiße heißt heißt heißen heißt heißen', 'hieß – hieß hießen hießt hießen', 'geheißen');
  V('treffen', 'stark', 'h', 2, 'treffe triffst trifft treffen trefft treffen', 'traf trafst traf trafen traft trafen', 'getroffen');
  V('werfen', 'stark', 'h', 2, 'werfe wirfst wirft werfen werft werfen', 'warf warfst warf warfen warft warfen', 'geworfen');
  V('schneiden', 'stark', 'h', 2, 'schneide schneidest schneidet schneiden schneidet schneiden', 'schnitt schnittest schnitt schnitten schnittet schnitten', 'geschnitten');
  V('steigen', 'stark', 's', 2, 'steige steigst steigt steigen steigt steigen', 'stieg stiegst stieg stiegen stiegt stiegen', 'gestiegen');
  V('fliegen', 'stark', 's', 1, 'fliege fliegst fliegt fliegen fliegt fliegen', 'flog flogst flog flogen flogt flogen', 'geflogen');
  V('springen', 'stark', 's', 1, 'springe springst springt springen springt springen', 'sprang sprangst sprang sprangen sprangt sprangen', 'gesprungen');
  V('schließen', 'stark', 'h', 2, 'schließe schließt schließt schließen schließt schließen', 'schloss – schloss schlossen schlosst schlossen', 'geschlossen');
  V('beißen', 'stark', 'h', 3, 'beiße beißt beißt beißen beißt beißen', 'biss – biss bissen bisst bissen', 'gebissen');
  V('ziehen', 'stark', 'b', 2, 'ziehe ziehst zieht ziehen zieht ziehen', 'zog zogst zog zogen zogt zogen', 'gezogen');
  V('schieben', 'stark', 'h', 3, 'schiebe schiebst schiebt schieben schiebt schieben', 'schob schobst schob schoben schobt schoben', 'geschoben');
  V('wachsen', 'stark', 's', 2, 'wachse wächst wächst wachsen wachst wachsen', 'wuchs – wuchs wuchsen wuchst wuchsen', 'gewachsen');
  V('fangen', 'stark', 'h', 2, 'fange fängst fängt fangen fangt fangen', 'fing fingst fing fingen fingt fingen', 'gefangen');
  V('schlagen', 'stark', 'h', 2, 'schlage schlägst schlägt schlagen schlagt schlagen', 'schlug schlugst schlug schlugen schlugt schlugen', 'geschlagen');
  V('leihen', 'stark', 'h', 3, 'leihe leihst leiht leihen leiht leihen', 'lieh liehst lieh liehen lieht liehen', 'geliehen');
  V('scheinen', 'stark', 'h', 3, 'scheine scheinst scheint scheinen scheint scheinen', 'schien schienst schien schienen schient schienen', 'geschienen');
  V('riechen', 'stark', 'h', 3, 'rieche riechst riecht riechen riecht riechen', 'roch rochst roch rochen rocht rochen', 'gerochen');
  V('sinken', 'stark', 's', 3, 'sinke sinkst sinkt sinken sinkt sinken', 'sank sankst sank sanken sankt sanken', 'gesunken');
  V('binden', 'stark', 'h', 3, 'binde bindest bindet binden bindet binden', 'band bandest band banden bandet banden', 'gebunden');
  V('bitten', 'stark', 'h', 3, 'bitte bittest bittet bitten bittet bitten', 'bat batest bat baten batet baten', 'gebeten');
  V('klingen', 'stark', 'h', 3, 'klinge klingst klingt klingen klingt klingen', 'klang klangst klang klangen klangt klangen', 'geklungen');
  V('fressen', 'stark', 'h', 3, 'fresse frisst frisst fressen fresst fressen', 'fraß – fraß fraßen fraßt fraßen', 'gefressen');
  V('lügen', 'stark', 'h', 3, 'lüge lügst lügt lügen lügt lügen', 'log logst log logen logt logen', 'gelogen');
  V('gießen', 'stark', 'h', 3, 'gieße gießt gießt gießen gießt gießen', 'goss – goss gossen gosst gossen', 'gegossen');
  V('stehen', 'stark', 'b', 1, 'stehe stehst steht stehen steht stehen', 'stand standest stand standen standet standen', 'gestanden');
  V('sitzen', 'stark', 'b', 1, 'sitze sitzt sitzt sitzen sitzt sitzen', 'saß – saß saßen saßt saßen', 'gesessen');
  V('liegen', 'stark', 'b', 1, 'liege liegst liegt liegen liegt liegen', 'lag lagst lag lagen lagt lagen', 'gelegen');
  /* starke Verben mit untrennbarer Vorsilbe (gewinnen: das ge- gehört zum Verb, das Partizip gewonnen hat es darum auch) */
  V('beginnen', 'stark', 'h', 2, 'beginne beginnst beginnt beginnen beginnt beginnen', 'begann begannst begann begannen begannt begannen', 'begonnen', 'u');
  V('gewinnen', 'stark', 'h', 2, 'gewinne gewinnst gewinnt gewinnen gewinnt gewinnen', 'gewann gewannst gewann gewannen gewannt gewannen', 'gewonnen');
  V('verlieren', 'stark', 'h', 2, 'verliere verlierst verliert verlieren verliert verlieren', 'verlor verlorst verlor verloren verlort verloren', 'verloren', 'u');
  V('vergessen', 'stark', 'h', 2, 'vergesse vergisst vergisst vergessen vergesst vergessen', 'vergaß – vergaß vergaßen vergaßt vergaßen', 'vergessen', 'u');
  V('verstehen', 'stark', 'h', 2, 'verstehe verstehst versteht verstehen versteht verstehen', 'verstand verstandest verstand verstanden verstandet verstanden', 'verstanden', 'u');
  V('bekommen', 'stark', 'h', 2, 'bekomme bekommst bekommt bekommen bekommt bekommen', 'bekam bekamst bekam bekamen bekamt bekamen', 'bekommen', 'u');

  /* ---------------- gemischte und unregelmäßige Verben ---------------- */
  V('bringen', 'gemischt', 'h', 1, 'bringe bringst bringt bringen bringt bringen', 'brachte brachtest brachte brachten brachtet brachten', 'gebracht');
  V('denken', 'gemischt', 'h', 1, 'denke denkst denkt denken denkt denken', 'dachte dachtest dachte dachten dachtet dachten', 'gedacht');
  V('kennen', 'gemischt', 'h', 2, 'kenne kennst kennt kennen kennt kennen', 'kannte kanntest kannte kannten kanntet kannten', 'gekannt');
  V('nennen', 'gemischt', 'h', 2, 'nenne nennst nennt nennen nennt nennen', 'nannte nanntest nannte nannten nanntet nannten', 'genannt');
  V('rennen', 'gemischt', 's', 2, 'renne rennst rennt rennen rennt rennen', 'rannte ranntest rannte rannten ranntet rannten', 'gerannt');
  V('wissen', 'gemischt', 'h', 2, 'weiß weißt weiß wissen wisst wissen', 'wusste wusstest wusste wussten wusstet wussten', 'gewusst');
  /* Hilfsverben */
  V('sein', 'gemischt', 's', 1, 'bin bist ist sind seid sind', 'war warst war waren wart waren', 'gewesen');
  V('haben', 'gemischt', 'h', 1, 'habe hast hat haben habt haben', 'hatte hattest hatte hatten hattet hatten', 'gehabt');
  V('werden', 'gemischt', 's', 1, 'werde wirst wird werden werdet werden', 'wurde wurdest wurde wurden wurdet wurden', 'geworden');

  /* ---------------- trennbare Verben (Vorsilbe steht im Satz am Ende; Formen ohne Vorsilbe) ---------------- */
  V('einsteigen', 'stark', 's', 1, 'steige steigst steigt steigen steigt steigen', 'stieg stiegst stieg stiegen stiegt stiegen', 'eingestiegen', 'ein');
  V('aussteigen', 'stark', 's', 1, 'steige steigst steigt steigen steigt steigen', 'stieg stiegst stieg stiegen stiegt stiegen', 'ausgestiegen', 'aus');
  V('aufstehen', 'stark', 's', 1, 'stehe stehst steht stehen steht stehen', 'stand standest stand standen standet standen', 'aufgestanden', 'auf');
  V('anrufen', 'stark', 'h', 1, 'rufe rufst ruft rufen ruft rufen', 'rief riefst rief riefen rieft riefen', 'angerufen', 'an');
  V('mitkommen', 'stark', 's', 1, 'komme kommst kommt kommen kommt kommen', 'kam kamst kam kamen kamt kamen', 'mitgekommen', 'mit');
  V('ankommen', 'stark', 's', 1, 'komme kommst kommt kommen kommt kommen', 'kam kamst kam kamen kamt kamen', 'angekommen', 'an');
  V('zurückkommen', 'stark', 's', 2, 'komme kommst kommt kommen kommt kommen', 'kam kamst kam kamen kamt kamen', 'zurückgekommen', 'zurück');
  V('einkaufen', 'schwach', 'h', 1, 'kaufe kaufst kauft kaufen kauft kaufen', 'kaufte kauftest kaufte kauften kauftet kauften', 'eingekauft', 'ein');
  V('aufräumen', 'schwach', 'h', 1, 'räume räumst räumt räumen räumt räumen', 'räumte räumtest räumte räumten räumtet räumten', 'aufgeräumt', 'auf');
  V('abholen', 'schwach', 'h', 1, 'hole holst holt holen holt holen', 'holte holtest holte holten holtet holten', 'abgeholt', 'ab');
  V('mitnehmen', 'stark', 'h', 1, 'nehme nimmst nimmt nehmen nehmt nehmen', 'nahm nahmst nahm nahmen nahmt nahmen', 'mitgenommen', 'mit');
  V('zumachen', 'schwach', 'h', 2, 'mache machst macht machen macht machen', 'machte machtest machte machten machtet machten', 'zugemacht', 'zu');
  V('aufmachen', 'schwach', 'h', 2, 'mache machst macht machen macht machen', 'machte machtest machte machten machtet machten', 'aufgemacht', 'auf');
  V('anziehen', 'stark', 'h', 2, 'ziehe ziehst zieht ziehen zieht ziehen', 'zog zogst zog zogen zogt zogen', 'angezogen', 'an');
  V('aufwachen', 'schwach', 's', 2, 'wache wachst wacht wachen wacht wachen', 'wachte wachtest wachte wachten wachtet wachten', 'aufgewacht', 'auf');
  V('einschlafen', 'stark', 's', 1, 'schlafe schläfst schläft schlafen schlaft schlafen', 'schlief schliefst schlief schliefen schlieft schliefen', 'eingeschlafen', 'ein');
  V('losfahren', 'stark', 's', 2, 'fahre fährst fährt fahren fahrt fahren', 'fuhr fuhrst fuhr fuhren fuhrt fuhren', 'losgefahren', 'los');
  V('abfahren', 'stark', 's', 1, 'fahre fährst fährt fahren fahrt fahren', 'fuhr fuhrst fuhr fuhren fuhrt fuhren', 'abgefahren', 'ab');
  V('anfangen', 'stark', 'h', 1, 'fange fängst fängt fangen fangt fangen', 'fing fingst fing fingen fingt fingen', 'angefangen', 'an');
  V('aufhören', 'schwach', 'h', 1, 'höre hörst hört hören hört hören', 'hörte hörtest hörte hörten hörtet hörten', 'aufgehört', 'auf');
  V('zuhören', 'schwach', 'h', 1, 'höre hörst hört hören hört hören', 'hörte hörtest hörte hörten hörtet hörten', 'zugehört', 'zu');
  V('mitspielen', 'schwach', 'h', 2, 'spiele spielst spielt spielen spielt spielen', 'spielte spieltest spielte spielten spieltet spielten', 'mitgespielt', 'mit');
  V('fernsehen', 'stark', 'h', 2, 'sehe siehst sieht sehen seht sehen', 'sah sahst sah sahen saht sahen', 'ferngesehen', 'fern');
  V('aufpassen', 'schwach', 'h', 1, 'passe passt passt passen passt passen', 'passte passtest passte passten passtet passten', 'aufgepasst', 'auf');
  V('einschalten', 'schwach', 'h', 2, 'schalte schaltest schaltet schalten schaltet schalten', 'schaltete schaltetest schaltete schalteten schaltetet schalteten', 'eingeschaltet', 'ein');
  V('vorlesen', 'stark', 'h', 1, 'lese liest liest lesen lest lesen', 'las – las lasen last lasen', 'vorgelesen', 'vor');
  V('wegwerfen', 'stark', 'h', 2, 'werfe wirfst wirft werfen werft werfen', 'warf warfst warf warfen warft warfen', 'weggeworfen', 'weg');
  V('mitbringen', 'gemischt', 'h', 1, 'bringe bringst bringt bringen bringt bringen', 'brachte brachtest brachte brachten brachtet brachten', 'mitgebracht', 'mit');
  V('aufschreiben', 'stark', 'h', 2, 'schreibe schreibst schreibt schreiben schreibt schreiben', 'schrieb schriebst schrieb schrieben schriebt schrieben', 'aufgeschrieben', 'auf');
  V('abschreiben', 'stark', 'h', 2, 'schreibe schreibst schreibt schreiben schreibt schreiben', 'schrieb schriebst schrieb schrieben schriebt schrieben', 'abgeschrieben', 'ab');
  V('nachdenken', 'gemischt', 'h', 2, 'denke denkst denkt denken denkt denken', 'dachte dachtest dachte dachten dachtet dachten', 'nachgedacht', 'nach');
  V('hinfallen', 'stark', 's', 2, 'falle fällst fällt fallen fallt fallen', 'fiel fielst fiel fielen fielt fielen', 'hingefallen', 'hin');
  V('weggehen', 'stark', 's', 2, 'gehe gehst geht gehen geht gehen', 'ging gingst ging gingen gingt gingen', 'weggegangen', 'weg');
  V('vorbereiten', 'schwach', 'h', 2, 'bereite bereitest bereitet bereiten bereitet bereiten', 'bereitete bereitetest bereitete bereiteten bereitetet bereiteten', 'vorbereitet', 'vor');

  const byInf = new Map();
  VERBS.forEach((v) => byInf.set(v.inf, v));
  VD.VERBS = VERBS;
  VD.byInf = byInf;
  VD.PERSONS = ['ich', 'du', 'er/sie/es', 'wir', 'ihr', 'sie'];

  /* ---------------- Subjekte (Person 1–6: ich, du, er/sie/es, wir, ihr, sie [Mehrzahl]) ---------------- */
  VD.SUBJ = {
    h: [['ich', 1], ['du', 2], ['er', 3], ['Mia', 3], ['Tom', 3], ['Lena', 3], ['Paul', 3], ['Mama', 3], ['Opa', 3], ['unsere Lehrerin', 3],
      ['wir', 4], ['ihr', 5], ['die Kinder', 6], ['meine Freunde', 6], ['Tom und Mia', 6]],
    hund: [['der Hund', 3], ['die Hunde', 6]],
    hund1: [['der Hund', 3]],
    katze: [['die Katze', 3], ['die Katzen', 6]],
    tiere: [['der Hund', 3], ['die Katze', 3], ['die Hunde', 6], ['die Katzen', 6]],
    vogel: [['der Vogel', 3], ['die Vögel', 6]],
    sonne: [['die Sonne', 3]],
    es: [['es', 3]],
    zug: [['der Zug', 3], ['die Züge', 6]],
    blume: [['die Blume', 3], ['die Blumen', 6]],
    boot: [['das Boot', 3], ['die Boote', 6]],
    glocke: [['die Glocke', 3], ['die Glocken', 6]],
  };
  /** Zeitwörter am Satzanfang: je Zeitform passende Angaben (eindeutig: nie „Morgen gehe ich …“ als Gegenwart). */
  VD.ADV = {
    pres: ['Jetzt', 'Gerade', 'Im Moment'], // „Heute“ nur bei langen Handlungen (VD.advList)
    praet: ['Gestern', 'Vorhin', 'Letzte Woche', 'Vor drei Tagen'],
    perf: ['Gestern', 'Vorhin', 'Letzte Woche', 'Vor drei Tagen'],
    fut: ['Morgen', 'Bald', 'Nächste Woche', 'Im nächsten Jahr'],
  };

  /* ---------------- Satzrahmen: [Verb, Rest, Subjekte] ---------------- */
  const FRAMES = [];
  const F = (inf, rests, subj) => rests.split(' | ').forEach((r) => FRAMES.push({ inf, rest: r, subj: subj || 'h' }));

  /* schwach */
  F('machen', 'die Hausaufgaben | einen Kuchen | ein Foto');
  F('spielen', 'im Garten | mit dem Ball | Fußball');
  F('lernen', 'für die Schule | ein Gedicht | neue Wörter');
  F('kaufen', 'Brot | ein Eis | neue Schuhe');
  F('wohnen', 'in einer kleinen Stadt | im dritten Stock');
  F('fragen', 'den Lehrer | nach dem Weg');
  F('sagen', 'die Wahrheit | ein Wort');
  F('hören', 'Musik | ein Lied | einen Vogel');
  F('lachen', 'laut | über den Witz');
  F('malen', 'ein Bild | ein Haus | einen Regenbogen');
  F('zeigen', 'das Foto | den Weg');
  F('suchen', 'den Schlüssel | ein Buch | die Brille');
  F('holen', 'Wasser | den Ball | die Jacke');
  F('brauchen', 'einen Stift | etwas Zeit');
  F('legen', 'das Buch auf den Tisch | die Jacke auf das Bett');
  F('stellen', 'die Tasse auf den Tisch | den Korb in die Ecke');
  F('kochen', 'Suppe | Nudeln | Tee');
  F('tanzen', 'im Wohnzimmer | auf der Bühne');
  F('bauen', 'ein Haus aus Holz | eine Burg aus Sand | einen Turm');
  F('wandern', 'durch den Wald | zum Gipfel');
  F('arbeiten', 'im Garten | in der Schule');
  F('warten', 'auf den Bus | vor der Tür');
  F('baden', 'im See | in der Wanne');
  F('reisen', 'nach Italien | ans Meer');
  F('regnen', 'den ganzen Tag | in Strömen', 'es');
  F('zeichnen', 'einen Hund | eine Landkarte');
  F('rechnen', 'die Aufgabe | im Kopf');
  F('öffnen', 'die Tür | das Fenster');
  F('antworten', 'ganz leise | auf die Frage');
  F('sammeln', 'Steine | Briefmarken | Muscheln');
  F('klettern', 'auf den Baum | auf die Mauer');
  F('basteln', 'eine Laterne | ein Vogelhaus');
  F('füttern', 'die Enten | die Katze');
  F('putzen', 'die Fenster | die Schuhe');
  F('duschen', 'kalt | nach dem Sport');
  F('feiern', 'ein Fest | Geburtstag');
  F('schicken', 'einen Brief | eine Nachricht');
  F('schenken', 'ein Buch | eine Blume');
  F('träumen', 'von den Ferien | von einem Pferd');
  F('lächeln', 'freundlich | still');
  F('glauben', 'an Wunder | dem Freund');
  F('weinen', 'leise | vor Freude');
  F('zählen', 'die Äpfel | bis hundert');
  F('bellen', 'laut | die ganze Nacht', 'hund');
  F('turnen', 'in der Halle | am Reck');
  F('besuchen', 'die Oma | einen Freund | den Zoo');
  F('erzählen', 'eine Geschichte | einen Witz');
  F('erklären', 'die Regel | den Weg');
  F('bezahlen', 'die Rechnung | das Eis');
  F('erleben', 'ein Abenteuer | einen schönen Tag');
  F('entdecken', 'eine Höhle | einen Schatz');
  F('telefonieren', 'mit der Oma | mit einem Freund');
  F('probieren', 'den Kuchen | die Suppe');
  /* stark */
  F('gehen', 'zur Schule | nach Hause | in den Park');
  F('kommen', 'zu Besuch | nach Hause | in die Klasse');
  F('laufen', 'zum Bahnhof | durch den Park | nach Hause');
  F('essen', 'einen Apfel | Nudeln | ein Brot');
  F('lesen', 'ein Buch | die Zeitung | eine Geschichte');
  F('fahren', 'mit dem Rad zur Schule | nach Berlin | in die Stadt');
  F('sehen', 'einen Film | den Regenbogen | ein Reh');
  F('geben', 'dem Hund Wasser | der Oma ein Bild');
  F('nehmen', 'einen Stift | den Bus | ein Stück Kuchen');
  F('sprechen', 'laut | mit dem Lehrer | Englisch');
  F('helfen', 'dem Nachbarn | der Oma | beim Kochen');
  F('schwimmen', 'über den See | ans Ufer | zur Insel');
  F('singen', 'ein Lied | im Chor | laut');
  F('trinken', 'Wasser | einen Saft | Tee');
  F('finden', 'den Schlüssel | einen Pilz | eine Muschel');
  F('schreiben', 'einen Brief | ein Diktat | eine Geschichte');
  F('bleiben', 'zu Hause | im Bett | bei der Oma');
  F('schlafen', 'tief | bis acht Uhr | im Zelt');
  F('fallen', 'vom Baum | auf den Boden | in den Schnee');
  F('tragen', 'einen Rucksack | die Tasche | ein Kleid');
  F('waschen', 'das Auto | die Hände | das Obst');
  F('halten', 'den Ball | eine Rede | das Seil');
  F('lassen', 'das Fenster offen | die Tür offen');
  F('rufen', 'die Katze | laut | den Arzt');
  F('heißen', 'Bello | Max', 'hund1');
  F('treffen', 'einen Freund | die Oma | den Lehrer');
  F('werfen', 'den Ball | einen Stein | eine Münze');
  F('schneiden', 'das Brot | den Kuchen | Papier');
  F('steigen', 'auf den Berg | auf einen Stuhl');
  F('fliegen', 'nach Spanien | über die Berge');
  F('fliegen', 'über das Dach | zum Baum', 'vogel');
  F('springen', 'ins Wasser | über den Bach | auf das Trampolin');
  F('schließen', 'die Tür | das Fenster | das Tor');
  F('beißen', 'in den Apfel | in das Brot');
  F('ziehen', 'am Seil | an der Schnur');
  F('schieben', 'den Wagen | das Fahrrad | den Stuhl');
  F('wachsen', 'schnell | im Garten', 'blume');
  F('fangen', 'den Ball | einen Fisch | einen Schmetterling');
  F('schlagen', 'den Ball | die Trommel');
  F('leihen', 'ein Buch | einen Stift | das Fahrrad');
  F('scheinen', 'hell | den ganzen Tag', 'sonne');
  F('riechen', 'an der Blume | den Kuchen');
  F('sinken', 'langsam | auf den Grund', 'boot');
  F('binden', 'einen Strauß | die Schnürsenkel | einen Knoten');
  F('bitten', 'um Hilfe | um Ruhe');
  F('klingen', 'laut | hell', 'glocke');
  F('fressen', 'das Futter | Fleisch', 'tiere');
  F('lügen', 'nicht | nicht gern');
  F('gießen', 'die Blumen | den Garten | die Pflanzen');
  F('stehen', 'vor der Tür | im Garten | am Fenster');
  F('sitzen', 'auf dem Sofa | am Tisch | im Garten');
  F('liegen', 'im Bett | auf dem Teppich | am Strand');
  F('beginnen', 'die Aufgabe | das Spiel | mit der Arbeit');
  F('gewinnen', 'das Spiel | den Preis | das Rennen');
  F('verlieren', 'den Schlüssel | das Spiel | die Mütze');
  F('vergessen', 'die Hausaufgaben | den Namen | die Jacke');
  F('verstehen', 'die Aufgabe | das Wort | die Frage');
  F('bekommen', 'ein Geschenk | einen Brief | Post');
  /* gemischt und Hilfsverben */
  F('bringen', 'den Brief | das Essen | eine Torte');
  F('denken', 'an die Ferien | an den Hund');
  F('kennen', 'den Weg | die Nachbarn | das Lied');
  F('nennen', 'den Hund Bello | die Katze Mimi');
  F('rennen', 'zum Bus | über die Wiese | durch den Garten');
  F('wissen', 'die Antwort | den Weg | die Lösung');
  F('sein', 'im Garten | müde | zu Hause');
  F('haben', 'einen Hund | viel Spaß | Hunger');
  F('werden', 'müde | ungeduldig | nervös | ganz nass');
  /* trennbar: der Rest steht zwischen gebeugtem Verb und Vorsilbe */
  F('einsteigen', 'in den Bus | in den Zug | ins Auto');
  F('aussteigen', 'aus dem Bus | am Bahnhof | aus dem Zug');
  F('aufstehen', 'früh | leise');
  F('anrufen', 'die Oma | den Arzt | einen Freund');
  F('mitkommen', 'zum Spielplatz | ins Kino');
  F('ankommen', 'am Bahnhof | in der Schule | pünktlich');
  F('zurückkommen', 'nach Hause | in die Stadt');
  F('einkaufen', 'im Supermarkt | auf dem Markt');
  F('aufräumen', 'das Zimmer | den Tisch | die Spielsachen');
  F('abholen', 'die Oma | das Paket | die Kleinen');
  F('mitnehmen', 'den Schirm | eine Flasche Wasser | die Jacke');
  F('zumachen', 'die Tür | das Fenster | die Tasche');
  F('aufmachen', 'die Tür | das Paket | das Fenster');
  F('anziehen', 'eine Jacke | die Schuhe | einen Pulli');
  F('aufwachen', 'früh | vom Lärm');
  F('einschlafen', 'schnell | im Auto');
  F('losfahren', 'mit dem Fahrrad | im Auto');
  F('abfahren', 'pünktlich | vom Bahnhof', 'zug');
  F('anfangen', 'mit dem Spiel | mit der Arbeit');
  F('aufhören', 'mit dem Lärm | mit dem Spiel');
  F('zuhören', 'ganz genau | dem Lehrer');
  F('mitspielen', 'beim Spiel | im Team');
  F('fernsehen', 'im Wohnzimmer | zu Hause');
  F('aufpassen', 'auf die Kleinen | im Verkehr');
  F('einschalten', 'das Licht | den Fernseher | die Lampe');
  F('vorlesen', 'eine Geschichte | ein Märchen | ein Gedicht');
  F('wegwerfen', 'den Müll | die Verpackung | das Papier');
  F('mitbringen', 'einen Kuchen | Blumen | ein Geschenk');
  F('aufschreiben', 'die Hausaufgaben | die Zahl | das Wort');
  F('abschreiben', 'den Text | das Wort | die Sätze');
  F('nachdenken', 'über die Aufgabe | lange');
  F('hinfallen', 'auf der Treppe | beim Rennen | auf dem Eis'); // ohne Richtung (aber: in den Schnee fallen)
  F('weggehen', 'aus dem Zimmer | von hier');
  F('vorbereiten', 'das Essen | die Party | den Vortrag');

  /* Zeitwort und Handlung müssen zusammenpassen: „Vorhin“ heißt vor ein paar Stunden, nicht „eine ganze Nacht lang“ oder „nach Spanien“; „Jetzt/Gerade/Im Moment“
     passt nicht zu „den ganzen Tag“. Rahmen mit langer Dauer, Reise oder Zustand bekommen deshalb andere Zeitwörter („Gestern“, „Letzte Woche“, „Heute“). */
  const LONG = new Set(['wohnen', 'reisen', 'regnen', 'scheinen', 'wachsen', 'bellen|die ganze Nacht', 'schlafen|bis acht Uhr', 'fliegen|nach Spanien', 'fliegen|über die Berge',
    'fahren|nach Berlin', 'wandern|zum Gipfel', 'haben|einen Hund']);
  const DUR = new Set(['regnen|den ganzen Tag', 'bellen|die ganze Nacht', 'scheinen|den ganzen Tag', 'schlafen|bis acht Uhr']);
  VD.isLong = (fr) => LONG.has(fr.inf) || LONG.has(fr.inf + '|' + fr.rest);
  VD.hasDur = (fr) => DUR.has(fr.inf + '|' + fr.rest);
  /** Zeitwort-Auswahl für Zeitform und Satzrahmen */
  VD.advList = (tense, fr) => {
    let list = VD.ADV[tense] || [];
    if (fr && (tense === 'praet' || tense === 'perf') && VD.isLong(fr)) list = list.filter((x) => x !== 'Vorhin');
    if (fr && tense === 'pres' && VD.hasDur(fr)) list = ['Heute'];
    return list;
  };

  VD.FRAMES = FRAMES;
  VD.framesOf = (inf) => FRAMES.filter((f) => f.inf === inf);
})();
