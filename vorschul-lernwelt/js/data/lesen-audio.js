/* ==========================================================================
   Lese-Treppe – Audio-Zuordnung (AP4, Teil „Daten“)
   Quelle: docs/LESEN-LERNEN-KONZEPT.md, 5.2 (Abdeckung), 5.3 bis 5.6 (Wiedergabe, Prüfmethode, Sperrliste), Abschnitt 7 (AP4).

   REINE DATEN plus wenige reine Funktionen (kein Zustand, keine Oberfläche, kein Ton). Lädt in der App und in Node
   (vm mit { window: { LT: {} } }). Abgespielt wird nur über js/core/laut.js (LT.laut), die Hörprobe ist js/core/hoerprobe.js.

   WICHTIG: Hier steht KEINE Aufnahme, nur ihr Text (der Schlüssel im Aufnahme-Verzeichnis js/voice/index.js ist ein Hash dieses
   Textes, mit Satzzeichen: „Ma“ und „Ma.“ sind zwei Aufnahmen). Alle Texte unten sind im Verzeichnis vorhanden (nur lesend geprüft,
   Test „laut-daten“). Es gibt nirgends eine Formel, die Texte bildet (5.4 Nr. 2); fehlt ein Text, fehlt der Clip.

   Felder:
     EINSTELLUNG   { ungeprueft, unsauber }  was LT.laut zusätzlich zu „geprueft“ spielt (Standard: nur „geprueft“, wie 5.5 Stufe 3)
     STATUS        { 'Text': 'geprueft' | 'unsauber' | 'falsch' }  Ergebnis der Hörprobe, von Hand aus dem Export der Eltern übernommen.
                   Ohne Eintrag gilt „ungeprueft“. „falsch“ (auch „gesperrt“) wird NIE gespielt. Die lokale Hörprobe (Eltern-Speicher des
                   Geräts) wirkt zusätzlich, die strengere Aussage gewinnt (LT.laut.status).
     PEGEL_DB      { 'Text': Verstärkung in dB }  Lautstärke-Ausgleich je Clip (Web Audio GainNode), gemessen, nicht gehört
     ZUORDNUNG     { Schlüssel des Items (g:m, s:ma, w:mond): { l|n|g|t: [Texte in Vorzugsreihenfolge] } }
                   l = einzelner gedehnter Laut, n = normal, g = gedehnt/verbunden, t = Teilverbindung (Stopp-Laut + gedehnter Selbstlaut).
                   Mehrere Texte = mehrere vorhandene Aufnahmen für dasselbe (mit/ohne Punkt): LT.laut nimmt die erste, die gespielt
                   werden darf; die Hörprobe entscheidet, welche taugt. Nur Items mit mindestens einem vorhandenen Clip stehen hier.
     BLOECKE       Reihenfolge der Hörprobe nach Wichtigkeit (zuerst Stufen 1 bis 4b)
     HOERPROBE     ALLE vorhandenen Kandidaten-Clips für Laute, Silben (auch f w r, sch), Teilverbindungen (auch mit Dauerlauten),
                   gedehnte Verbindungen (Ommm …), gedehnte Wörter (1b und Hilfe H3 ab 5a, mit und ohne Punkt) und weitere Schreibweisen:
                   { t: Text, k: Schlüssel, a: Art, b: Block, soll: Was zu hören sein soll, bsp: Beispielwort,
                     krit: 1 = besonders streng (Blindprobe nur mit nahen Verwechslungen) }. Jeder Clip braucht zwei gute Durchgänge (5.5).
                   Ein Test vergleicht die Liste mit dem Aufnahme-Verzeichnis (über tools/laut-bestand.js), nicht mit der Zuordnung.
     helfer        urteil(runden), ablenker(eintrag, runde), optionen, mischen(liste, seed, vorher), norm(status), eintragFuer(text)
   ========================================================================== */
