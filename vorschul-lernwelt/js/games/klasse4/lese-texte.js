/* ==========================================================================
   Lese-Labor – Texte und Fragen (von Hand geschrieben, Deutsch Klasse 4, LehrplanPLUS Bayern Jahrgangsstufe 3/4: Lesen – mit Texten umgehen).
   Reine Daten, keine Oberfläche: LT.k4.ld = { TEXTS, SORTEN, … }. Aufgaben baut js/games/klasse4/lese-tasks.js, geprüft wird alles von
   tests/lint-lese.js mit dem UNABHÄNGIGEN Prüfer tests/lib/lese-regeln.js (eigene Zerlegung, eigene Schlüsselwort-Tests).

   Ein Text:  T(id, sorte, ts, titel, abs, extra, fragen)
     id      eindeutige Kennung („sach-eisvogel“)
     sorte   'erz' Erzählung | 'sach' Sachtext | 'gedicht' Gedicht | 'beschr' Beschreibung | 'anleit' Anleitung | 'brief' Brief oder E-Mail
     ts      Stufe des Textes 1–8 (Länge, Satzbau, Wortschatz; vom Lint gegen Länge und Lesbarkeitsmaß geprüft)
     abs     Absätze (bei Gedichten: Strophen); jeder Absatz ist eine Liste von Einheiten (Sätze, bei Gedichten Verszeilen). Eine Einheit ist antippbar.
     extra   { zw: ['Überschrift|schlüssel schlüssel', …] (je Absatz eine Zwischenüberschrift mit Schlüsselwörtern, die im Absatz stehen),
               fakt: 'F…' (Zeile im Faktenblatt, nur Sachtexte), reim: [[Zeile, Zeile], …] (Gedichte: Reimpaare als Nummern der Einheiten) }
   Eine Frage:  Q(skill, stufe, frage, belege, optionen, extra)
     skill   'info' | 'beleg' | 'schluss' | 'wort' | 'folge' | 'titel' | 'haupt'
     belege  Textstücke (je genau EINE Einheit des Textes enthält sie): die Stelle, die die Antwort trägt (beim Hinweis nach einem Fehler hervorgehoben)
     optionen  (Auswahl) Zeichenketten  '+richtig|schlüssel'  |  '-falsch|schlüssel !fehlende,Wörter'  |  '-Einzelheit|~schlüssel'
                 +  richtige Antwort (genau eine); Schlüssel stehen in den Belegen
                 -  falsche Antwort; „!a,b“: Wörter, die im ganzen Text NICHT vorkommen (der Unterschied zur Textaussage);
                    Schlüssel vor „!“: Wörter, die im Beleg stehen (die Antwort widerspricht ihm: „plausibel, aber nach dem Text falsch“);
                    „~“: nur eine Einzelheit (Schlüssel stehen in genau einem Absatz; für Überschrift und Hauptaussage)
               'beleg': optionen = Schlüsselwörter der einen Einheit, die nur dort vorkommen
               'folge' mit { order: true }: optionen = die Schritte in richtiger Reihenfolge, belege = je Schritt ein Textstück (in Textreihenfolge)
     extra   { w: 'Wort' (Wortfrage: das Wort, das im Text hervorgehoben wird), mk: true (Merkmalfrage entfällt), … }
   Alle Texte sind nach Duden (neue Rechtschreibung) geschrieben; Fakten der Sachtexte: Faktenblatt außerhalb des Repositorys (Quellen im README).
   ========================================================================== */
