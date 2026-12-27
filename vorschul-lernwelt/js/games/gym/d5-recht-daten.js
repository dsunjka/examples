/* ==========================================================================
   Station „Rechtschreib-Detektiv 5“ (D5.3): Wörter, gleich klingende Paare, Silbentrennung. Reine Daten: LT.gym.d5recht.WOERTER, PAARE, SILBEN,
   GROSSKLEIN. Sätze und Texte: d5-recht-texte.js. Erzeuger, Prüfung, Erklärungen: d5-recht-tasks.js. Oberfläche: d5-recht.js.
   Alles selbst geschrieben, amtliche Rechtschreibung. Wörter mit zwei erlaubten Schreibungen (Spaß/Spass, Joghurt/Jogurt, Panther/Panter …) kommen als Aufgabe nicht vor.

   WOERTER   wie in js/games/klasse4/fehler-daten.js (gleicher Leser LT.k4.fd.parseLine):  <Stufe 3|4> <Wort mit Klammer> ~ <Beleg>
             [richtig/falsch1/falsch2]: die falschen Schreibungen sind nie ein anderes gültiges Wort (Prüfung: tests/lib/d5-recht-props.js).
             dk: nur Wörter, in denen der Doppelkonsonant nach einem kurzen betonten Vokal steht (also nicht Appetit, Grammatik).
             Gruppen wie dort (ie h aa dk ck tz z ss sz s ae aeu bdg), dazu l = langer Vokal ohne Zeichen und k = nur k nach Konsonant.
   PAARE     Wort | Bedeutung | Satz | Satz || Partner | Bedeutung | Satz | Satz. Das Wort steht im Satz mit * davor. Jeder Satz lässt nur eine
             der beiden Schreibungen zu.
   SILBEN    Wort mit ALLEN erlaubten Trennstellen. Nicht aufgenommen: Wörter mit zwei erlaubten Trennungen (Pub-li-kum/Pu-bli-kum, hi-nauf/hin-auf).
   GROSSKLEIN Nomen | drei verwandte Wörter, die man (so wie sie dastehen) nur kleinschreiben kann.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const D = (LT.gym.d5recht = LT.gym.d5recht || {});

  D.WOERTER = `
@ie
3 bed[ie/i/ih]nen ~ Dienst
3 Rad[ie/i/ih]rer ~ radieren
3 Batter[ie/i/ih] ~ Batterien
4 Energ[ie/i/ih] ~ Energien
4 Galer[ie/i/ih] ~ Galerien
4 Industr[ie/i/ih] ~ Industrien
4 Melod[ie/i/ih] ~ Melodien
3 verb[ie/i/ih]ten ~ verbot
3 n[ie/i/ih]mand ~ nie
3 z[ie/i/ih]mlich
3 verm[ie/i/ih]ten ~ Miete
3 T[ie/i/ih]fe ~ tief
4 Turn[ie/i/ih]r
4 Klav[ie/i/ih]r
4 Rev[ie/i/ih]r
4 Scharn[ie/i/ih]r
4 telefon[ie/i/ih]ren ~ Telefon
4 interess[ie/i/ih]ren ~ Interesse
4 akzept[ie/i/ih]ren
3 not[ie/i/ih]ren ~ Notiz
3 add[ie/i/ih]ren ~ Addition
3 Schm[ie/i/ih]de ~ Schmied
3 S[ie/i/ih]ger ~ Sieg
4 Sch[ie/i/ih]dsrichter ~ entschied
3 kr[ie/i/ih]chen ~ kroch
3 verl[ie/i/ih]ren ~ verlor
@h
3 ungef[äh/ä]r ~ Gefahr
4 allm[äh/ä]lich
3 w[äh/ä]rend ~ währen
3 F[äh/ä]re ~ fahren
3 st[eh/e/ee]len ~ stahl
3 bef[eh/e/ee]len ~ befahl
4 empf[eh/e/ee]len ~ empfahl
4 Erm[ah/a/aa]nung ~ mahnen
3 bel[oh/o/oo]nen ~ Lohn
3 gew[öh/ö]nen ~ Gewohnheit
3 R[ah/aa]men ~ einrahmen
3 Bew[oh/o/oo]ner ~ wohnen
4 Dr[ah/a/aa]t ~ drehen
3 H[öh/ö]le ~ hohl
3 bez[ah/a/aa]len ~ Zahl
4 entf[üh/ü]ren ~ führen
3 [äh/ä]nlich
3 gef[äh/ä]rlich ~ Gefahr
3 Bef[eh/e/ee]l ~ befahl
3 M[öh/ö]re
4 Str[äh/ä]ne
4 st[öh/ö]nen
4 dr[öh/ö]nen
4 verw[öh/ö]nen ~ gewöhnen
4 s[eh/e/ee]nsüchtig ~ sehnen
4 vorn[eh/e/ee]m
3 Ausn[ah/a/aa]me ~ annehmen
@aa
4 Id[ee/eh]
4 All[ee/eh]
4 Arm[ee/eh]
4 Gel[ee/eh]
3 Himb[ee/e/eh]re ~ Beere
3 Erdb[ee/e/eh]re ~ Beere
3 S[aa/a]t
4 Lorb[ee/e/eh]r ~ Beere
4 T[ee/e/eh]r
4 Tourn[ee/eh]
4 H[aa/a/ah]rgummi ~ Haare
4 Kl[ee/e/eh]feld ~ Klee
4 [Aa/A/Ah]lfang ~ Aale
@l
3 Sch[u/uh/uu]le
3 Bl[u/uh/uu]me
3 schw[e/eh/ee]r
3 K[ö/öh]nig
3 h[ö/öh]ren
3 sp[ü/üh]ren
4 St[u/uh/uu]dent
3 Kr[a/ah/aa]n
3 Sch[a/ah/aa]l
3 N[a/ah/aa]me
3 Pl[a/ah/aa]n
3 G[a/ah/aa]bel
3 sp[a/ah/aa]ren
3 w[e/eh/ee]nig
3 [U/Uh/Uu]fer
3 T[ü/üh]r
3 str[ö/öh]men
3 n[ä/äh]mlich
4 Kam[i/ie/ih]n
4 Masch[i/ie/ih]ne
4 Benz[i/ie/ih]n
4 Law[i/ie/ih]ne
4 Kant[i/ie/ih]ne
4 Gard[i/ie/ih]ne
4 Apfels[i/ie/ih]ne
3 T[i/ie/ih]ger
3 [I/Ie/Ih]gel
4 Kl[i/ie/ih]ma
4 Krokod[i/ie/ih]l
4 Vent[i/ie/ih]l
4 Term[i/ie/ih]n
4 Vitam[i/ie/ih]n
4 Mandar[i/ie/ih]ne
4 Mediz[i/ie/ih]n
4 Turb[i/ie/ih]ne
4 Ros[i/ie/ih]ne
@dk
4 Kontro[ll/l/hl]e ~ Kon-trol-le
4 Krista[ll/l/hl] ~ Kris-tal-le
4 Meta[ll/l/hl] ~ Me-tal-le
4 Progra[mm/m/hm] ~ Pro-gram-me
4 Eta[pp/p]e ~ Etap-pe
4 Zigare[tt/t]e ~ Zi-ga-ret-te
4 Pale[tt/t]e ~ Pa-let-te
4 Pinze[tt/t]e ~ Pin-zet-te
4 Quarte[tt/t] ~ Quar-tet-te
4 Kompo[tt/t] ~ Kom-pot-te
4 Toile[tt/t]e ~ Toi-let-te
3 Ma[nn/n]schaft ~ Män-ner
4 Kolo[nn/n]e ~ Ko-lon-ne
4 Ante[nn/n]e ~ An-ten-ne
4 Erke[nn/n]tnis ~ er-ken-nen
3 beka[nn/n]t ~ ken-nen
3 zusa[mm/m]en ~ zu-sam-men
3 schli[mm/m] ~ schlim-mer
3 Su[mm/m]e ~ Sum-me
3 wi[ll/l]kommen ~ Wil-le
3 Schme[tt/t]erling ~ Schmet-ter-ling
4 zerknü[ll/l]en ~ zer-knül-len
3 schle[pp/p]en ~ schlep-pen
3 kna[pp/p] ~ knap-per
3 fla[tt/t]ern ~ flat-tern
3 kle[tt/t]ern ~ klet-tern
4 he[rr/r]lich
4 I[rr/r]tum ~ ir-ren
4 Geschi[rr/r] ~ Ge-schir-re
4 dü[rr/r] ~ dür-rer
3 sta[rr/r] ~ star-re
4 Schmu[gg/g]ler ~ schmug-geln
@ck
4 Atta[ck/k/kk]e
4 Perü[ck/k/kk]e
3 glü[ck/k/kk]lich
4 ersti[ck/k/kk]en
3 entde[ck/k/kk]en
4 Ausdru[ck/k/kk]
3 na[ck/k]t
3 Augenbli[ck/k/kk]
4 Schi[ck/k/kk]sal
3 Gebä[ck/k/kk]
3 Gepä[ck/k/kk]
3 Ru[ck/k/kk]sack
3 erschre[ck/k]en
4 verpa[ck/k/kk]en
@tz
4 Gese[tz/z/zz]buch ~ Ge-set-ze
3 verle[tz/z/zz]en ~ ver-let-zen
3 je[tz/z/zz]t
3 plö[tz/z/zz]lich
3 le[tz/z/zz]te ~ letz-te
3 tro[tz/z/zz]dem
4 zerfe[tz/z]en ~ Fet-zen
3 Hi[tz/z]e ~ Hit-ze
@z
3 Ar[z/tz]t
3 Wei[z/tz]en
3 hei[z/tz]en
3 Kreu[z/tz]ung
3 Schnau[z/tz]e
3 gan[z/tz]
4 Provin[z/tz]
3 stür[z/tz]en
3 schmel[z/tz]en
3 Gewür[z/tz]
3 rei[z/tz]en
3 Hei[z/tz]ung
@k
3 Wol[k/ck]e
3 Bal[k/ck]en
3 Zir[k/ck]us
3 star[k/ck]
3 schen[k/ck]en
3 dun[k/ck]el
3 Geträn[k/ck]
3 Schran[k/ck]
3 On[k/ck]el
3 En[k/ck]el
3 mer[k/ck]en
3 Wer[k/ck]statt
3 trin[k/ck]en
3 Fun[k/ck]e
3 pau[k/ck]en
3 wel[k/ck]en
@ss
4 Ka[ss/s/ß]ierer ~ Kas-se
4 Proze[ss/s/ß] ~ Pro-zes-se
4 Intere[ss/s/ß]e ~ In-ter-es-se
4 Profe[ss/s/ß]or
4 Kompromi[ss/s/ß] ~ Kom-pro-mis-se
4 Kongre[ss/s/ß] ~ Kon-gres-se
4 Verschlu[ss/s/ß] ~ Ver-schlüs-se
4 Genu[ss/ß] ~ Ge-nüs-se
3 Imbi[ss/s/ß] ~ Im-bis-se
4 Terra[ss/s/ß]e ~ Ter-ras-se
4 Karu[ss/s/ß]ell
3 fre[ss/s/ß]en ~ fres-sen
3 bi[ss/s/ß]chen ~ Bis-sen
4 mi[ss/s/ß]trauisch
3 Gewi[ss/s/ß]heit ~ ge-wis-se
4 Delikate[ss/s/ß]e
4 Ma[ss/s]age
3 Fa[ss/ß] ~ Fäs-ser
@sz
3 Klo[ß/ss] ~ Klöße
4 Strau[ß/s] ~ Sträuße
3 flei[ß/ss/s]ig ~ Fleiß
3 Gie[ß/ss/s]kanne ~ gießen
3 begrü[ß/ss/s]en ~ Gruß
4 Ru[ß/ss] ~ rußig
4 gemä[ß/ss/s] ~ gemäße
4 mä[ß/ss/s]ig ~ Maß
4 schwei[ß/ss/s]en ~ Schweiß
4 verschlie[ß/ss/s]en ~ schließen
3 drei[ß/ss/s]ig
4 Versto[ß/ss/s] ~ Verstöße
3 barfu[ß/ss/s] ~ Füße
4 Gesä[ß/ss/s] ~ Gesäße
4 äu[ß/ss/s]erlich ~ außen
4 Mei[ß/ss/s]el
4 entblö[ß/ss/s]en ~ bloß
@s
3 Amei[s/ß/ss]e
3 Lö[s/ß/ss]ung ~ lösen
3 Fel[s/ß/ss] ~ Felsen
3 Wei[s/ß/ss]heit ~ weise
3 Ro[s/ß/ss]ine
3 Mu[s/ß/ss]ik
4 Oa[s/ß/ss]e
4 Ba[s/ß/ss]is
4 Mu[s/ß/ss]eum
3 bö[s/ß/ss]e
3 Wie[s/ß/ss]e
4 Zin[s/ß/ss]en
4 Moo[s/ß/ss] ~ Moose
4 Bri[s/ß]e
4 Kur[s/ß/ss] ~ Kurse
4 Phy[s/ß/ss]ik
4 Vi[s/ß/ss]ier
3 Gän[s/ß/ss]e
@ae
4 Gest[ä/e]ndnis ~ gestand
4 Vorr[ä/e]te ~ Vorrat
3 Gep[ä/e]ck ~ packen
4 Verr[ä/e]ter ~ Verrat
3 gl[ä/e]nzen ~ Glanz
3 k[ä/e]mpfen ~ Kampf
3 erkl[ä/e]ren ~ klar
3 [ä/e]rgern ~ arg
3 w[ä/e]hlen ~ Wahl
3 t[ä/e]glich ~ Tag
3 sch[ä/e]dlich ~ Schaden
3 gef[ä/e]hrlich ~ Gefahr
3 F[ä/e]cher ~ Fach
4 Gew[ä/e]sser ~ Wasser
3 Bl[ä/e]tter ~ Blatt
4 verst[ä/e]ndlich ~ Verstand
3 h[ä/e]sslich ~ hassen
3 sch[ä/e]tzen ~ Schatz
3 R[ä/e]tsel ~ raten
4 tats[ä/e]chlich ~ Tatsache
3 l[ä/e]cheln ~ lachen
4 Z[ä/e]hler ~ Zahl
3 Kr[ä/e]nze ~ Kranz
4 Umschl[ä/e]ge ~ Umschlag
4 bem[ä/e]ngeln ~ Mangel
@aeu
3 h[äu/eu]fig ~ Haufen
4 s[äu/eu]bern ~ sauber
3 tr[äu/eu]men ~ Traum
3 S[äu/eu]gling ~ saugen
4 S[äu/eu]re ~ sauer
4 bet[äu/eu]ben ~ taub
3 Ger[äu/eu]sch ~ rauschen
4 einz[äu/eu]nen ~ Zaun
4 gl[äu/eu]big ~ glauben
3 aufr[äu/eu]men ~ Raum
4 schn[äu/eu]zen ~ Schnauze
4 F[äu/eu]lnis ~ faul
4 [äu/eu]ßerlich ~ außen
4 kr[äu/eu]seln ~ kraus
4 vertr[äu/eu]mt ~ Traum
@bdg
3 gesun[d/t/dt] ~ gesunde
3 Her[d/t/dt] ~ Herde
3 Urlau[b/p] ~ Urlaube
4 Betru[g/k] ~ Betrüger
3 Erfol[g/k/ch] ~ Erfolge
3 Gegen[d/t/dt] ~ Gegenden
3 Umschla[g/k] ~ Umschläge
3 Flugzeu[g/k/ch] ~ Flugzeuge
3 Werkzeu[g/k/ch] ~ Werkzeuge
3 Vorschla[g/k] ~ Vorschläge
3 kran[k/g] ~ kranke
3 Geträn[k/g] ~ Getränke
3 Schran[k/g] ~ Schränke
3 al[t/d/dt] ~ alte
3 kal[t/d/dt] ~ kalte
3 har[t/d/dt] ~ harte
3 Zel[t/d/dt] ~ Zelte
3 Wel[t/d/dt] ~ Welten
3 Or[t/d/dt] ~ Orte
3 Bar[t/d/dt] ~ Bärte
3 Elefan[t/d/dt] ~ Elefanten
4 Diaman[t/d/dt] ~ Diamanten
4 Rekor[d/t/dt] ~ Rekorde
4 spannen[d/t/dt] ~ spannende
4 wüten[d/t/dt] ~ wütende
3 trü[b/p] ~ trübe
4 Umzu[g/k/ch] ~ Umzüge
3 Käfi[g/k/ch] ~ Käfige
3 muti[g/k/ch] ~ mutige
`;

  D.PAARE = `
Wal | großes Säugetier im Meer | Der *Wal taucht bis zum Grund des Meeres. | Vor der Insel haben wir einen *Wal beobachtet. || Wahl | Entscheidung oder Abstimmung | Die *Wahl der Klassensprecherin ist am Montag. | Zwischen Suppe und Salat fiel mir die *Wahl schwer.
Lied | Musikstück zum Singen | Im Chor üben wir ein neues *Lied. | Das *Lied hat vier Strophen. || Lid | Haut, die das Auge bedeckt | Mein linkes *Lid zuckt vor Müdigkeit. | Eine Wimper klebt an meinem *Lid.
Meer | riesige Fläche aus Salzwasser | Das *Meer glitzert in der Abendsonne. | Dieser Fluss mündet ins *Meer. || mehr | Gegenteil von „weniger“ | Möchtest du noch *mehr Nudeln? | In der Flasche ist kein Saft *mehr.
leeren | etwas leer machen | Wir *leeren den Papierkorb jeden Freitag. | Die Müllwerker *leeren heute die Tonnen. || lehren | unterrichten | Meine Eltern *lehren beide an einer Schule. | Die Trainer *lehren ihre Spieler auch Fairness.
Leere | Zustand, wenn nichts da ist | Nach dem Umzug herrschte im Haus gähnende *Leere. | Der Astronaut blickte in die *Leere des Weltalls. || Lehre | Ausbildung in einem Beruf | Nach der Schule beginnt sie eine *Lehre als Tischlerin. | Mein Bruder macht eine *Lehre in der Bäckerei.
malen | mit Farbe und Pinsel arbeiten | Wir *malen ein Plakat für das Sommerfest. | Die Kinder *malen mit Wasserfarben. || mahlen | Körner zu Mehl oder Pulver machen | Früher ließen die Bauern ihr Korn in der Mühle *mahlen. | Für den Kaffee muss man zuerst die Bohnen *mahlen.
Seite | Fläche eines Blattes im Buch | Auf der letzten *Seite steht die Lösung. | Er blättert die *Seite um. || Saite | Teil von Geige oder Gitarre | Eine *Saite meiner Geige ist gerissen. | Wer die dünnste *Saite der Gitarre zupft, hört den höchsten Ton.
Lärche | Nadelbaum | Die *Lärche verliert im Herbst ihre Nadeln. | Dieser Balken ist aus dem Holz einer *Lärche. || Lerche | Singvogel | Die *Lerche steigt singend in den Himmel. | Eine *Lerche füttert im Nest ihre Jungen.
Stil | Art und Weise der Gestaltung | Jeder Maler hat seinen eigenen *Stil. | Der *Stil dieses Briefes ist sehr höflich. || Stiel | langer, dünner Griff | Der *Stiel der Schaufel ist abgebrochen. | Halte die Bratpfanne am *Stiel fest.
Miene | Gesichtsausdruck | Mit ernster *Miene betrat der Direktor das Klassenzimmer. | Sie hörte zu und verzog keine *Miene. || Mine | Bergwerk oder Einlage im Stift | Die *Mine meines Bleistifts ist abgebrochen. | In der alten *Mine wurde früher Silber abgebaut.
Rad | runder Teil eines Fahrzeugs | Das hintere *Rad am Wagen quietscht. | Am Koffer fehlt ein *Rad. || Rat | Empfehlung | Sie gab mir einen guten *Rat. | Bei dieser schweren Frage brauche ich deinen *Rat.
wieder | noch einmal, erneut | Nach dem Regen scheint *wieder die Sonne. | Morgen besuche ich dich *wieder. || wider | gegen, entgegen | Er half uns nur *wider Willen. | Die kleinere Mannschaft gewann *wider Erwarten.
fast | beinahe | Das Glas ist *fast leer. | Wir sind *fast am Ziel. || fasst | Form von „fassen“ | Der Eimer *fasst zehn Liter. | Sie *fasst den Text in drei Sätzen zusammen.
ist | Form von „sein“ | Der See *ist zugefroren. | Mein Rucksack *ist viel zu schwer. || isst | Form von „essen“ | Mein Bruder *isst jeden Tag einen Apfel. | Sie *isst am liebsten Nudeln mit Tomaten.
war | Form von „sein“ | Gestern *war der Himmel den ganzen Tag grau. | Der Film *war viel zu lang. || wahr | nicht gelogen, richtig | Diese Geschichte ist wirklich *wahr. | Nach vielen Jahren wurde ihr Traum *wahr.
Sohle | Unterseite von Fuß oder Schuh | Die *Sohle meines Schuhs hat ein Loch. | Unter der *Sohle klebt ein Kaugummi. || Sole | stark salziges Wasser | Aus *Sole gewinnt man Salz. | In der *Sole kann man kaum untergehen, so salzig ist sie.
Mann | erwachsener männlicher Mensch | Ein alter *Mann füttert die Enten. | Der *Mann am Schalter verkauft Fahrkarten. || man | irgendjemand, die Leute | Vom Turm aus kann *man bis zum Meer sehen. | Im Museum darf *man nicht rennen.
seid | Form von „sein“ (ihr …) | Ihr *seid heute aber früh dran. | Warum *seid ihr so müde? || seit | von da an bis jetzt | Es regnet *seit drei Tagen. | Ich habe *seit gestern Halsschmerzen.
Ferse | hinterer Teil des Fußes | Der neue Schuh drückt an der *Ferse. | Er trat mir aus Versehen auf die *Ferse. || Verse | Zeilen eines Gedichts | Das Gedicht hat zwölf *Verse. | Ich kann die ersten zwei *Verse auswendig.
viel | Gegenteil von „wenig“ | Heute haben wir *viel Zeit. | Im Zoo gab es *viel zu sehen. || fiel | Form von „fallen“ | Die Vase *fiel vom Regal. | Ihm *fiel die richtige Antwort nicht ein.
Weise | Art, wie etwas geschieht | Auf diese *Weise löst du jede Aufgabe. | Auf geheimnisvolle *Weise verschwand der Ring. || Waise | Kind ohne Eltern | Ein Kind, das keine Eltern mehr hat, nennt man *Waise. | Seit dem Tod seiner Eltern ist der Junge eine *Waise.
Laib | geformtes, ganzes Brot | Der Bäcker schiebt einen *Laib Brot in den Ofen. | Von diesem *Laib schneide ich zwei Scheiben ab. || Leib | Körper | Er zitterte vor Kälte am ganzen *Leib. | Sie hat das Abenteuer am eigenen *Leib erlebt.
Boote | kleine Schiffe | Im Hafen schaukeln viele *Boote. | Zwei *Boote fahren um die Wette. || Bote | jemand, der etwas überbringt | Ein *Bote bringt das Paket. | Der *Bote überreichte dem König einen Brief.
Stadt | großer Ort mit vielen Straßen | Die *Stadt hat einen großen Bahnhof. | Im Sommer ist es in der *Stadt sehr heiß. || statt | anstelle von | Sie trinkt Tee *statt Kaffee. | Er ging ins Kino *statt ins Schwimmbad.
Ähre | Teil des Getreidehalms mit den Körnern | Jede *Ähre enthält viele Körner. | Die reife *Ähre neigt sich zum Boden. || Ehre | Ansehen und Anerkennung | Für sie war es eine große *Ehre, die Fahne zu tragen. | Der Ritter verteidigt seine *Ehre.
Häute | Mehrzahl von „Haut“ | Schlangen streifen ihre alten *Häute ab. | Auf dem Markt verkauften die Jäger *Häute und Felle. || heute | an diesem Tag | Die Bücherei ist *heute geschlossen. | Wir haben *heute keine Hausaufgaben.
Felle | Haarkleider von Tieren | Die Jäger hängen die *Felle zum Trocknen auf. | Weiche *Felle liegen vor dem Kamin. || Fälle | Mehrzahl von „Fall“ | Der Detektiv hat schon viele schwierige *Fälle gelöst. | Im Deutschen gibt es vier *Fälle.
Held | mutige Hauptfigur | Im Buch rettet der *Held ein ganzes Dorf. | Der *Held der Sage kämpft gegen einen Drachen. || hält | Form von „halten“ | Der Bus *hält direkt vor der Schule. | Sie *hält ihr Versprechen.
Tod | Ende des Lebens | Der Ritter hatte keine Angst vor dem *Tod. | Nach dem *Tod des Königs regierte seine Tochter. || tot | nicht mehr am Leben | Die Fliege am Fenster ist *tot. | Der Käfer stellt sich *tot.
Wirt | Mann, dem ein Gasthaus gehört | Der *Wirt bringt uns die Speisekarte. | Im Gasthaus kocht der *Wirt heute selbst. || wird | Form von „werden“ | Morgen *wird es wärmer. | Aus der Raupe *wird ein Schmetterling.
Ende | Schluss | Am *Ende des Films mussten alle lachen. | Das Seil hat am *Ende einen Knoten. || Ente | Wasservogel | Die *Ente führt ihre Küken zum Teich. | Auf dem See schwimmt eine *Ente.
Küste | Land direkt am Meer | Die *Küste ist hier sehr felsig. | Vor der *Küste liegt ein altes Wrack. || küsste | Form von „küssen“ | Der Prinz *küsste Dornröschen wach. | Zum Abschied *küsste mich Oma auf die Stirn.
Blüte | Teil einer Pflanze | Die Biene krabbelt in die *Blüte. | Diese *Blüte hat fünf weiße Blätter. || blühte | Form von „blühen“ | Im Garten *blühte der Flieder. | Der Kaktus *blühte zum ersten Mal.
Wagen | Fahrzeug mit Rädern | Vor der Burg steht ein alter *Wagen. | Der Bauer belädt den *Wagen mit Heu. || Waagen | Geräte zum Wiegen | Auf dem Markt wiegen die Händler das Obst mit genauen *Waagen. | Mit diesen *Waagen bestimmte man früher das Gewicht von Gold.
hohl | innen leer | Der alte Baumstamm ist innen *hohl. | Die Schokoladenfigur ist *hohl. || hol | Befehlsform von „holen“ | Bitte *hol die Leiter aus dem Keller! | Lauf los und *hol Hilfe!
Ställe | Gebäude für Tiere | Der Bauer mistet die *Ställe aus. | Pferde und Kühe laufen in ihre *Ställe. || Stelle | Ort, Punkt | An dieser *Stelle ist der Bach flach. | Der Detektiv untersucht die *Stelle am Fenster.
lehrt | Form von „lehren“ (unterrichten) | Meine Tante *lehrt an einer Hochschule. | Ein alter Fischer *lehrt ihn das Segeln. || leert | Form von „leeren“ | Der Postbote *leert den Briefkasten um acht Uhr. | Durstig *leert sie das Glas in einem Zug.
Beeren | kleine Früchte | Die roten *Beeren an diesem Strauch sind giftig. | Aus den *Beeren kochen wir Marmelade. || Bären | große Raubtiere mit dickem Fell | Die *Bären halten Winterruhe. | In Kanada leben viele *Bären.
Uhrzeit | Zeitangabe wie „halb neun“ | Kannst du mir die genaue *Uhrzeit sagen? | Auf dem Ticket stehen Datum und *Uhrzeit. || Urzeit | sehr frühe Zeit der Erde | In der *Urzeit lebten riesige Libellen. | Das Museum zeigt Versteinerungen aus der *Urzeit.
denn | leitet eine Begründung ein | Ich bleibe hier, *denn ich bin müde. | Nimm einen Schirm mit, *denn es regnet gleich. || den | Artikel im Akkusativ | Siehst du *den Reiher dort am Ufer? | Wir nehmen *den nächsten Zug.
im | kurz für „in dem“ | Der Schlüssel steckt noch *im Schloss. | Die Kinder spielen *im Hof. || ihm | Dativ von „er“ | Ich habe *ihm eine Karte geschrieben. | Der Hund folgt *ihm auf Schritt und Tritt.
in | Präposition | Viele Vögel fliegen *in den Süden. | Wir treffen uns *in der Bücherei. || ihn | Akkusativ von „er“ | Ich habe *ihn seit Wochen nicht gesehen. | Die Lehrerin lobt *ihn für seinen Aufsatz.
wenn | leitet eine Bedingung oder Zeitangabe ein | Ruf mich an, *wenn du fertig bist. | Wir bauen eine Burg, *wenn es schneit. || wen | Fragewort im Akkusativ | Für *wen ist dieses Geschenk? | Ich weiß nicht, *wen du meinst.
Schal | wärmt den Hals | Im Winter trage ich einen dicken *Schal. | Dieser *Schal ist aus weicher Wolle. || Schall | alles, was man hören kann | Der *Schall breitet sich in der Luft aus. | Unter Wasser ist der *Schall schneller als in der Luft.
Fund | etwas, das man gefunden hat | Der *Fund im Acker war über tausend Jahre alt. | Der seltene *Fund liegt jetzt im Museum. || Pfund | halbes Kilogramm | Ich hätte gern ein *Pfund Kirschen. | Das Paket wiegt nur ein *Pfund.
Flug | Reise durch die Luft | Der *Flug nach Rom dauert zwei Stunden. | Unser *Flug hat Verspätung. || Pflug | Gerät für den Acker | Früher zogen Ochsen den *Pflug. | Der *Pflug lockert die Erde auf dem Feld.
Ofen | Gerät zum Heizen oder Backen | Der Kuchen ist noch im *Ofen. | Im *Ofen knistert das Holz. || offen | nicht geschlossen | Das Fenster steht *offen. | Die Tür war die ganze Nacht *offen.
Höhle | Hohlraum im Fels | In der *Höhle hängen Fledermäuse. | Die Forscher betreten die *Höhle mit Lampen. || Hölle | Gegenteil von Himmel | Zum Hüpfspiel Himmel und *Hölle braucht man Kreide. | Ohne Wasser war die Wüste die reinste *Hölle.
Hüte | Kopfbedeckungen | Die Zauberer tragen spitze *Hüte. | Im Schaufenster liegen drei *Hüte. || Hütte | kleines, einfaches Haus | Wir übernachten in einer *Hütte in den Bergen. | Die *Hütte hat keinen Strom.
Schiff | großes Wasserfahrzeug | Das *Schiff legt im Hafen an. | Auf dem *Schiff arbeiten dreißig Matrosen. || schief | nicht gerade | Das Bild an der Wand hängt *schief. | Der berühmte Turm steht *schief.
Beet | bepflanztes Stück Garten | Im *Beet wachsen Radieschen. | Sie jätet das Unkraut im *Beet. || Bett | Möbelstück zum Schlafen | Nach dem Ausflug fiel er müde ins *Bett. | Mein *Bett ist frisch bezogen.
lies | Befehlsform von „lesen“ | Bitte *lies den Text noch einmal! | Komm her und *lies mir etwas vor! || ließ | Form von „lassen“ | Er *ließ die Tür offen. | Am Strand *ließ sie ihren Drachen steigen.
reisen | unterwegs sein, Urlaub machen | Im Sommer *reisen wir nach Schweden. | Viele Störche *reisen im Herbst in den Süden. || reißen | kaputtgehen, zerren | Dünne Fäden *reißen schnell. | Die Seile *reißen, wenn der Sturm noch stärker wird.
Masse | Größe, die man in Kilogramm misst, oder zähe Mischung | Die *Masse des Steins beträgt zwei Kilogramm. | Aus Mehl und Eiern entsteht eine zähe *Masse. || Maße | Länge, Breite und Höhe | Die *Maße des Zimmers stehen auf dem Plan. | Für das neue Regal brauchen wir die genauen *Maße der Wand.
Grad | Einheit für Wärme und Winkel | Heute sind es dreißig *Grad. | Ein rechter Winkel hat neunzig *Grad. || Grat | schmaler Rücken eines Berges | Der Wanderweg führt über einen schmalen *Grat. | Auf dem *Grat des Berges weht ein starker Wind.
Bund | Bündel oder Vereinigung | Auf dem Tisch liegt ein *Bund Petersilie. | Die drei Städte schlossen einen *Bund gegen ihre Feinde. || bunt | mit vielen Farben | Im Herbst sind die Blätter *bunt. | Das Gefieder des Papageis ist *bunt.
`;

  D.SILBEN = `
@a
Kin-der Gar-ten Son-ne Blu-men Bru-der Win-ter Fel-sen Mor-gen Hun-ger Kar-ten Kel-ler Tel-ler Him-mel Num-mer Was-ser Mut-ter
Bag-ger Rit-ter Som-mer Stun-de Wol-ken Zir-kus Wel-len Trep-pe Sup-pe Lam-pe Kof-fer Hef-te Na-se Ha-se Bie-ne Wie-se Ker-ze
Pflan-zen On-kel Man-tel Nu-deln Vö-gel Scha-fe hel-fen lau-fen schla-fen sam-meln klet-tern brum-men Pau-se Tier-park Kar-ton
Klip-pen Ren-nen Räu-ber Kräu-ter Schif-fe Schat-ten Wo-chen Möh-ren Af-fen
@b
Ba-na-ne Kro-ko-dil Scho-ko-la-de Te-le-fon Ka-nin-chen Me-lo-die Ma-schi-ne Ma-schi-nen Pi-ra-ten Po-li-zei Ka-me-ra Ka-len-der
To-ma-ten Trom-pe-te Kar-tof-feln Li-mo-na-de La-wi-ne Kan-ti-ne Me-di-zin Se-kun-den Pro-fes-sor Mu-se-um Ro-si-nen Bat-te-rie
Pla-ne-ten Ka-pi-tän Ka-pi-tä-nin Ka-pel-le Ka-rus-sell Prin-zes-sin De-tek-tiv Ge-mü-se Ge-wit-ter Ge-bäu-de Ge-schich-ten
Schmet-ter-ling Lö-wen-zahn Fa-sa-ne Sa-la-man-der Re-gen-bo-gen Ele-fan-ten Amei-sen Ma-ra-thon Pa-pa-gei Mo-to-ren Ma-ne-ge
Leh-re-rin Läu-fe-rin Füh-re-rin Nach-ba-rin Schü-le-rin Bä-cke-rin Ver-käu-fer Ver-käu-fe-rin Zau-be-rer Wan-de-rung Be-we-gung
Schau-spie-ler
@c
Zu-cker Bä-cker We-cker Brü-cke De-cke Schne-cke Schne-cken Ja-cken Rü-cken pa-cken me-ckert tro-cken ma-chen la-chen Ku-chen
ko-chen su-chen Dra-che krie-chen Ta-sche Fla-sche Fi-sche Mu-scheln wa-schen Stra-ße Fü-ße drau-ßen hei-ßen Aus-rei-ßer grü-ßen
gie-ßen Kat-ze Müt-ze sit-zen Spat-zen Pfüt-zen set-zen Schnit-zel Trop-fen klop-fen schimp-fen Karp-fen Zap-fen Kis-te Fens-ter
Schwes-ter Pfos-ten ges-tern Meis-ter Hams-ter Förs-ter Fin-ger sin-gen Zei-tung jun-gen Lö-sung Hei-zung Prü-fung Rüs-tun-gen
Kreu-zung Wes-pe Gärt-ner Künst-ler Mäd-chen Bröt-chen Schrau-be Gip-fel Äp-feln
@d
Haus-auf-ga-be Don-ners-tag Nach-mit-tag Sonn-tag Mon-tag Sams-tag Mit-tag Werk-statt Werk-zeug Zahn-arzt Kühl-schrank Fahr-rad
Fahr-rä-der Früh-stück Früh-ling Früh-jahr Mur-mel-tier Mur-mel-tie-re Spei-se-wa-gen Schul-gar-ten Schul-fest Schul-hof
Schul-lei-ter Flug-zeug Ge-burts-tag Re-gen-schirm Re-gen-wald Hand-schu-he Schild-krö-te Gieß-kan-ne Rat-haus Klas-sen-fahrt
Ta-schen-lam-pe Ver-spä-tung ver-ges-sen be-kom-men ent-de-cken er-zäh-len ver-schlie-ßen ver-schwin-det Wohn-zim-mer See-hun-de
Schnee-mann Kunst-werk Schatz-kar-te Fla-schen-post Heim-weg Floh-markt Fest-platz Markt-platz Bahn-hof Bahn-steig Brief-trä-ger
Erd-bee-ren Erd-beer-ku-chen Fuß-bo-den Fuß-ball-spiel Fuß-mat-te Baum-haus Turn-hal-le Hal-len-bad Ruck-sack Stein-schlag
Tisch-ler Haus-meis-ter Dach-bo-den Leucht-turm Wett-lauf Freund-schaft Mann-schaft Krank-heit Dun-kel-heit Kind-heit Schön-heit
Wahr-heit Ehr-lich-keit Tap-fer-keit Feuch-tig-keit Hoff-nung Ge-heim-nis Rei-se-ta-sche Spiel-ka-me-rad Un-ter-was-ser-welt
Nach-tisch Bür-ger-meis-ter Post-kar-te Trink-fla-sche Zeit-ma-schi-ne Som-mer-fe-ri-en Stahl-trä-ger Zug-fahrt Kö-nig-reich
Tier-ärz-tin
@e
all-mäh-lich un-ge-fähr zu-sam-men zu-rück vor-sich-tig plötz-lich täg-lich herr-lich fröh-lich fröh-li-che ziem-lich end-lich
ei-gent-lich lang-wei-lig neu-gie-rig zu-frie-den un-ru-hig un-be-quem un-sicht-bar un-ter-su-chen un-ter-sucht über-rascht
über-nimmt be-lohn-te be-grüß-te be-ginnt be-setzt ge-fun-den ge-won-nen ge-stoh-len ver-steckt ver-kauft ver-las-sen er-klärt
er-klär-te er-zählt er-zähl-ten ent-deckt ent-deck-ten spiel-te spiel-ten rann-te klet-ter-te flat-ter-te knab-ber-te kämpf-te
schnapp-te steck-te klatsch-te klatsch-ten pus-te-te muss-ten woll-te woll-ten konn-te lach-te such-ten mach-te schenk-te wäh-rend
nie-mand Jah-ren gro-ßen gro-ße klei-ne klei-ner gan-zen letz-ten Mün-zen Fah-nen Bret-tern Bret-ter Plät-ze Räu-me Blät-ter
Bäu-men Wäl-der Bän-der Dä-chern Gäs-te Glä-ser Män-ner Waf-feln Bie-nen Gän-se Stie-fel Kis-sen Schlüs-sel Mes-ser Nüs-se Klas-se
Fäs-ser Kes-sel Kas-se Tas-se Rüs-sel Spie-le Zwie-beln Ur-laub Um-zug Auf-zug Aus-flug Be-such Ver-such Er-folg Ge-räusch
Ge-schäft Ge-fühl
`;

  D.GROSSKLEIN = `
Freundschaft | befreundet, freundlich, unfreundlich
Gesundheit | gesund, ungesund, kerngesund
Wahrheit | wahr, wahrhaftig, unwahr
Hoffnung | hofft, hoffentlich, hoffnungslos
Ehrlichkeit | ehrlich, ehrt, geehrt
Gefahr | gefährdet, gefährlich, ungefährlich
Erlebnis | erlebt, erlebst, miterlebt
Reichtum | reichlich, bereichert, reichhaltig
Zeugnis | bezeugt, bezeugst, überzeugt
Dunkelheit | verdunkelt, stockdunkel, abgedunkelt
Eigenschaft | eigentlich, eigensinnig, eigenhändig
Rettung | rettet, gerettet, rettest
Schönheit | schön, verschönert, wunderschön
Kindheit | kindlich, kindisch, kinderlos
Mannschaft | männlich, bemannt, mannshoch
Irrtum | irrt, irrtümlich, irrte
Geheimnis | geheim, geheimnisvoll, verheimlicht
Erfindung | erfindet, erfunden, erfinderisch
Traurigkeit | traurig, trauert, betrauert
Verspätung | verspätet, spät, spätestens
Sauberkeit | sauber, säubert, unsauber
Bewegung | bewegt, beweglich, unbeweglich
Verwandtschaft | verwandt, verwandtschaftlich, blutsverwandt
Erlaubnis | erlaubt, erlaubst, unerlaubt
Eigentum | eigenartig, eigentlich, geeignet
Krankheit | krank, erkrankt, kränklich
Übung | übt, geübt, ungeübt
Fröhlichkeit | fröhlich, froh, heilfroh
Ergebnis | ergibt, ergab, ergebnislos
Leidenschaft | leidenschaftlich, leidet, leidenschaftslos
Müdigkeit | ermüdet, unermüdlich, übermüdet
Höflichkeit | höflich, unhöflich, höflicherweise
Wachstum | wächst, bewachsen, gewachsen
Meinung | meint, gemeint, meinte
Pünktlichkeit | pünktlich, unpünktlich, überpünktlich
Hindernis | hindert, verhindert, hinderlich
Sicherheit | sicher, unsicher, versichert
Landschaft | landet, ländlich, landete
Rechnung | rechnet, berechnet, ausgerechnet
Langsamkeit | langsam, verlangsamt, längst
`;
})();