(function () {
  'use strict';
  window.LT = window.LT || {};
  const A = (window.LT.lesenAudio = window.LT.lesenAudio || {});

  A.version = 1;
  A.stand = '2026-12';

  /** Was gespielt wird, außer „geprueft“. Nach der Hörprobe bleibt beides false (5.5 Stufe 3: die Lese-Treppe spielt nur „geprueft“). */
  A.EINSTELLUNG = { ungeprueft: false, unsauber: false };

  /** Ergebnis der Hörprobe je Text (nach dem Export der Eltern hier eintragen). Leer = nichts geprüft. */
  A.STATUS = {};

  /* Lautstärke-Ausgleich in dB (Zielpegel -19 dBFS Sprach-Effektivwert, höchstens +14 und -6 dB, Spitze nie über -1 dBFS).
     Gemessen mit tools/laut-bestand.js --pegel (ffmpeg, nur lesend), NICHT gehört: Die Hörprobe kann einen Wert bestätigen oder ändern.
     Nur Clips mit mindestens 1,5 dB Abweichung stehen hier. „Ssss.“ ist rund 13 dB leiser als der Durchschnitt. */
  A.PEGEL_DB = {
    'Baum': -2.5,
    'Baum.': -3,
    'Be': -1.5,
    'Biene': -2.5,
    'Biiiene.': -1.5,
    'Bus.': -2.5,
    'Dino': -1.5,
    'Do': -3,
    'Dose': -2,
    'Dose.': -2,
    'Du': -1.5,
    'Eee': -2.5,
    'Em': -1.5,
    'En': -3.5,
    'Eule': -2,
    'Eule.': -2,
    'Ge': -2.5,
    'Gi': -3,
    'Ha': -1.5,
    'Ho': -3.5,
    'Hooo': -1.5,
    'Hooose.': -1.5,
    'Hose': -2,
    'Hose.': -2,
    'Hu': -2,
    'Hut': -1.5,
    'Hut.': -3,
    'Im': -1.5,
    'Im.': -2,
    'In': -2,
    'In.': -1.5,
    'Kiwi': -1.5,
    'Kiwi.': -1.5,
    'Ku': -2,
    'Kuuu': -1.5,
    'Lama': -2,
    'Le': -1.5,
    'Lll': -3,
    'Lupe': -1.5,
    'Lupe.': -2,
    'Maus.': -1.5,
    'Mond': -1.5,
    'Mond.': -1.5,
    'Nase.': -1.5,
    'Ne': -2.5,
    'Ni': -3.5,
    'Ni.': -1.5,
    'Nnn': -2,
    'No': -2,
    'Nu': -3,
    'Ooo': -1.5,
    'Pe': -3.5,
    'Pi': -1.5,
    'Rose': -1.5,
    'Schaf.': 3,
    'Se': -1.5,
    'Se.': 2,
    'Seife': -1.5,
    'So': -1.5,
    'Sss': 7.5,
    'Sssaaa.': 1.5,
    'Ssss.': 13,
    'Ta': -3,
    'Te': -1.5,
    'To': -1.5,
    'Um': -2.5,
    'Uuu': -3,
  };

  A.ZUORDNUNG = {
    'g:m': { l: ['Mmm', 'Mmmm.', 'Mm'] },
    'g:a': { l: ['Aaa', 'Aaaa.'] },
    'g:l': { l: ['Lll', 'Llll.', 'Ll'] },
    'g:o': { l: ['Ooo', 'Oooo.'] },
    'g:s': { l: ['Sss', 'Ssss.', 'Ss'] },
    'g:i': { l: ['Iii', 'Iiii.'] },
    'g:e': { l: ['Eee', 'Eeee.'] },
    'g:u': { l: ['Uuu', 'Uuuu.'] },
    'g:n': { l: ['Nnn', 'Nnnn.', 'Nn'] },
    'g:r': { l: ['Rrr'] },
    'g:f': { l: ['Fff', 'Ff'] },
    'g:w': { l: ['Www'] },
    'g:ei': { l: ['Eiii', 'Eiii.'] },
    'g:au': { l: ['Auuu'] },
    'g:sch': { l: ['Schhh'] },
    'g:ie': { l: ['Iii'] },
    'g:ch': { l: ['Chhh'] },
    'g:eu': { l: ['Euuu'] },
    's:ma': { n: ['Ma.', 'Ma'], g: ['Mmmaaa.'], t: ['Maaa'] },
    's:mo': { n: ['Mo.', 'Mo'], g: ['Mmmooo.'] },
    's:la': { n: ['La.', 'La'], g: ['Lllaaa.'], t: ['Laaa'] },
    's:lo': { n: ['Lo.', 'Lo'], g: ['Lllooo.'] },
    's:sa': { n: ['Sa.', 'Sa'], g: ['Sssaaa.'], t: ['Saaa'] },
    's:so': { n: ['So.', 'So'], g: ['Sssooo.'], t: ['Sooo'] },
    's:si': { n: ['Si.'], g: ['Sssiii.'] },
    's:mi': { n: ['Mi.', 'Mi'], g: ['Mmmiii.'], t: ['Miii'] },
    's:li': { n: ['Li.', 'Li'], g: ['Llliii.'] },
    's:me': { n: ['Me.', 'Me'], g: ['Mmmeee.'], t: ['Meee'] },
    's:mu': { n: ['Mu.', 'Mu'], g: ['Mmmuuu.'], t: ['Muuu'] },
    's:le': { n: ['Le.', 'Le'], g: ['Llleee.'], t: ['Leee'] },
    's:lu': { n: ['Lu.', 'Lu'], g: ['Llluuu.'], t: ['Luuu'] },
    's:se': { n: ['Se.', 'Se'], g: ['Ssseee.'] },
    's:su': { n: ['Su.'], g: ['Sssuuu.'] },
    's:na': { n: ['Na.', 'Na'], g: ['Nnnaaa.'], t: ['Naaa'] },
    's:no': { n: ['No.', 'No'], g: ['Nnnooo.'] },
    's:ni': { n: ['Ni.', 'Ni'], g: ['Nnniii.'] },
    's:ne': { n: ['Ne.', 'Ne'], g: ['Nnneee.'] },
    's:nu': { n: ['Nu.', 'Nu'], g: ['Nnnuuu.'] },
    's:am': { n: ['Am'] },
    's:an': { n: ['An.', 'An'] },
    's:im': { n: ['Im.', 'Im'] },
    's:in': { n: ['In.', 'In'] },
    's:um': { n: ['Um'] },
    's:es': { n: ['Es.', 'Es'] },
    's:en': { n: ['En'], g: ['Ennn'] },
    's:em': { n: ['Em'] },
    's:el': { n: ['El'] },
    's:ta': { n: ['Ta'], t: ['Taaa'] },
    's:to': { n: ['To'], t: ['Tooo'] },
    's:ti': { n: ['Ti'] },
    's:tu': { n: ['Tu'], t: ['Tuuu'] },
    's:te': { n: ['Te'] },
    's:ha': { n: ['Ha'], t: ['Haaa'] },
    's:ho': { n: ['Ho'], t: ['Hooo'] },
    's:hu': { n: ['Hu'], t: ['Huuu'] },
    's:pa': { n: ['Pa'], t: ['Paaa'] },
    's:po': { n: ['Po'] },
    's:pi': { n: ['Pi'], t: ['Piii'] },
    's:pe': { n: ['Pe'] },
    's:ka': { n: ['Ka'], t: ['Kaaa'] },
    's:ko': { n: ['Ko'] },
    's:ki': { n: ['Ki'] },
    's:ku': { n: ['Ku'], t: ['Kuuu'] },
    's:ke': { n: ['Ke'] },
    's:da': { n: ['Da'] },
    's:do': { n: ['Do'], t: ['Dooo'] },
    's:di': { n: ['Di'], t: ['Diii'] },
    's:du': { n: ['Du.', 'Du'] },
    's:de': { n: ['De'] },
    's:ga': { n: ['Ga'] },
    's:go': { n: ['Go'] },
    's:gi': { n: ['Gi'] },
    's:gu': { n: ['Gu'], t: ['Guuu'] },
    's:ge': { n: ['Ge'] },
    's:ba': { n: ['Ba'], t: ['Baaa'] },
    's:bo': { n: ['Bo'] },
    's:bu': { t: ['Buuu'] },
    's:be': { n: ['Be'] },
    'w:wal': { n: ['Wal', 'Wal.'], g: ['Waaal', 'Waaal.'] },
    'w:mais': { n: ['Mais', 'Mais.'], g: ['Maiiis', 'Maiiis.'] },
    'w:ananas': { n: ['Ananas', 'Ananas.'] },
    'w:omas': { n: ['Omas'] },
    'w:emil': { n: ['Emil'] },
    'w:wo': { n: ['Wo', 'Wo.'], g: ['wooo'] },
    'w:im': { n: ['Im', 'Im.'] },
    'w:am': { n: ['Am'] },
    'w:um': { n: ['um'] },
    'w:an': { n: ['An', 'An.'] },
    'w:in': { n: ['In', 'In.'] },
    'w:es': { n: ['Es', 'Es.'] },
    'w:nun': { n: ['nun'] },
    'w:mal': { n: ['mal'] },
    'w:was': { n: ['Was', 'Was.'] },
    'w:man': { n: ['man'] },
    'w:so': { n: ['So', 'So.'], g: ['sooo'] },
    'w:mama': { n: ['Mama', 'Mama.'] },
    'w:lama': { n: ['Lama', 'Lama.'], g: ['Laaama', 'Laaama.'] },
    'w:oma': { n: ['Oma', 'Oma.'] },
    'w:sofa': { n: ['Sofa', 'Sofa.'], g: ['Sooofa', 'Sooofa.'] },
    'w:ufo': { n: ['Ufo', 'Ufo.'] },
    'w:limo': { n: ['Limo'] },
    'w:mofa': { n: ['Mofa'] },
    'w:lena': { n: ['Lena'] },
    'w:nora': { n: ['Nora'] },
    'w:rosa': { n: ['Rosa'] },
    'w:mila': { n: ['Mila'] },
    'w:nina': { n: ['Nina'] },
    'w:ali': { n: ['Ali'] },
    'w:leni': { n: ['Leni'] },
    'w:nase': { n: ['Nase', 'Nase.'], g: ['Naaase', 'Naaase.'] },
    'w:rose': { n: ['Rose', 'Rose.'], g: ['Rooose', 'Rooose.'] },
    'w:wale': { n: ['Wale'] },
    'w:papa': { n: ['Papa', 'Papa.'] },
    'w:opa': { n: ['Opa', 'Opa.'] },
    'w:tomate': { n: ['Tomate', 'Tomate.'], g: ['Tooomate'] },
    'w:hase': { n: ['Hase', 'Hase.'], g: ['Haaase', 'Haaase.'] },
    'w:hose': { n: ['Hose', 'Hose.'], g: ['Hooose', 'Hooose.'] },
    'w:hut': { n: ['Hut', 'Hut.'], g: ['Huuut', 'Huuut.'] },
    'w:kamel': { n: ['Kamel', 'Kamel.'], g: ['Kaaamel'] },
    'w:lupe': { n: ['Lupe', 'Lupe.'], g: ['Luuupe', 'Luuupe.'] },
    'w:kanu': { n: ['Kanu', 'Kanu.'] },
    'w:kiwi': { n: ['Kiwi', 'Kiwi.'], g: ['Kiiiwi', 'Kiiiwi.'] },
    'w:rakete': { n: ['Rakete', 'Rakete.'], g: ['Raaakete'] },
    'w:salat': { n: ['Salat', 'Salat.'], g: ['Saaalat'] },
    'w:pirat': { n: ['Pirat', 'Pirat.'], g: ['Piiirat'] },
    'w:kuli': { n: ['Kuli'] },
    'w:ente': { n: ['Ente', 'Ente.'], g: ['Eeente'] },
    'w:wolke': { n: ['Wolke', 'Wolke.'], g: ['Wooolke'] },
    'w:palme': { n: ['Palme', 'Palme.'] },
    'w:tulpe': { n: ['Tulpe', 'Tulpe.'], g: ['Tuuulpe'] },
    'w:maske': { n: ['Maske'] },
    'w:kaktus': { n: ['Kaktus', 'Kaktus.'], g: ['Kaaaktus'] },
    'w:tom': { n: ['Tom'] },
    'w:tim': { n: ['Tim', 'Tim.'] },
    'w:dose': { n: ['Dose', 'Dose.'], g: ['Dooose', 'Dooose.'] },
    'w:dino': { n: ['Dino', 'Dino.'], g: ['Diiino', 'Diiino.'] },
    'w:banane': { n: ['Banane', 'Banane.'], g: ['Baaanane'] },
    'w:bus': { n: ['Bus', 'Bus.'], g: ['Buuus'] },
    'w:panda': { n: ['Panda', 'Panda.'], g: ['Paaanda'] },
    'w:ida': { n: ['Ida'] },
    'w:ben': { n: ['Ben', 'Ben.'] },
    'w:eis': { n: ['Eis', 'Eis.'], g: ['Eiiis', 'Eiiis.'] },
    'w:reis': { n: ['Reis', 'Reis.'], g: ['Reiiis', 'Reiiis.'] },
    'w:bein': { n: ['Bein', 'Bein.'], g: ['Beiiin', 'Beiiin.'] },
    'w:seife': { n: ['Seife', 'Seife.'], g: ['Seiiife', 'Seiiife.'] },
    'w:maus': { n: ['Maus', 'Maus.'], g: ['Mauuus', 'Mauuus.'] },
    'w:haus': { n: ['Haus', 'Haus.'], g: ['Hauuus', 'Hauuus.'] },
    'w:auto': { n: ['Auto', 'Auto.'] },
    'w:auge': { n: ['Auge'] },
    'w:raupe': { n: ['Raupe', 'Raupe.'] },
    'w:taube': { n: ['Taube', 'Taube.'] },
    'w:baum': { n: ['Baum', 'Baum.'], g: ['Bauuum', 'Bauuum.'] },
    'w:schaf': { n: ['Schaf', 'Schaf.'], g: ['Schaaaf', 'Schaaaf.'] },
    'w:schal': { n: ['Schal', 'Schal.'], g: ['Schaaal', 'Schaaal.'] },
    'w:schule': { n: ['Schule', 'Schule.'] },
    'w:fisch': { n: ['Fisch', 'Fisch.'], g: ['Fiiisch'] },
    'w:tasche': { n: ['Tasche', 'Tasche.'], g: ['Taaasche'] },
    'w:schere': { n: ['Schere', 'Schere.'] },
    'w:biene': { n: ['Biene', 'Biene.'], g: ['Biiiene', 'Biiiene.'] },
    'w:die': { n: ['Die', 'Die.'] },
    'w:sie': { n: ['Sie', 'Sie.'] },
    'w:wie': { n: ['Wie', 'Wie.'] },
    'w:nie': { n: ['nie'] },
    'w:buch': { n: ['Buch', 'Buch.'] },
    'w:ich': { n: ['Ich', 'Ich.'] },
    'w:auch': { n: ['auch', 'auch.'] },
    'w:nach': { n: ['nach'] },
    'w:mich': { n: ['mich'] },
    'w:dich': { n: ['dich'] },
    'w:sich': { n: ['sich'] },
    'w:eule': { n: ['Eule', 'Eule.'], g: ['Euuule', 'Euuule.'] },
    'w:euro': { n: ['Euro'] },
    'w:neu': { n: ['neu'] },
    'w:neun': { n: ['neun', 'neun.'] },
    'w:heute': { n: ['heute', 'heute.'] },
    'w:blume': { n: ['Blume', 'Blume.'], g: ['Bluuume', 'Bluuume.'] },
    'w:brot': { n: ['Brot', 'Brot.'], g: ['Brooot', 'Brooot.'] },
    'w:brief': { n: ['Brief', 'Brief.'], g: ['Briiief', 'Briiief.'] },
    'w:krake': { n: ['Krake', 'Krake.'] },
    'w:kran': { n: ['Kran', 'Kran.'], g: ['Kraaan', 'Kraaan.'] },
    'w:krone': { n: ['Krone', 'Krone.'], g: ['Krooone', 'Krooone.'] },
    'w:traube': { n: ['Traube', 'Traube.'] },
    'w:drache': { n: ['Drache'] },
    'w:flasche': { n: ['Flasche', 'Flasche.'] },
    'w:frosch': { n: ['Frosch', 'Frosch.'], g: ['Frooosch'] },
    'w:wolf': { n: ['Wolf', 'Wolf.'] },
    'w:fleisch': { n: ['Fleisch'] },
    'w:milch': { n: ['Milch', 'Milch.'], g: ['Miiilch'] },
    'w:saft': { n: ['Saft', 'Saft.'] },
    'w:keks': { n: ['Keks', 'Keks.'], g: ['Keeeks', 'Keeeks.'] },
    'w:frau': { n: ['Frau', 'Frau.'] },
    'w:krokodil': { n: ['Krokodil', 'Krokodil.'] },
    'w:mikrofon': { n: ['Mikrofon', 'Mikrofon.'] },
    'w:zebra': { n: ['Zebra', 'Zebra.'], g: ['Zeeebra'] },
    'w:zelt': { n: ['Zelt', 'Zelt.'], g: ['Zeeelt'] },
    'w:ziege': { n: ['Ziege', 'Ziege.'], g: ['Ziiiege', 'Ziiiege.'] },
    'w:zitrone': { n: ['Zitrone', 'Zitrone.'] },
    'w:zwiebel': { n: ['Zwiebel', 'Zwiebel.'] },
    'w:jacke': { n: ['Jacke', 'Jacke.'] },
    'w:käse': { n: ['Käse', 'Käse.'] },
    'w:löwe': { n: ['Löwe', 'Löwe.'] },
    'w:küken': { n: ['Küken', 'Küken.'] },
    'w:fuß': { n: ['Fuß', 'Fuß.'] },
    'w:vogel': { n: ['Vogel', 'Vogel.'] },
    'w:pfau': { n: ['Pfau', 'Pfau.'] },
    'w:stift': { n: ['Stift', 'Stift.'] },
    'w:spinne': { n: ['Spinne', 'Spinne.'] },
    'w:sonne': { n: ['Sonne', 'Sonne.'], g: ['Sooonne'] },
    'w:ball': { n: ['Ball', 'Ball.'], g: ['Baaall'] },
    'w:affe': { n: ['Affe', 'Affe.'], g: ['Aaaffe'] },
    'w:tasse': { n: ['Tasse', 'Tasse.'], g: ['Taaasse'] },
    'w:brille': { n: ['Brille', 'Brille.'] },
    'w:hammer': { n: ['Hammer', 'Hammer.'], g: ['Haaammer'] },
    'w:katze': { n: ['Katze', 'Katze.'], g: ['Kaaatze'] },
    'w:schnecke': { n: ['Schnecke', 'Schnecke.'] },
    'w:wecker': { n: ['Wecker'] },
    'w:roboter': { n: ['Roboter', 'Roboter.'] },
    'w:tiger': { n: ['Tiger', 'Tiger.'], g: ['Tiiiger', 'Tiiiger.'] },
    'w:esel': { n: ['Esel'] },
    'w:igel': { n: ['Igel', 'Igel.'], g: ['Iiigel', 'Iiigel.'] },
    'w:löffel': { n: ['Löffel', 'Löffel.'] },
    'w:regen': { n: ['Regen', 'Regen.'] },
    'w:besen': { n: ['Besen', 'Besen.'], g: ['Beeesen', 'Beeesen.'] },
    'w:du': { n: ['Du', 'Du.'] },
    'w:er': { n: ['Er', 'Er.'] },
    'w:wir': { n: ['Wir', 'Wir.'] },
    'w:ist': { n: ['Ist', 'Ist.'] },
    'w:und': { n: ['Und', 'Und.'] },
    'w:der': { n: ['Der', 'Der.'] },
    'w:das': { n: ['Das', 'Das.'] },
    'w:ein': { n: ['Ein', 'Ein.'] },
    'w:eine': { n: ['Eine', 'Eine.'] },
    'w:auf': { n: ['Auf', 'Auf.'] },
    'w:mit': { n: ['Mit', 'Mit.'] },
    'w:nicht': { n: ['Nicht', 'Nicht.'] },
    'w:ja': { n: ['Ja', 'Ja.'] },
    'w:nein': { n: ['Nein', 'Nein.'] },
    'w:da': { n: ['Da'] },
    'w:bin': { n: ['Bin'] },
    'w:hat': { n: ['Hat', 'Hat.'] },
    'q:sen': { n: ['Sen'] },
    'w:mond': { n: ['Mond', 'Mond.'], g: ['Mooond', 'Mooond.'] },
    'w:elif': { n: ['Elif'] },
    'z:9': { n: ['Das Auto ist rot.'] },
    'z:45': { n: ['Der Wal ist blau.'] },
    's:fa': { n: ['Fa'] },
    's:fo': { n: ['Fo'] },
    's:fi': { n: ['Fi'], t: ['Fiii'] },
    's:fe': { n: ['Fe'] },
    's:wa': { n: ['Wa'] },
    's:wo': { n: ['Wo', 'Wo.'], t: ['Wooo'] },
    's:wi': { n: ['Wi'] },
    's:we': { n: ['We'] },
    's:ra': { n: ['Ra'], t: ['Raaa'] },
    's:ro': { n: ['Ro'], t: ['Rooo'] },
    's:ri': { n: ['Ri'] },
    's:re': { n: ['Re'] },
    's:ru': { n: ['Ru'] },
    's:scha': { n: ['Scha'], t: ['Schaaa'] },
    's:scho': { n: ['Scho'] },
    's:schi': { n: ['Schi'] },
    's:sche': { n: ['Sche'] },
    's:schu': { n: ['Schu'], t: ['Schuuu'] },
    's:om': { g: ['Ommm'] },
    's:is': { g: ['Isss'] },
    's:uf': { g: ['Ufff'] },
  };

  A.BLOECKE = [
    { id: 'B1', name: 'Stufe 1: Laute m a l o' },
    { id: 'B2', name: 'Stufe 2: Silben ma mo la lo' },
    { id: 'B3', name: 'Stufe 3: Laute s i e u, Silben mit s, i, e, u' },
    { id: 'B4', name: 'Stufe 4, erster Teil: Laut n, Silben mit n' },
    { id: 'B5', name: 'Stufe 4, zweiter Teil: Silben rückwärts (am, an, im …)' },
    { id: 'B6', name: 'Laut-Roboter (1b): gedehnte Wörter' },
    { id: 'B7', name: 'Ab Stufe 5a: Laute und Silben mit r f w sch ch, ei au eu ie' },
    { id: 'B8', name: 'Stufe 7a: Silben mit t h p k, Teilverbindungen' },
    { id: 'B9', name: 'Stufe 7b: Silben mit d g b, Teilverbindungen' },
    { id: 'B10', name: 'Hilfe H3 ab 5a: gedehnte Wörter' },
    { id: 'B11', name: 'Weitere vorhandene Schreibweisen (nicht eingeplant)' },
  ];

  A.HOERPROBE = [
    { t: 'Mmm', k: 'g:m', a: 'l', b: 'B1', soll: 'm', bsp: 'Mama', krit: 1 },
    { t: 'Mmmm.', k: 'g:m', a: 'l', b: 'B1', soll: 'm', bsp: 'Mama', krit: 1 },
    { t: 'Aaa', k: 'g:a', a: 'l', b: 'B1', soll: 'a', bsp: 'Ananas', krit: 1 },
    { t: 'Aaaa.', k: 'g:a', a: 'l', b: 'B1', soll: 'a', bsp: 'Ananas', krit: 1 },
    { t: 'Lll', k: 'g:l', a: 'l', b: 'B1', soll: 'l', bsp: 'Lama', krit: 1 },
    { t: 'Llll.', k: 'g:l', a: 'l', b: 'B1', soll: 'l', bsp: 'Lama', krit: 1 },
    { t: 'Ooo', k: 'g:o', a: 'l', b: 'B1', soll: 'o', bsp: 'Oma', krit: 1 },
    { t: 'Oooo.', k: 'g:o', a: 'l', b: 'B1', soll: 'o', bsp: 'Oma', krit: 1 },
    { t: 'Ma.', k: 's:ma', a: 'n', b: 'B2', soll: 'ma', bsp: 'Mama', krit: 1 },
    { t: 'Ma', k: 's:ma', a: 'n', b: 'B2', soll: 'ma', bsp: 'Mama', krit: 1 },
    { t: 'Mmmaaa.', k: 's:ma', a: 'g', b: 'B2', soll: 'ma', bsp: 'Mama', krit: 1 },
    { t: 'Maaa', k: 's:ma', a: 't', b: 'B2', soll: 'ma', bsp: 'Mama', krit: 1 },
    { t: 'Mo.', k: 's:mo', a: 'n', b: 'B2', soll: 'mo', bsp: 'Mofa', krit: 1 },
    { t: 'Mo', k: 's:mo', a: 'n', b: 'B2', soll: 'mo', bsp: 'Mofa', krit: 1 },
    { t: 'Mmmooo.', k: 's:mo', a: 'g', b: 'B2', soll: 'mo', bsp: 'Mofa', krit: 1 },
    { t: 'La.', k: 's:la', a: 'n', b: 'B2', soll: 'la', bsp: 'Lama', krit: 0 },
    { t: 'La', k: 's:la', a: 'n', b: 'B2', soll: 'la', bsp: 'Lama', krit: 0 },
    { t: 'Lllaaa.', k: 's:la', a: 'g', b: 'B2', soll: 'la', bsp: 'Lama', krit: 0 },
    { t: 'Laaa', k: 's:la', a: 't', b: 'B2', soll: 'la', bsp: 'Lama', krit: 0 },
    { t: 'Lo.', k: 's:lo', a: 'n', b: 'B2', soll: 'lo', bsp: '', krit: 1 },
    { t: 'Lo', k: 's:lo', a: 'n', b: 'B2', soll: 'lo', bsp: '', krit: 1 },
    { t: 'Lllooo.', k: 's:lo', a: 'g', b: 'B2', soll: 'lo', bsp: '', krit: 1 },
    { t: 'Sss', k: 'g:s', a: 'l', b: 'B3', soll: 's', bsp: 'Sofa', krit: 1 },
    { t: 'Ssss.', k: 'g:s', a: 'l', b: 'B3', soll: 's', bsp: 'Sofa', krit: 1 },
    { t: 'Iii', k: 'g:i', a: 'l', b: 'B3', soll: 'i', bsp: 'Igel', krit: 1 },
    { t: 'Iiii.', k: 'g:i', a: 'l', b: 'B3', soll: 'i', bsp: 'Igel', krit: 1 },
    { t: 'Eee', k: 'g:e', a: 'l', b: 'B3', soll: 'e', bsp: 'Ente', krit: 1 },
    { t: 'Eeee.', k: 'g:e', a: 'l', b: 'B3', soll: 'e', bsp: 'Ente', krit: 1 },
    { t: 'Uuu', k: 'g:u', a: 'l', b: 'B3', soll: 'u', bsp: 'Ufo', krit: 1 },
    { t: 'Uuuu.', k: 'g:u', a: 'l', b: 'B3', soll: 'u', bsp: 'Ufo', krit: 1 },
    { t: 'Sa.', k: 's:sa', a: 'n', b: 'B3', soll: 'sa', bsp: 'Salat', krit: 1 },
    { t: 'Sa', k: 's:sa', a: 'n', b: 'B3', soll: 'sa', bsp: 'Salat', krit: 1 },
    { t: 'Sssaaa.', k: 's:sa', a: 'g', b: 'B3', soll: 'sa', bsp: 'Salat', krit: 1 },
    { t: 'Saaa', k: 's:sa', a: 't', b: 'B3', soll: 'sa', bsp: 'Salat', krit: 1 },
    { t: 'So.', k: 's:so', a: 'n', b: 'B3', soll: 'so', bsp: 'Sofa', krit: 1 },
    { t: 'So', k: 's:so', a: 'n', b: 'B3', soll: 'so', bsp: 'Sofa', krit: 1 },
    { t: 'Sssooo.', k: 's:so', a: 'g', b: 'B3', soll: 'so', bsp: 'Sofa', krit: 1 },
    { t: 'Sooo', k: 's:so', a: 't', b: 'B3', soll: 'so', bsp: 'Sofa', krit: 1 },
    { t: 'Si.', k: 's:si', a: 'n', b: 'B3', soll: 'si', bsp: '', krit: 1 },
    { t: 'Sssiii.', k: 's:si', a: 'g', b: 'B3', soll: 'si', bsp: '', krit: 1 },
    { t: 'Mi.', k: 's:mi', a: 'n', b: 'B3', soll: 'mi', bsp: 'Milch', krit: 1 },
    { t: 'Mi', k: 's:mi', a: 'n', b: 'B3', soll: 'mi', bsp: 'Milch', krit: 1 },
    { t: 'Mmmiii.', k: 's:mi', a: 'g', b: 'B3', soll: 'mi', bsp: 'Milch', krit: 1 },
    { t: 'Miii', k: 's:mi', a: 't', b: 'B3', soll: 'mi', bsp: 'Milch', krit: 1 },
    { t: 'Li.', k: 's:li', a: 'n', b: 'B3', soll: 'li', bsp: 'Limo', krit: 1 },
    { t: 'Li', k: 's:li', a: 'n', b: 'B3', soll: 'li', bsp: 'Limo', krit: 1 },
    { t: 'Llliii.', k: 's:li', a: 'g', b: 'B3', soll: 'li', bsp: 'Limo', krit: 1 },
    { t: 'Me.', k: 's:me', a: 'n', b: 'B3', soll: 'me', bsp: '', krit: 1 },
    { t: 'Me', k: 's:me', a: 'n', b: 'B3', soll: 'me', bsp: '', krit: 1 },
    { t: 'Mmmeee.', k: 's:me', a: 'g', b: 'B3', soll: 'me', bsp: '', krit: 1 },
    { t: 'Meee', k: 's:me', a: 't', b: 'B3', soll: 'me', bsp: '', krit: 1 },
    { t: 'Mu.', k: 's:mu', a: 'n', b: 'B3', soll: 'mu', bsp: '', krit: 1 },
    { t: 'Mu', k: 's:mu', a: 'n', b: 'B3', soll: 'mu', bsp: '', krit: 1 },
    { t: 'Mmmuuu.', k: 's:mu', a: 'g', b: 'B3', soll: 'mu', bsp: '', krit: 1 },
    { t: 'Muuu', k: 's:mu', a: 't', b: 'B3', soll: 'mu', bsp: '', krit: 1 },
    { t: 'Le.', k: 's:le', a: 'n', b: 'B3', soll: 'le', bsp: '', krit: 1 },
    { t: 'Le', k: 's:le', a: 'n', b: 'B3', soll: 'le', bsp: '', krit: 1 },
    { t: 'Llleee.', k: 's:le', a: 'g', b: 'B3', soll: 'le', bsp: '', krit: 1 },
    { t: 'Leee', k: 's:le', a: 't', b: 'B3', soll: 'le', bsp: '', krit: 1 },
    { t: 'Lu.', k: 's:lu', a: 'n', b: 'B3', soll: 'lu', bsp: 'Lupe', krit: 1 },
    { t: 'Lu', k: 's:lu', a: 'n', b: 'B3', soll: 'lu', bsp: 'Lupe', krit: 1 },
    { t: 'Llluuu.', k: 's:lu', a: 'g', b: 'B3', soll: 'lu', bsp: 'Lupe', krit: 1 },
    { t: 'Luuu', k: 's:lu', a: 't', b: 'B3', soll: 'lu', bsp: 'Lupe', krit: 1 },
    { t: 'Se.', k: 's:se', a: 'n', b: 'B3', soll: 'se', bsp: 'Seife', krit: 1 },
    { t: 'Se', k: 's:se', a: 'n', b: 'B3', soll: 'se', bsp: 'Seife', krit: 1 },
    { t: 'Ssseee.', k: 's:se', a: 'g', b: 'B3', soll: 'se', bsp: 'Seife', krit: 1 },
    { t: 'Su.', k: 's:su', a: 'n', b: 'B3', soll: 'su', bsp: '', krit: 1 },
    { t: 'Sssuuu.', k: 's:su', a: 'g', b: 'B3', soll: 'su', bsp: '', krit: 1 },
    { t: 'Nnn', k: 'g:n', a: 'l', b: 'B4', soll: 'n', bsp: 'Nase', krit: 1 },
    { t: 'Nnnn.', k: 'g:n', a: 'l', b: 'B4', soll: 'n', bsp: 'Nase', krit: 1 },
    { t: 'Na.', k: 's:na', a: 'n', b: 'B4', soll: 'na', bsp: 'Nase', krit: 1 },
    { t: 'Na', k: 's:na', a: 'n', b: 'B4', soll: 'na', bsp: 'Nase', krit: 1 },
    { t: 'Nnnaaa.', k: 's:na', a: 'g', b: 'B4', soll: 'na', bsp: 'Nase', krit: 1 },
    { t: 'Naaa', k: 's:na', a: 't', b: 'B4', soll: 'na', bsp: 'Nase', krit: 1 },
    { t: 'No.', k: 's:no', a: 'n', b: 'B4', soll: 'no', bsp: '', krit: 1 },
    { t: 'No', k: 's:no', a: 'n', b: 'B4', soll: 'no', bsp: '', krit: 1 },
    { t: 'Nnnooo.', k: 's:no', a: 'g', b: 'B4', soll: 'no', bsp: '', krit: 1 },
    { t: 'Ni.', k: 's:ni', a: 'n', b: 'B4', soll: 'ni', bsp: '', krit: 1 },
    { t: 'Ni', k: 's:ni', a: 'n', b: 'B4', soll: 'ni', bsp: '', krit: 1 },
    { t: 'Nnniii.', k: 's:ni', a: 'g', b: 'B4', soll: 'ni', bsp: '', krit: 1 },
    { t: 'Ne.', k: 's:ne', a: 'n', b: 'B4', soll: 'ne', bsp: '', krit: 1 },
    { t: 'Ne', k: 's:ne', a: 'n', b: 'B4', soll: 'ne', bsp: '', krit: 1 },
    { t: 'Nnneee.', k: 's:ne', a: 'g', b: 'B4', soll: 'ne', bsp: '', krit: 1 },
    { t: 'Nu.', k: 's:nu', a: 'n', b: 'B4', soll: 'nu', bsp: '', krit: 1 },
    { t: 'Nu', k: 's:nu', a: 'n', b: 'B4', soll: 'nu', bsp: '', krit: 1 },
    { t: 'Nnnuuu.', k: 's:nu', a: 'g', b: 'B4', soll: 'nu', bsp: '', krit: 1 },
    { t: 'Am', k: 's:am', a: 'n', b: 'B5', soll: 'am', bsp: '', krit: 1 },
    { t: 'An.', k: 's:an', a: 'n', b: 'B5', soll: 'an', bsp: '', krit: 1 },
    { t: 'An', k: 's:an', a: 'n', b: 'B5', soll: 'an', bsp: '', krit: 1 },
    { t: 'Im.', k: 's:im', a: 'n', b: 'B5', soll: 'im', bsp: '', krit: 1 },
    { t: 'Im', k: 's:im', a: 'n', b: 'B5', soll: 'im', bsp: '', krit: 1 },
    { t: 'In.', k: 's:in', a: 'n', b: 'B5', soll: 'in', bsp: '', krit: 1 },
    { t: 'In', k: 's:in', a: 'n', b: 'B5', soll: 'in', bsp: '', krit: 1 },
    { t: 'Um', k: 's:um', a: 'n', b: 'B5', soll: 'um', bsp: '', krit: 1 },
    { t: 'Es.', k: 's:es', a: 'n', b: 'B5', soll: 'es', bsp: '', krit: 1 },
    { t: 'Es', k: 's:es', a: 'n', b: 'B5', soll: 'es', bsp: '', krit: 1 },
    { t: 'En', k: 's:en', a: 'n', b: 'B5', soll: 'en', bsp: '', krit: 1 },
    { t: 'Ennn', k: 's:en', a: 'g', b: 'B5', soll: 'en', bsp: 'Ente', krit: 1 },
    { t: 'Em', k: 's:em', a: 'n', b: 'B5', soll: 'em', bsp: '', krit: 1 },
    { t: 'El', k: 's:el', a: 'n', b: 'B5', soll: 'el', bsp: '', krit: 1 },
    { t: 'Ommm', k: 's:om', a: 'g', b: 'B5', soll: 'om', bsp: 'Omas', krit: 1 },
    { t: 'Isss', k: 's:is', a: 'g', b: 'B5', soll: 'is', bsp: '', krit: 1 },
    { t: 'Mooond', k: 'w:mond', a: 'g', b: 'B6', soll: 'Mond', bsp: '', krit: 0 },
    { t: 'Mooond.', k: 'w:mond', a: 'g', b: 'B6', soll: 'Mond', bsp: '', krit: 0 },
    { t: 'Naaase', k: 'w:nase', a: 'g', b: 'B6', soll: 'Nase', bsp: '', krit: 0 },
    { t: 'Naaase.', k: 'w:nase', a: 'g', b: 'B6', soll: 'Nase', bsp: '', krit: 0 },
    { t: 'Sooofa', k: 'w:sofa', a: 'g', b: 'B6', soll: 'Sofa', bsp: '', krit: 0 },
    { t: 'Sooofa.', k: 'w:sofa', a: 'g', b: 'B6', soll: 'Sofa', bsp: '', krit: 0 },
    { t: 'Laaama', k: 'w:lama', a: 'g', b: 'B6', soll: 'Lama', bsp: '', krit: 0 },
    { t: 'Laaama.', k: 'w:lama', a: 'g', b: 'B6', soll: 'Lama', bsp: '', krit: 0 },
    { t: 'Rooose', k: 'w:rose', a: 'g', b: 'B6', soll: 'Rose', bsp: '', krit: 0 },
    { t: 'Rooose.', k: 'w:rose', a: 'g', b: 'B6', soll: 'Rose', bsp: '', krit: 0 },
    { t: 'Waaal', k: 'w:wal', a: 'g', b: 'B6', soll: 'Wal', bsp: '', krit: 0 },
    { t: 'Waaal.', k: 'w:wal', a: 'g', b: 'B6', soll: 'Wal', bsp: '', krit: 0 },
    { t: 'Mauuus', k: 'w:maus', a: 'g', b: 'B6', soll: 'Maus', bsp: '', krit: 0 },
    { t: 'Mauuus.', k: 'w:maus', a: 'g', b: 'B6', soll: 'Maus', bsp: '', krit: 0 },
    { t: 'Hauuus', k: 'w:haus', a: 'g', b: 'B6', soll: 'Haus', bsp: '', krit: 0 },
    { t: 'Hauuus.', k: 'w:haus', a: 'g', b: 'B6', soll: 'Haus', bsp: '', krit: 0 },
    { t: 'Haaase', k: 'w:hase', a: 'g', b: 'B6', soll: 'Hase', bsp: '', krit: 0 },
    { t: 'Haaase.', k: 'w:hase', a: 'g', b: 'B6', soll: 'Hase', bsp: '', krit: 0 },
    { t: 'Hooose', k: 'w:hose', a: 'g', b: 'B6', soll: 'Hose', bsp: '', krit: 0 },
    { t: 'Hooose.', k: 'w:hose', a: 'g', b: 'B6', soll: 'Hose', bsp: '', krit: 0 },
    { t: 'Huuut', k: 'w:hut', a: 'g', b: 'B6', soll: 'Hut', bsp: '', krit: 0 },
    { t: 'Huuut.', k: 'w:hut', a: 'g', b: 'B6', soll: 'Hut', bsp: '', krit: 0 },
    { t: 'Eiiis', k: 'w:eis', a: 'g', b: 'B6', soll: 'Eis', bsp: '', krit: 0 },
    { t: 'Eiiis.', k: 'w:eis', a: 'g', b: 'B6', soll: 'Eis', bsp: '', krit: 0 },
    { t: 'Reiiis', k: 'w:reis', a: 'g', b: 'B6', soll: 'Reis', bsp: '', krit: 0 },
    { t: 'Reiiis.', k: 'w:reis', a: 'g', b: 'B6', soll: 'Reis', bsp: '', krit: 0 },
    { t: 'Seiiife', k: 'w:seife', a: 'g', b: 'B6', soll: 'Seife', bsp: '', krit: 0 },
    { t: 'Seiiife.', k: 'w:seife', a: 'g', b: 'B6', soll: 'Seife', bsp: '', krit: 0 },
    { t: 'Luuupe', k: 'w:lupe', a: 'g', b: 'B6', soll: 'Lupe', bsp: '', krit: 0 },
    { t: 'Luuupe.', k: 'w:lupe', a: 'g', b: 'B6', soll: 'Lupe', bsp: '', krit: 0 },
    { t: 'Kiiiwi', k: 'w:kiwi', a: 'g', b: 'B6', soll: 'Kiwi', bsp: '', krit: 0 },
    { t: 'Kiiiwi.', k: 'w:kiwi', a: 'g', b: 'B6', soll: 'Kiwi', bsp: '', krit: 0 },
    { t: 'Dooose', k: 'w:dose', a: 'g', b: 'B6', soll: 'Dose', bsp: '', krit: 0 },
    { t: 'Dooose.', k: 'w:dose', a: 'g', b: 'B6', soll: 'Dose', bsp: '', krit: 0 },
    { t: 'Diiino', k: 'w:dino', a: 'g', b: 'B6', soll: 'Dino', bsp: '', krit: 0 },
    { t: 'Diiino.', k: 'w:dino', a: 'g', b: 'B6', soll: 'Dino', bsp: '', krit: 0 },
    { t: 'Buuus', k: 'w:bus', a: 'g', b: 'B6', soll: 'Bus', bsp: '', krit: 0 },
    { t: 'Schaaal', k: 'w:schal', a: 'g', b: 'B6', soll: 'Schal', bsp: '', krit: 0 },
    { t: 'Schaaal.', k: 'w:schal', a: 'g', b: 'B6', soll: 'Schal', bsp: '', krit: 0 },
    { t: 'Schaaaf', k: 'w:schaf', a: 'g', b: 'B6', soll: 'Schaf', bsp: '', krit: 0 },
    { t: 'Schaaaf.', k: 'w:schaf', a: 'g', b: 'B6', soll: 'Schaf', bsp: '', krit: 0 },
    { t: 'Biiiene', k: 'w:biene', a: 'g', b: 'B6', soll: 'Biene', bsp: '', krit: 0 },
    { t: 'Biiiene.', k: 'w:biene', a: 'g', b: 'B6', soll: 'Biene', bsp: '', krit: 0 },
    { t: 'Euuule', k: 'w:eule', a: 'g', b: 'B6', soll: 'Eule', bsp: '', krit: 0 },
    { t: 'Euuule.', k: 'w:eule', a: 'g', b: 'B6', soll: 'Eule', bsp: '', krit: 0 },
    { t: 'Bauuum', k: 'w:baum', a: 'g', b: 'B6', soll: 'Baum', bsp: '', krit: 0 },
    { t: 'Bauuum.', k: 'w:baum', a: 'g', b: 'B6', soll: 'Baum', bsp: '', krit: 0 },
    { t: 'Beiiin', k: 'w:bein', a: 'g', b: 'B6', soll: 'Bein', bsp: '', krit: 0 },
    { t: 'Beiiin.', k: 'w:bein', a: 'g', b: 'B6', soll: 'Bein', bsp: '', krit: 0 },
    { t: 'Fiiisch', k: 'w:fisch', a: 'g', b: 'B6', soll: 'Fisch', bsp: '', krit: 0 },
    { t: 'Saaalat', k: 'w:salat', a: 'g', b: 'B6', soll: 'Salat', bsp: '', krit: 0 },
    { t: 'Maiiis', k: 'w:mais', a: 'g', b: 'B6', soll: 'Mais', bsp: '', krit: 0 },
    { t: 'Maiiis.', k: 'w:mais', a: 'g', b: 'B6', soll: 'Mais', bsp: '', krit: 0 },
    { t: 'Rrr', k: 'g:r', a: 'l', b: 'B7', soll: 'r', bsp: 'Rose', krit: 1 },
    { t: 'Fff', k: 'g:f', a: 'l', b: 'B7', soll: 'f', bsp: 'Fisch', krit: 1 },
    { t: 'Www', k: 'g:w', a: 'l', b: 'B7', soll: 'w', bsp: 'Wale', krit: 1 },
    { t: 'Eiii', k: 'g:ei', a: 'l', b: 'B7', soll: 'ei', bsp: 'Eis', krit: 1 },
    { t: 'Auuu', k: 'g:au', a: 'l', b: 'B7', soll: 'au', bsp: 'Auto', krit: 1 },
    { t: 'Schhh', k: 'g:sch', a: 'l', b: 'B7', soll: 'sch', bsp: 'Schaf', krit: 1 },
    { t: 'Chhh', k: 'g:ch', a: 'l', b: 'B7', soll: 'ch', bsp: '', krit: 1 },
    { t: 'Euuu', k: 'g:eu', a: 'l', b: 'B7', soll: 'eu', bsp: 'Eule', krit: 1 },
    { t: 'Fa', k: 's:fa', a: 'n', b: 'B7', soll: 'fa', bsp: '', krit: 0 },
    { t: 'Fo', k: 's:fo', a: 'n', b: 'B7', soll: 'fo', bsp: '', krit: 1 },
    { t: 'Fi', k: 's:fi', a: 'n', b: 'B7', soll: 'fi', bsp: 'Fisch', krit: 1 },
    { t: 'Fiii', k: 's:fi', a: 't', b: 'B7', soll: 'fi', bsp: 'Fisch', krit: 1 },
    { t: 'Fe', k: 's:fe', a: 'n', b: 'B7', soll: 'fe', bsp: '', krit: 1 },
    { t: 'Wa', k: 's:wa', a: 'n', b: 'B7', soll: 'wa', bsp: 'Wal', krit: 0 },
    { t: 'Wo', k: 's:wo', a: 'n', b: 'B7', soll: 'wo', bsp: 'Wolke', krit: 1 },
    { t: 'Wooo', k: 's:wo', a: 't', b: 'B7', soll: 'wo', bsp: 'Wolke', krit: 1 },
    { t: 'Wo.', k: 's:wo', a: 'n', b: 'B7', soll: 'wo', bsp: 'Wolke', krit: 1 },
    { t: 'Wi', k: 's:wi', a: 'n', b: 'B7', soll: 'wi', bsp: '', krit: 1 },
    { t: 'We', k: 's:we', a: 'n', b: 'B7', soll: 'we', bsp: 'Wecker', krit: 1 },
    { t: 'Ra', k: 's:ra', a: 'n', b: 'B7', soll: 'ra', bsp: 'Rakete', krit: 1 },
    { t: 'Raaa', k: 's:ra', a: 't', b: 'B7', soll: 'ra', bsp: 'Rakete', krit: 1 },
    { t: 'Ro', k: 's:ro', a: 'n', b: 'B7', soll: 'ro', bsp: 'Rose', krit: 1 },
    { t: 'Rooo', k: 's:ro', a: 't', b: 'B7', soll: 'ro', bsp: 'Rose', krit: 1 },
    { t: 'Ri', k: 's:ri', a: 'n', b: 'B7', soll: 'ri', bsp: '', krit: 1 },
    { t: 'Re', k: 's:re', a: 'n', b: 'B7', soll: 're', bsp: 'Reis', krit: 1 },
    { t: 'Ru', k: 's:ru', a: 'n', b: 'B7', soll: 'ru', bsp: '', krit: 1 },
    { t: 'Scha', k: 's:scha', a: 'n', b: 'B7', soll: 'scha', bsp: 'Schaf', krit: 1 },
    { t: 'Schaaa', k: 's:scha', a: 't', b: 'B7', soll: 'scha', bsp: 'Schaf', krit: 1 },
    { t: 'Scho', k: 's:scho', a: 'n', b: 'B7', soll: 'scho', bsp: '', krit: 1 },
    { t: 'Schi', k: 's:schi', a: 'n', b: 'B7', soll: 'schi', bsp: '', krit: 1 },
    { t: 'Sche', k: 's:sche', a: 'n', b: 'B7', soll: 'sche', bsp: 'Schere', krit: 1 },
    { t: 'Schu', k: 's:schu', a: 'n', b: 'B7', soll: 'schu', bsp: 'Schule', krit: 1 },
    { t: 'Schuuu', k: 's:schu', a: 't', b: 'B7', soll: 'schu', bsp: 'Schule', krit: 1 },
    { t: 'Ta', k: 's:ta', a: 'n', b: 'B8', soll: 'ta', bsp: 'Taube', krit: 0 },
    { t: 'Taaa', k: 's:ta', a: 't', b: 'B8', soll: 'ta', bsp: 'Taube', krit: 0 },
    { t: 'To', k: 's:to', a: 'n', b: 'B8', soll: 'to', bsp: 'Tomate', krit: 1 },
    { t: 'Tooo', k: 's:to', a: 't', b: 'B8', soll: 'to', bsp: 'Tomate', krit: 1 },
    { t: 'Ti', k: 's:ti', a: 'n', b: 'B8', soll: 'ti', bsp: 'Tiger', krit: 1 },
    { t: 'Tu', k: 's:tu', a: 'n', b: 'B8', soll: 'tu', bsp: 'Tulpe', krit: 1 },
    { t: 'Tuuu', k: 's:tu', a: 't', b: 'B8', soll: 'tu', bsp: 'Tulpe', krit: 1 },
    { t: 'Te', k: 's:te', a: 'n', b: 'B8', soll: 'te', bsp: '', krit: 1 },
    { t: 'Ha', k: 's:ha', a: 'n', b: 'B8', soll: 'ha', bsp: 'Hase', krit: 0 },
    { t: 'Haaa', k: 's:ha', a: 't', b: 'B8', soll: 'ha', bsp: 'Hase', krit: 0 },
    { t: 'Ho', k: 's:ho', a: 'n', b: 'B8', soll: 'ho', bsp: 'Hose', krit: 1 },
    { t: 'Hooo', k: 's:ho', a: 't', b: 'B8', soll: 'ho', bsp: 'Hose', krit: 1 },
    { t: 'Hu', k: 's:hu', a: 'n', b: 'B8', soll: 'hu', bsp: 'Hut', krit: 1 },
    { t: 'Huuu', k: 's:hu', a: 't', b: 'B8', soll: 'hu', bsp: 'Hut', krit: 1 },
    { t: 'Pa', k: 's:pa', a: 'n', b: 'B8', soll: 'pa', bsp: 'Papa', krit: 0 },
    { t: 'Paaa', k: 's:pa', a: 't', b: 'B8', soll: 'pa', bsp: 'Papa', krit: 0 },
    { t: 'Po', k: 's:po', a: 'n', b: 'B8', soll: 'po', bsp: '', krit: 1 },
    { t: 'Pi', k: 's:pi', a: 'n', b: 'B8', soll: 'pi', bsp: 'Pirat', krit: 1 },
    { t: 'Piii', k: 's:pi', a: 't', b: 'B8', soll: 'pi', bsp: 'Pirat', krit: 1 },
    { t: 'Pe', k: 's:pe', a: 'n', b: 'B8', soll: 'pe', bsp: '', krit: 1 },
    { t: 'Ka', k: 's:ka', a: 'n', b: 'B8', soll: 'ka', bsp: 'Kanu', krit: 0 },
    { t: 'Kaaa', k: 's:ka', a: 't', b: 'B8', soll: 'ka', bsp: 'Kanu', krit: 0 },
    { t: 'Ko', k: 's:ko', a: 'n', b: 'B8', soll: 'ko', bsp: '', krit: 1 },
    { t: 'Ki', k: 's:ki', a: 'n', b: 'B8', soll: 'ki', bsp: 'Kiwi', krit: 1 },
    { t: 'Ku', k: 's:ku', a: 'n', b: 'B8', soll: 'ku', bsp: 'Kuli', krit: 1 },
    { t: 'Kuuu', k: 's:ku', a: 't', b: 'B8', soll: 'ku', bsp: 'Kuli', krit: 1 },
    { t: 'Ke', k: 's:ke', a: 'n', b: 'B8', soll: 'ke', bsp: 'Keks', krit: 1 },
    { t: 'Da', k: 's:da', a: 'n', b: 'B9', soll: 'da', bsp: '', krit: 0 },
    { t: 'Do', k: 's:do', a: 'n', b: 'B9', soll: 'do', bsp: 'Dose', krit: 1 },
    { t: 'Dooo', k: 's:do', a: 't', b: 'B9', soll: 'do', bsp: 'Dose', krit: 1 },
    { t: 'Di', k: 's:di', a: 'n', b: 'B9', soll: 'di', bsp: 'Dino', krit: 1 },
    { t: 'Diii', k: 's:di', a: 't', b: 'B9', soll: 'di', bsp: 'Dino', krit: 1 },
    { t: 'Du.', k: 's:du', a: 'n', b: 'B9', soll: 'du', bsp: '', krit: 1 },
    { t: 'Du', k: 's:du', a: 'n', b: 'B9', soll: 'du', bsp: '', krit: 1 },
    { t: 'De', k: 's:de', a: 'n', b: 'B9', soll: 'de', bsp: '', krit: 1 },
    { t: 'Ga', k: 's:ga', a: 'n', b: 'B9', soll: 'ga', bsp: '', krit: 0 },
    { t: 'Go', k: 's:go', a: 'n', b: 'B9', soll: 'go', bsp: '', krit: 1 },
    { t: 'Gi', k: 's:gi', a: 'n', b: 'B9', soll: 'gi', bsp: '', krit: 1 },
    { t: 'Gu', k: 's:gu', a: 'n', b: 'B9', soll: 'gu', bsp: '', krit: 1 },
    { t: 'Guuu', k: 's:gu', a: 't', b: 'B9', soll: 'gu', bsp: '', krit: 1 },
    { t: 'Ge', k: 's:ge', a: 'n', b: 'B9', soll: 'ge', bsp: '', krit: 1 },
    { t: 'Ba', k: 's:ba', a: 'n', b: 'B9', soll: 'ba', bsp: 'Banane', krit: 0 },
    { t: 'Baaa', k: 's:ba', a: 't', b: 'B9', soll: 'ba', bsp: 'Banane', krit: 0 },
    { t: 'Bo', k: 's:bo', a: 'n', b: 'B9', soll: 'bo', bsp: '', krit: 1 },
    { t: 'Buuu', k: 's:bu', a: 't', b: 'B9', soll: 'bu', bsp: 'Bus', krit: 1 },
    { t: 'Be', k: 's:be', a: 'n', b: 'B9', soll: 'be', bsp: 'Bein', krit: 1 },
    { t: 'Tooomate', k: 'w:tomate', a: 'g', b: 'B10', soll: 'Tomate', bsp: '', krit: 0 },
    { t: 'Kaaamel', k: 'w:kamel', a: 'g', b: 'B10', soll: 'Kamel', bsp: '', krit: 0 },
    { t: 'Raaakete', k: 'w:rakete', a: 'g', b: 'B10', soll: 'Rakete', bsp: '', krit: 0 },
    { t: 'Piiirat', k: 'w:pirat', a: 'g', b: 'B10', soll: 'Pirat', bsp: '', krit: 0 },
    { t: 'Eeente', k: 'w:ente', a: 'g', b: 'B10', soll: 'Ente', bsp: '', krit: 0 },
    { t: 'Wooolke', k: 'w:wolke', a: 'g', b: 'B10', soll: 'Wolke', bsp: '', krit: 0 },
    { t: 'Tuuulpe', k: 'w:tulpe', a: 'g', b: 'B10', soll: 'Tulpe', bsp: '', krit: 0 },
    { t: 'Kaaaktus', k: 'w:kaktus', a: 'g', b: 'B10', soll: 'Kaktus', bsp: '', krit: 0 },
    { t: 'Baaanane', k: 'w:banane', a: 'g', b: 'B10', soll: 'Banane', bsp: '', krit: 0 },
    { t: 'Paaanda', k: 'w:panda', a: 'g', b: 'B10', soll: 'Panda', bsp: '', krit: 0 },
    { t: 'Taaasche', k: 'w:tasche', a: 'g', b: 'B10', soll: 'Tasche', bsp: '', krit: 0 },
    { t: 'Bluuume', k: 'w:blume', a: 'g', b: 'B10', soll: 'Blume', bsp: '', krit: 0 },
    { t: 'Bluuume.', k: 'w:blume', a: 'g', b: 'B10', soll: 'Blume', bsp: '', krit: 0 },
    { t: 'Brooot', k: 'w:brot', a: 'g', b: 'B10', soll: 'Brot', bsp: '', krit: 0 },
    { t: 'Brooot.', k: 'w:brot', a: 'g', b: 'B10', soll: 'Brot', bsp: '', krit: 0 },
    { t: 'Kraaan', k: 'w:kran', a: 'g', b: 'B10', soll: 'Kran', bsp: '', krit: 0 },
    { t: 'Kraaan.', k: 'w:kran', a: 'g', b: 'B10', soll: 'Kran', bsp: '', krit: 0 },
    { t: 'Krooone', k: 'w:krone', a: 'g', b: 'B10', soll: 'Krone', bsp: '', krit: 0 },
    { t: 'Krooone.', k: 'w:krone', a: 'g', b: 'B10', soll: 'Krone', bsp: '', krit: 0 },
    { t: 'Frooosch', k: 'w:frosch', a: 'g', b: 'B10', soll: 'Frosch', bsp: '', krit: 0 },
    { t: 'Miiilch', k: 'w:milch', a: 'g', b: 'B10', soll: 'Milch', bsp: '', krit: 0 },
    { t: 'Keeeks', k: 'w:keks', a: 'g', b: 'B10', soll: 'Keks', bsp: '', krit: 0 },
    { t: 'Keeeks.', k: 'w:keks', a: 'g', b: 'B10', soll: 'Keks', bsp: '', krit: 0 },
    { t: 'Zeeebra', k: 'w:zebra', a: 'g', b: 'B10', soll: 'Zebra', bsp: '', krit: 0 },
    { t: 'Zeeelt', k: 'w:zelt', a: 'g', b: 'B10', soll: 'Zelt', bsp: '', krit: 0 },
    { t: 'Sooonne', k: 'w:sonne', a: 'g', b: 'B10', soll: 'Sonne', bsp: '', krit: 0 },
    { t: 'Baaall', k: 'w:ball', a: 'g', b: 'B10', soll: 'Ball', bsp: '', krit: 0 },
    { t: 'Aaaffe', k: 'w:affe', a: 'g', b: 'B10', soll: 'Affe', bsp: '', krit: 0 },
    { t: 'Taaasse', k: 'w:tasse', a: 'g', b: 'B10', soll: 'Tasse', bsp: '', krit: 0 },
    { t: 'Haaammer', k: 'w:hammer', a: 'g', b: 'B10', soll: 'Hammer', bsp: '', krit: 0 },
    { t: 'Kaaatze', k: 'w:katze', a: 'g', b: 'B10', soll: 'Katze', bsp: '', krit: 0 },
    { t: 'Tiiiger', k: 'w:tiger', a: 'g', b: 'B10', soll: 'Tiger', bsp: '', krit: 0 },
    { t: 'Tiiiger.', k: 'w:tiger', a: 'g', b: 'B10', soll: 'Tiger', bsp: '', krit: 0 },
    { t: 'Iiigel', k: 'w:igel', a: 'g', b: 'B10', soll: 'Igel', bsp: '', krit: 0 },
    { t: 'Iiigel.', k: 'w:igel', a: 'g', b: 'B10', soll: 'Igel', bsp: '', krit: 0 },
    { t: 'Beeesen', k: 'w:besen', a: 'g', b: 'B10', soll: 'Besen', bsp: '', krit: 0 },
    { t: 'Beeesen.', k: 'w:besen', a: 'g', b: 'B10', soll: 'Besen', bsp: '', krit: 0 },
    { t: 'Briiief', k: 'w:brief', a: 'g', b: 'B10', soll: 'Brief', bsp: '', krit: 0 },
    { t: 'Briiief.', k: 'w:brief', a: 'g', b: 'B10', soll: 'Brief', bsp: '', krit: 0 },
    { t: 'Ziiiege', k: 'w:ziege', a: 'g', b: 'B10', soll: 'Ziege', bsp: '', krit: 0 },
    { t: 'Ziiiege.', k: 'w:ziege', a: 'g', b: 'B10', soll: 'Ziege', bsp: '', krit: 0 },
    { t: 'Mm', k: 'g:m', a: 'l', b: 'B11', soll: 'm', bsp: 'Mama', krit: 1 },
    { t: 'Ll', k: 'g:l', a: 'l', b: 'B11', soll: 'l', bsp: 'Lama', krit: 1 },
    { t: 'Ss', k: 'g:s', a: 'l', b: 'B11', soll: 's', bsp: 'Sofa', krit: 1 },
    { t: 'Nn', k: 'g:n', a: 'l', b: 'B11', soll: 'n', bsp: 'Nase', krit: 1 },
    { t: 'Ff', k: 'g:f', a: 'l', b: 'B11', soll: 'f', bsp: 'Fisch', krit: 1 },
    { t: 'Eiii.', k: 'g:ei', a: 'l', b: 'B11', soll: 'ei', bsp: 'Eis', krit: 1 },
    { t: 'Ufff', k: 's:uf', a: 'g', b: 'B11', soll: 'uf', bsp: 'Ufos', krit: 1 },
  ];

  /* ------------------------------------------------------------------
     Reine Funktionen (kein Zufall: Reihenfolgen hängen nur von Text und Durchgang ab)
     ------------------------------------------------------------------ */
  const GUELTIG = ['geprueft', 'unsauber', 'falsch', 'ungeprueft'];
  /** Status vereinheitlichen: „gesperrt“ (Konzept 5.5) heißt „falsch“, Unbekanntes „ungeprueft“. */
  const norm = (s) => (s === 'gesperrt' ? 'falsch' : GUELTIG.indexOf(s) >= 0 ? s : 'ungeprueft');

  /** Zwei gute Durchgänge braucht jeder Clip (Konzept 5.5: „Jeder Clip muss in zwei Durchgängen erkannt werden“). */
  const DURCHGAENGE = 2;

  /** Aus den Hörprobe-Durchgängen eines Clips den Status ableiten.
      runden: [{ b: 'o'|'x'|'?', u: 'r'|'u'|'f'|'?' }]  b = Blindprobe (erkannt, verwechselt, weiß nicht), u = Urteil nach dem Aufdecken
      (richtig, unsauber, falsch, unsicher). Regeln:
        ein Urteil „falsch“ oder zwei verwechselte Durchgänge → falsch
        ein verwechselter Durchgang oder ein Urteil „unsauber“ → unsauber
        geprueft erst, wenn in zwei Durchgängen die Blindprobe erkannt UND der Klang als richtig beurteilt wurde (für ALLE Clips)
        sonst ungeprueft
      Der zweite Parameter (krit) bleibt aus Gründen der Aufrufer erhalten und ändert die Regel nicht: „kritische“ Clips (alle Laute,
      rückwärts gesprochene Silben, Silben mit e i o u, m n r s sch) bekommen in der Blindprobe nur nahe Verwechslungen als Antworten (ablenker). */
  function urteil(runden) {
    const r = (runden || []).filter((x) => x && typeof x === 'object');
    if (!r.length) return 'ungeprueft';
    if (r.some((x) => x.u === 'f') || r.filter((x) => x.b === 'x').length >= 2) return 'falsch';
    if (r.some((x) => x.b === 'x' || x.u === 'u')) return 'unsauber';
    const gut = r.filter((x) => x.b === 'o' && x.u === 'r').length;
    return gut >= DURCHGAENGE ? 'geprueft' : 'ungeprueft';
  }

  const PARTNER = {
    m: ['n', 'l'], n: ['m', 'l'], l: ['r', 'n', 'm'], s: ['sch', 'f'], r: ['l', 'w'], f: ['w', 's'], w: ['f', 'r'],
    t: ['d', 'k', 'p'], d: ['t', 'b', 'g'], p: ['b', 'k'], b: ['d', 'p'], k: ['g', 't'], g: ['k', 'd'], h: ['k'],
    sch: ['s', 'ch'], ch: ['sch', 's'], a: ['o', 'e'], e: ['i', 'a'], i: ['e', 'u'], o: ['u', 'a'], u: ['o', 'i'],
    ei: ['ie', 'eu'], ie: ['ei', 'i'], au: ['eu', 'o'], eu: ['au', 'ei'],
  };
  const ALLE_LAUTE = ['m', 'a', 'l', 'o', 's', 'i', 'e', 'u', 'n', 'r', 'f', 'w', 'sch', 'ch', 'ei', 'au', 'eu'];
  const TEAMS = ['sch', 'ch', 'ei', 'au', 'eu', 'ie', 'pf'];
  function teile(text) {
    const s = String(text).toLowerCase();
    const out = [];
    for (let i = 0; i < s.length;) {
      const t3 = s.substr(i, 3), t2 = s.substr(i, 2);
      const g = t3 === 'sch' ? t3 : TEAMS.indexOf(t2) >= 0 ? t2 : s.charAt(i);
      out.push(g);
      i += g.length;
    }
    return out;
  }
  const hash = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
  /** Durchmischter Hash (Lawineneffekt): schon ein anderes letztes Zeichen ändert die ganze Reihenfolge (für mischen). */
  const mix = (str) => { let h = hash(str); h ^= h >>> 15; h = Math.imul(h, 2246822507) >>> 0; h ^= h >>> 13; h = Math.imul(h, 3266489909) >>> 0; h ^= h >>> 16; return h >>> 0; };
  const drehen = (liste, n) => (liste.length ? liste.slice(n % liste.length).concat(liste.slice(0, n % liste.length)) : liste);
  const eindeutig = (liste) => liste.filter((x, i) => liste.indexOf(x) === i);
  /** „i“ und „ie“ klingen gleich (Clip „Iii“): nie als Ablenker füreinander. */
  const gleichklang = (a, b) => a === b || (a === 'i' && b === 'ie') || (a === 'ie' && b === 'i');

  /** Drei Ablenker für die Blindprobe (vorrangig Verwechslungen: m/n, e/i, o/u, s/sch, t/d …), wechselnd je Durchgang. */
  function ablenker(e, runde) {
    const seed = hash(e.t) + (runde || 0) * 7;
    const soll = e.soll;
    let nah = [], fern = [];
    if (e.k.indexOf('w:') === 0) {
      const pool = eindeutig(A.HOERPROBE.filter((x) => x.k.indexOf('w:') === 0 && x.soll !== soll).map((x) => x.soll));
      nah = pool.filter((w) => w.charAt(0).toLowerCase() === soll.charAt(0).toLowerCase());
      fern = pool.filter((w) => nah.indexOf(w) < 0);
    } else if (e.k.indexOf('g:') === 0) {
      nah = (PARTNER[soll] || []).slice();
      fern = ALLE_LAUTE.filter((x) => !gleichklang(x, soll) && nah.indexOf(x) < 0);
    } else {
      const tok = teile(soll);
      tok.forEach((g, i) => (PARTNER[g] || []).forEach((p) => { const c = tok.slice(); c[i] = p; nah.push(c.join('')); }));
      const pool = A.HOERPROBE.filter((x) => x.k.indexOf('s:') === 0 && x.soll !== soll).map((x) => x.soll);
      fern = eindeutig(pool).filter((x) => nah.indexOf(x) < 0);
    }
    nah = eindeutig(nah).filter((x) => !gleichklang(x, soll));
    const wahl = drehen(nah, seed).slice(0, e.krit ? 3 : 2); // kritische Clips: möglichst nur nahe Verwechslungen
    const rest = drehen(fern.filter((x) => wahl.indexOf(x) < 0 && !gleichklang(x, soll)), seed >>> 3);
    while (wahl.length < 3 && rest.length) wahl.push(rest.shift());
    return wahl;
  }
  /** Die vier Antworten der Blindprobe in fester, aber vom Clip abhängiger Reihenfolge. */
  function optionen(e, runde) {
    const alle = ablenker(e, runde).concat([e.soll]);
    return drehen(alle, hash(e.t + ':' + (runde || 0)) % alle.length);
  }
  const eintragFuer = (text) => A.HOERPROBE.filter((x) => x.t === text)[0] || null;

  /** Reihenfolge für die Blindprobe: gemischt, aber ohne Zufall (hängt nur von Text und seed ab, also bei jedem Start gleich), und
      nie zwei Formen desselben Items (gleicher Schlüssel k) hintereinander, sonst verrät der aufgedeckte Clip den nächsten.
      vorher: Schlüssel des Clips davor (Blockgrenze). Geht es nicht anders (ein Schlüssel bleibt allein übrig), steht er doch dahinter. */
  function mischen(liste, seed, vorher) {
    const rest = liste.map((e) => ({ e, p: mix(e.t + '#' + (seed || 0)) }));
    const out = [];
    let last = vorher || null;
    while (rest.length) {
      const cnt = {};
      rest.forEach((x) => { cnt[x.e.k] = (cnt[x.e.k] || 0) + 1; });
      let cand = rest.filter((x) => x.e.k !== last);
      if (!cand.length) cand = rest.slice();
      // wird es eng (ein Schlüssel hat mehr als die Hälfte der Reste), zuerst den größten Schlüssel abbauen
      const maxC = Math.max.apply(null, Object.keys(cnt).map((k) => cnt[k]));
      if (maxC * 2 > rest.length) { const dicht = cand.filter((x) => cnt[x.e.k] === maxC); if (dicht.length) cand = dicht; }
      let pick = cand[0];
      cand.forEach((x) => { if (x.p < pick.p || (x.p === pick.p && x.e.t < pick.e.t)) pick = x; });
      out.push(pick.e);
      last = pick.e.k;
      rest.splice(rest.indexOf(pick), 1);
    }
    return out;
  }

  A.helfer = { norm, urteil, ablenker, optionen, eintragFuer, mischen, teile, GUELTIG, DURCHGAENGE };

})();