(function () {
  'use strict';
  const K = (window.LT.k4 = window.LT.k4 || {});
  const TEXTS = [];
  const T = (id, sorte, ts, titel, abs, extra, q) => TEXTS.push(Object.assign({ id, sorte, ts, titel, abs, q: q || [] }, extra || {}));
  const Q = (s, l, f, b, o, x) => Object.assign({ s, l, f, b, o }, x || {});

  /* ======================= SACHTEXTE ======================= */

  T('sach-eisvogel', 'sach', 5, 'Der Eisvogel', [
    ['Der Eisvogel ist ein kleiner Vogel mit schillernd blauem Rücken und orangefarbenem Bauch.',
      'Er ist nur etwa 17 Zentimeter lang und wiegt ungefähr 40 Gramm.'],
    ['Am liebsten sitzt er auf einem Ast über dem Wasser und beobachtet kleine Fische.',
      'Sobald er einen entdeckt, stürzt er sich blitzschnell hinab und packt ihn mit dem Schnabel.',
      'Danach fliegt er auf seinen Ast zurück und verschluckt die Beute.'],
    ['Zum Brüten gräbt der Eisvogel eine Röhre in eine steile Uferwand.',
      'Sie ist oft mehr als einen halben Meter lang.',
      'Das Weibchen legt dort meist sechs bis sieben Eier, aus denen nach etwa drei Wochen die Jungen schlüpfen.',
      'Eisvögel brauchen sauberes Wasser mit steilen Ufern, und davon gibt es nur noch wenige.',
      'Deshalb wurde der Eisvogel 1973 und 2009 zum Vogel des Jahres gewählt.']
  ], { fakt: 'F01', zw: ['Klein und bunt|zentimeter blauem', 'Blitzschnell zum Fisch|fische sturzt', 'Die Brutröhre|rohre eier'] }, [
    Q('info', 3, 'Wovon ernährt sich der Eisvogel laut Text?', ['beobachtet kleine Fische'],
      ['+Von kleinen Fischen|fische', '-Von Wasserpflanzen|!wasserpflanze', '-Von Käfern und Würmern|!käfer,würm', '-Von Fröschen|!frosch']),
    Q('info', 3, 'Wo gräbt der Eisvogel die Röhre für seine Jungen?', ['gräbt der Eisvogel eine Röhre'],
      ['+In einer steilen Uferwand|uferwand', '-Im Wurzelwerk eines Baumes|!wurzel', '-Im Schilf am Wasser|!schilf', '-In einer Felsspalte|!felsspalte']),
    Q('beleg', 6, 'Tippe den Satz, der verrät, wie viele Eier das Weibchen meist legt.', ['sechs bis sieben Eier'], 'sechs eier'),
    Q('folge', 3, 'Bringe die Schritte der Jagd in die richtige Reihenfolge.',
      ['beobachtet kleine Fische', 'stürzt er sich blitzschnell', 'fliegt er auf seinen Ast zurück'],
      ['Er sitzt auf dem Ast und beobachtet Fische.', 'Er stürzt sich hinab und packt einen Fisch.', 'Er fliegt zurück und verschluckt die Beute.'], { order: true }),
    Q('titel', 5, 'Welche Überschrift passt am besten zum ganzen Text?', [],
      ['+Der Eisvogel – ein kleiner Fischjäger|eisvogel fische', '-Wie der Eisvogel seine Brutröhre im Frühling baut|~rohre eier', '-Alle Vögel Deutschlands|!deutschlands', '-Fische im Bach|~fische sturzt']),
    Q('wort', 4, 'Was bedeutet „schillernd“ im ersten Satz?', ['kleiner Vogel mit schillernd blauem Rücken'],
      ['+in wechselnden Farben glänzend|blauem', '-stumpf und grau gefärbt|!stumpf', '-ganz dunkel und ohne Glanz|!ohne glanz', '-mit vielen weißen Punkten|!weißen punkten'], { w: 'schillernd' })
  ]);

  T('sach-biene', 'sach', 5, 'Die Honigbiene', [
    ['In einem Bienenstock leben im Sommer oft 40 000 bis 60 000 Honigbienen.',
      'Fast alle davon sind Arbeiterinnen.',
      'Sie putzen den Stock, bauen Waben und füttern die Larven.',
      'Nur eine einzige Biene im Stock ist die Königin.',
      'Sie legt an einem Tag bis zu 2000 Eier.'],
    ['Wenn eine Arbeiterin eine gute Futterquelle gefunden hat, fliegt sie zurück zum Stock.',
      'Dort verrät sie den anderen Bienen den Weg durch einen Tanz, den Schwänzeltanz.',
      'Der Forscher Karl von Frisch entschlüsselte ihn und bekam 1973 den Nobelpreis für seine Bienenforschung.',
      'Mit dem Tanz zeigt die Biene, in welcher Richtung und wie weit entfernt die Blüten liegen.'],
    ['Aus dem Nektar der Blüten machen die Bienen Honig.',
      'Er dient ihnen im Winter als Nahrung.',
      'Menschen, die Bienen halten, heißen Imker.']
  ], { fakt: 'F02', zw: ['Ein Volk im Stock|bienenstock konigin', 'Der Tanz der Bienen|tanz richtung', 'Nektar und Honig|nektar honig'] }, [
    Q('info', 3, 'Wie viele Eier kann die Königin an einem Tag legen?', ['bis zu 2000 Eier'],
      ['+Bis zu 2000|2000', '-Bis zu 500|!500', '-Bis zu 5000|!5000', '-Bis zu 20 000|!20 000']),
    Q('info', 4, 'Wozu dient der Schwänzeltanz?', ['zeigt die Biene, in welcher Richtung'],
      ['+Er zeigt den anderen Bienen, wo Blüten liegen|richtung blüten', '-Er soll die Königin begrüßen|!begrüß', '-Er warnt vor Feinden|!warn,feind', '-Er lockt andere Insekten an|!insekten']),
    Q('wort', 2, 'Was ist ein Imker?', ['Bienen halten, heißen Imker'],
      ['+Ein Mensch, der Bienen hält|menschen bienen halten', '-Ein Mensch, der Honig kauft|!kauft', '-Ein Tier, das Honig sammelt|!tier,sammelt', '-Ein Werkzeug für den Bienenstock|!werkzeug'], { w: 'Imker' }),
    Q('schluss', 5, 'Warum heißen fast alle Bienen im Stock „Arbeiterinnen“?', ['Sie putzen den Stock'],
      ['+Weil sie viele Arbeiten im Stock erledigen|putzen bauen füttern', '-Weil sie nur nachts arbeiten|!nachts', '-Weil nur sie Eier legen|!nur sie legen', '-Weil sie den ganzen Sommer lang nur für den Imker arbeiten|!für den imker']),
    Q('titel', 4, 'Welche Überschrift passt am besten zum ganzen Text?', [],
      ['+Honigbienen und ihr Leben im Stock|bienen stock', '-Der Imker bei der Arbeit im Garten am Bienenhaus|~imker', '-Die Ameisen im Wald|!ameise', '-Wie man Kuchen backt|!kuchen'])
  ]);

  T('sach-biber', 'sach', 6, 'Der Biber', [
    ['Der Biber ist das größte Nagetier Europas.',
      'Er kann über 20 Kilogramm schwer werden.',
      'Sein Schwanz ist breit und flach wie eine Kelle, und sein dichtes Fell schützt ihn vor Nässe.'],
    ['Biber fällen mit ihren starken Zähnen Bäume und fressen Rinde, Blätter und Zweige.',
      'Sie sind also Pflanzenfresser.',
      'Die Zähne wachsen ein Leben lang nach, weil sie sich beim Nagen abnutzen.',
      'Mit Ästen und Schlamm bauen Biber Dämme, damit das Wasser steigt.',
      'Im aufgestauten Wasser legen sie ihre Burg an, deren Eingang unter Wasser liegt.'],
    ['In Bayern war der Biber im 19. Jahrhundert ausgerottet.',
      'Seit 1966 setzen Naturschützer wieder Biber aus.',
      'Heute leben wieder viele Biber an Bächen und Flüssen in Bayern.']
  ], { fakt: 'F03', zw: ['Ein großes Nagetier|nagetier kilogramm', 'Zähne und Dämme|zähne damme', 'Zurück in Bayern|bayern 1966'] }, [
    Q('info', 3, 'Was frisst der Biber laut Text?', ['fressen Rinde, Blätter und Zweige'],
      ['+Rinde, Blätter und Zweige|rinde blätter zweige', '-Fische und Frösche|!fische,frösche', '-Insekten und Würmer|!insekten,würmer', '-Gras und Körner|!körner']),
    Q('info', 4, 'Warum bauen Biber Dämme?', ['Dämme, damit das Wasser steigt'],
      ['+Damit das Wasser steigt|wasser steigt', '-Damit der Fluss schneller fließt|!schneller', '-Damit sie Fische fangen können|!fangen', '-Damit sie vor Schnee geschützt sind|!schnee']),
    Q('beleg', 5, 'Tippe den Satz, der erklärt, warum die Zähne des Bibers nicht zu kurz werden.', ['wachsen ein Leben lang nach'], 'nach abnutzen'),
    Q('wort', 6, 'Was bedeutet „aufgestauten“ in dem Satz über die Burg?', ['Im aufgestauten Wasser', 'bauen Biber Dämme'],
      ['+von einem Damm zurückgehalten und deshalb höher|damme wasser steigt', '-sehr kalt und mit Eis bedeckt|!eis bedeckt', '-schmutzig und voller Schlamm, Laub und Zweigen vom Ufer|!schmutzig', '-schnell fließend und wild|!wild'], { w: 'aufgestauten' }),
    Q('schluss', 7, 'Was kann man aus dem Text schließen?', ['im 19. Jahrhundert ausgerottet', 'Seit 1966'],
      ['+Vor 1966 gab es in Bayern kaum noch Biber.|ausgerottet 1966', '-Biber haben in Bayern nie gelebt.|!nie gelebt', '-Biber werden in Bayern noch heute überall gejagt.|!gejagt', '-Biber fressen am liebsten Fische.|!fische']),
    Q('titel', 5, 'Welche Überschrift passt am besten zum ganzen Text?', [],
      ['+Der Biber – Baumeister am Wasser|biber', '-Die Zähne des Bibers|~zähne', '-Das Leben der Wale|!wal', '-Biber in Bayern und ihre Wiederkehr nach langer Zeit|~bayern'])
  ]);

  T('sach-zugspitze', 'sach', 4, 'Die Zugspitze', [
    ['Die Zugspitze ist mit 2962 Metern der höchste Berg Deutschlands.',
      'Sie liegt in Bayern, direkt an der Grenze zu Österreich.'],
    ['Wer nicht zu Fuß hinaufsteigen möchte, kann mit der Bahn fahren.',
      'Mehrere Bahnen, darunter eine Zahnradbahn, bringen Besucher bis nach oben.'],
    ['Je höher man steigt, desto kälter wird es.',
      'Deshalb gibt es auf der Zugspitze sogar kleine Gletscher.']
  ], { fakt: 'F04', zw: ['Der höchste Berg|metern grenze', 'Mit der Bahn nach oben|bahn zahnradbahn', 'Kalt und eisig|kälter gletscher'] }, [
    Q('info', 2, 'Wie hoch ist die Zugspitze?', ['mit 2962 Metern'],
      ['+2962 Meter|2962', '-2692 Meter|!2692', '-1962 Meter|!1962', '-3962 Meter|!3962']),
    Q('info', 3, 'An welches Land grenzt die Zugspitze?', ['Grenze zu Österreich'],
      ['+Österreich|österreich', '-Schweiz|!schweiz', '-Italien|!italien', '-Tschechien|!tschechien']),
    Q('schluss', 5, 'Was kann man aus dem Text schließen?', ['Je höher man steigt', 'kleine Gletscher'],
      ['+Im Tal ist es meistens wärmer als auf dem Gipfel.|kälter höher', '-Auf der Zugspitze ist es im Sommer am wärmsten.|!am wärmsten', '-Gletscher gibt es nur im Tal und nie auf dem Berg.|!nur im tal', '-Die Bahn fährt nur im Winter.|!nur im winter'])
  ]);

  T('sach-donau', 'sach', 7, 'Die Donau', [
    ['Die Donau ist der zweitlängste Fluss Europas.',
      'Sie ist rund 2850 Kilometer lang.',
      'Ihre Quelle liegt im Schwarzwald, wo sich die Bäche Brigach und Breg bei Donaueschingen treffen.'],
    ['Auf ihrem Weg fließt die Donau durch zehn Länder, zum Beispiel durch Österreich, Ungarn und Rumänien.',
      'In Bayern kommt sie unter anderem an Ingolstadt, Regensburg und Passau vorbei.'],
    ['Ihre Reise endet am Schwarzen Meer.',
      'Dort bildet sie ein großes Delta.',
      'Ein Delta entsteht, wenn sich ein Fluss kurz vor der Mündung in viele Arme teilt.',
      'Das Donaudelta ist die Heimat vieler Vogelarten.']
  ], { fakt: 'F05', zw: ['Länge und Quelle|kilometer quelle', 'Durch Länder und Städte|zehn lander passau', 'Am Schwarzen Meer|delta mundung'] }, [
    Q('info', 4, 'Durch wie viele Länder fließt die Donau?', ['durch zehn Länder'],
      ['+Zehn|zehn', '-Fünf|!fünf', '-Acht|!acht', '-Zwölf|!zwölf']),
    Q('beleg', 4, 'Tippe den Satz, der sagt, wo die Donau entsteht.', ['Ihre Quelle liegt im Schwarzwald'], 'quelle schwarzwald'),
    Q('wort', 6, 'Was ist ein Delta?', ['Ein Delta entsteht'],
      ['+Eine Mündung, in der sich der Fluss in viele Arme teilt|mündung arme teilt', '-Ein Wasserfall am Ende des Flusses|!wasserfall', '-Die Stelle weit oben im Gebirge, an der ein Fluss entspringt|!entspringt', '-Eine Brücke über den Fluss|!brücke'], { w: 'Delta' }),
    Q('folge', 6, 'Bringe die Stationen der Donau in die richtige Reihenfolge, von der Quelle bis zum Ende.',
      ['Ihre Quelle liegt im Schwarzwald', 'In Bayern kommt sie', 'Ihre Reise endet am Schwarzen Meer'],
      ['Sie entsteht bei Donaueschingen.', 'Sie fließt an Regensburg und Passau vorbei.', 'Sie mündet im Schwarzen Meer.'], { order: true }),
    Q('haupt', 7, 'Welche Überschrift passt am besten zum ganzen Text?', [],
      ['+Die Donau – von der Quelle bis zum Meer|donau quelle meer', '-Die Stadt Passau|~passau', '-Das Donaudelta und seine vielen Vögel und Fische|~delta vogelarten', '-Der längste Fluss Europas|!der längste'])
  ]);

  T('sach-draisine', 'sach', 5, 'Die Laufmaschine', [
    ['Vor mehr als 200 Jahren gab es noch keine Fahrräder.',
      'Im Jahr 1817 stellte Karl Drais in Mannheim sein neues Gefährt vor.',
      'Es hieß Laufmaschine und hatte zwei Räder, einen Holzrahmen und einen Lenker, aber keine Pedale.'],
    ['Man setzte sich auf den Sattel und stieß sich mit den Füßen vom Boden ab.',
      'So rollte man schneller, als man laufen konnte.',
      'Bergab musste man nicht einmal die Füße benutzen.'],
    ['Später bauten Erfinder Pedale an das Vorderrad.',
      'Das Fahrrad mit Kette, wie wir es heute kennen, gibt es erst seit dem Ende des 19. Jahrhunderts.']
  ], { fakt: 'F06', zw: ['Eine neue Erfindung|1817 mannheim', 'So fuhr man damals|sattel fußen', 'Pedale kommen dazu|pedale kette'] }, [
    Q('info', 2, 'In welchem Jahr stellte Karl Drais seine Laufmaschine vor?', ['Im Jahr 1817'],
      ['+1817|1817', '-1717|!1717', '-1917|!1917', '-1871|!1871']),
    Q('info', 4, 'Woran erkennt man, dass die Laufmaschine noch kein richtiges Fahrrad war?', ['aber keine Pedale'],
      ['+Sie hatte keine Pedale.|keine pedale', '-Sie hatte nur ein Rad.|!nur ein rad', '-Sie hatte keinen Lenker.|!keinen lenker', '-Sie war aus Metall gebaut.|!metall']),
    Q('folge', 4, 'Bringe die Erfindungen in die richtige Reihenfolge.',
      ['stellte Karl Drais', 'bauten Erfinder Pedale', 'Das Fahrrad mit Kette'],
      ['Karl Drais baut die Laufmaschine.', 'Erfinder bauen Pedale an das Vorderrad.', 'Das Fahrrad mit Kette entsteht.'], { order: true }),
    Q('schluss', 6, 'Warum stieß man sich bei der Laufmaschine mit den Füßen ab?', ['aber keine Pedale', 'stieß sich mit den Füßen vom Boden ab'],
      ['+Sie hatte keine Pedale zum Antreiben.|keine pedale füßen', '-Sie hatte keinen Lenker, mit dem man steuern kann.|!keinen lenker zum', '-Sie war zu schwer zum Rollen.|!zu schwer', '-Sie hatte nur ein Rad.|!nur ein rad']),
    Q('titel', 5, 'Welche Überschrift passt am besten zum ganzen Text?', [],
      ['+Von der Laufmaschine zum Fahrrad|laufmaschine fahrrad', '-Karl Drais und seine Erfindung in Mannheim|~mannheim', '-Fahrradfahren im Verkehr|!verkehr', '-Die erste Eisenbahn|!eisenbahn'])
  ]);

  T('sach-blauwal', 'sach', 5, 'Der Blauwal', [
    ['Der Blauwal ist das größte Tier, das heute auf der Erde lebt.',
      'Er wird bis zu 30 Meter lang.',
      'Das ist länger als zwei Linienbusse hintereinander.',
      'Sein Gewicht beträgt oft mehr als 100 Tonnen.'],
    ['Obwohl der Blauwal im Meer lebt, ist er kein Fisch.',
      'Er ist ein Säugetier und atmet Luft durch Lungen.',
      'Deshalb muss er regelmäßig zum Atmen auftauchen.',
      'Seine Jungen trinken Milch bei der Mutter.'],
    ['Das größte Tier der Erde ernährt sich von sehr kleinen Tieren.',
      'Es sind winzige Krebse, die Krill heißen.',
      'Der Wal nimmt riesige Mengen Wasser ins Maul und presst es durch seine Barten wieder heraus.',
      'Der Krill bleibt in den Barten hängen.',
      'Ein Blauwal verschluckt am Tag mehrere Tonnen Krill.']
  ], { fakt: 'F07', zw: ['Ein Riese im Meer|meter tonnen', 'Ein Säugetier|saugetier lungen', 'Winzige Nahrung|krill barten'] }, [
    Q('info', 2, 'Wovon ernährt sich der Blauwal?', ['winzige Krebse, die Krill heißen'],
      ['+Von winzigen Krebsen, die Krill heißen|krill', '-Von Robben|!robbe', '-Von Algen|!alge', '-Von Quallen|!qualle']),
    Q('beleg', 4, 'Tippe den Satz, der erklärt, warum der Blauwal zum Atmen auftauchen muss.', ['Deshalb muss er regelmäßig'], 'deshalb auftauchen'),
    Q('wort', 6, 'Was sind „Barten“ im Text?', ['durch seine Barten', 'bleibt in den Barten hängen'],
      ['+Ein Sieb im Maul, in dem der Krill hängen bleibt|krill hängen', '-Zähne, mit denen er den Krill zerbeißt und zerkleinert|!zerbeiß', '-Flossen, mit denen er schwimmt|!flossen', '-Nasenlöcher, aus denen er atmet|!nasenloch'], { w: 'Barten' }),
    Q('schluss', 7, 'Was kann man aus dem Text schließen?', ['Obwohl der Blauwal im Meer lebt, ist er kein Fisch'],
      ['+Nicht jedes Tier im Meer ist ein Fisch.|meer fisch', '-Alle Säugetiere leben im Wasser.|!alle säugetiere', '-Alle Meerestiere müssen zum Atmen auftauchen.|!alle meerestiere', '-Nur Fische haben Jungtiere.|!nur fische']),
    Q('haupt', 5, 'Worum geht es in dem Text hauptsächlich?', [],
      ['+Um den Blauwal, das größte Tier der Erde|blauwal größte', '-Um die Atmung der Wale|~atmen auftauchen', '-Um Krill und andere Krebse|~krill krebse', '-Um den größten Fisch der ganzen Welt im Meer|!größte fisch'])
  ]);

  T('sach-eisbaer', 'sach', 5, 'Der Eisbär', [
    ['Eisbären leben in der Arktis, rund um den Nordpol.',
      'Ihr Fell sieht weiß aus, doch unter dem Fell hat der Eisbär schwarze Haut.',
      'Sie nimmt Wärme gut auf.',
      'Zusätzlich schützt eine dicke Fettschicht vor der Kälte.'],
    ['Eisbären sind sehr gute Schwimmer.',
      'Mit ihren großen Tatzen paddeln sie durch das eisige Wasser.',
      'Das Fett macht sie im Wasser leichter, sodass sie nicht untergehen.'],
    ['Am liebsten fressen Eisbären Robben.',
      'Sie warten stundenlang an einem Atemloch im Eis.',
      'Taucht eine Robbe zum Luftholen auf, schlägt der Bär zu.',
      'Weil das Eis wegen der Erwärmung der Erde schmilzt, finden die Bären immer weniger Platz zum Jagen.']
  ], { fakt: 'F08', zw: ['Warm im Eis|fell haut', 'Gute Schwimmer|schwimmer tatzen', 'Auf der Jagd|robben atemloch'] }, [
    Q('info', 3, 'Welche Farbe hat die Haut des Eisbären laut Text?', ['unter dem Fell hat der Eisbär schwarze Haut'],
      ['+Schwarz|schwarze', '-Weiß|schwarze !weiße haut', '-Rosa|!rosa', '-Gelb|!gelb']),
    Q('beleg', 5, 'Tippe den Satz, in dem steht, wie Eisbären sich vor Kälte schützen.', ['Zusätzlich schützt eine dicke Fettschicht'], 'fettschicht kälte'),
    Q('schluss', 6, 'Warum warten Eisbären an einem Atemloch im Eis?', ['Taucht eine Robbe zum Luftholen auf', 'Sie warten stundenlang'],
      ['+Dort tauchen Robben zum Luftholen auf.|robbe luftholen', '-Dort ist das Eis am dünnsten und das Wasser am wärmsten.|!am dünnsten', '-Dort ist es wärmer.|!wärmer', '-Dort fangen sie Fische.|!fische']),
    Q('haupt', 4, 'Welche Überschrift passt am besten zum ganzen Text?', [],
      ['+Der Eisbär und sein Leben im Eis|eisbär eis', '-Wie Robben im Wasser leben|~robbe', '-Die Antarktis und ihre vielen Pinguine am Eis|!antarktis,pinguin', '-Der Eisbär als Schwimmer|~schwimmer'])
  ]);

  T('sach-mond', 'sach', 6, 'Der Mond', [
    ['Der Mond ist der Himmelskörper, der unserer Erde am nächsten ist.',
      'Er ist etwa 384 000 Kilometer von uns entfernt.',
      'Er braucht ungefähr einen Monat, um einmal um die Erde zu kreisen.'],
    ['Der Mond leuchtet nicht selbst.',
      'Er wirft nur das Licht der Sonne zurück.',
      'Weil er die Erde umkreist, sehen wir im Lauf eines Monats mal mehr, mal weniger von seiner beleuchteten Seite.'],
    ['Bei Vollmond sehen wir die ganze beleuchtete Seite als runde Scheibe.',
      'Bei Neumond sehen wir sie gar nicht, denn die beleuchtete Seite zeigt dann von uns weg.',
      'Dazwischen sehen wir eine Sichel oder einen Halbmond.']
  ], { fakt: 'F09', zw: ['Unser Nachbar im All|himmelskörper kilometer', 'Geborgtes Licht|leuchtet sonne', 'Voll, neu und dazwischen|vollmond neumond'] }, [
    Q('info', 3, 'Wie weit ist der Mond von der Erde entfernt?', ['384 000 Kilometer'],
      ['+Etwa 384 000 Kilometer|384 000', '-Etwa 38 400 Kilometer|!38 400', '-Etwa 3 840 000 Kilometer|!3 840 000', '-Etwa 150 000 Kilometer|!150 000']),
    Q('info', 4, 'Warum leuchtet der Mond?', ['wirft nur das Licht der Sonne zurück'],
      ['+Er wirft das Licht der Sonne zurück.|licht sonne', '-Er ist selbst heiß und glüht.|!glüh', '-Er spiegelt das Licht der Erde.|!licht der erde', '-Er leuchtet nur bei Vollmond.|!nur bei vollmond']),
    Q('beleg', 5, 'Tippe den Satz, der sagt, wann wir die ganze beleuchtete Seite sehen.', ['Bei Vollmond sehen wir'], 'vollmond ganze'),
    Q('schluss', 7, 'Was ergibt sich aus dem Text über die Mondphasen?', ['Weil er die Erde umkreist'],
      ['+Sie entstehen, weil der Mond die Erde umkreist.|umkreist mal', '-Sie entstehen, weil der Schatten der Erde den Mond zudeckt.|!schatten', '-Sie entstehen, weil der Mond sein Licht ein- und ausschaltet.|!ausschalt', '-Sie entstehen, weil Wolken den Mond verdecken.|!wolken']),
    Q('haupt', 6, 'Worum geht es in dem Text hauptsächlich?', [],
      ['+Um den Mond, der die Erde umkreist und seine Gestalt wechselt|mond erde', '-Um die große Entfernung zwischen dem Mond und der Erde im Weltall|~entfernt kilometer', '-Um Vollmond und Neumond|~vollmond neumond', '-Um das Licht der Sonne auf der Erde|!auf der erde'])
  ]);

  T('sach-regenwurm', 'sach', 4, 'Der Regenwurm', [
    ['Der Regenwurm hat weder Augen noch Ohren.',
      'Mit seiner Haut kann er aber hell und dunkel unterscheiden.',
      'Licht mag er nicht, deshalb kommt er meist erst nachts oder bei Regen aus der Erde.'],
    ['Atmen kann der Regenwurm nur durch die Haut.',
      'Dafür muss sie feucht bleiben.',
      'In der prallen Sonne würde er austrocknen und sterben.'],
    ['Regenwürmer graben Gänge im Boden.',
      'So kommt Luft in die Erde, und Regenwasser kann leichter versickern.',
      'Außerdem fressen sie Blätter und ziehen sie in die Erde hinab.',
      'Aus den Blättern wird Humus, in dem Pflanzen gut wachsen.']
  ], { fakt: 'F10', zw: ['Ohne Augen und Ohren|augen ohren', 'Atmen mit der Haut|atmen haut', 'Gärtner im Boden|gänge humus'] }, [
    Q('info', 2, 'Womit atmet der Regenwurm?', ['Atmen kann der Regenwurm nur durch die Haut'],
      ['+Mit der Haut|haut', '-Mit Lungen|!lunge', '-Mit Kiemen|!kieme', '-Mit dem Maul|!maul']),
    Q('info', 3, 'Wann kommt der Regenwurm meist aus der Erde?', ['erst nachts oder bei Regen'],
      ['+Nachts oder bei Regen|nachts regen', '-Mittags in der Sonne|!mittag', '-Nur im Winter|!nur im winter', '-Nur bei Frost|!frost']),
    Q('schluss', 5, 'Warum stirbt ein Regenwurm in der prallen Sonne?', ['Atmen kann der Regenwurm nur durch die Haut', 'Dafür muss sie feucht bleiben', 'austrocknen und sterben'],
      ['+Seine Haut trocknet aus, und er kann nicht atmen.|austrocknen haut', '-Er bekommt einen Sonnenbrand.|!sonnenbrand', '-Ihm wird im Magen zu heiß.|!magen', '-Er findet in der Hitze kein Wasser mehr zum Trinken.|!trinken']),
    Q('wort', 4, 'Was ist „Humus“ im Text?', ['Aus den Blättern wird Humus'],
      ['+Gute Erde, in der Pflanzen gut wachsen|pflanzen wachsen', '-Futter für Regenwürmer, das aus Fleisch besteht|!fleisch', '-Sand, der Wasser aufsaugt|!sand', '-Ein Stein im Boden|!stein'], { w: 'Humus' }),
    Q('haupt', 3, 'Welche Überschrift passt am besten zum ganzen Text?', [],
      ['+Der Regenwurm – ein nützlicher Bodenbewohner|regenwurm', '-Wie man mit dem Angelhaken am Teich Fische ködert|!angel,köder', '-Regen im Frühling|!frühling', '-Die Augen des Regenwurms|~augen'])
  ]);

  T('sach-murmeltier', 'sach', 5, 'Das Murmeltier', [
    ['Murmeltiere leben hoch oben in den Alpen, auf Wiesen oberhalb des Waldes.',
      'Sie wohnen in Familien in großen Bauen unter der Erde.'],
    ['Wenn ein Murmeltier einen Feind entdeckt, zum Beispiel einen Adler, stößt es einen lauten Pfiff aus.',
      'Die anderen Tiere hören die Warnung und verschwinden schnell im Bau.'],
    ['Im Herbst fressen sich die Murmeltiere eine dicke Fettschicht an.',
      'Dann verschließen sie den Eingang ihres Baus von innen mit Erde und Heu.',
      'Danach schlafen sie etwa sechs Monate lang.',
      'Während des Winterschlafs leben sie nur von ihrem Fett.',
      'Im Frühling kommen sie ganz dünn wieder heraus.']
  ], { fakt: 'F11', zw: ['Leben unter der Erde|bauen wohnen', 'Ein lauter Pfiff|pfiff feind', 'Sechs Monate Schlaf|winterschlaf fett'] }, [
    Q('info', 3, 'Was tut ein Murmeltier, wenn es einen Feind entdeckt?', ['stößt es einen lauten Pfiff aus'],
      ['+Es pfeift laut.|pfiff', '-Es rennt ins Tal.|!tal', '-Es versteckt sich unter Steinen.|!steine', '-Es klopft auf den Boden.|!klopf']),
    Q('wort', 3, 'Was bedeutet „Bau“ in diesem Text?', ['in großen Bauen unter der Erde'],
      ['+Eine Wohnhöhle unter der Erde|wohnen erde', '-Ein Haus, das gerade gebaut wird|!gebaut wird', '-Das Bauen von Häusern|!von häusern', '-Eine Baustelle|!baustelle'], { w: 'Bau' }),
    Q('folge', 5, 'Bringe den Winter der Murmeltiere in die richtige Reihenfolge.',
      ['fressen sich die Murmeltiere eine dicke Fettschicht an', 'verschließen sie den Eingang', 'schlafen sie etwa sechs Monate', 'Im Frühling kommen sie'],
      ['Sie fressen sich Fett an.', 'Sie verschließen den Eingang des Baus.', 'Sie schlafen etwa sechs Monate.', 'Sie kommen dünn wieder heraus.'], { order: true }),
    Q('schluss', 6, 'Warum kommen die Murmeltiere im Frühling ganz dünn aus dem Bau?', ['Während des Winterschlafs leben sie nur von ihrem Fett'],
      ['+Sie haben im Winter von ihrem Fett gelebt.|winterschlaf fett leben', '-Sie haben im Winter jeden Tag viel Heu gefressen.|!heu gefressen', '-Sie sind krank geworden.|!krank', '-Sie haben im Winter nichts getrunken.|!nichts getrunken']),
    Q('haupt', 4, 'Welche Überschrift passt am besten zum ganzen Text?', [],
      ['+Murmeltiere: Pfeifen und Winterschlaf|murmeltiere alpen', '-Adler in den Bergen|~adler', '-Der Winterschlaf der Bären|!bär', '-Wie man in den Alpen sicher bergwandert|!bergwandert'])
  ]);

  T('sach-zaehne', 'sach', 5, 'Unsere Zähne', [
    ['Ein Baby wird ohne Zähne geboren.',
      'Mit etwa sechs Monaten brechen die ersten Zähne durch.',
      'Insgesamt wachsen 20 Milchzähne.'],
    ['Ab dem Alter von etwa sechs Jahren fallen die Milchzähne nach und nach aus.',
      'Darunter warten schon die bleibenden Zähne.',
      'Ein Erwachsener hat bis zu 32 Zähne.',
      'Sie müssen ein Leben lang halten, denn es wachsen keine neuen mehr nach.'],
    ['Zähne sind von Zahnschmelz überzogen, dem härtesten Stoff im Körper.',
      'Trotzdem können Bakterien ihn angreifen, besonders wenn viel Zucker im Mund bleibt.',
      'Dann entsteht Karies, ein Loch im Zahn.',
      'Deshalb sollte man zweimal am Tag die Zähne putzen.']
  ], { fakt: 'F12', zw: ['Die ersten Zähne|monaten milchzähne', 'Bleibende Zähne|bleibenden erwachsener', 'Gesunde Zähne|zahnschmelz karies'] }, [
    Q('info', 2, 'Wie viele Milchzähne wachsen insgesamt?', ['Insgesamt wachsen 20 Milchzähne'],
      ['+20|20 milchzähne', '-32|milchzähne !insgesamt wachsen 32', '-10|!10 milchzähne', '-28|!28']),
    Q('info', 3, 'Wann fallen die ersten Milchzähne meist aus?', ['Ab dem Alter von etwa sechs Jahren'],
      ['+Mit etwa sechs Jahren|sechs jahren', '-Mit etwa sechs Monaten|!sechs monaten fallen', '-Mit etwa zwei Jahren|!zwei jahren', '-Mit etwa zehn Jahren|!zehn jahren']),
    Q('wort', 5, 'Was ist „Karies“ laut Text?', ['Dann entsteht Karies, ein Loch im Zahn'],
      ['+Ein Loch im Zahn|loch zahn', '-Ein Mittel gegen Mundgeruch|!mundgeruch', '-Ein Werkzeug des Zahnarztes|!werkzeug', '-Der erste Zahn eines Babys|!erste zahn'], { w: 'Karies' }),
    Q('schluss', 6, 'Warum muss man auf die bleibenden Zähne besonders gut aufpassen?', ['es wachsen keine neuen mehr nach'],
      ['+Es wachsen keine neuen Zähne mehr nach.|keine neuen nach', '-Sie sind viel weicher als die Milchzähne vorher.|!weicher', '-Sie wachsen nur im Winter.|!nur im winter', '-Sie bestehen aus Zucker.|!aus zucker']),
    Q('beleg', 5, 'Tippe den Satz, der sagt, wie oft man Zähne putzen sollte.', ['zweimal am Tag'], 'zweimal putzen')
  ]);

  T('sach-notruf', 'sach', 5, 'Der Notruf 112', [
    ['Wenn etwas Schlimmes passiert ist, kann man kostenlos die Nummer 112 wählen.',
      'Sie gilt auch im Urlaub in vielen Ländern Europas.',
      'In Deutschland meldet sich die Leitstelle von Feuerwehr und Rettungsdienst.'],
    ['Beim Anruf helfen die fünf W-Fragen.',
      'Zuerst sagt man, wo es passiert ist.',
      'Dann sagt man, was passiert ist.',
      'Danach nennt man, wie viele Menschen betroffen sind.',
      'Außerdem beschreibt man, welche Verletzungen es gibt.',
      'Zum Schluss wartet man auf Rückfragen der Leitstelle und legt nicht von selbst auf.'],
    ['Der Notruf ist nur für echte Notfälle da.',
      'Wer aus Spaß anruft, hält Helfer von echten Einsätzen ab.',
      'Das ist verboten.',
      'Kinder dürfen und sollen den Notruf wählen, wenn jemand dringend Hilfe braucht.']
  ], { fakt: 'F13', zw: ['Die Nummer 112|nummer leitstelle', 'Die fünf W-Fragen|fünf zuerst', 'Nur für echte Notfälle|notfälle spaß'] }, [
    Q('info', 2, 'Welche Nummer wählt man, um Feuerwehr und Rettungsdienst zu rufen?', ['kostenlos die Nummer 112 wählen'],
      ['+112|112', '-121|!121', '-211|!211', '-1212|!1212']),
    Q('folge', 5, 'Bringe die Schritte beim Notruf in die richtige Reihenfolge.',
      ['sagt man, wo es passiert ist', 'sagt man, was passiert ist', 'nennt man, wie viele Menschen', 'beschreibt man, welche Verletzungen', 'wartet man auf Rückfragen'],
      ['Sagen, wo es passiert ist', 'Sagen, was passiert ist', 'Sagen, wie viele Menschen betroffen sind', 'Die Verletzungen beschreiben', 'Auf Rückfragen warten'], { order: true }),
    Q('schluss', 6, 'Warum soll man beim Notruf nicht gleich auflegen?', ['wartet man auf Rückfragen der Leitstelle'],
      ['+Die Leitstelle hat vielleicht noch Fragen.|rückfragen leitstelle', '-Sonst kostet der Anruf Geld.|!kostet', '-Sonst bekommt man eine Strafe.|!eine strafe', '-Sonst fahren die Helfer gar nicht erst für dich los.|!fahren die helfer']),
    Q('haupt', 3, 'Welche Überschrift passt am besten zum ganzen Text?', [],
      ['+So ruft man den Notruf richtig an|notruf anruf', '-Wie ein rotes Löschfahrzeug von innen aussieht|!löschfahrzeug', '-Ein Anruf aus Spaß|~spaß', '-Erste Hilfe am Unfallort|!erste hilfe'])
  ]);

  T('sach-sonne', 'sach', 6, 'Die Sonne', [
    ['Die Sonne ist ein Stern, genau wie die Sterne, die wir nachts am Himmel sehen.',
      'Sie sieht nur viel größer und heller aus, weil sie uns so nah ist.',
      'Die Erde ist rund 150 Millionen Kilometer von ihr entfernt.'],
    ['Das Licht der Sonne reist mit enormer Geschwindigkeit durch das Weltall.',
      'Trotzdem braucht es etwa acht Minuten, bis es bei uns ankommt.',
      'Würde die Sonne plötzlich ausgehen, würden wir das erst nach acht Minuten merken.'],
    ['Die Sonne schenkt uns Licht und Wärme.',
      'Ohne sie gäbe es kein Leben auf der Erde.',
      'Pflanzen nutzen das Sonnenlicht, um zu wachsen.',
      'Man darf aber niemals direkt in die Sonne schauen, denn das schädigt die Augen.']
  ], { fakt: 'F14', zw: ['Ein Stern ganz in der Nähe|stern entfernt', 'Das Licht ist unterwegs|acht minuten', 'Licht, Wärme und Vorsicht|wärme pflanzen'] }, [
    Q('info', 3, 'Wie lange braucht das Licht der Sonne bis zur Erde?', ['etwa acht Minuten'],
      ['+Etwa acht Minuten|acht minuten', '-Etwa acht Stunden|!acht stunden', '-Etwa acht Sekunden|!acht sekunden', '-Etwa acht Tage|!acht tage']),
    Q('wort', 3, 'Was bedeutet „Stern“ im ersten Satz?', ['Die Sonne ist ein Stern'],
      ['+Ein leuchtender Himmelskörper|nachts himmel', '-Eine Figur mit fünf Zacken|!zacken', '-Ein berühmter Schauspieler|!schauspieler', '-Ein Schmuckstück am Weihnachtsbaum|!weihnachtsbaum'], { w: 'Stern' }),
    Q('beleg', 6, 'Tippe den Satz, der sagt, wie weit die Erde von der Sonne entfernt ist.', ['150 Millionen Kilometer'], 'millionen kilometer'),
    Q('schluss', 6, 'Warum wachsen Pflanzen im Dunkeln schlecht?', ['Pflanzen nutzen das Sonnenlicht, um zu wachsen'],
      ['+Sie brauchen das Licht der Sonne zum Wachsen.|sonnenlicht wachsen', '-Sie bekommen dann zu viel Wärme.|!zu viel wärme', '-Sie bekommen dann zu wenig Wasser aus dem Boden.|!zu wenig wasser', '-Sie verlieren dann ihre Blätter.|!blätter']),
    Q('haupt', 5, 'Welche Überschrift passt am besten zum ganzen Text?', [],
      ['+Die Sonne: ein Stern, der Licht und Leben bringt|sonne licht', '-Die acht Planeten und die Monde unseres Sonnensystems|!planet', '-Wie man eine Sonnenuhr baut|!sonnenuhr', '-Acht Minuten Lichtreise|~acht minuten'])
  ]);

  T('sach-kartoffel', 'sach', 5, 'Die Kartoffel', [
    ['Die Kartoffel stammt ursprünglich aus Südamerika.',
      'Dort wuchs sie schon vor langer Zeit in den hohen Bergen, den Anden.',
      'Spanische Seefahrer brachten sie im 16. Jahrhundert nach Europa.'],
    ['Zuerst wurde sie in Europa nur wegen ihrer hübschen Blüten angepflanzt.',
      'Erst im 18. Jahrhundert wurde sie in Deutschland zu einem wichtigen Nahrungsmittel.'],
    ['Der Teil, den wir essen, wächst unter der Erde und heißt Knolle.',
      'Aus einer Knolle wachsen im Frühjahr neue Pflanzen.',
      'Grüne Stellen an Kartoffeln enthalten einen Giftstoff und müssen großzügig weggeschnitten werden.']
  ], { fakt: 'F15', zw: ['Aus den Anden|südamerika spanische', 'Erst Blume, dann Essen|blüten nahrungsmittel', 'Knolle und Vorsicht|knolle giftstoff'] }, [
    Q('info', 3, 'Woher stammt die Kartoffel ursprünglich?', ['stammt ursprünglich aus Südamerika'],
      ['+Aus Südamerika|südamerika', '-Aus Asien|!asien', '-Aus Afrika|!afrika', '-Aus Nordamerika|!nordamerika']),
    Q('info', 4, 'Wie heißt der Teil der Kartoffelpflanze, den wir essen?', ['heißt Knolle'],
      ['+Knolle|knolle', '-Wurzel|!wurzel', '-Frucht|!frucht', '-Blatt|!blatt']),
    Q('folge', 5, 'Bringe die Geschichte der Kartoffel in die richtige Reihenfolge.',
      ['stammt ursprünglich aus Südamerika', 'brachten sie im 16. Jahrhundert', 'nur wegen ihrer hübschen Blüten', 'Erst im 18. Jahrhundert'],
      ['Sie wächst in Südamerika.', 'Seefahrer bringen sie nach Europa.', 'Man pflanzt sie wegen der Blüten an.', 'Sie wird ein wichtiges Nahrungsmittel.'], { order: true }),
    Q('wort', 5, 'Was ist eine „Knolle“ laut Text?', ['wächst unter der Erde und heißt Knolle'],
      ['+Ein Pflanzenteil, der unter der Erde wächst|unter erde', '-Eine große Blüte ganz oben an der Spitze der Pflanze|!spitze', '-Ein Samen in einer Schote|!schote', '-Ein Blatt am Stängel|!stängel'], { w: 'Knolle' }),
    Q('schluss', 6, 'Warum aß man Kartoffeln in Europa zuerst nicht?', ['Zuerst wurde sie in Europa nur wegen ihrer hübschen Blüten angepflanzt'],
      ['+Man pflanzte sie zuerst nur wegen der Blüten an.|nur blüten', '-Sie waren für die meisten Menschen viel zu teuer.|!teuer', '-Sie schmeckten bitter.|!bitter', '-Sie wuchsen nur im Süden.|!nur im süden'])
  ]);


  /* ======================= ERZÄHLUNGEN (selbst erfunden) ======================= */

  T('erz-schluessel', 'erz', 1, 'Der Schlüssel', [
    ['Lisa kam aus der Schule und stand vor der Haustür.',
      'Sie griff in ihre Jacke, aber der Schlüssel war weg.',
      'Da rief ihr Bruder Tim aus dem Fenster: „Ich mache dir auf!“',
      'Der Schlüssel lag noch auf Lisas Schreibtisch.',
      'Lisa lachte und rannte die Treppe hinauf.']
  ], {}, [
    Q('info', 1, 'Wo stand Lisa?', ['stand vor der Haustür'],
      ['+Vor der Haustür|haustür', '-Im Garten|!garten', '-Auf dem Schulhof|!schulhof', '-In der Küche|!küche']),
    Q('info', 1, 'Wer machte die Tür auf?', ['Ich mache dir auf'],
      ['+Lisas Bruder Tim|tim', '-Lisas Mama|!mama', '-Lisas Papa|!papa', '-Lisas Oma|!oma']),
    Q('schluss', 2, 'Warum konnte Lisa die Tür nicht selbst aufschließen?', ['der Schlüssel war weg'],
      ['+Sie hatte ihren Schlüssel nicht dabei.|schlüssel weg', '-Die Tür klemmte.|!klemm', '-Sie war zu klein.|!zu klein', '-Sie hatte beide Hände voll mit ihren Schulsachen.|!hände voll']),
    Q('folge', 2, 'Bringe die Ereignisse in die richtige Reihenfolge.',
      ['der Schlüssel war weg', 'rief ihr Bruder Tim', 'rannte die Treppe hinauf'],
      ['Lisa merkt, dass der Schlüssel fehlt.', 'Tim ruft aus dem Fenster.', 'Lisa rennt die Treppe hinauf.'], { order: true })
  ]);

  T('erz-regen', 'erz', 2, 'Fußball im Regen', [
    ['Es regnete schon den ganzen Vormittag.',
      'Ben stand am Fenster und sah auf den nassen Fußballplatz.',
      '„Heute fällt das Training bestimmt aus“, seufzte er.',
      'Da klingelte das Telefon.',
      'Der Trainer sagte: „Wir trainieren in der Halle!“',
      'Ben packte schnell seine Hallenschuhe ein und lief los.']
  ], {}, [
    Q('info', 2, 'Was packte Ben ein?', ['packte schnell seine Hallenschuhe'],
      ['+Seine Hallenschuhe|hallenschuhe', '-Seine Regenjacke|!regenjacke', '-Seine Fußballschuhe|!fußballschuhe', '-Seine Schwimmsachen|!schwimm']),
    Q('schluss', 4, 'Warum seufzte Ben?', ['fällt das Training bestimmt aus'],
      ['+Er dachte, dass das Training ausfällt.|training aus', '-Er hatte seine Fußballschuhe zu Hause vergessen.|!vergessen', '-Er war krank.|!krank', '-Er hatte Hunger.|!hunger']),
    Q('info', 2, 'Wo fand das Training statt?', ['Wir trainieren in der Halle'],
      ['+In der Halle|halle', '-Auf dem nassen Platz|!auf dem nassen platz', '-Im Schwimmbad|!schwimmbad', '-Im Park|!park'])
  ]);

  T('erz-schneemann', 'erz', 2, 'Der Schneemann', [
    ['Am Samstag schneite es so stark, dass der ganze Hof weiß wurde.',
      'Finn und seine kleine Schwester Lotta rollten drei große Schneekugeln.',
      'Die größte kam nach unten, die kleinste nach oben.',
      'Als Nase steckten sie eine Möhre in den Kopf.',
      'Lotta holte noch einen alten Schal, und der Schneemann sah aus wie ein richtiger Opa.']
  ], {}, [
    Q('info', 1, 'Was benutzten die Kinder als Nase?', ['Als Nase steckten sie'],
      ['+Eine Möhre|möhre', '-Einen Ast|!ast', '-Einen Stein|!stein', '-Einen Knopf|!knopf']),
    Q('info', 2, 'Wie viele Schneekugeln rollten die Kinder?', ['rollten drei große Schneekugeln'],
      ['+Drei|drei', '-Zwei|!zwei', '-Vier|!vier', '-Fünf|!fünf']),
    Q('folge', 2, 'Bringe die Ereignisse in die richtige Reihenfolge.',
      ['schneite es so stark', 'rollten drei große Schneekugeln', 'steckten sie eine Möhre', 'holte noch einen alten Schal'],
      ['Es schneit stark.', 'Die Kinder rollen Schneekugeln.', 'Sie stecken eine Möhre als Nase an.', 'Lotta bringt einen Schal.'], { order: true })
  ]);

  T('erz-kater', 'erz', 3, 'Der Kater auf dem Baum', [
    ['Mias Kater Max saß hoch oben auf dem Apfelbaum und miaute laut.',
      'Er traute sich nicht mehr herunter.',
      'Mia holte die Leiter aus dem Schuppen, aber sie war zu kurz.'],
    ['„Warte, ich helfe dir!“, rief Herr Brandt über den Zaun.',
      'Er brachte seine lange Leiter und stellte sie vorsichtig an den Stamm.',
      'Mia hielt die Leiter fest, während er hinaufstieg.',
      'Kurz darauf sprang Max in Mias Arme und schnurrte.']
  ], {}, [
    Q('info', 2, 'Wo saß der Kater Max?', ['saß hoch oben auf dem Apfelbaum'],
      ['+Auf einem Apfelbaum|apfelbaum', '-Auf dem Dach|!dach', '-Auf dem Zaun|!auf dem zaun', '-Im Schuppen|!im schuppen']),
    Q('info', 3, 'Warum konnte Mia den Kater nicht selbst holen?', ['aber sie war zu kurz'],
      ['+Ihre Leiter war zu kurz.|leiter kurz', '-Sie hatte Angst vor Katzen.|!angst', '-Der Baum war zu dick.|!zu dick', '-Der Kater kratzte sie.|!kratzte']),
    Q('info', 3, 'Wer half Mia?', ['rief Herr Brandt über den Zaun'],
      ['+Herr Brandt|brandt', '-Mias Vater|!mias vater', '-Der Briefträger|!briefträger', '-Die Feuerwehr|!feuerwehr']),
    Q('schluss', 4, 'Woran merkt man am Ende, dass es Max wieder gut geht?', ['sprang Max in Mias Arme und schnurrte'],
      ['+Er schnurrt in Mias Armen.|schnurrte', '-Er miaut laut in ihren Armen.|!miaut laut in ihren', '-Er klettert wieder hinauf.|!klettert wieder', '-Er läuft vor Mia weg.|!läuft vor mia weg']),
    Q('folge', 3, 'Bringe die Ereignisse in die richtige Reihenfolge.',
      ['saß hoch oben auf dem Apfelbaum', 'Mia holte die Leiter', 'brachte seine lange Leiter', 'sprang Max in Mias Arme'],
      ['Max sitzt auf dem Baum.', 'Mia holt ihre Leiter.', 'Herr Brandt bringt seine Leiter.', 'Max springt in Mias Arme.'], { order: true })
  ]);

  T('erz-neu', 'erz', 4, 'Der neue Mitschüler', [
    ['Am Montag stand ein fremder Junge neben Frau Keller vor der Klasse.',
      'Er hielt seinen Rucksack mit beiden Händen fest und schaute auf den Boden.',
      '„Das ist Emil“, sagte Frau Keller. „Er ist aus Hamburg zu uns gezogen.“'],
    ['In der Pause stand Emil allein am Zaun.',
      'Jonas sah ihn von weitem und zögerte.',
      'Dann nahm er seinen Fußball und ging zu ihm hinüber.',
      '„Spielst du mit?“, fragte er.',
      'Emil hob den Kopf und lächelte zum ersten Mal an diesem Tag.'],
    ['Auf dem Heimweg erzählte Jonas seiner Mutter: „Emil kann richtig gut Fußball spielen.“']
  ], {}, [
    Q('info', 3, 'Aus welcher Stadt ist Emil zugezogen?', ['aus Hamburg zu uns gezogen'],
      ['+Aus Hamburg|hamburg', '-Aus Berlin|!berlin', '-Aus Köln|!köln', '-Aus Bremen|!bremen']),
    Q('schluss', 5, 'Woran kann man erkennen, dass Emil sich über Jonas’ Frage freute?', ['lächelte zum ersten Mal'],
      ['+Er lächelte zum ersten Mal an diesem Tag.|lächelte ersten', '-Er rannte weg.|!rannte weg', '-Er schaute danach wieder traurig auf den Boden.|!danach wieder auf den boden', '-Er rief laut nach Frau Keller.|!rief laut nach']),
    Q('folge', 4, 'Bringe die Ereignisse in die richtige Reihenfolge.',
      ['stand ein fremder Junge', 'ging zu ihm hinüber', 'lächelte zum ersten Mal', 'erzählte Jonas seiner Mutter'],
      ['Frau Keller stellt den neuen Jungen vor.', 'Jonas geht zu Emil hinüber.', 'Emil lächelt zum ersten Mal.', 'Jonas erzählt seiner Mutter von Emil.'], { order: true }),
    Q('haupt', 5, 'Worum geht es in dem Text hauptsächlich?', [],
      ['+Jonas lädt den neuen Mitschüler Emil zum Spielen ein.|jonas emil', '-Frau Keller stellt der Klasse die neuen Schulregeln vor.|!schulregeln', '-Emil erzählt von seiner Stadt Hamburg.|~hamburg', '-Jonas gewinnt ein Fußballspiel.|!gewinnt']),
    Q('wort', 4, 'Was bedeutet „zögerte“ im Text?', ['Jonas sah ihn von weitem und zögerte', 'Dann nahm er seinen Fußball und ging zu ihm hinüber'],
      ['+unsicher warten, bevor man etwas tut|ging hinüber', '-sofort losrennen und rufen|!losrennen', '-laut loslachen und winken|!loslachen', '-sich hinter einem Baum verstecken|!verstecken'], { w: 'zögerte' })
  ]);

  T('erz-radtour', 'erz', 5, 'Die Panne', [
    ['Am Sonntag wollten Nele und ihr Vater mit den Fahrrädern zum Badesee fahren.',
      'Es war ein heißer Tag, und die Sonne brannte schon am Morgen.',
      'Nele hatte ihre Badesachen und eine große Flasche Wasser eingepackt.'],
    ['Nach einer Stunde machte es plötzlich „Pfffft“.',
      'Neles Hinterrad war platt.',
      'Ihr Vater schaute auf die Uhr und seufzte: „Das Flickzeug habe ich zu Hause vergessen.“',
      'Also schoben sie die Räder zur nächsten Tankstelle, die zwei Kilometer entfernt lag.'],
    ['Dort lieh ihnen ein freundlicher Mann ein Flickzeug und einen Eimer Wasser.',
      'Im Wasser stiegen Luftblasen auf, so fanden sie das Loch im Schlauch.',
      'Nach einer halben Stunde ging es weiter, und am Ende sprangen beide glücklich in den See.']
  ], {}, [
    Q('info', 3, 'Wohin wollten Nele und ihr Vater fahren?', ['zum Badesee fahren'],
      ['+Zum Badesee|badesee', '-Zum Zoo|!zoo', '-Zu den Großeltern|!großeltern', '-Auf einen Berg|!berg']),
    Q('info', 4, 'Wie weit war die nächste Tankstelle entfernt?', ['zwei Kilometer entfernt'],
      ['+Zwei Kilometer|zwei kilometer', '-Drei Kilometer|!drei kilometer', '-Zehn Kilometer|!zehn kilometer', '-Einen Kilometer|!einen kilometer']),
    Q('wort', 5, 'Was ist ein „Flickzeug“?', ['Das Flickzeug habe ich zu Hause vergessen', 'fanden sie das Loch im Schlauch'],
      ['+Werkzeug, mit dem man ein Loch im Reifen repariert|loch', '-Eine Pumpe, mit der man den Reifen aufpumpt|!pumpe', '-Ein Mantel, den man bei Regen über beide Räder zieht|!mantel', '-Ein Ersatzrad|!ersatzrad'], { w: 'Flickzeug' }),
    Q('schluss', 6, 'Was haben Nele und ihr Vater in der halben Stunde an der Tankstelle vermutlich gemacht?', ['fanden sie das Loch im Schlauch', 'Nach einer halben Stunde ging es weiter'],
      ['+Sie haben den Reifen repariert.|loch halben stunde', '-Sie sind im See geschwommen.|!sind im see geschwommen', '-Sie haben ein Eis gegessen.|!eis gegessen', '-Sie haben auf die Hilfe der Tankwarte gewartet.|!auf hilfe gewartet']),
    Q('folge', 5, 'Bringe die Ereignisse in die richtige Reihenfolge.',
      ['Hinterrad war platt', 'schoben sie die Räder', 'fanden sie das Loch', 'ging es weiter'],
      ['Das Hinterrad ist platt.', 'Sie schieben die Räder zur Tankstelle.', 'Sie finden das Loch im Schlauch.', 'Sie fahren weiter zum See.'], { order: true })
  ]);

  T('erz-angeln', 'erz', 5, 'Opa und die Angel', [
    ['Tom saß mit seinem Großvater am Ufer des kleinen Sees.',
      'Opa hatte zwei Angeln mitgebracht, und Tom durfte zum ersten Mal selbst eine halten.',
      'Die Sonne ging gerade auf, und über dem Wasser lag ein dünner Nebel.'],
    ['Eine halbe Stunde lang tat sich nichts.',
      'Tom wurde unruhig und scharrte mit den Füßen.',
      '„Ein Angler braucht Geduld“, flüsterte Opa. „Wer laut ist, verscheucht die Fische.“',
      'Da zuckte plötzlich Toms Schwimmer und tauchte unter.'],
    ['Opa zeigte ihm, wie man die Angelschnur langsam einholt.',
      'Es war eine kleine Forelle.',
      'Tom freute sich riesig, doch dann sah er den glänzenden Fisch an und überlegte kurz.',
      '„Wir lassen sie wieder schwimmen, sie ist noch zu klein“, sagte er.',
      'Opa nickte stolz.']
  ], {}, [
    Q('info', 3, 'Was lag am frühen Morgen über dem Wasser?', ['ein dünner Nebel'],
      ['+Nebel|nebel', '-Rauch|!rauch', '-Schnee|!schnee', '-Wolken|!wolken']),
    Q('info', 4, 'Was hat Tom gefangen?', ['Es war eine kleine Forelle'],
      ['+Eine Forelle|forelle', '-Einen Hecht|!hecht', '-Einen Karpfen|!karpfen', '-Einen Aal|!aal']),
    Q('schluss', 5, 'Woran merkt man, dass Tom beim Warten ungeduldig wurde?', ['Tom wurde unruhig und scharrte mit den Füßen'],
      ['+Er scharrte mit den Füßen.|scharrte füßen', '-Er schlief ein.|!schlief ein', '-Er sang ein Lied.|!lied', '-Er warf Steine ins Wasser.|!steine']),
    Q('schluss', 6, 'Warum ließ Tom die Forelle wieder frei?', ['sie ist noch zu klein'],
      ['+Sie war noch zu klein.|zu klein', '-Sie schmeckte ihm nicht.|!schmeckte', '-Sie war krank.|!krank', '-Opa verbot es ihm.|!verbot']),
    Q('folge', 5, 'Bringe die Ereignisse in die richtige Reihenfolge.',
      ['wurde unruhig', 'tauchte unter', 'Es war eine kleine Forelle', 'Wir lassen sie wieder schwimmen'],
      ['Tom wird unruhig.', 'Der Schwimmer taucht unter.', 'Tom sieht, dass es eine kleine Forelle ist.', 'Tom lässt den Fisch wieder schwimmen.'], { order: true }),
    Q('wort', 5, 'Was ist ein „Schwimmer“ beim Angeln?', ['Da zuckte plötzlich Toms Schwimmer und tauchte unter', 'wie man die Angelschnur langsam einholt'],
      ['+ein Teil der Angel, der auf dem Wasser treibt|zuckte tauchte', '-ein kleines Boot für den Angler am See|!boot', '-ein Netz, mit dem man Fische aus dem See holt|!netz', '-ein Fisch, der besonders gern im See schwimmt|!besonders'], { w: 'Schwimmer' })
  ]);

  T('erz-referat', 'erz', 5, 'Das Referat', [
    ['Mia hatte die ganze Woche für ihr Referat über Delfine geübt.',
      'Am Donnerstag sollte sie es vor der Klasse halten.',
      'Als sie aufgerufen wurde, wurden ihre Hände feucht und ihr Mund ganz trocken.'],
    ['Sie stellte sich vor die Tafel und sah in viele Gesichter.',
      'Einen Augenblick lang wusste sie nicht mehr, wie ihr erster Satz anfing.',
      'Da lächelte ihre Freundin Zoe ihr aufmunternd zu.'],
    ['Mia atmete tief durch, warf einen Blick auf ihren Stichwortzettel und begann zu sprechen.',
      'Mit jedem Satz wurde sie ruhiger.',
      'Am Ende klatschte die ganze Klasse, und Frau Albers sagte: „Das war ein sehr gutes Referat.“']
  ], {}, [
    Q('info', 2, 'Worüber hielt Mia ihr Referat?', ['Referat über Delfine'],
      ['+Über Delfine|delfine', '-Über Haie|!haie', '-Über Pferde|!pferde', '-Über Bienen|!bienen']),
    Q('schluss', 5, 'Wie fühlte sich Mia, als sie aufgerufen wurde?', ['wurden ihre Hände feucht und ihr Mund ganz trocken'],
      ['+Sie war sehr aufgeregt.|hände feucht', '-Sie war ein wenig gelangweilt.|!gelangweilt', '-Sie war wütend.|!wütend', '-Sie war müde.|!müde']),
    Q('wort', 4, 'Was bedeutet „aufmunternd“ in dem Satz über Zoe?', ['lächelte ihre Freundin Zoe ihr aufmunternd zu', 'wusste sie nicht mehr'],
      ['+so, dass man wieder Mut bekommt|lächelte wusste', '-so, dass man lachen muss|!lachen muss', '-so, als wäre man ärgerlich und enttäuscht|!ärgerlich', '-so, dass man schnell weggeht|!weggeht'], { w: 'aufmunternd' }),
    Q('folge', 5, 'Bringe die Ereignisse in die richtige Reihenfolge.',
      ['Als sie aufgerufen wurde', 'wusste sie nicht mehr', 'lächelte ihre Freundin Zoe', 'begann zu sprechen'],
      ['Mia wird aufgerufen.', 'Mia weiß den ersten Satz nicht mehr.', 'Zoe lächelt ihr zu.', 'Mia beginnt zu sprechen.'], { order: true })
  ]);

  T('erz-zeltlager', 'erz', 6, 'Nachts im Zeltlager', [
    ['Mitten in der Nacht wachte Karim auf.',
      'Draußen raschelte etwas direkt neben seinem Zelt.',
      'Er hielt den Atem an und lauschte.'],
    ['Das Rascheln wurde lauter, dann hörte er ein leises Schnaufen.',
      'Karim tastete nach der Taschenlampe, doch sein Herz klopfte so heftig, dass seine Finger zitterten.',
      'Vorsichtig zog er den Reißverschluss einen Spalt weit auf und leuchtete hinaus.'],
    ['Im Lichtkegel erschien ein kleiner Igel, der geschäftig durch das Laub schnüffelte.',
      'Karim musste lachen und atmete tief durch.',
      'Am Morgen erzählte er allen am Frühstückstisch: „Ich hatte nachts Besuch!“']
  ], {}, [
    Q('info', 3, 'Was hörte Karim neben seinem Zelt?', ['raschelte etwas direkt neben seinem Zelt'],
      ['+Ein Rascheln|raschel', '-Einen Knall|!knall', '-Ein Lied|!lied', '-Ein Läuten|!läuten']),
    Q('schluss', 5, 'Woran merkt man, dass Karim Angst hatte?', ['sein Herz klopfte so heftig, dass seine Finger zitterten'],
      ['+Sein Herz klopfte, und seine Finger zitterten.|herz zitterten', '-Er schlief einfach weiter.|!schlief einfach weiter', '-Er rief laut um Hilfe und weckte alle Zeltnachbarn.|!um hilfe', '-Er rannte aus dem Zelt.|!rannte']),
    Q('schluss', 6, 'Warum atmete Karim tief durch?', ['Karim musste lachen und atmete tief durch', 'kleiner Igel'],
      ['+Er war erleichtert, als er den Igel sah.|igel lachen', '-Er war müde vom Laufen.|!vom laufen', '-Er hatte großen Hunger.|!hunger', '-Er war wütend auf den Igel, der ihn erschreckt hatte.|!wütend']),
    Q('wort', 4, 'Was bedeutet „lauschte“ im Text?', ['Er hielt den Atem an und lauschte', 'raschelte etwas'],
      ['+aufmerksam hinhören|raschelte atem', '-laut singen|!singen', '-fest schlafen|!fest schlafen', '-in das Zelt kriechen|!kriechen'], { w: 'lauschte' }),
    Q('haupt', 5, 'Worum geht es in dem Text hauptsächlich?', [],
      ['+Karim hört nachts ein Geräusch und entdeckt einen Igel.|karim igel', '-Karim packt für das Zeltlager seinen großen Rucksack mit vielen Sachen.|!packt', '-Karim erzählt beim Frühstück Witze.|~frühstückstisch', '-Karim verläuft sich im Wald.|!verläuft']),
    Q('folge', 4, 'Bringe die Ereignisse in die richtige Reihenfolge.',
      ['wachte Karim auf', 'Das Rascheln wurde lauter', 'zog er den Reißverschluss', 'erschien ein kleiner Igel'],
      ['Karim wacht mitten in der Nacht auf.', 'Das Rascheln wird lauter.', 'Karim öffnet den Reißverschluss.', 'Ein Igel erscheint im Licht.'], { order: true }),
    Q('wort', 5, 'Was bedeutet „geschäftig“ im Text?', ['Im Lichtkegel erschien ein kleiner Igel, der geschäftig durch das Laub schnüffelte'],
      ['+eifrig und mit etwas beschäftigt|schnüffelte', '-müde und sehr langsam|!müde', '-ängstlich und ganz still|!ängstlich', '-laut und schlecht gelaunt|!schlecht gelaunt'], { w: 'geschäftig' })
  ]);

  T('erz-schatzkarte', 'erz', 6, 'Die Schatzkarte', [
    ['Auf dem Dachboden fand Hanna eine vergilbte Karte.',
      'Ein rotes Kreuz markierte eine Stelle hinter der alten Eiche im Park.',
      'Sie rief ihren Freund Paul an, und eine Stunde später standen beide mit einem Spaten unter dem Baum.'],
    ['Sie gruben und gruben, bis Paul gegen etwas Hartes stieß.',
      'Es war eine verrostete Blechdose.',
      'Darin lagen drei Murmeln, ein Foto und ein Zettel mit krakeliger Schrift.'],
    ['„Für den, der diese Dose findet“, las Hanna vor.',
      '„Dieser Baum war mein liebster Platz, als ich zehn war. Viel Spaß beim Entdecken! Opa Heinz.“',
      '„Das ist die Schrift meines Opas!“, rief Hanna.',
      'Am Abend zeigte sie ihm das Foto, und Opa Heinz erzählte, wie er die Dose vor vielen Jahren vergraben hatte.']
  ], {}, [
    Q('info', 3, 'Wo war das Kreuz auf der Karte eingezeichnet?', ['hinter der alten Eiche im Park'],
      ['+Hinter der alten Eiche im Park|eiche park', '-Neben dem Schuppen im Garten|!schuppen', '-Am Ufer des Sees|!ufer', '-Unter der Brücke|!brücke']),
    Q('info', 4, 'Was lag in der Blechdose?', ['drei Murmeln, ein Foto und ein Zettel'],
      ['+Drei Murmeln, ein Foto und ein Zettel|murmeln foto zettel', '-Zwei Münzen und ein Schlüssel|!münzen,schlüssel', '-Ein Brief und ein Ring|!ring', '-Viele Bonbons|!bonbons']),
    Q('wort', 5, 'Was bedeutet „vergilbt“ in dem Satz über die Karte?', ['eine vergilbte Karte', 'Dachboden'],
      ['+gelblich geworden, weil sie alt ist|dachboden', '-ganz neu und glänzend|!glänzend', '-zerrissen und vom Regen ganz nass geworden|!nass', '-bunt bemalt|!bemalt'], { w: 'vergilbte' }),
    Q('schluss', 6, 'Woher wusste Hanna, wer die Dose vergraben hatte?', ['Das ist die Schrift meines Opas'],
      ['+Sie erkannte die Schrift ihres Opas.|schrift opas', '-Auf der Dose stand in großen Buchstaben sein Name.|!auf der dose stand', '-Paul hatte es ihr verraten.|!verraten', '-Ihr Opa hatte sie angerufen.|!angerufen']),
    Q('folge', 5, 'Bringe die Ereignisse in die richtige Reihenfolge.',
      ['fand Hanna eine vergilbte Karte', 'bis Paul gegen etwas Hartes stieß', 'las Hanna vor', 'erzählte, wie er die Dose'],
      ['Hanna findet die Karte.', 'Paul stößt auf eine Dose.', 'Hanna liest den Zettel vor.', 'Opa Heinz erzählt von der Dose.'], { order: true })
  ]);

  T('erz-schaukel', 'erz', 6, 'Streit um die Schaukel', [
    ['In der großen Pause wollten Rosa und Leo gleichzeitig auf die letzte freie Schaukel.',
      'Beide hielten die Ketten fest und riefen: „Ich war zuerst da!“',
      'Der Streit wurde immer lauter, bis alle auf dem Schulhof zu ihnen schauten.'],
    ['Da kam Frau Berger, die Pausenaufsicht, und hob die Hand.',
      '„So geht das nicht“, sagte sie ruhig. „Ihr könnt euch abwechseln.“',
      'Rosa verschränkte die Arme, und Leo starrte auf seine Schuhe.'],
    ['Nach einer Weile sagte Leo leise: „Du kannst anfangen, wenn ich dich anschiebe.“',
      'Rosas Gesicht hellte sich auf.',
      'Sie setzte sich auf die Schaukel, und Leo gab ihr einen kräftigen Schwung.',
      'Als der Pausengong ertönte, hatten beide gelacht und keiner dachte mehr an den Streit.']
  ], {}, [
    Q('info', 3, 'Wer ist Frau Berger?', ['Frau Berger, die Pausenaufsicht'],
      ['+Die Pausenaufsicht|pausenaufsicht', '-Die Schulleiterin|!schulleiter', '-Rosas Mutter|!mutter', '-Leos Lehrerin|!lehrerin']),
    Q('beleg', 5, 'Tippe den Satz, in dem Leo einen Vorschlag macht.', ['Du kannst anfangen, wenn ich dich anschiebe'], 'anfangen anschiebe'),
    Q('schluss', 6, 'Woran erkennt man, dass Rosa nicht mehr böse war?', ['Rosas Gesicht hellte sich auf', 'hatten beide gelacht'],
      ['+Ihr Gesicht hellte sich auf, und sie lachte.|gesicht hellte gelacht', '-Sie rief noch lauter.|!noch lauter', '-Sie lief zu Frau Berger.|!lief zu', '-Sie schaute noch immer böse auf ihre Schuhe hinab.|!ihre schuhe']),
    Q('folge', 5, 'Bringe die Ereignisse in die richtige Reihenfolge.',
      ['wollten Rosa und Leo gleichzeitig', 'Da kam Frau Berger', 'sagte Leo leise', 'Als der Pausengong ertönte'],
      ['Beide wollen auf die Schaukel.', 'Frau Berger greift ein.', 'Leo macht einen Vorschlag.', 'Der Pausengong ertönt.'], { order: true }),
    Q('wort', 5, 'Was bedeutet „abwechseln“ im Text?', ['Ihr könnt euch abwechseln', 'Du kannst anfangen, wenn ich dich anschiebe'],
      ['+nacheinander an der Reihe sein|anfangen anschiebe', '-gemeinsam auf der Schaukel stehen|!gemeinsam', '-sich laut streiten und schreien|!schreien', '-die Schaukel kaputtmachen|!kaputt'], { w: 'abwechseln' })
  ]);

  T('erz-kraehe', 'erz', 6, 'Die Krähe und der Krug', [
    ['An einem heißen Sommertag suchte eine Krähe verzweifelt nach Wasser.',
      'Seit dem Morgen hatte sie nichts mehr getrunken, und ihre Kehle war ganz trocken.',
      'Endlich entdeckte sie neben einem Zaun einen hohen Krug.'],
    ['Sie steckte den Schnabel hinein, aber das Wasser stand viel zu tief.',
      'Sie versuchte, den Krug umzustoßen, doch er war zu schwer.',
      'Müde setzte sich die Krähe auf den Rand und überlegte.'],
    ['Da fielen ihr die kleinen Steine ins Auge, die überall am Boden lagen.',
      'Sie holte einen nach dem anderen und ließ ihn in den Krug fallen.',
      'Mit jedem Stein stieg das Wasser ein Stück höher.',
      'Schließlich konnte die Krähe den Schnabel eintauchen und ihren Durst stillen.',
      'Die Geschichte lehrt: Wer nachdenkt, findet oft einen Weg, wo Kraft nicht hilft.']
  ], {}, [
    Q('info', 3, 'Was versuchte die Krähe als Erstes?', ['Sie steckte den Schnabel hinein'],
      ['+Sie steckte den Schnabel in den Krug.|schnabel', '-Sie warf Steine in den Krug.|!warf steine', '-Sie holte Hilfe.|!holte hilfe', '-Sie flog zu einem Bach.|!bach']),
    Q('wort', 5, 'Was bedeutet „verzweifelt“ in dem ersten Satz?', ['suchte eine Krähe verzweifelt nach Wasser', 'nichts mehr getrunken'],
      ['+in großer Not und ohne Ausweg|nichts getrunken trocken', '-fröhlich und pfeifend vor lauter Freude|!pfeifend', '-ganz gemütlich|!gemütlich', '-ohne jede Eile|!ohne jede eile'], { w: 'verzweifelt' }),
    Q('schluss', 6, 'Warum stieg das Wasser im Krug?', ['Mit jedem Stein stieg das Wasser ein Stück höher'],
      ['+Die Steine, die die Krähe hineinfallen ließ, drängten es hoch.|stein stieg', '-Es hat angefangen zu regnen.|!regnen', '-Die Krähe hat immer wieder Wasser aus einer Pfütze nachgefüllt.|!nachgefüllt', '-Der Krug wurde schief gestellt.|!schief']),
    Q('schluss', 7, 'Welche Lehre zieht die Geschichte?', ['Die Geschichte lehrt'],
      ['+Wer nachdenkt, findet einen Weg, wo Kraft nicht hilft.|nachdenkt weg kraft', '-Wer richtig stark ist, der schafft wirklich alles allein.|!stark ist', '-Man soll bei Hitze immer genug Wasser mitnehmen.|!mitnehmen', '-Nur Krähen sind klug.|!nur krähen']),
    Q('folge', 5, 'Bringe die Ereignisse in die richtige Reihenfolge.',
      ['Sie steckte den Schnabel hinein', 'den Krug umzustoßen', 'die kleinen Steine ins Auge', 'konnte die Krähe den Schnabel eintauchen'],
      ['Die Krähe steckt den Schnabel in den Krug.', 'Sie versucht, den Krug umzustoßen.', 'Sie entdeckt die kleinen Steine.', 'Sie kann endlich trinken.'], { order: true })
  ]);

  T('erz-drache', 'erz', 7, 'Der kleine Drache Funke', [
    ['Im Tal der grauen Berge lebte ein kleiner Drache namens Funke.',
      'Alle anderen Drachen konnten längst Feuer spucken, nur Funke brachte nichts als ein leises Husten zustande.',
      'Die älteren Drachen lachten ihn aus, und Funke schämte sich.'],
    ['Eines kalten Winterabends kam ein Mädchen in das Tal, das sich verirrt hatte.',
      'Es zitterte vor Kälte, und seine Zähne klapperten.',
      'Funke wollte helfen, aber sein Feuer war zu klein für ein Lagerfeuer.'],
    ['Da hatte er eine Idee: Er sammelte trockene Zweige und pustete so lange auf einen einzigen Funken, bis das Holz zu glühen begann.',
      'Bald prasselte ein warmes Feuer.',
      'Das Mädchen wärmte sich auf und bedankte sich: „Du bist der beste Drache der Welt.“',
      'Von diesem Tag an lachte im Tal niemand mehr über Funke.'],
    ['Als der Winter vorbei war, besuchte das Mädchen den kleinen Drachen zusammen mit seinen Eltern.',
      'Sie brachten einen Korb voller Äpfel mit und bedankten sich noch einmal.',
      'Funke wurde ganz rot vor Stolz, und aus seiner Nase stieg sogar ein winziges Wölkchen auf.',
      'Vielleicht würde er eines Tages doch noch Feuer spucken, dachte er, aber das hatte Zeit.']
  ], {}, [
    Q('info', 3, 'Was konnte der kleine Drache nicht?', ['nur Funke brachte nichts als ein leises Husten zustande'],
      ['+Feuer spucken|feuer', '-Fliegen|!fliegen', '-Schwimmen|!schwimmen', '-Laufen|!laufen']),
    Q('schluss', 6, 'Warum schämte sich Funke?', ['Alle anderen Drachen konnten längst Feuer spucken', 'Die älteren Drachen lachten ihn aus'],
      ['+Er konnte nicht wie die anderen Feuer spucken.|drachen feuer', '-Er hatte sein Feuer verloren.|!verloren', '-Er hatte seine Geschwister im Schnee verloren und fror.|!geschwister', '-Er war zu groß für das Tal.|!zu groß']),
    Q('schluss', 7, 'Wie hat Funke dem Mädchen geholfen?', ['Er sammelte trockene Zweige', 'Bald prasselte ein warmes Feuer'],
      ['+Er entfachte aus trockenen Zweigen ein Feuer.|zweige feuer', '-Er trug es auf dem Rücken den ganzen Weg nach Hause.|!auf dem rücken', '-Er holte die älteren Drachen.|!holte', '-Er schenkte ihm seinen Mantel.|!mantel']),
    Q('haupt', 7, 'Worum geht es in der Geschichte hauptsächlich?', [],
      ['+Ein Drache hilft einem Mädchen und wird nicht mehr ausgelacht.|drache mädchen', '-Ein Mädchen verirrt sich im Winter in den grauen Bergen und friert.|~verirrt', '-Die Drachen streiten um das Tal.|!streiten', '-Ein Drache sucht trockenes Holz.|~zweige']),
    Q('folge', 6, 'Bringe die Ereignisse in die richtige Reihenfolge.',
      ['nichts als ein leises Husten', 'kam ein Mädchen in das Tal', 'Er sammelte trockene Zweige', 'lachte im Tal niemand mehr'],
      ['Funke bringt kein Feuer zustande.', 'Ein Mädchen kommt ins Tal.', 'Funke sammelt trockene Zweige.', 'Niemand lacht mehr über Funke.'], { order: true }),
    Q('info', 5, 'Was brachte die Familie des Mädchens mit?', ['Sie brachten einen Korb voller Äpfel mit'],
      ['+Einen Korb voller Äpfel|korb äpfel', '-Eine warme Decke aus Wolle|!wolle', '-Ein Fass voll Honig|!honig', '-Einen Sack mit Kartoffeln|!kartoffel'])
  ]);

  T('erz-wettlauf', 'erz', 8, 'Der Wettlauf', [
    ['Als der Startschuss fiel, stolperte Jule schon nach drei Schritten über ihren Schnürsenkel.',
      'Sie landete mit den Händen im Sand und hörte, wie die Zuschauer aufstöhnten.'],
    ['Noch am Morgen hatte sie ihre Schuhe fest zugebunden.',
      'Doch auf dem Weg zum Sportplatz hatte sich der Knoten gelöst, ohne dass sie es bemerkt hatte.'],
    ['Die anderen Läuferinnen waren schon weit voraus.',
      'Jule biss die Zähne zusammen, stand auf und band sich in aller Eile die Schuhe zu.',
      'Dann rannte sie los, schneller als je zuvor.',
      'Sie überholte eine Läuferin nach der anderen, doch für den ersten Platz reichte es nicht mehr.',
      'Als sie ins Ziel kam, wurde sie Dritte.',
      'Ihr Vater, der am Rand stand, rief begeistert: „Du hast nicht gewonnen, aber so kämpfen habe ich dich noch nie gesehen!“'],
    ['Später am Abend saß Jule mit ihrem Trainer am Tisch.',
      'Er zeigte ihr, wie man einen Doppelknoten bindet, den auch ein schneller Lauf nicht löst.',
      'Jule band ihre Schuhe so lange auf und zu, bis sie es im Schlaf konnte.',
      '„Beim nächsten Rennen“, sagte sie lächelnd, „stolpere ich nicht noch einmal.“']
  ], {}, [
    Q('info', 4, 'Auf welchem Platz kam Jule ins Ziel?', ['wurde sie Dritte'],
      ['+Auf dem dritten Platz|dritte', '-Auf dem ersten Platz|!auf dem ersten platz', '-Auf dem zweiten Platz|!zweiten', '-Auf dem letzten Platz|!letzten']),
    Q('schluss', 7, 'Warum stolperte Jule?', ['stolperte Jule schon nach drei Schritten über ihren Schnürsenkel', 'hatte sich der Knoten gelöst'],
      ['+Ihr Schuhband war aufgegangen, ohne dass sie es merkte.|schnürsenkel knoten', '-Der Boden war nass und glatt.|!nass', '-Eine andere Läuferin schubste sie im Gedränge nach dem Start.|!schubste', '-Sie war schon zu müde.|!zu müde']),
    Q('wort', 6, 'Was bedeutet „biss die Zähne zusammen“ in diesem Text?', ['Jule biss die Zähne zusammen, stand auf'],
      ['+Sie riss sich zusammen und lief weiter.|stand auf', '-Sie hatte Zahnschmerzen.|!zahnschmerz', '-Sie gab enttäuscht auf und ging nach Hause.|!ging nach hause', '-Sie knirschte vor Wut mit den Zähnen.|!knirsch'], { w: 'biss die Zähne zusammen' }),
    Q('folge', 7, 'Bringe die Ereignisse in der Reihenfolge, in der sie wirklich geschehen sind.',
      ['Noch am Morgen hatte sie ihre Schuhe fest zugebunden', 'hatte sich der Knoten gelöst', 'Als der Startschuss fiel', 'Als sie ins Ziel kam'],
      ['Jule bindet am Morgen ihre Schuhe zu.', 'Der Knoten löst sich unbemerkt.', 'Beim Start stolpert Jule.', 'Jule wird Dritte.'], { order: true, zeit: true }),
    Q('info', 7, 'Was zeigte der Trainer Jule am Abend?', ['Er zeigte ihr, wie man einen Doppelknoten bindet'],
      ['+Wie man einen Doppelknoten bindet|doppelknoten', '-Wie man schneller laufen kann|!schneller laufen', '-Wie man Schuhe richtig putzt|!putzt', '-Wie man einen Start übt|!start übt'])
  ]);


  /* ======================= GEDICHTE (selbst gedichtet; reim = Reimpaare als Zeilennummern, gezählt über das ganze Gedicht ab 1) ======================= */

  T('ged-regen', 'gedicht', 2, 'Regennacht', [
    ['Tropf, tropf, tropf, es regnet sacht,',
      'auf mein Dach die ganze Nacht.',
      'Ich liege warm in meinem Bett',
      'und finde das Geräusch sehr nett.'],
    ['Am Morgen glänzt die ganze Stadt,',
      'weil sie der Regen gewaschen hat.',
      'Die Pfützen blitzen, groß und klein,',
      'da springe ich mit Stiefeln rein.']
  ], { reim: [[1, 2], [3, 4], [5, 6], [7, 8]] }, [
    Q('info', 1, 'Wo liegt das Kind, während es regnet?', ['Ich liege warm in meinem Bett'],
      ['+In seinem Bett|bett', '-Auf dem Sofa|!sofa', '-Unter dem Dach|!unter dem dach', '-Im Garten|!garten']),
    Q('info', 2, 'Was macht das Kind am Morgen?', ['Die Pfützen blitzen, groß und klein', 'da springe ich mit Stiefeln rein'],
      ['+Es springt in die Pfützen.|springe pfützen', '-Es liest ein Buch.|!buch', '-Es malt ein Bild.|!bild', '-Es fährt Fahrrad.|!fahrrad']),
    Q('schluss', 3, 'Wie findet das Kind den Regen?', ['finde das Geräusch sehr nett'],
      ['+Es mag das Geräusch.|nett', '-Es hat Angst davor.|!angst', '-Es ärgert sich darüber.|!ärgert', '-Es langweilt sich dabei.|!langweil'])
  ]);

  T('ged-herbst', 'gedicht', 3, 'Herbstwind', [
    ['Der Herbstwind pfeift ums Haus,',
      'er pustet Blätter aus.',
      'Sie wirbeln hoch und kreisen weit,',
      'es ist die schöne Herbstzeit.'],
    ['Mein Drachen steigt hoch in den Wind,',
      'ich lache froh, wie nur ein Kind.',
      'Er tanzt im Blau, so hoch und fern,',
      'den Herbst, den habe ich so gern.']
  ], { reim: [[1, 2], [3, 4], [5, 6], [7, 8]] }, [
    Q('info', 2, 'Was steigt hoch in den Wind?', ['Mein Drachen steigt hoch in den Wind'],
      ['+Ein Drachen|drachen', '-Ein Ballon|!ballon', '-Ein Vogel|!vogel', '-Ein Flugzeug|!flugzeug']),
    Q('wort', 3, 'Was bedeutet „kreisen“ in der ersten Strophe?', ['Sie wirbeln hoch und kreisen weit'],
      ['+sich im Kreis bewegen|wirbeln', '-ganz still liegen|!still liegen', '-langsam nach unten fallen|!nach unten', '-sich verstecken|!verstecken'], { w: 'kreisen' }),
    Q('schluss', 4, 'Wie fühlt sich das Kind beim Drachensteigen?', ['ich lache froh, wie nur ein Kind'],
      ['+Es ist fröhlich.|lache froh', '-Es ist traurig.|!traurig', '-Es ist müde.|!müde', '-Es ist ängstlich.|!ängstlich'])
  ]);

  T('ged-mond', 'gedicht', 4, 'Nachts im Dorf', [
    ['Der Mond hängt still am Himmelszelt',
      'und leuchtet silbern auf das Feld.',
      'Die Eule ruft von hohen Zweigen,',
      'sonst will sich nichts im Wald mehr zeigen.'],
    ['Im Dorf ist jedes Fenster dunkel,',
      'nur oben glitzert das Gefunkel.',
      'Ich schau hinaus, ich bleibe still,',
      'weil ich der Nacht lauschen will.']
  ], { reim: [[1, 2], [3, 4], [5, 6], [7, 8]] }, [
    Q('info', 3, 'Wer ruft von den hohen Zweigen?', ['Die Eule ruft von hohen Zweigen'],
      ['+Die Eule|eule', '-Der Kuckuck|!kuckuck', '-Die Amsel|!amsel', '-Der Specht|!specht']),
    Q('schluss', 5, 'Zu welcher Tageszeit spielt das Gedicht?', ['Im Dorf ist jedes Fenster dunkel'],
      ['+Nachts|dunkel', '-Am Morgen|!morgen', '-Am Mittag|!mittag', '-Am Nachmittag|!nachmittag']),
    Q('wort', 5, 'Was bedeutet „Gefunkel“?', ['nur oben glitzert das Gefunkel'],
      ['+ein Glitzern und Blinken|glitzert', '-ein lautes Knallen|!knall', '-ein dunkler Schatten am Boden|!schatten', '-ein kalter Wind|!kalter wind'], { w: 'Gefunkel' })
  ]);

  T('ged-buch', 'gedicht', 5, 'Bücherwurm', [
    ['Ich bin ein kleiner Bücherwurm,',
      'ich lese bei Sonne und bei Sturm.',
      'Am liebsten lese ich im Bett,',
      'mit Taschenlampe, das ist nett.'],
    ['Dann reise ich ins ferne Land',
      'und stehe als Pirat am Strand.',
      'Und ruft die Mutter: „Gute Nacht!“,',
      'hab ich die Seite fertig gemacht.']
  ], { reim: [[1, 2], [3, 4], [5, 6], [7, 8]] }, [
    Q('info', 3, 'Womit liest das Kind im Bett?', ['mit Taschenlampe, das ist nett'],
      ['+Mit einer Taschenlampe|taschenlampe', '-Mit einer Kerze|!kerze', '-Mit der Nachttischlampe|!nachttisch', '-Mit dem Handy|!handy']),
    Q('schluss', 6, 'Was tut das Kind, wenn die Mutter „Gute Nacht“ ruft?', ['hab ich die Seite fertig gemacht'],
      ['+Es liest noch die Seite zu Ende.|seite fertig', '-Es schläft sofort ein.|!sofort', '-Es macht das Licht aus und sagt Gute Nacht.|!licht', '-Es geht zur Mutter.|!zur mutter']),
    Q('schluss', 5, 'Warum „reist“ das Kind „ins ferne Land“ und steht „als Pirat am Strand“?', ['Dann reise ich ins ferne Land', 'Ich bin ein kleiner Bücherwurm'],
      ['+Es erlebt die Abenteuer beim Lesen in der Fantasie.|bücherwurm reise', '-Es macht wirklich eine Schiffsreise.|!schiffsreise', '-Es spielt mit anderen Kindern auf dem Spielplatz Piraten.|!spielplatz', '-Es besucht seine Oma am Meer.|!oma'])
  ]);

  T('ged-meer', 'gedicht', 6, 'Am Meer', [
    ['Die Wellen rollen sanft ans Land',
      'und malen Muster in den Sand.',
      'Die Möwen kreischen hoch am Himmel,',
      'im Hafen herrscht ein buntes Gewimmel.'],
    ['Ich sammle Muscheln, rund und klein,',
      'sie sollen meine Schätze sein.',
      'Wenn abends dann die Sonne sinkt,',
      'ein roter Streif am Wasser blinkt.']
  ], { reim: [[1, 2], [3, 4], [5, 6], [7, 8]] }, [
    Q('info', 3, 'Was malen die Wellen in den Sand?', ['und malen Muster in den Sand'],
      ['+Muster|muster', '-Blumen|!blumen', '-Wörter|!wörter', '-Spuren von Möwen|!spuren']),
    Q('wort', 6, 'Was ist ein „Gewimmel“?', ['im Hafen herrscht ein buntes Gewimmel', 'Die Möwen kreischen hoch am Himmel'],
      ['+viele durcheinander, die sich bewegen|hafen buntes', '-eine ruhige, stille Stelle am Wasser ohne Menschen|!ruhige stelle', '-ein leerer Platz|!leerer platz', '-ein großes Schiff|!großes schiff'], { w: 'Gewimmel' }),
    Q('schluss', 5, 'Warum sammelt das Kind Muscheln?', ['sie sollen meine Schätze sein'],
      ['+Sie sollen seine Schätze sein.|schätze', '-Es will sie verkaufen.|!verkaufen', '-Es braucht sie für die Schule.|!schule', '-Es will sie den Möwen geben.|!den möwen geben']),
    Q('haupt', 6, 'Worum geht es in dem Gedicht?', [],
      ['+Um einen Tag am Meer mit Wellen und Möwen|wellen muscheln', '-Um eine Schiffsreise bei Sturm|!schiffsreise,sturm', '-Um das Fischen im Hafen|~hafen', '-Um einen langen Sonnenuntergang in den hohen Bergen|!bergen'])
  ]);

  T('ged-fluss', 'gedicht', 8, 'Der Fluss der Zeit', [
    ['Die Zeit ist wie ein breiter Fluss,',
      'der niemals stillstehen kann und muss.',
      'Er trägt den Morgen, trägt den Tag,',
      'wohin er will, wohin er mag.'],
    ['Wir stehen manchmal still am Rand',
      'und halten fest, was uns bekannt.',
      'Wir winken einem Tag nach, der vergeht,',
      'weil er nie wiederkehrt und weitergeht.'],
    ['Doch jeder Morgen fängt von vorne an,',
      'und das ist gut, ich freue mich daran.',
      'Drum nutze ich die Zeit mit Bedacht',
      'und habe dabei schon oft gelacht.']
  ], { reim: [[1, 2], [3, 4], [5, 6], [7, 8], [9, 10], [11, 12]] }, [
    Q('schluss', 7, 'Was soll der Vergleich „Die Zeit ist wie ein breiter Fluss“ zeigen?', ['der niemals stillstehen kann und muss'],
      ['+Die Zeit fließt immer weiter und kann nicht anhalten.|niemals stillstehen', '-Die Zeit ist nass und kalt.|!nass,kalt', '-Die Zeit fließt nur im Frühling, im Winter steht sie still.|!frühling', '-Die Zeit ist gefährlich tief.|!gefährlich']),
    Q('schluss', 8, 'Warum winken wir „einem Tag nach“?', ['weil er nie wiederkehrt und weitergeht'],
      ['+Ein vergangener Tag kommt nicht zurück.|nie wiederkehrt', '-Der Tag ist uns zu lang und zu langweilig geworden.|!zu lang', '-Wir sind auf den Tag wütend.|!wütend', '-Der Tag hat uns erschreckt.|!erschreckt']),
    Q('wort', 7, 'Was bedeutet „mit Bedacht“?', ['Drum nutze ich die Zeit mit Bedacht', 'Doch jeder Morgen fängt von vorne an'],
      ['+überlegt und sorgfältig|nutze', '-in großer Eile|!eile', '-ohne Plan|!ohne plan', '-lustlos, müde und mit schlechter Laune|!lustlos'], { w: 'Bedacht' }),
    Q('haupt', 7, 'Was ist die Hauptaussage des Gedichts?', [],
      ['+Die Zeit vergeht, aber jeder Morgen ist ein neuer Anfang.|zeit morgen', '-Man sollte nie allein bei Regen an breiten Flüssen spazieren gehen.|!spazieren', '-Alte Tage sind besser als neue.|!besser', '-Uhren gehen manchmal falsch.|!uhren'])
  ]);

  /* ======================= BESCHREIBUNGEN (persönlich: mein/unser, Aussehen und Eigenschaften) ======================= */

  T('besch-hamster', 'beschr', 2, 'Mein Hamster', [
    ['Mein Hamster heißt Krümel.',
      'Er ist klein und rund und hat weiches, goldbraunes Fell.',
      'Sein Bauch ist weiß, und seine Augen sind schwarz und glänzend.'],
    ['Am Tag schläft er in seinem Häuschen.',
      'Erst am Abend wird er munter und rennt in seinem Laufrad.']
  ], {}, [
    Q('info', 1, 'Wie heißt der Hamster?', ['Mein Hamster heißt Krümel'],
      ['+Krümel|krümel', '-Flocke|!flocke', '-Max|!max', '-Nuss|!nuss']),
    Q('info', 2, 'Welche Farbe hat Krümels Bauch?', ['Sein Bauch ist weiß'],
      ['+Weiß|weiß', '-Gelb|!gelb', '-Grau|!grau', '-Rosa|!rosa']),
    Q('info', 2, 'Wann wird der Hamster munter?', ['Erst am Abend wird er munter'],
      ['+Am Abend|abend', '-Am Morgen|!morgen', '-Am Mittag|!mittag', '-Am Nachmittag|!nachmittag'])
  ]);

  T('besch-kater', 'beschr', 3, 'Unser Kater Felix', [
    ['Unser Kater Felix ist ein großer, kräftiger Kater mit grau getigertem Fell.',
      'Seine Pfoten sind weiß, als hätte er Socken an.',
      'Er hat grüne Augen und lange, helle Schnurrhaare.'],
    ['Felix ist sehr verschmust und liegt am liebsten auf meinem Bett.',
      'Wenn ich nach Hause komme, wartet er schon an der Tür und schnurrt laut.']
  ], {}, [
    Q('info', 2, 'Welche Farbe haben Felix’ Augen?', ['Er hat grüne Augen'],
      ['+Grün|grüne', '-Blau|!blau', '-Gelb|!gelb', '-Braun|!braun']),
    Q('schluss', 4, 'Woran merkt man, dass Felix sich freut, wenn die Besitzerin nach Hause kommt?', ['wartet er schon an der Tür und schnurrt laut'],
      ['+Er wartet an der Tür und schnurrt.|wartet schnurrt', '-Er versteckt sich ängstlich unter dem Bett.|!versteckt', '-Er faucht und kratzt.|!faucht', '-Er schläft im Korb weiter.|!korb']),
    Q('wort', 3, 'Was bedeutet „verschmust“?', ['Felix ist sehr verschmust und liegt am liebsten auf meinem Bett', 'wartet er schon an der Tür und schnurrt laut'],
      ['+Er mag es, gestreichelt zu werden.|schnurrt liegt', '-Er ist sehr schmutzig.|!schmutzig', '-Er ist sehr wild und kratzt andere Tiere.|!wild', '-Er ist sehr hungrig.|!hungrig'], { w: 'verschmust' })
  ]);

  T('besch-opa', 'beschr', 4, 'Mein Opa', [
    ['Mein Opa ist ein hochgewachsener Mann mit vollem, weißem Haar.',
      'Hinter seiner runden Brille blitzen freundliche braune Augen hervor.',
      'Wenn er lacht, bekommt er viele kleine Fältchen um die Augen.'],
    ['Opa trägt meistens eine grüne Strickjacke mit großen Taschen, in denen immer ein Taschentuch und ein paar Bonbons stecken.',
      'Er ist ruhig und geduldig und hört mir immer zu, wenn ich etwas erzählen will.']
  ], {}, [
    Q('info', 3, 'Was steckt immer in Opas Jackentaschen?', ['ein Taschentuch und ein paar Bonbons'],
      ['+Ein Taschentuch und ein paar Bonbons|taschentuch bonbons', '-Ein Schlüsselbund und eine Uhr|!schlüsselbund', '-Eine Zeitung und ein Stift|!zeitung', '-Ein Apfel und ein Messer|!messer']),
    Q('schluss', 5, 'Woran erkennt man, dass Opa geduldig ist?', ['hört mir immer zu, wenn ich etwas erzählen will'],
      ['+Er hört dem Kind immer zu.|hört zu', '-Er trägt eine Brille.|?brille', '-Er hat weißes Haar.|?haar', '-Er hat eine grüne Strickjacke.|?strickjacke']),
    Q('wort', 5, 'Was bedeutet „hochgewachsen“?', ['Mein Opa ist ein hochgewachsener Mann'],
      ['+groß und schlank|mann', '-kurz und kräftig|!kurz,kräftig', '-alt und müde|!müde', '-stark und laut|!laut'], { w: 'hochgewachsen' })
  ]);

  T('besch-klasse', 'beschr', 5, 'Unser Klassenzimmer', [
    ['Unser Klassenzimmer liegt im ersten Stock und ist hell und freundlich.',
      'Auf der linken Seite befinden sich drei große Fenster, durch die morgens die Sonne scheint.',
      'An der rechten Wand hängen unsere Bilder und die Plakate vom Sachunterricht.'],
    ['Vorn steht die Tafel, die grün ist und an beiden Seiten aufgeklappt werden kann.',
      'Daneben befindet sich das Pult von Frau Weiß.',
      'Hinten in der Ecke haben wir eine gemütliche Leseecke mit einem weichen Teppich und einem Regal voller Bücher.']
  ], {}, [
    Q('info', 3, 'Wo liegt das Klassenzimmer?', ['liegt im ersten Stock'],
      ['+Im ersten Stock|ersten stock', '-Im Erdgeschoss|!erdgeschoss', '-Im Keller|!keller', '-Im zweiten Stock|!zweiten stock']),
    Q('info', 4, 'Was hängt an der rechten Wand?', ['An der rechten Wand hängen'],
      ['+Bilder und Plakate|bilder plakate', '-Die Tafel|!die tafel hängt', '-Die Fenster|!fenster hängen', '-Ein Regal mit Büchern|!regal hängt']),
    Q('beleg', 5, 'Tippe den Satz, der sagt, wo die Leseecke ist.', ['Hinten in der Ecke haben wir eine gemütliche Leseecke'], 'leseecke ecke'),
    Q('wort', 6, 'Was bedeutet „gemütlich“ in dem Satz über die Leseecke?', ['eine gemütliche Leseecke mit einem weichen Teppich'],
      ['+so, dass man sich wohlfühlt|teppich', '-so, dass es dort immer sehr laut ist|!laut', '-so, dass es kalt ist|!kalt', '-so, dass es eng ist|!eng'], { w: 'gemütliche' })
  ]);

  T('besch-fahrrad', 'beschr', 6, 'Mein neues Fahrrad', [
    ['Zu meinem zehnten Geburtstag habe ich ein neues Fahrrad bekommen.',
      'Der Rahmen ist knallrot lackiert und glänzt in der Sonne wie ein Spielzeugauto.',
      'Die schmalen Reifen haben ein feines Profil, damit das Rad auch auf Schotter nicht rutscht.'],
    ['Am Lenker sitzt eine silberne Klingel, deren heller Ton schon von weitem zu hören ist.',
      'Der gepolsterte Sattel lässt sich in der Höhe verstellen, sodass ich ihn mitwachsen lassen kann.',
      'Hinten ist ein kleiner Gepäckträger angebracht, auf dem ich meine Schultasche festschnallen kann.'],
    ['Ich besitze zwar schon einen Helm, doch am Wochenende wollen wir noch ein Licht kaufen, das man an der Gabel befestigt.',
      'Mein Fahrrad ist mein wichtigster Besitz, und ich pflege es sorgfältig.']
  ], {}, [
    Q('info', 4, 'Welche Farbe hat der Rahmen des Fahrrads?', ['Der Rahmen ist knallrot lackiert'],
      ['+Knallrot|knallrot', '-Blau|!blau', '-Schwarz|!schwarz', '-Silber|?silber']),
    Q('info', 5, 'Was lässt sich in der Höhe verstellen?', ['Der gepolsterte Sattel lässt sich in der Höhe verstellen'],
      ['+Der Sattel|sattel', '-Der Lenker|!der lenker lässt', '-Die Klingel|!klingel lässt', '-Der Gepäckträger|!gepäckträger lässt']),
    Q('schluss', 7, 'Warum ist der verstellbare Sattel für das Mädchen praktisch?', ['sodass ich ihn mitwachsen lassen kann'],
      ['+Sie kann ihn anpassen, wenn sie größer wird.|mitwachsen', '-Er ist weich und bunt.|!bunt', '-Er macht das Rad schneller.|!schneller', '-Man kann ihn abnehmen und überall mitnehmen, wenn man will.|!abnehmen']),
    Q('wort', 6, 'Was bedeutet „gepolstert“?', ['Der gepolsterte Sattel lässt sich in der Höhe verstellen'],
      ['+weich gefüttert|sattel', '-aus Metall gemacht|!metall', '-sehr schmal|!sehr schmal', '-rot gestrichen|!gestrichen'], { w: 'gepolsterte' })
  ]);

  T('besch-dorfplatz', 'beschr', 7, 'Unser Dorfplatz', [
    ['Wenn man von der Hauptstraße in unser Dorf einbiegt, öffnet sich nach wenigen Schritten der Dorfplatz.',
      'Er ist kopfsteingepflastert und wird von vier alten Linden eingerahmt, unter denen im Sommer lange Holzbänke stehen.',
      'In der Mitte plätschert ein steinerner Brunnen, dessen Rand von vielen Kindergenerationen glatt gesessen wurde.'],
    ['Auf der Nordseite erhebt sich die kleine Kirche mit ihrem spitzen Turm, der selbst bei Nebel weithin sichtbar ist.',
      'Gegenüber liegt der Gasthof „Zur Linde“, dessen gelbe Fassade im Abendlicht warm leuchtet.',
      'Daneben befindet sich die Bäckerei, aus der schon früh am Morgen der Duft von frischen Semmeln herüberzieht.'],
    ['An Markttagen stellen die Händler ihre Stände rund um den Brunnen auf, und der sonst so stille Platz verwandelt sich in einen lebhaften Treffpunkt.',
      'Ich liebe diesen Ort, weil er zu jeder Jahreszeit sein Gesicht verändert.']
  ], { zw: ['Am Brunnen|brunnen linden', 'Kirche und Gasthof|kirche gasthof', 'Markttage|markttagen händler'] }, [
    Q('info', 5, 'Was steht in der Mitte des Dorfplatzes?', ['In der Mitte plätschert ein steinerner Brunnen'],
      ['+Ein Brunnen|brunnen', '-Ein Denkmal|!denkmal', '-Ein Baum|!ein baum', '-Eine Bushaltestelle|!bushaltestelle']),
    Q('info', 6, 'Was liegt dem Gasthof gegenüber, auf der anderen Seite des Platzes?', ['Auf der Nordseite erhebt sich die kleine Kirche', 'Gegenüber liegt der Gasthof'],
      ['+Die Kirche|kirche', '-Die Bäckerei|!bäckerei liegt gegenüber', '-Die Schule|!schule', '-Das Rathaus|!rathaus']),
    Q('schluss', 7, 'Woran merkt man, dass die Bäckerei früh öffnet?', ['aus der schon früh am Morgen der Duft von frischen Semmeln herüberzieht'],
      ['+Schon früh am Morgen duftet es nach Semmeln.|früh morgen semmeln', '-Sie liegt gleich neben dem Gasthof und der Kirche.|?gasthof', '-Sie hat eine gelbe Fassade.|!gelbe fassade der bäckerei', '-Sie steht unter den Linden.|!unter den linden steht']),
    Q('titel', 7, 'Welche Überschrift passt am besten zum ganzen Text?', [],
      ['+Der Dorfplatz mit Brunnen, Kirche und Gasthof|brunnen kirche gasthof', '-Die Geschichte der alten Dorfkirche und ihres Turms|~kirche', '-Ein Markttag im Dorf|~markttag', '-Der Weg zur Bäckerei|~bäckerei'])
  ]);


  /* ======================= ANLEITUNGEN (selbst geschrieben; nur harmlose Handgriffe, bei Herd und Schere steht ein Erwachsenen-Hinweis) ======================= */

  T('anl-flieger', 'anleit', 2, 'Einen Papierflieger falten', [
    ['Du brauchst ein Blatt Papier.'],
    ['Falte das Blatt zuerst der Länge nach in der Mitte.',
      'Klappe es danach wieder auf.',
      'Falte dann die beiden oberen Ecken zur Mitte hin.',
      'Zum Schluss faltest du die Flügel nach unten.']
  ], {}, [
    Q('info', 1, 'Was brauchst du für den Papierflieger?', ['Du brauchst ein Blatt Papier'],
      ['+Ein Blatt Papier|papier', '-Eine Schere|!schere', '-Etwas Kleber|!kleber', '-Einen Stift|!stift']),
    Q('folge', 2, 'Bringe die Schritte in die richtige Reihenfolge.',
      ['Falte das Blatt zuerst der Länge nach', 'Klappe es danach wieder auf', 'Falte dann die beiden oberen Ecken', 'Zum Schluss faltest du die Flügel'],
      ['Das Blatt in der Mitte falten', 'Das Blatt wieder aufklappen', 'Die oberen Ecken zur Mitte falten', 'Die Flügel nach unten falten'], { order: true }),
    Q('info', 2, 'Was machst du zum Schluss?', ['Zum Schluss faltest du die Flügel nach unten'],
      ['+Du faltest die Flügel nach unten.|flügel', '-Du klappst das Blatt auf.|!klappst', '-Du faltest die Ecken zur Mitte.|!ecken zur mitte faltest', '-Du schneidest das Papier ein.|!schneidest'])
  ]);

  T('anl-bohne', 'anleit', 3, 'Eine Bohne im Glas', [
    ['Du brauchst ein Glas, etwas Küchenpapier, eine Bohne und Wasser.'],
    ['Knülle das Küchenpapier ein wenig zusammen und stopfe es in das Glas.',
      'Schiebe die Bohne zwischen Glas und Papier, sodass du sie von außen sehen kannst.',
      'Gieße jeden Tag ein paar Tropfen Wasser auf das Papier, damit es feucht bleibt.',
      'Stelle das Glas an einen hellen Platz und beobachte, was geschieht.',
      'Nach einigen Tagen wächst aus der Bohne eine kleine Wurzel.']
  ], {}, [
    Q('info', 2, 'Wohin schiebst du die Bohne?', ['Schiebe die Bohne zwischen Glas und Papier'],
      ['+Zwischen Glas und Papier|zwischen glas', '-In die Erde|!erde', '-Unter das Glas|!unter das glas', '-Ins Wasser|!ins wasser']),
    Q('schluss', 4, 'Warum sollst du die Bohne zwischen Glas und Papier schieben?', ['sodass du sie von außen sehen kannst'],
      ['+Damit man die Bohne von außen sehen kann.|außen sehen', '-Damit sie nicht aus dem Glas herunterfällt.|!herunterfällt', '-Damit sie schneller trocknet.|!trocknet', '-Damit sie dunkel bleibt.|!dunkel bleibt']),
    Q('folge', 3, 'Bringe die Schritte in die richtige Reihenfolge.',
      ['stopfe es in das Glas', 'Schiebe die Bohne', 'Gieße jeden Tag', 'Nach einigen Tagen wächst'],
      ['Das Papier ins Glas stopfen', 'Die Bohne ans Glas schieben', 'Täglich Wasser aufgießen', 'Die Wurzel wächst'], { order: true }),
    Q('wort', 3, 'Was bedeutet „feucht“ in dem Satz über das Papier?', ['Gieße jeden Tag ein paar Tropfen Wasser auf das Papier, damit es feucht bleibt'],
      ['+ein bisschen nass|tropfen wasser', '-ganz trocken|!trocken', '-sehr heiß|!heiß', '-völlig durchnässt und triefend|!triefend'], { w: 'feucht' })
  ]);

  T('anl-pfannkuchen', 'anleit', 4, 'Pfannkuchen backen', [
    ['Für den Teig brauchst du 250 Gramm Mehl, einen halben Liter Milch, drei Eier und eine Prise Salz.',
      'Wichtig: Die Pfanne und der Herd sind nur etwas für Erwachsene oder für Kinder mit Hilfe eines Erwachsenen.'],
    ['Verrühre zuerst alle Zutaten zu einem glatten Teig, in dem keine Klümpchen mehr sind.',
      'Lass den Teig danach zehn Minuten ruhen.',
      'Dann erhitzt ein Erwachsener etwas Butter in der Pfanne.',
      'Gib eine kleine Kelle Teig hinein und verteile ihn dünn.',
      'Sobald die Unterseite goldbraun ist, wird der Pfannkuchen gewendet und kurz fertig gebacken.']
  ], { zw: ['Das brauchst du|mehl milch', 'So geht es|verrühre teig pfanne'] }, [
    Q('info', 3, 'Wie viel Milch brauchst du für den Teig?', ['einen halben Liter Milch'],
      ['+Einen halben Liter|halben liter', '-Einen ganzen Liter|!ganzen liter', '-Einen Viertelliter|!viertel', '-Zwei Tassen|!zwei tassen']),
    Q('schluss', 4, 'Wer soll die Butter in der Pfanne erhitzen?', ['Dann erhitzt ein Erwachsener etwas Butter in der Pfanne'],
      ['+Ein Erwachsener|erwachsener', '-Das Kind allein|!kind allein', '-Ein Freund|!freund', '-Niemand, das geht von selbst|!niemand']),
    Q('folge', 4, 'Bringe die Schritte in die richtige Reihenfolge.',
      ['Verrühre zuerst alle Zutaten', 'Lass den Teig danach zehn Minuten ruhen', 'Gib eine kleine Kelle Teig hinein', 'wird der Pfannkuchen gewendet'],
      ['Den Teig anrühren', 'Den Teig ruhen lassen', 'Teig in die Pfanne geben', 'Den Pfannkuchen wenden'], { order: true }),
    Q('wort', 5, 'Was bedeutet „ruhen“ in dem Satz über den Teig?', ['Lass den Teig danach zehn Minuten ruhen', 'Verrühre zuerst alle Zutaten'],
      ['+einfach stehen und nichts tun|teig zehn', '-kräftig umrühren|!kräftig umrühren', '-in der Pfanne braten|!in der pfanne braten', '-für eine Stunde in den Kühlschrank stellen|!kühlschrank'], { w: 'ruhen' })
  ]);

  T('anl-lesezeichen', 'anleit', 5, 'Ein Lesezeichen basteln', [
    ['Für dein Lesezeichen brauchst du ein Stück dünne Pappe, Buntstifte, einen Locher und einen Wollfaden.',
      'Wenn du die Pappe mit einer Schere zuschneidest, achte darauf, dass du dich nicht schneidest.'],
    ['Schneide zuerst einen etwa drei Finger breiten Streifen aus der Pappe aus.',
      'Gestalte ihn danach mit Buntstiften nach deinem Geschmack, zum Beispiel mit einem Muster oder deinem Lieblingstier.',
      'Stanze anschließend ein Loch in das obere Ende des Streifens.',
      'Fädele zuletzt den Wollfaden durch das Loch und knote die Enden zu einer Schlaufe zusammen.'],
    ['Nun kannst du das Lesezeichen in dein Buch legen.',
      'Die Schlaufe schaut oben heraus, damit du es schnell wiederfindest.']
  ], {}, [
    Q('info', 3, 'Womit gestaltest du den Streifen?', ['Gestalte ihn danach mit Buntstiften'],
      ['+Mit Buntstiften|buntstift', '-Mit Wasserfarben|!wasserfarben', '-Mit Filzstiften|!filzstift', '-Mit Kreide|!kreide']),
    Q('folge', 5, 'Bringe die Schritte in die richtige Reihenfolge.',
      ['Schneide zuerst einen etwa drei Finger breiten Streifen', 'Gestalte ihn danach mit Buntstiften', 'Stanze anschließend ein Loch', 'Fädele zuletzt den Wollfaden'],
      ['Einen Streifen ausschneiden', 'Den Streifen bunt gestalten', 'Ein Loch stanzen', 'Den Wollfaden einfädeln'], { order: true }),
    Q('schluss', 6, 'Wozu dient die Schlaufe am Lesezeichen?', ['Die Schlaufe schaut oben heraus, damit du es schnell wiederfindest'],
      ['+Man findet das Lesezeichen im Buch schneller.|schlaufe wiederfindest', '-Sie hält das Buch zu.|!hält', '-Sie ist nur zur Dekoration und zum Hübschmachen da.|!dekoration', '-Man kann es damit aufhängen.|!aufhängen']),
    Q('wort', 6, 'Was bedeutet „stanzen“ hier?', ['Stanze anschließend ein Loch in das obere Ende des Streifens', 'brauchst du ein Stück dünne Pappe'],
      ['+mit einem Gerät ein Loch machen|locher loch', '-etwas ausmalen|!ausmalen', '-etwas mit Kleber fest zusammenkleben|!zusammenkleben', '-etwas falten|!falten'], { w: 'Stanze' })
  ]);

  T('anl-kresse', 'anleit', 6, 'Kresse säen', [
    ['Mit Gartenkresse kannst du schon nach kurzer Zeit etwas Essbares ernten.',
      'Du brauchst eine flache Schale, Watte oder Küchenpapier, Kressesamen und Wasser.'],
    ['Lege die Schale gleichmäßig mit Watte aus und befeuchte sie mit etwas Wasser.',
      'Streue die Samen dann dicht darüber, doch drücke sie nicht fest in die Watte.',
      'Stelle die Schale an einen hellen Platz am Fenster, aber nicht in die pralle Mittagssonne, denn sonst vertrocknen die zarten Keimlinge.',
      'Gieße täglich ein wenig nach, damit die Watte immer feucht bleibt.'],
    ['Nach ungefähr einer Woche ist die Kresse etwa fünf Zentimeter hoch.',
      'Dann kannst du sie mit einer Schere abschneiden und aufs Butterbrot streuen.']
  ], {}, [
    Q('info', 4, 'Wie lange dauert es ungefähr, bis du die Kresse ernten kannst?', ['Nach ungefähr einer Woche'],
      ['+Etwa eine Woche|woche', '-Etwa einen Tag|!einen tag', '-Etwa einen Monat|!monat', '-Etwa ein Jahr|!jahr']),
    Q('schluss', 6, 'Warum soll die Schale nicht in der prallen Mittagssonne stehen?', ['aber nicht in die pralle Mittagssonne, denn sonst vertrocknen die zarten Keimlinge'],
      ['+Die zarten Keimlinge könnten vertrocknen.|vertrocknen', '-Die Samen würden in der Sonne viel zu schnell wachsen.|!zu schnell', '-Die Watte würde sich verfärben.|!verfärben', '-Die Schale würde zerspringen.|!zerspringen']),
    Q('folge', 6, 'Bringe die Schritte in die richtige Reihenfolge.',
      ['Lege die Schale gleichmäßig mit Watte aus', 'Streue die Samen dann dicht darüber', 'Stelle die Schale an einen hellen Platz', 'kannst du sie mit einer Schere abschneiden'],
      ['Watte in die Schale legen', 'Samen darüberstreuen', 'Die Schale ans Fenster stellen', 'Die Kresse abschneiden'], { order: true }),
    Q('beleg', 5, 'Tippe den Satz, der sagt, wie du die Samen verteilen sollst.', ['Streue die Samen dann dicht darüber'], 'streue samen dicht')
  ]);

  T('anl-dosen', 'anleit', 7, 'Dosenwerfen', [
    ['Dosenwerfen ist ein Spiel für zwei bis sechs Kinder, das sich gut auf dem Schulhof oder im Garten spielen lässt.',
      'Ihr braucht dafür zehn leere Konservendosen, einen weichen Ball und ein Stück Kreide.'],
    ['Zuerst baut ihr aus den Dosen eine Pyramide: Unten stehen vier Dosen nebeneinander, darauf folgen drei, dann zwei und ganz oben eine.',
      'Danach malt ihr in drei Metern Entfernung eine Linie auf den Boden, hinter der die Werfer stehen müssen.'],
    ['Dann hat jeder Spieler, wenn er an der Reihe ist, drei Würfe, um möglichst viele Dosen umzuwerfen.',
      'Für jede umgefallene Dose bekommt er einen Punkt, und nach jedem Spieler baut ihr die Pyramide wieder auf.',
      'Tritt jemand beim Werfen über die Linie, zählt der Wurf nicht.',
      'Zum Schluss gewinnt, wer nach drei Runden die meisten Punkte gesammelt hat.']
  ], {}, [
    Q('info', 5, 'Wie viele Würfe hat ein Spieler, wenn er an der Reihe ist?', ['drei Würfe'],
      ['+Drei|drei würfe', '-Zwei|!zwei würfe', '-Vier|!vier würfe', '-Zehn|!zehn würfe']),
    Q('schluss', 7, 'Was passiert, wenn ein Spieler beim Werfen über die Linie tritt?', ['Tritt jemand beim Werfen über die Linie, zählt der Wurf nicht'],
      ['+Der Wurf zählt nicht.|zählt nicht', '-Er scheidet aus dem Spiel aus.|!scheidet', '-Er bekommt einen Zusatzpunkt.|!zusatzpunkt', '-Er muss die Dosen aufbauen.|!muss die dosen']),
    Q('folge', 7, 'Bringe die Schritte in die richtige Reihenfolge.',
      ['baut ihr aus den Dosen eine Pyramide', 'malt ihr in drei Metern Entfernung eine Linie', 'drei Würfe', 'die meisten Punkte gesammelt hat'],
      ['Die Dosen zu einer Pyramide stapeln', 'Eine Linie auf den Boden malen', 'Dosen mit drei Würfen umwerfen', 'Den Spieler mit den meisten Punkten ermitteln'], { order: true }),
    Q('beleg', 6, 'Tippe den Satz, der erklärt, wie man die Punkte bekommt.', ['Für jede umgefallene Dose bekommt er einen Punkt'], 'umgefallene punkt'),
    Q('wort', 6, 'Was bedeutet „Konservendose“ hier?', ['zehn leere Konservendosen', 'baut ihr aus den Dosen eine Pyramide'],
      ['+ein Metallbehälter, in dem Essen aufbewahrt wird|dosen', '-eine bunte Dose für Süßigkeiten, die aus Plastik ist|!plastik', '-eine Dose für Stifte|!stifte', '-eine Dose zum Trinken aus Glas|!glas'], { w: 'Konservendosen' })
  ]);

  T('anl-lavalampe', 'anleit', 8, 'Eine Lavalampe im Glas', [
    ['Mit diesem Versuch kannst du beobachten, dass sich Wasser und Öl nicht mischen.',
      'Du brauchst ein hohes Glas, Wasser, Speiseöl, Lebensmittelfarbe und eine Brausetablette.',
      'Als Unterlage empfiehlt sich ein altes Tuch, denn es kann etwas überschwappen.'],
    ['Fülle das Glas zunächst etwa zu einem Drittel mit Wasser.',
      'Gieße danach langsam Speiseöl dazu, bis das Glas fast voll ist.',
      'Du siehst, dass sich zwei getrennte Schichten bilden, weil das Öl leichter ist als das Wasser und deshalb oben schwimmt.'],
    ['Tropfe nun einige Tropfen Lebensmittelfarbe hinein.',
      'Sie sinken durch das Öl nach unten, bis sie im Wasser angekommen sind und sich dort verteilen.',
      'Zum Schluss gibst du die Brausetablette dazu, die du vorher in zwei Stücke gebrochen hast.',
      'Sofort steigen bunte Blasen auf, weil die Tablette im Wasser Gas bildet, das nach oben drängt.',
      'Wenn die Blasen oben angekommen sind, sinken sie wieder, und das Spiel beginnt von vorn.'],
    ['Wenn die Blasen nachlassen, kannst du eine weitere halbe Tablette hineingeben.',
      'Räume danach alles weg und wische das Tuch aus, bevor du das Öl in den Müll gibst, denn in den Abfluss gehört es nicht.']
  ], {}, [
    Q('info', 6, 'Was schwimmt im Glas oben?', ['weil das Öl leichter ist als das Wasser und deshalb oben schwimmt'],
      ['+Das Öl|öl leichter', '-Das Wasser|!wasser schwimmt oben', '-Die Brausetablette|!brausetablette schwimmt', '-Die Lebensmittelfarbe|!lebensmittelfarbe schwimmt']),
    Q('schluss', 8, 'Warum steigen nach der Brausetablette Blasen auf?', ['weil die Tablette im Wasser Gas bildet, das nach oben drängt'],
      ['+Die Tablette bildet im Wasser Gas, das aufsteigt.|tablette gas', '-Das Öl wird heiß und kocht.|!heiß', '-Die Farbe löst sich im Wasser in Luft auf und steigt.|!löst sich in luft', '-Das Glas ist undicht.|!undicht']),
    Q('folge', 7, 'Bringe die Schritte in die richtige Reihenfolge.',
      ['zu einem Drittel mit Wasser', 'Gieße danach langsam Speiseöl dazu', 'Tropfe nun einige Tropfen Lebensmittelfarbe', 'gibst du die Brausetablette dazu'],
      ['Wasser ins Glas füllen', 'Öl dazugießen', 'Lebensmittelfarbe hineintropfen', 'Brausetablette hineingeben'], { order: true }),
    Q('wort', 7, 'Was bedeutet „sich mischen“ im ersten Satz?', ['dass sich Wasser und Öl nicht mischen', 'dass sich zwei getrennte Schichten bilden'],
      ['+sich vermengen und eins werden|getrennte schichten', '-sich wärmen|!wärmen', '-sich färben|!färben', '-sich auflösen und verschwinden|!verschwinden'], { w: 'mischen' })
  ]);

  /* ======================= BRIEFE UND E-MAILS (selbst geschrieben, erfundene Personen) ======================= */

  T('brief-einladung', 'brief', 1, 'Einladung', [
    ['Liebe Mia,'],
    ['ich werde am Samstag neun Jahre alt.',
      'Dazu lade ich dich herzlich ein.',
      'Die Feier beginnt um 15 Uhr bei mir zu Hause.'],
    ['Bis bald, deine Lena']
  ], {}, [
    Q('info', 1, 'Wer schreibt die Einladung?', ['deine Lena'],
      ['+Lena|lena', '-Mia|!mia schreibt', '-Mama|!mama', '-Oma|!oma']),
    Q('info', 1, 'Um wie viel Uhr beginnt die Feier?', ['Die Feier beginnt um 15 Uhr'],
      ['+Um 15 Uhr|15 uhr', '-Um 14 Uhr|!14 uhr', '-Um 16 Uhr|!16 uhr', '-Um 12 Uhr|!12 uhr']),
    Q('schluss', 2, 'Was feiert Lena?', ['ich werde am Samstag neun Jahre alt'],
      ['+Ihren Geburtstag|neun jahre', '-Ihre Einschulung|!einschulung', '-Weihnachten|!weihnachten', '-Ein Schulfest|!schulfest'])
  ]);

  T('brief-oma', 'brief', 2, 'Brief an Oma', [
    ['Liebe Oma,'],
    ['vielen Dank für das schöne Buch, das du mir geschickt hast.',
      'Ich habe es schon zur Hälfte gelesen, es ist sehr spannend.',
      'Am liebsten mag ich die Geschichte vom kleinen Fuchs.'],
    ['Wann kommst du uns wieder besuchen?',
      'Ich freue mich schon sehr darauf.'],
    ['Viele liebe Grüße', 'dein Jonas']
  ], {}, [
    Q('info', 1, 'Wofür bedankt sich Jonas?', ['vielen Dank für das schöne Buch'],
      ['+Für ein Buch|buch', '-Für ein Spiel|!spiel', '-Für einen Pullover|!pullover', '-Für ein Paket mit Süßigkeiten|!süßigkeiten']),
    Q('info', 2, 'Welche Geschichte mag Jonas am liebsten?', ['Am liebsten mag ich die Geschichte vom kleinen Fuchs'],
      ['+Die Geschichte vom kleinen Fuchs|fuchs', '-Die Geschichte vom Bären|!bär', '-Die Geschichte vom Drachen|!drachen', '-Die Geschichte vom Pirat|!pirat']),
    Q('schluss', 3, 'Woran erkennt man, dass Jonas Oma vermisst?', ['Wann kommst du uns wieder besuchen', 'Ich freue mich schon sehr darauf'],
      ['+Er fragt, wann sie wieder kommt, und freut sich darauf.|besuchen freue', '-Er schreibt, dass er sehr sauer auf sie ist und schmollt.|!sauer', '-Er lädt sie aus.|!lädt', '-Er schickt ihr das Buch zurück.|!zurück'])
  ]);

  T('brief-krank', 'brief', 3, 'E-Mail an die Lehrerin', [
    ['Betreff: Krank gemeldet'],
    ['Sehr geehrte Frau Albers,'],
    ['unsere Tochter Sofia hat seit gestern Abend Fieber und Husten.',
      'Der Arzt hat ihr geraten, bis Freitag im Bett zu bleiben.',
      'Sie kann deshalb diese Woche nicht in die Schule kommen.',
      'Die Hausaufgaben holt ihre Freundin Emma am Nachmittag ab.'],
    ['Mit freundlichen Grüßen', 'Katrin Maier']
  ], {}, [
    Q('info', 2, 'Seit wann hat Sofia Fieber?', ['seit gestern Abend Fieber und Husten'],
      ['+Seit gestern Abend|gestern abend', '-Seit heute Morgen|!heute morgen', '-Seit einer Woche|!einer woche', '-Seit Montag|!montag']),
    Q('info', 3, 'Wer holt die Hausaufgaben ab?', ['Die Hausaufgaben holt ihre Freundin Emma am Nachmittag ab'],
      ['+Ihre Freundin Emma|emma', '-Ihre Mutter|!ihre mutter', '-Der Arzt|!der arzt holt', '-Frau Albers|!frau albers holt']),
    Q('schluss', 4, 'Wann kann Sofia voraussichtlich wieder zur Schule?', ['bis Freitag im Bett zu bleiben', 'diese Woche nicht in die Schule kommen'],
      ['+In der nächsten Woche|diese woche bis freitag', '-Schon morgen|!morgen', '-Am Mittwoch|!mittwoch', '-Erst in ungefähr einem Monat|!monat'])
  ]);

  T('brief-klassenfahrt', 'brief', 5, 'E-Mail zur Klassenfahrt', [
    ['Betreff: Wichtige Informationen zur Klassenfahrt'],
    ['Liebe Eltern der Klasse 4b,'],
    ['wie besprochen fahren wir am Montag, dem 12. Mai, für drei Tage in die Jugendherberge nach Berchtesgaden.',
      'Treffpunkt ist um 8 Uhr am Schulparkplatz, die Abfahrt des Busses ist um 8.30 Uhr.'],
    ['Bitte geben Sie Ihrem Kind einen Rucksack mit einer Brotzeit und einem Getränk mit.',
      'Das Mittagessen am ersten Tag wird in der Jugendherberge serviert.',
      'Handys und Spielkonsolen bleiben bitte zu Hause, da wir uns mehr Zeit füreinander nehmen möchten.'],
    ['Bei Fragen erreichen Sie mich jederzeit unter der Nummer im Sekretariat.',
      'Wir freuen uns auf drei schöne Tage!'],
    ['Herzliche Grüße', 'Ihre Klassenlehrerin Anna Berger']
  ], {}, [
    Q('info', 4, 'Wie lange dauert die Klassenfahrt?', ['für drei Tage in die Jugendherberge'],
      ['+Drei Tage|drei tage', '-Eine Woche|!woche', '-Zwei Tage|!zwei tage', '-Fünf Tage|!fünf tage']),
    Q('info', 5, 'Wann fährt der Bus ab?', ['die Abfahrt des Busses ist um 8.30 Uhr'],
      ['+Um 8.30 Uhr|8.30', '-Um 8 Uhr|!um 8 uhr abfahrt', '-Um 9 Uhr|!9 uhr', '-Um 7.30 Uhr|!7.30']),
    Q('schluss', 6, 'Warum sollen Handys und Spielkonsolen zu Hause bleiben?', ['da wir uns mehr Zeit füreinander nehmen möchten'],
      ['+Die Klasse soll mehr Zeit miteinander haben.|füreinander', '-Sie sind laut Hausordnung in der Jugendherberge verboten.|!verboten', '-Sie sind zu teuer zum Mitnehmen.|!teuer', '-Es gibt keinen Strom.|!strom']),
    Q('beleg', 5, 'Tippe den Satz, in dem steht, was die Kinder zu essen mitbringen sollen.', ['Bitte geben Sie Ihrem Kind einen Rucksack mit einer Brotzeit und einem Getränk mit'], 'rucksack brotzeit getränk')
  ]);

  T('brief-dank', 'brief', 6, 'Dankesbrief', [
    ['Liebe Frau Hofmann,'],
    ['im Namen der ganzen Klasse 4a möchte ich mich ganz herzlich für den spannenden Vormittag in der Feuerwehr bedanken.',
      'Besonders gut hat uns gefallen, dass wir selbst einmal den schweren Schlauch halten durften.',
      'Auch die Fahrt im Feuerwehrauto war ein Erlebnis, das wir sicher nicht vergessen werden.'],
    ['Wir haben viel darüber gelernt, wie man im Notfall richtig reagiert.',
      'Alle Kinder wissen jetzt, dass man die Nummer 112 anrufen muss, wenn es brennt.'],
    ['Als kleines Dankeschön haben wir ein Plakat gemalt, das wir diesem Brief beilegen.',
      'Vielleicht hängen Sie es in der Wache auf.'],
    ['Mit freundlichen Grüßen', 'Lena Roth, Klassensprecherin der 4a']
  ], {}, [
    Q('info', 5, 'Wofür bedankt sich die Klasse?', ['für den spannenden Vormittag in der Feuerwehr bedanken'],
      ['+Für einen Vormittag bei der Feuerwehr|feuerwehr vormittag', '-Für ein Geschenk der Feuerwehr|!geschenk', '-Für einen Ausflug in den Zoo|!zoo', '-Für eine Stunde Sport|!sport']),
    Q('info', 6, 'Was durften die Kinder selbst halten?', ['wir selbst einmal den schweren Schlauch halten durften'],
      ['+Den schweren Schlauch|schlauch', '-Eine Leiter|!leiter', '-Einen Helm|!helm', '-Ein Funkgerät|!funkgerät']),
    Q('schluss', 6, 'Was haben die Kinder der Feuerwehr geschenkt?', ['haben wir ein Plakat gemalt, das wir diesem Brief beilegen'],
      ['+Ein selbst gemaltes Plakat|plakat', '-Einen großen bunten Blumenstrauß|!blumen', '-Einen Kuchen|!kuchen', '-Ein Lied|!lied']),
    Q('titel', 7, 'Welcher Betreff passt am besten zu diesem Brief?', [],
      ['+Dank für einen Vormittag bei der Feuerwehr|feuerwehr dank notfall', '-Einladung zum Schulfest|!einladung,schulfest', '-Bitte um ein neues Feuerwehrauto für die Wache|!neues feuerwehrauto', '-Entschuldigung für einen Fehler|!entschuldigung']),
    Q('wort', 5, 'Was ist ein „Erlebnis“ im Text?', ['war ein Erlebnis, das wir sicher nicht vergessen werden'],
      ['+etwas, woran man sich lange erinnert|vergessen', '-eine kleine Prüfung in der Schule|!prüfung', '-ein Geschenk zum Mitnehmen|!geschenk zum', '-eine Eintrittskarte für Kinder|!eintritt'], { w: 'Erlebnis' })
  ]);

  T('brief-freundin', 'brief', 7, 'Brief an eine Brieffreundin', [
    ['Hallo Amelie,'],
    ['vielen Dank für deinen langen Brief und das Foto von deinem Pferd!',
      'Es sieht wirklich wunderschön aus, und ich kann gut verstehen, dass du so gern reitest.',
      'Ich habe noch nie auf einem Pferd gesessen, aber vielleicht traue ich mich irgendwann einmal.'],
    ['Bei mir ist in den letzten Wochen viel passiert.',
      'Wir sind umgezogen, und ich musste mich erst an die neue Schule gewöhnen.',
      'Anfangs kannte ich niemanden, doch inzwischen habe ich mit Noah einen netten Freund gefunden, der ebenfalls gern liest.',
      'Wir tauschen jede Woche ein Buch, und das hilft mir sehr, mich hier zu Hause zu fühlen.'],
    ['In den Sommerferien würde ich dich gern besuchen, wenn deine Eltern einverstanden sind.',
      'Schreib mir doch bald, was du davon hältst!'],
    ['Deine Hanna']
  ], {}, [
    Q('info', 5, 'Was hat Amelie ihrer Brieffreundin zusammen mit dem Brief geschickt?', ['das Foto von deinem Pferd'],
      ['+Ein Foto ihres Pferdes|foto pferd', '-Ein Buch|!buch geschickt', '-Eine Zeichnung|!zeichnung', '-Ein Geschenk|!geschenk']),
    Q('schluss', 7, 'Warum fühlt sich Hanna an der neuen Schule inzwischen besser?', ['habe ich mit Noah einen netten Freund gefunden', 'Wir tauschen jede Woche ein Buch'],
      ['+Sie hat mit Noah einen Freund gefunden.|noah freund', '-Sie ist wieder in die alte Schule gewechselt.|!wieder in die alte', '-Sie hat ein Pferd bekommen.|!ein pferd bekommen', '-Ihre Lehrerin hat ihr geholfen.|!lehrerin']),
    Q('wort', 7, 'Was bedeutet „sich gewöhnen“ im Satz über die neue Schule?', ['ich musste mich erst an die neue Schule gewöhnen', 'Anfangs kannte ich niemanden'],
      ['+mit der Zeit mit etwas vertraut werden|anfangs kannte', '-etwas schon beim ersten Mal sofort verstehen|!sofort verstehen', '-etwas ablehnen|!ablehnen', '-sich verstecken|!verstecken'], { w: 'gewöhnen' }),
    Q('folge', 6, 'Bringe diese Dinge in der Reihenfolge, in der sie im Brief stehen.',
      ['vielen Dank für deinen langen Brief', 'Wir sind umgezogen', 'Wir tauschen jede Woche ein Buch', 'In den Sommerferien würde ich dich gern besuchen'],
      ['Hanna bedankt sich für den Brief.', 'Hanna erzählt vom Umzug.', 'Hanna und Noah tauschen Bücher.', 'Hanna möchte Amelie besuchen.'], { order: true })
  ]);

  T('brief-buecherei', 'brief', 8, 'E-Mail an die Stadtbücherei', [
    ['Betreff: Anfrage zu einem Lesesommer für Kinder'],
    ['Sehr geehrte Damen und Herren,'],
    ['ich besuche die vierte Klasse der Grundschule am Park und bin seit zwei Jahren Mitglied in Ihrer Bücherei.',
      'Beim Stöbern im Kinderbereich habe ich entdeckt, dass in einem Aushang von einem „Lesesommer“ die Rede ist, doch leider fehlen dort genauere Angaben.'],
    ['Daher möchte ich Sie bitten, mir mitzuteilen, wann der Lesesommer beginnt und ob man sich dafür anmelden muss.',
      'Außerdem würde mich interessieren, ob man auch Bücher aus dem Jugendbereich ausleihen darf, weil ich schon recht flüssig lese und mir die Kinderbücher manchmal zu leicht sind.'],
    ['Falls ein Elternteil die Anmeldung unterschreiben muss, würde ich das Formular gern direkt in Ihrer Bücherei abholen.',
      'Zum Schluss noch eine Frage: Gibt es im Lesesommer auch Treffen, bei denen man mit anderen Kindern über Bücher sprechen kann?',
      'In meiner Klasse gibt es schon einige Freunde, die gern mitmachen würden.',
      'Über eine Antwort per E-Mail würde ich mich sehr freuen.'],
    ['Mit freundlichen Grüßen', 'Sophie Lehner']
  ], {}, [
    Q('info', 6, 'Seit wann ist Sophie Mitglied in der Bücherei?', ['bin seit zwei Jahren Mitglied in Ihrer Bücherei'],
      ['+Seit zwei Jahren|zwei jahren', '-Seit einem Jahr|!einem jahr', '-Seit drei Jahren|!drei jahren', '-Seit einem Monat|!monat']),
    Q('schluss', 8, 'Warum fragt Sophie nach Büchern aus dem Jugendbereich?', ['weil ich schon recht flüssig lese und mir die Kinderbücher manchmal zu leicht sind'],
      ['+Die Kinderbücher sind ihr manchmal zu leicht.|zu leicht', '-Die Kinderbücher sind alle ausgeliehen.|!ausgeliehen sind', '-Sie möchte ihrer älteren Schwester bei den Hausaufgaben helfen.|!schwester', '-Sie mag keine Bilder in Büchern.|!bilder']),
    Q('haupt', 7, 'Was ist der Hauptgrund für die E-Mail?', [],
      ['+Sophie möchte Genaueres über den Lesesommer erfahren.|lesesommer angaben', '-Sophie beschwert sich über zu laute Kinder.|!beschwert', '-Sophie möchte ein Buch zurückgeben.|!zurückgeben', '-Sophie bittet um einen neuen Mitgliedsausweis für ihre Mutter.|!mitgliedsausweis']),
    Q('wort', 7, 'Was bedeutet „Aushang“ in diesem Text?', ['in einem Aushang von einem „Lesesommer“ die Rede ist', 'doch leider fehlen dort genauere Angaben'],
      ['+ein aufgehängter Zettel mit Informationen|angaben', '-ein zweiter Ausgang aus der Bücherei zur Straße|!ausgang', '-ein Buchregal für Kinder|!buchregal', '-eine Anmeldung per Post|!per post'], { w: 'Aushang' })
  ]);

  /* Textsorten: Name, Artikel und das eine Merkmal, das der Text selbst zeigt (der Prüfer testet es am Text, nicht an der Behauptung). */
  const SORTEN = {
    erz: { name: 'Erzählung', art: 'eine Erzählung', merk: 'Der Text erzählt von Figuren, denen etwas passiert.' },
    sach: { name: 'Sachtext', art: 'ein Sachtext', merk: 'Der Text erklärt Tatsachen über ein Thema.' },
    gedicht: { name: 'Gedicht', art: 'ein Gedicht', merk: 'Der Text hat Strophen und Zeilen, die sich reimen.' },
    beschr: { name: 'Beschreibung', art: 'eine Beschreibung', merk: 'Der Text zeigt genau, wie jemand oder etwas aussieht.' },
    anleit: { name: 'Anleitung', art: 'eine Anleitung', merk: 'Der Text sagt in Schritten, was man nacheinander tun soll.' },
    brief: { name: 'Brief oder E-Mail', art: 'ein Brief oder eine E-Mail', merk: 'Der Text beginnt mit einer Anrede und endet mit einem Gruß.' }
  };

  K.ld = { TEXTS, SORTEN };
})();
