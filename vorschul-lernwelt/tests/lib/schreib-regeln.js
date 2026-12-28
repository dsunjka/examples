/* Unabhängiger Prüfer für die „Schreib-Schmiede“ (js/games/klasse4/schreib-tasks.js).
   Diese Datei benutzt weder schreib-daten.js noch schreib-kern.js. Sie liest den fertigen Satz Wort für Wort und hat:
     – eigene Verbformen (Regelkonjugator und zweite Liste starker Verben aus tests/lib/verben-regeln.js, dazu eine eigene Ergänzung unten),
     – einen eigenen Zerleger: Teilsätze an Kommas und Bindewörtern, Satzglieder vor dem Verb zählen, Verbstellung, Kommas, Zahl von Person und Verb,
     – einen eigenen Leser für wörtliche Rede (zwei erlaubte Baupläne).
   Die Wortliste nennt nur Grundformen, damit der Prüfer Verben erkennt; die Formen bildet er selbst.
   check(satz, { rede: true }) → Liste der Verstöße (leer = nichts gefunden). Er prüft Bau und Zeichen, nicht den Sinn. */
const R = require('./verben-regeln');

/* ---------------- Verben ---------------- */
/* starke Verben, die in der zweiten Liste fehlen: Grundform er-Form Vergangenheit Partizip Hilfsverb */
const STARK = `frieren friert fror gefroren h | hängen hängt hing gehangen h | schmelzen schmilzt schmolz geschmolzen s | betreten betritt betrat betreten h | verschlafen verschläft verschlief verschlafen h
pfeifen pfeift pfiff gepfiffen h | zerbrechen zerbricht zerbrach zerbrochen s | verlassen verlässt verließ verlassen h | heben hebt hob gehoben h | verbinden verbindet verband verbunden h
beschreiben beschreibt beschrieb beschrieben h | bieten bietet bot geboten h | reiben reibt rieb gerieben h | laden lädt lud geladen h | blasen bläst blies geblasen h | graben gräbt grub gegraben h
vergraben vergräbt vergrub vergraben h | streichen streicht strich gestrichen h | wiegen wiegt wog gewogen h | verschwinden verschwindet verschwand verschwunden s | fliehen flieht floh geflohen s
greifen greift griff gegriffen h | vergleichen vergleicht verglich verglichen h | dringen dringt drang gedrungen s | brechen bricht brach gebrochen h | schreiten schreitet schritt geschritten s
erklingen erklingt erklang erklungen s | stechen sticht stach gestochen h | erlöschen erlischt erlosch erloschen s | entwerfen entwirft entwarf entworfen h | kriechen kriecht kroch gekrochen s
gleiten gleitet glitt geglitten s | stehlen stiehlt stahl gestohlen h | schweigen schweigt schwieg geschwiegen h | schleichen schleicht schlich geschlichen s | schreien schreit schrie geschrien h
übersehen übersieht übersah übersehen h | überfliegen überfliegt überflog überflogen h | verschlingen verschlingt verschlang verschlungen h | befehlen befiehlt befahl befohlen h | verraten verrät verriet verraten h
widersprechen widerspricht widersprach widersprochen h | verbieten verbietet verbot verboten h | braten brät briet gebraten h | zerschlagen zerschlägt zerschlug zerschlagen h | unternehmen unternimmt unternahm unternommen h
flechten flicht flocht geflochten h | schlingen schlingt schlang geschlungen h | raten rät riet geraten h | reiten reitet ritt geritten s | streiten streitet stritt gestritten h | messen misst maß gemessen h
sterben stirbt starb gestorben s | gefrieren gefriert gefror gefroren s | erscheinen erscheint erschien erschienen s | entkommen entkommt entkam entkommen s | erschrecken erschrickt erschrak erschrocken s
schießen schießt schoss geschossen h | reißen reißt riss gerissen h | genießen genießt genoss genossen h | stoßen stößt stieß gestoßen b | zerreißen zerreißt zerriss zerrissen h | schmeißen schmeißt schmiss geschmissen h
gefallen gefällt gefiel gefallen h | leihen leiht lieh geliehen h | beißen beißt biss gebissen h | waschen wäscht wusch gewaschen h | brennen brennt brannte gebrannt h | erkennen erkennt erkannte erkannt h | sprießen sprießt spross gesprossen s | melken melkt melkte gemolken h | backen backt backte gebacken h | mahlen mahlt mahlte gemahlen h | salzen salzt salzte gesalzen h | spalten spaltet spaltete gespalten h`;
const EXTRA = new Map(STARK.split(/[|\n]/).map((z) => z.trim().split(/\s+/)).filter((z) => z.length === 5).map((z) => [z[0], z]));
const NOCH = { hängen: ['hängte'], backen: ['bäckt', 'buk'], braten: ['bratet'], flechten: ['flechtet'], erlöschen: ['löscht'], saugen: ['sog'], melken: ['molk'], hauen: ['hieb'], glimmen: ['glomm'], weben: ['wob'], triefen: ['troff'], schnauben: ['schnob'], stecken: ['stak'] };
/* „.“ trennt die Vorsilbe ab */
const VERBEN = `
ab.decken ab.fahren ab.sagen ab.schalten ab.schließen ab.schmecken ab.schneiden ab.schrecken ab.sperren ab.spritzen ab.trocknen ackern an.binden an.fangen an.funkeln an.gehen an.halten
an.knipsen an.knoten an.kommen an.legen an.lächeln an.machen an.malen an.pfeifen an.rufen an.schalten an.schauen an.schneiden an.sehen an.springen an.starren an.stecken an.ziehen an.zünden
angeln antworten arbeiten auf.bauen auf.brühen auf.essen auf.fädeln auf.führen auf.gehen auf.hängen auf.hören auf.kleben auf.machen auf.nehmen auf.pumpen auf.reißen auf.räumen auf.schreiben
auf.setzen auf.spießen auf.springen auf.stehen auf.steigen auf.stellen auf.streuen auf.tauchen auf.wachen auf.wischen auf.wärmen auf.ziehen aus.arbeiten aus.bauen aus.blasen aus.breiten
aus.fallen aus.gehen aus.hecken aus.losen aus.machen aus.misten aus.reißen aus.rollen aus.ruhen aus.rutschen aus.schalten aus.steigen aus.waschen aus.ziehen backen baden balancieren basteln
bauen bearbeiten beaufsichtigen befehlen befestigen befeuchten befragen beginnen begutachten behaupten beichten bekommen bekämpfen bellen bemalen bemerken beobachten berichten beruhigen
beschmutzen beschreiben beseitigen besichtigen besiegen bestaunen bestellen besuchen beteuern betrachten betreten betteln bewachen bewegen bewundern bewässern bezahlen bibbern bieten binden
bitten blasen bleiben blenden blicken blinken blinzeln blitzen blockieren bluten blühen bohren brabbeln branden braten brauchen brausen brechen bremsen brennen bringen brodeln brummen brühen
brüllen buddeln bummeln bürsten da.stehen dampfen danken darüber.streuen dauern dazu.gießen decken denken dichten donnern drehen dringen drohen drucken drängen dröhnen drücken duften dämpfen
dösen dümpeln dürfen düsen eilen ein.fahren ein.fetten ein.gießen ein.kochen ein.laden ein.laufen ein.packen ein.reiben ein.rühren ein.sammeln ein.schalten ein.schlafen ein.schlagen
ein.seifen ein.setzen ein.stecken ein.steigen ein.studieren enden entdecken entfernen entgegnen entkommen entwerfen entzünden erblicken erhitzen erkennen erklingen erklären erkundigen
erledigen erlöschen ermahnen ermutigen ernten erreichen errichten erscheinen erschrecken erspähen erstarren erstellen ersticken erwidern erwärmen erzählen eröffnen essen explodieren fahren
fallen falten fangen fassen fauchen faulenzen fegen feiern fest.binden fest.schrauben fiepen finden fixieren flackern flanieren flechten flehen flicken fliegen fliehen flimmern flitzen
fluchen flüchten flüstern folgen fordern formen fotografieren fragen fressen freuen frieren funkeln futtern fädeln fühlen führen füllen füttern galoppieren geben gefrieren gehen genießen
gewinnen gleiten glimmen glitschen glitzern glotzen gluckern glucksen glänzen glätten glühen graben grapschen gratulieren greifen grillen grollen grummeln grunzen grölen gucken gähnen haben
hacken hageln halten hasten hauchen heben hecheln heim.fahren heim.kehren helfen heran.kommen heraus.heben heraus.hüpfen heraus.spritzen heraus.ziehen herein.kommen herunter.kommen hetzen
heulen hin.stellen hinaus.laufen hinaus.schauen hinein.gießen hinein.legen hinken hinterher.winken holen hoppeln hopsen humpeln huschen husten häkeln hämmern hängen hören hüpfen inspizieren
jagen jammern japsen jaulen johlen jonglieren jubeln jubilieren kaputt.machen kauen kaufen kennen kennen.lernen keuchen kichern kippen klagen klappern klatschen klauen kleben klein.machen
klein.schneiden klettern klingeln klingen klirren klopfen knabbern knacken knallen knarren knattern kneten knicken knipsen knistern knoten knurren knüpfen kochen kommen kosten krabbeln
krachen krakeln kratzen kraxeln kreischen kreisen kriechen kritzeln krächzen kuscheln können lachen laden lagern lallen landen lassen latschen laufen lauschen leben lecken leeren legen
leimen lenken lernen lesen leuchten liegen linsen loben lodern los.fahren los.rennen lugen lutschen lächeln lärmen läuten löffeln löschen lösen machen mahlen mahnen malen mampfen marschieren
maulen meckern meinen melden melken messen miauen mischen mit.kommen mit.nehmen mit.singen mit.spielen mit.teilen mopsen munkeln murmeln murren musizieren mustern mähen mögen mümmeln müssen
verzehren spotten spionieren wackeln flitzen kullern knabbern erklären futtern verdrücken
nagen naschen nass.machen necken nehmen nieseln niesen nippen notieren nuscheln nähen nörgeln packen parken passen patschen peitschen pfeffern pfeifen pflanzen pflücken piepsen pirschen
planen plappern platschen platzieren plaudern plumpsen plätschern plündern pochen polstern poltern prahlen prasseln preschen proben probieren protestieren protzen prusten prüfen purzeln
pusten putzen qualmen quasseln quatschen quieken quietschen rackern rammen rascheln rasen rasten raten rattern raunen rauschen rechnen reden regnen reimen reinigen reiten reißen rennen
reparieren retten riechen rieseln robben rollen rosten rudern rufen ruhen rupfen rutschen röhren rühren rütteln sagen salzen sammeln satteln sauber.machen saugen sausen schallen scharren
schauen schaufeln schaukeln scheinen schenken scheppern scherzen schieben schielen schießen schimmern schimpfen schlabbern schlafen schlagen schlecken schleichen schlemmen schlendern
schleppen schleudern schlingen schlittern schlottern schluchzen schlummern schlurfen schlüpfen schlürfen schmatzen schmausen schmeißen schmelzen schmerzen schmettern schmieden schmieren
schmunzeln schmökern schnappen schnarchen schnattern schnauben schnaufen schneiden schneidern schneien schnellen schnitzen schnurren schnüren schreiben schreien schreiten schubsen schuften
schwabbeln schwanken schwatzen schweben schweigen schwimmen schwärmen schälen schütten schützen segeln sehen sein setzen seufzen sichten singen sinken sitzen sollen sortieren spalten sparen
spazieren speisen sperren spielen sprechen sprengen sprießen springen sprinten spritzen spucken spurten spähen spülen staksen stammeln stampfen stapeln stapfen starren starten staunen
stechen stecken stecken.bleiben stehen stehlen steigen stellen stelzen sterben steuern stibitzen stieren stolpern stolzieren stottern stoßen strahlen strampeln straucheln streicheln
streichen streiten streuen stricken strömen studieren stöhnen stürmen stürzen suchen summen sägen säubern säuseln tafeln tanken tanzen tappen tapsen tasten tauchen taumeln tauschen teilen
telefonieren testen tippeln tippen toben tollen torkeln tosen traben tragen trainieren trampeln treffen trinken trippeln trocknen trommeln tropfen trotten trudeln trällern tränken trödeln
tröpfeln trösten tuckern turnen tuscheln tänzeln tönen um.fallen um.stürzen um.werfen umarmen unter.gehen unternehmen untersuchen veranstalten verbeugen verbieten verbinden verdrücken
verfassen vergessen vergleichen vergraben vergrößern verhaften verirren verkaufen verkünden verkürzen verlangen verlassen verletzen verlieren verlängern verpassen verputzen verraten
verrühren verschlafen verschlingen verschwinden verschütten verspeisen verstecken verstehen verstummen versöhnen verteilen vertilgen vertrocknen verursachen verwechseln verwelken
vor.bereiten vor.heizen vor.lesen vorbei.rennen wabbeln wachsen wackeln wandern wanken warnen warten waschen waten watscheln weben wechseln wedeln weg.fliegen weg.laufen weg.machen
weg.wischen wehen weinen weiter.spielen welken werden werfen wickeln widersprechen wiegen wiehern wimmern winseln wirbeln wischen wispern wissen wittern wollen wuseln wählen wärmen wässern
würfeln würzen wüten zeichnen zeigen zerbrechen zerdeppern zerkleinern zerreißen zerren zerschlagen zerstören zersägen ziehen zimmern zischen zittern zockeln zu.bereiten zu.fallen zu.hören zu.kleben
zu.machen zu.schneiden zu.sägen zuckeln zucken zupfen zurück.bringen zurück.fahren zusammen.nageln zusammen.stecken zweifeln zwitschern zählen züchten ächzen ändern äußern öffnen ölen üben
überfliegen überholen übernachten überqueren überraschen überschwemmen übersehen überwachen`.trim().split(/\s+/);
const SEIN = { sein: ['bin', 'bist', 'ist', 'sind', 'seid', 'sind'], haben: ['habe', 'hast', 'hat', 'haben', 'habt', 'haben'], werden: ['werde', 'wirst', 'wird', 'werden', 'werdet', 'werden'] };
const SEINPT = { sein: ['war', 'warst', 'war', 'waren', 'wart', 'waren'], haben: ['hatte', 'hattest', 'hatte', 'hatten', 'hattet', 'hatten'], werden: ['wurde', 'wurdest', 'wurde', 'wurden', 'wurdet', 'wurden'] };
const MODAL = { können: ['kann', 'konnte'], müssen: ['muss', 'musste'], dürfen: ['darf', 'durfte'], wollen: ['will', 'wollte'], sollen: ['soll', 'sollte'], mögen: ['mag', 'mochte'] };
VERBEN.push('bellen', 'schütteln', 'beugen', 'reifen');
const OHNEVOR = /^(bellen|beten|betteln|beugen|beben|bewegen|beben|erben|ernten|gehen|geben|geigen|gelten|umarmen|gestehen)$/; // „be“, „er“, „ge“ gehören hier zum Stamm
EXTRA.forEach((z, inf) => { if (!VERBEN.includes(inf)) VERBEN.push(inf); });
const FIN = new Map(); // Form → Menge der Personen 0..5
const PARTIZIP = new Set();
const BEFEHL = new Set();
const VORSILBE = new Set();
const form = (f, p) => { if (!f) return; if (!FIN.has(f)) FIN.set(f, new Set()); FIN.get(f).add(p); };
const NEBEN = new Map(); // zusammengeschriebene Form im Nebensatz: „mitnimmt“
VERBEN.forEach((w) => {
  const [pre, base] = w.includes('.') ? w.split('.') : ['', w];
  if (pre) VORSILBE.add(pre);
  let pr, pt, pii;
  if (SEIN[base]) { pr = SEIN[base]; pt = SEINPT[base]; pii = { sein: 'gewesen', haben: 'gehabt', werden: 'geworden' }[base]; } else if (MODAL[base]) {
    const [a, b] = MODAL[base]; pr = [a, a.replace(/s$/, '') + 'st', a, base, null, base]; pt = [b, b + 'st', b, b + 'n', b + 't', b + 'n']; pii = null;
  } else if (EXTRA.has(base)) {
    const [, er, p3, p2] = EXTRA.get(base), st = base.replace(/en$/, ''), weich = /e$/.test(p3);
    const du = /[sßxz]t$/.test(er) && !/scht$/.test(er) ? er : /[dt]$/.test(st) && !/et$/.test(er) ? er.replace(/t$/, '') + (/dt?$/.test(er) ? 'st' : 'tst') : er.replace(/t$/, 'st');
    pr = [st + 'e', du, er, base, null, base]; pt = [p3, null, p3, p3 + (weich ? 'n' : 'en'), null, p3 + (weich ? 'n' : 'en')]; pii = p2;
  } else { const c = R.conj(base, { kind: /^(be|er|ver|zer|ent|ge|über|unter|um|wider)/.test(base) && (!OHNEVOR.test(base) || base === 'bewegen' || base === 'umarmen') || /ieren$/.test(base) ? 'u' : '' }); pr = c.pr; pt = c.pt; pii = c.pii; }
  const stamm = base.replace(/e?n$/, ''), kurz = !SEIN[base] && pr[2] && /e/.test(stamm.replace(/^(be|ge|er|ver|zer|ent)/, '')) && /i/.test(pr[2]) && !/i/.test(stamm) ? pr[2].replace(/t$/, '') : '';
  if (kurz) BEFEHL.add(kurz); else { BEFEHL.add(stamm); BEFEHL.add(stamm + 'e'); if (/[^aeiou]n$/.test(stamm + 'n') && /(ern|eln)$/.test(base)) BEFEHL.add(base.replace(/e(.)n$/, '$1e')); }
  const nimm = (f, p) => { form(f, p); if (pre && f) { if (!NEBEN.has(pre + f)) NEBEN.set(pre + f, new Set()); NEBEN.get(pre + f).add(p); } };
  pr.forEach(nimm); pt.forEach(nimm);
  (NOCH[base] || []).forEach((f) => { nimm(f, 2); if (!/t$/.test(f)) { nimm(f, 0); nimm(f + 'en', 5); nimm(f + 'en', 3); } });
  if (pii) { PARTIZIP.add(pii); PARTIZIP.add(pre + pii); }
});
['gebacken', 'gehangen', 'gehängt', 'gehauen', 'gemelkt', 'gemolken', 'erschreckt', 'geschreckt', 'gemahlen', 'gesalzen', 'gespalten', 'gewebt', 'gewogen', 'gewiegt', 'geschmolzen'].forEach((x) => { PARTIZIP.add(x); VORSILBE.forEach((v) => PARTIZIP.add(v + x)); });
// Wörter, die im Satz fast immer etwas anderes sind als ein gebeugtes Verb
['laut', 'weiß', 'weit', 'feste', 'leise', 'eigene', 'alte', 'warme', 'heute', 'bitte', 'müde', 'leere', 'faule', 'tiefe', 'reifen', 'glatte', 'trockene', 'schwanken', 'lose', 'lachen', 'reine', 'dichte', 'gut', 'hell', 'ruhe', 'schnelle', 'nasse', 'saubere', 'meine', 'sicher', 'plane', 'starken', 'starke', 'rasen', 'schon'].forEach((x) => { const s = FIN.get(x); if (s) { s.delete(0); if (!s.size || (s.size === 1 && s.has(1))) FIN.delete(x); } });

/* ---------------- Wörter ---------------- */
const menge = (s) => new Set(s.trim().split(/\s+/));
const PRAEP = menge('in im ins an am ans auf aufs aus bei beim bis durch durchs für gegen hinter hinterm hinters mit nach neben ohne seit über überm übers um unter unterm unters von vom vor vorm vors während wegen zu zum zur zwischen entlang gegenüber statt trotz');
const ARTIKEL = menge('der die das den dem des ein eine einen einem einer eines kein keine keinen keinem keiner mein meine meinen meinem meiner dein deine deinen deinem deiner sein seine seinen seinem seiner seines ihr ihre ihren ihrem ihrer ihres unser unsere unseren unserem unserer euer eure euren jeder jede jedes jeden jedem dieser diese dieses diesen diesem alle viele einige mehrere wenige beide zwei drei vier fünf sechs sieben acht neun zehn elf zwölf fünfzehn zwanzig fünfundzwanzig dreißig vierzig fünfundvierzig fünfzig hundert');
/* nach diesen Wörtern folgt ein zweites Nomen ohne Komma */
const MASS = menge('Familie Klasse Liter Säcke Schwarm Schluck Flasche Stück Tüte Glas Becher Kugeln Teller Tasse Schale Paar Korb Eimer Sack Haufen Kilo Löffel Scheibe Scheiben Uhr Meter Rudel Strauß Bund Kiste Dose Packung');
const FUERWORT = menge('ich du er sie es wir man niemand jemand alles nichts etwas ihn ihm ihnen mich mir dich dir uns euch sich wer was das');
const WERFORM = menge('ich du er sie es wir man niemand jemand alles nichts wer was');
const SUB = menge('weil obwohl damit wenn als während bevor nachdem dass da ob');
const NAMEN = menge('Tom Mia Ben Lena Emma Paul Nele Max Finn Lea Jonas Sophie Leon Anna Tim Mama Papa Oma Opa Omas Toms Lenas Pauls Emmas Neles');
[...NAMEN].forEach((n) => { if (!/s$/.test(n)) NAMEN.add(n + 's'); });
const ZAHL = menge('zwei drei vier fünf sechs sieben acht neun zehn elf zwölf alle viele einige mehrere beide hundert zwanzig');
/* Nomen, die mit „die, meine, seine, ihre“ in der Mehrzahl stehen */
const MEHRZAHL = menge(`Kinder Bienen Affen Blätter Wanderer Rosen Schüler Forscher Zwillinge Gäste Eltern Enten Autos Fans Leute Diebe Bauarbeiter Räder Kleinen Familien Taucher Hunde Freunde Nachbarn Mädchen Jungen Zuschauer Spieler Piraten Schwestern Brüder Pferde
Katzen Vögel Kühe Schafe Ohren Haare Schuhe Beine Augen Stacheln Stiefel Hände Großeltern Handwerker Musiker Feuerwehrleute Pfadfinder Lehrer Fische Ritter Räuber Sterne Mannschaften Badegäste Gärtner Tauschbörsen Wellen Glocken Wölfe Fledermäuse Mäuse Frösche Kerzen Lichter Scheiben Sänger Helme Radhelme Schülerinnen Hausaufgaben Kartoffeln Reifen Touristen Clowns Artisten Ameisen Dinosaurier Eichhörnchen Eulen Hühner Bagger Bäume Büsche Köche Maler Kameraden Fahrer Fensterläden Türen`);
/* mehrteilige Angaben, die zusammen ein Satzglied sind */
const FEST = ['zum beispiel', 'als erstes', 'als zweites', 'als nächstes', 'auf einmal', 'kurz darauf', 'gleich darauf', 'bald darauf', 'kurz danach', 'gleich danach', 'kurz drauf', 'zu guter letzt', 'ganz zum schluss', 'zum schluss', 'zum glück', 'zum abschluss', 'heute morgen', 'heute nacht', 'heute abend', 'gestern abend', 'gestern morgen', 'morgen früh', 'immer noch', 'schon wieder', 'noch einmal', 'noch immer', 'früh am morgen', 'im anschluss', 'im nächsten moment', 'mit einem mal', 'von da an', 'nur selten', 'dann erst', 'und dann', 'mitten in', 'spät am abend', 'meiner meinung nach', 'unserer meinung nach', 'später am tag', 'so schnell', 'plötzlich aber', 'weit weg', 'kurz vor', 'wie aus dem nichts', 'aus heiterem himmel', 'ganz plötzlich', 'dann plötzlich'].map((x) => x.split(' '));

/* sehen wie gebeugte Eigenschaftswörter aus, sind aber keine */
const KEINEIG = menge('dann dort dadurch damit da hier etwas deswegen heute gestern morgen gern gerne unten oben hinten vorn selten zusammen immer wieder weiter später früher aber oder hinter über unter außer eben gerade bitte alle beide lieber leider immer trotzdem außerdem daher nieder dunkler');
/* knüpfen einen Hauptsatz an; danach kommt sofort das Verb */
const FOLGEWORT = menge('deshalb deswegen darum daher trotzdem');
/* Umstandswörter am Satzanfang: groß geschrieben, aber kein Nomen */
const VORN = menge('ganz völlig nur immer sehr so laut nun jetzt sofort später danach dann zuerst zuletzt anschließend schließlich daraufhin endlich plötzlich leise schnell langsam lange kurz heute gestern morgen oft dort hier draußen drinnen überall leider wieder bald vorher nachher wenig etwas direkt erstaunlich gierig gründlich neugierig vorsichtig heimlich');
const WILL = /^(kann|kannst|konnte|muss|musst|musste|müssen|will|wollte|darf|durfte|soll|sollst|sollte|solltest|sollen)$/;
const HILF = /^(habe|hast|hat|haben|hatte|hatten|bin|bist|ist|sind|war|waren)$/;
const zerlege = (s) => (s.match(/[A-Za-zÄÖÜäöüß0-9’'-]+(?:\.\d+)?|[,.:!?„“]/g) || []);
const gross = (w) => /^[A-ZÄÖÜ]/.test(w);
const finit = (w, sub) => FIN.has(w) || (sub && NEBEN.has(w));

/** Ein Satzglied ab i lesen → { bis, art: 'NP'|'PP'|'PR'|'ADV', w } oder null */
function glied(T, i) {
  const w = T[i];
  if (w == null || /^([,.:!?]|und|aber|denn|oder|sowie|sondern)$/.test(w)) return null;
  const k = w.toLowerCase();
  const fest = FEST.filter((f) => f.every((x, j) => T[i + j] != null && T[i + j].toLowerCase() === x)).sort((a, b) => b.length - a.length)[0];
  if (fest) { let j = i + fest.length; if (fest[0] === 'mitten' || (fest[0] === 'kurz' && fest[1] === 'vor')) { const g = nomen(T, j); if (g) j = g; } return { bis: j, art: 'ADV', w: T.slice(i, j) }; }
  if (k === 'als' && T[i + 1] && gross(T[i + 1]) && !NAMEN.has(T[i + 1])) return { bis: i + 2, art: 'ADV', w: T.slice(i, i + 2) }; // als Letzter
  if (k === 'zu' && T[i + 1] && /^[a-zäöü]/.test(T[i + 1]) && !ARTIKEL.has(T[i + 1]) && !FUERWORT.has(T[i + 1])) return { bis: i + 2, art: 'ADV', w: T.slice(i, i + 2) };
  if (PRAEP.has(k) && !(i === 0 && NAMEN.has(w))) {
    let j = i + 1;
    if (T[j] && PRAEP.has(T[j].toLowerCase())) j++; // bis zum
    const n = nomen(T, j);
    if (n) return { bis: n, art: 'PP', w: T.slice(i, n) };
    if (T[j] && (FUERWORT.has(T[j].toLowerCase()) || /^(selbst|allein|gestern|heute|vorn|oben|unten|hinten|dort|draußen|allein|weitem)$/.test(T[j]))) return { bis: j + 1, art: 'PP', w: T.slice(i, j + 1) };
    return { bis: i + 1, art: 'ADV', w: [w] };
  }
  if (k === 'etwas' && /^(später|danach|weiter)$/.test(T[i + 1] || '')) return { bis: i + 2, art: 'ADV', w: T.slice(i, i + 2) };
  if (i === 0 && VORN.has(k) && !(T[1] && gross(T[1]) && /(e|en|er|es)$/.test(k) && nomen(T, 0) > 1)) { let j = 1; while (j < 3 && T[j] && /^[a-zäöü]/.test(T[j]) && (!FIN.has(T[j]) || (PARTIZIP.has(T[j]) && T[j + 1] && FIN.has(T[j + 1]))) && !PRAEP.has(T[j]) && !ARTIKEL.has(T[j]) && !FUERWORT.has(T[j]) && !FOLGEWORT.has(T[j])) j++; return { bis: j, art: 'ADV', w: T.slice(0, j) }; }
  if (k === 'alle' && !nomen(T, i)) return { bis: i + 1, art: 'PR', w: [k] };
  if (FUERWORT.has(k) && !(ARTIKEL.has(k) && nomen(T, i))) return { bis: i + 1, art: 'PR', w: [k] };
  if (/^(noch|nur|auch|sogar)$/.test(k) && T[i + 1]) { const m = nomen(T, i + 1); if (m) return { bis: m, art: 'NP', w: T.slice(i + 1, m) }; }
  const n = nomen(T, i);
  if (n && /^(später|lang|danach|vorher)$/.test(T[n] || '') && /^(Minuten?|(Viertel)?[Ss]tunden?|Tage?|Wochen?|Monate?|Jahre?|Weile|Zeit|Sekunden?|Augenblicke?|Momente?)$/.test(T[n - 1])) return { bis: n + 1, art: 'ADV', w: T.slice(i, n + 1) }; // zehn Minuten später
  if (n) return { bis: n, art: 'NP', w: T.slice(i, n) };
  let j = i + 1; // Umstandswort, dazu „sehr schnell“, „ganz leise“
  if (/^(sehr|ganz|so|ziemlich|besonders|erstaunlich|furchtbar|viel|noch|schon|zu)$/.test(k) && T[j] && /^[a-zäöü]/.test(T[j]) && !FIN.has(T[j]) && !ARTIKEL.has(T[j]) && !FUERWORT.has(T[j])) j++;
  return { bis: j, art: 'ADV', w: T.slice(i, j) };
}
/** Nomengruppe ab i: [Artikel] [Eigenschaften] Nomen [Nomen|4b] → Ende oder 0 */
function nomen(T, i) {
  let j = i, artikel = false;
  if (T[j] && ARTIKEL.has(T[j].toLowerCase())) { artikel = true; j++; if (T[j] && (T[j] === 'paar' || (ARTIKEL.has(T[j].toLowerCase()) && !gross(T[j])))) j++; }
  let eig = 0;
  while (T[j] && (/^[a-zäöü]/.test(T[j]) || (j === i && !artikel && i === 0 && !NAMEN.has(T[j]) && /(e|en|er|es|em|^Viel)$/.test(T[j]) && T[j + 1] && gross(T[j + 1]) && !NAMEN.has(T[j + 1]) && !MEHRZAHL.has(T[j]))) && eig < 4) {
    const w = T[j].toLowerCase();
    if (ARTIKEL.has(w) || PRAEP.has(w) || FUERWORT.has(w) || SUB.has(w) || /^(und|oder|denn|aber|doch)$/.test(w) && !(w === 'und' && eig)) return 0;
    if (KEINEIG.has(w)) return 0;
    if (!artikel && eig === 0 && !/(e|en|er|es|em)$/.test(w) && !/^(sehr|viel|ganz)$/.test(w)) return 0;
    if (!artikel && FIN.has(w) && j > i - 1 && !/(es|em)$/.test(w)) return 0;
    if (artikel && !/(e|en|er|es|em)$/.test(w) && !/^(sehr|ganz|besonders|lila|rosa|orange|viel|wirklich|etwas|und)$/.test(w)) return 0;
    j++; eig++;
    if (T[j] === ',' && T[j + 1] && /^[a-zäöü]+(e|en|es|er)$/.test(T[j + 1]) && T[j + 2] && gross(T[j + 2])) j++; // ein braunes, weiches Fell
  }
  if (T[j] === 'Jahr' && /^\d+$/.test(T[j + 1] || '')) return j + 2;
  if (/^\d/.test(T[j] || '') && /^(Minuten|Stunden)$/.test(T[j + 1] || '')) return j + 2;
  if (/^\d/.test(T[j] || '')) { j++; return T[j] === 'Uhr' ? j + 1 : j; }
  if (!artikel && eig && NAMEN.has(T[j])) return 0;
  if (artikel && eig && eig < 3 && !gross(T[j] || '') && FIN.has(T[j])) return j; // „Einen neuen backte ich“
  if (!T[j] || !gross(T[j])) return artikel && /^(uhr|erste|andere)$/i.test(T[j] || '') ? j + 1 : 0;
  j++;
  if (T[j - 1] !== 'Uhr' && T[j] && (/^\d[a-z]$/.test(T[j]) || (gross(T[j]) && !NAMEN.has(T[j]) && MASS.has(T[j - 1])))) j++;
  if (/^(hinauf|hinab|hinunter|entlang)$/.test(T[j] || '')) j++;
  if (NAMEN.has(T[j - 1]) && /(s|’)$/.test(T[j - 1]) && T[j] && gross(T[j]) && j === i + 1) j++; // Toms Haare
  return j;
}
/** Satzglieder zwischen von und bis; Aufzählungen („Tom, Mia und Ben“) zählen als eines → Liste oder null */
function glieder(T, von, bis) {
  const out = [];
  let i = von;
  while (i < bis) {
    const g = glied(T, i);
    if (!g || g.bis > bis) return null;
    let j = g.bis, viele = 1;
    if (g.art === 'ADV' && !FOLGEWORT.has(g.w[g.w.length - 1])) while (j < bis) { const h = glied(T, j); if (h && h.art === 'ADV' && h.bis <= bis && !FOLGEWORT.has(h.w[0])) j = h.bis; else break; } // etwas später, völlig unerwartet
    for (;;) {
      if (T[j] === ',' && j + 1 < bis) { const h = glied(T, j + 1); if (h && h.art === g.art && h.bis < bis && /^(,|und|sowie)$/.test(T[h.bis])) { j = h.bis; viele++; continue; } }
      if (/^(und|sowie)$/.test(T[j] || '') && j + 1 < bis) { const h = glied(T, j + 1); if (h && h.bis <= bis) { j = h.bis; viele++; } }
      break;
    }
    out.push(Object.assign(g, { bis: j, viele }));
    i = j;
  }
  return out;
}
const mehrzahl = (g) => g.viele > 1 || (g.art === 'PR' ? /^(wir|sie|alle)$/.test(g.w[0]) : g.art === 'NP' && (ZAHL.has(g.w[0].toLowerCase()) || (MEHRZAHL.has(g.w[g.w.length - 1]) && !/^(der|das|ein|eine|den|dem|einen|jeder|jedes)$/i.test(g.w[0]))));
/** „die Gläser“: die Form verrät die Zahl nicht sicher */
const offen = (g) => g.art === 'NP' && (/^die$/i.test(g.w[0]) && g.w.length > 2 && /en$/.test(g.w[1]) || /^(die|ihre|seine|meine|deine|unsere|diese|keine|der)$/i.test(g.w[0]) && !(/^der$/i.test(g.w[0])) && /(n|er|el|s)$/.test(g.w[g.w.length - 1]) && !/(in|ung|ion|heit|keit|[Mm]aus|Schwester|Mutter|Leiter|Feder|Trommel)$/.test(g.w[g.w.length - 1]));
/** Kann das Satzglied sagen, wer etwas tut? */
const werFall = (g) => (g.art === 'PR' ? WERFORM.has(g.w[0]) || /^(das|alle)$/.test(g.w[0]) : g.art === 'NP' && !/^(den|dem|des|einen|einem|meinen|meinem|deinen|deinem|seinen|seinem|ihren|ihrem|keinen|diesen|jeden|unseren)$/i.test(g.w[0]));
function passt(form2, g) { // Person und Zahl
  const p = FIN.get(form2) || NEBEN.get(form2);
  if (!p) return false;
  if (g.w[0] === 'alle' && g.viele < 2) return p.has(5);
  if (g.art === 'PR' && g.viele < 2) {
    const s = { ich: 0, du: 1, wir: 3 }[g.w[0]];
    if (s != null) return p.has(s) || (s === 3 && p.has(5));
    if (g.w[0] === 'sie') return p.has(2) || p.has(5);
    return p.has(2);
  }
  if (!mehrzahl(g) && offen(g)) return true;
  return mehrzahl(g) ? p.has(5) || p.has(3) : p.has(2);
}

/** Hauptsatz: T[von..bis). art 'H' (ein Satzglied vor dem Verb) | 'V' (Verb zuerst) | 'E' (Verb zuerst, wer steht im Satz davor: werDavor) */
function haupt(T, von, bis, art, werDavor) {
  const fehler = [];
  let bestes = null;
  for (let i = von; i < bis; i++) {
    if (!FIN.has(T[i])) continue;
    const vorn = glieder(T, von, i);
    const attribut = vorn && vorn.length === 2 && vorn[0].art === 'NP' && vorn[1].art === 'PP' && !NAMEN.has(vorn[0].w[0]) && i < bis - 1 && werFall(vorn[0]); // „Die Luft im Zimmer ist …“
    const besitz = vorn && vorn.length === 2 && vorn[1].art === 'NP' && /^(NP|PP)$/.test(vorn[0].art) && (/^(des|seiner|seines|ihrer|ihres|meiner|meines|eines|einer)$/.test(vorn[1].w[0]) || (vorn[1].w[0] === 'der' && /^(Dinosaurier|Tiere|Freunde|Kinder|Pinguine)$/.test(vorn[1].w[1]))); // „die Rufe seiner Freunde“
    if (art === 'H' ? !(vorn && (vorn.length === 1 || attribut || besitz)) : i !== von) continue;
    bestes = { i, vorn: vorn || [] };
    const nach = glied(T, i + 1), rest = [];
    let k = i + 1;
    while (k < bis && rest.length < 4) { const g = glied(T, k); if (!g) break; const l = glieder(T, k, bis); if (l) { rest.push(...l); break; } rest.push(g); k = g.bis; }
    const kand = art === 'E' && werDavor ? [werDavor] : [].concat(bestes.vorn, rest, nach ? [nach] : []).filter(werFall);
    const sicher = bestes.vorn[0] && (NAMEN.has(bestes.vorn[0].w[0]) || /^(ich|du|er|wir|man)$/.test(bestes.vorn[0].w[0]) || /^der$/i.test(bestes.vorn[0].w[0])) && bestes.vorn[0].art !== 'PP' && !/(s|’)$/.test(bestes.vorn[0].w[0]);
    const gleich = art === 'E' && werDavor ? null : rest[0] && rest[0].art === 'PR' && rest[0].viele < 2 && /^(ich|du|er|wir|man|niemand|jemand)$/.test(rest[0].w[0]) ? rest[0] : null;
    if (!(sicher ? [bestes.vorn[0]] : gleich ? [gleich] : kand).some((g) => passt(T[i], g))) { fehler.push('Person und Verb passen nicht: ' + T.slice(von, bis).join(' ')); continue; }
    if (/^(ist|war)$/.test(T[i]) && bestes.vorn[0] && mehrzahl(bestes.vorn[0]) && bestes.vorn[0].w[0] !== 'sie' && werFall(bestes.vorn[0])) { fehler.push('Mehrzahl mit „ist“'); continue; }
    // zweites Verb derselben Person ohne Verbindung: „bellt springt und wedelt“
    const andere = T.slice(i + 1, bis).findIndex((w, j) => FIN.has(w) && !PARTIZIP.has(w) && FIN.get(w).has(2) && (!FIN.get(w).has(0) || /^(war|hatte|wurde)$/.test(w) || !/e$/.test(w)) && !FIN.get(w).has(3) && !/^(laut|weit|gut|weiß|schnell|hell)$/.test(w) && !VORSILBE.has(w) && !['und', ',', 'sowie'].includes(T[i + j]) && !T.slice(i + 1, i + 1 + j).some((x) => ['und', ',', 'sowie'].includes(x)));
    if (andere >= 0 && (!['habe', 'hat', 'haben', 'ist', 'sind'].includes(T[i]) || /^(ist|hat|war)$/.test(T[i + 1 + andere]))) { fehler.push('zwei Verben ohne Komma oder „und“'); continue; }
    const letzt = T[bis - 1];
    if (bis - 1 > i && NEBEN.has(letzt) && !FIN.has(letzt) && !PARTIZIP.has(letzt) && !(NEBEN.get(letzt).has(3) && T.slice(von, bis).some((w) => /^(kann|kannst|können|konnten?|muss|müssen|mussten?|will|wollen|wollten?|darf|dürfen|durften?|soll|sollst|sollen|sollten?|solltest|musst|möchten?|mag|wird|werden)$/.test(w)))) { fehler.push('Wortform aus dem Nebensatz: ' + letzt); continue; }
    if (art === 'E' && rest.some((g, n) => (g.art === 'PR' && /^(ich|du|er|wir|man|niemand|jemand|alle)$/.test(g.w[0])) || (g.art === 'NP' && g.viele < 2 && (NAMEN.has(g.w[0]) || /^der$/i.test(g.w[0]) || g.w[g.w.length - 1] === 'Bruder' && /^(ihr|sein|mein|der)$/.test(g.w[0])) && !(n && rest[n - 1].art === 'PP')))) { fehler.push('Verb vor der Person'); continue; }
    const aufz = aufzaehlung(T, i + 1, bis) || (art === 'H' ? aufzaehlung(T, von, i) : '');
    if (aufz) { fehler.push(aufz); continue; }
    return { ok: true, wer: kand.find((g) => passt(T[i], g)) };
  }
  if (!bestes) fehler.push(art === 'H' ? 'Verb nicht an zweiter Stelle: ' + T.slice(von, bis).join(' ') : 'Verb steht nicht zuerst: ' + T.slice(von, bis).join(' '));
  return { ok: false, fehler };
}
/** „Äpfel Birnen und Trauben“: nackte Nomen ohne Komma nebeneinander */
function aufzaehlung(T, von, bis) {
  for (let i = von; i + 2 < bis; i++) if (NAMEN.has(T[i]) && NAMEN.has(T[i + 1]) && T[i + 2] === 'und') return 'Komma in der Aufzählung fehlt';
  for (let i = von; i + 3 < bis + 1; i++) if (gross(T[i]) && gross(T[i + 1]) && T[i + 2] === 'und' && !NAMEN.has(T[i]) && !MASS.has(T[i]) && !/^(Schluss|Anschluss|Letzt|Ende|Abschluss|Beginn|Anfang|Moment|Weile|Schritt|Zeit|Erstes|Zweites|Nächstes|Letztes)$/.test(T[i]) && !(T[i - 1] && PRAEP.has(T[i - 1].toLowerCase())) && !(T[i - 1] && ARTIKEL.has(T[i - 1].toLowerCase()))) return 'Komma in der Aufzählung fehlt';
  for (let i = von; i + 2 < bis; i++) if (gross(T[i]) && gross(T[i + 1]) && gross(T[i + 2]) && !NAMEN.has(T[i]) && !MASS.has(T[i]) && !MASS.has(T[i + 1]) && !NAMEN.has(T[i + 1])) return 'Komma in der Aufzählung fehlt';
  return '';
}
/** Nebensatz ohne Bindewort: T[von..bis) – das gebeugte Verb steht ganz am Ende */
function nebensatz(T, von, bis) {
  const v = T[bis - 1];
  if (!finit(v, true)) return 'Verb im Nebensatz nicht am Ende: ' + T.slice(von, bis).join(' ');
  if (T.slice(von, bis - 1).some((w, i) => FIN.has(w) && /^(sich|alle|wir|man|ich|er)$/.test(T[von + i + 1]) && !SUB.has(w) && i)) return 'Verb im Nebensatz nicht am Ende';
  if (PARTIZIP.has(v) && T.slice(von, bis - 1).some((w) => /^(ist|war|hat|hatte|sind|waren|haben)$/.test(w))) return 'Hilfsverb im Nebensatz nicht am Ende';
  if (FIN.has(v) && FIN.get(v).has(3) && T.slice(von, bis - 1).some((w) => /^(will|wollte|kann|konnte|muss|musste|darf|durfte|soll|sollte|können|konnten|müssen|mussten|wollen|wollten|sollen|sollten)$/.test(w))) return 'Verb im Nebensatz nicht am Ende';
  const g = glieder(T, von, bis - 1);
  if (g && !g.filter(werFall).some((x) => passt(v, x))) return 'Person und Verb passen nicht: ' + T.slice(von, bis).join(' ');
  return '';
}
const istSub = (T, i, start) => {
  const w = T[i].toLowerCase();
  if (!SUB.has(w)) return false;
  if (w === 'als' && /^[A-ZÄÖÜ]/.test(T[i + 1] || '') && !NAMEN.has(T[i + 1]) && !T.slice(i + 1).some((x) => finit(x, true) && x !== T[T.length - 1]) && !start && T[i - 1] !== ',') return false;
  if (w === 'als' && !start && T[i - 1] !== ',' && /^(Letzter|Erster|Letzte|Erste|Zweite|Zweiter)$/.test(T[i + 1])) return false;
  if (w === 'als' && /^(Erstes|Nächstes|Letztes|Zweites|Letzter|Erster|Letzte|Erste)$/.test(T[i + 1] || '')) return false;
  if (w === 'da') return start ? !(T[i + 1] && FIN.has(T[i + 1])) && T.includes(',') : T[i - 1] === ',' || (!!T[i + 1] && !(FIN.has(T[i - 1]) && !/^(man|wir|er|sie|es|ich)$/.test(T[i + 1])) && T.slice(0, i).some((x) => FIN.has(x)) && (/^(dort|dann)$/.test(T[i + 1]) || WERFORM.has(T[i + 1]) || ARTIKEL.has(T[i + 1]) || NAMEN.has(T[i + 1]) || finit(T[T.length - 1], true)));
  if (w === 'während' && start === false && T[i - 1] !== ',' && !finit(T[T.length - 1], true)) return false;
  if (w === 'damit' && T[i - 1] !== ',') { let j = i - 1; while (j >= 0 && !SUB.has(T[j].toLowerCase())) j--; if (j >= 0 && !T.slice(j + 1, i).some((x) => FIN.has(x))) return false; } // „weil sie damit den Kopf schützen“
  if (w === 'damit' && (start ? FIN.has(T[i + 1]) : T[i - 1] !== ',' && (T[i - 1] === 'Beispiel' || i === T.length - 1))) return false;
  if (w === 'damit' && !start && T[i - 1] !== ',' && (FIN.has(T[i - 1]) || FUERWORT.has(T[i - 1]) || /^(wir|Kinder)$/.test(T[i - 1]))) return false;
  return true;
};
/** Einen Satz ohne wörtliche Rede prüfen */
function einfach(text, o) {
  const bad = [];
  if (!/^[A-ZÄÖÜ0-9]/.test(text)) bad.push('Satzanfang klein');
  if (!/[.!?]$/.test(text)) bad.push('Schlusszeichen fehlt');
  const T = zerlege(text.replace(/[.!?]$/, ''));
  let bis = T.length;
  if (T.some((w) => /^[.!?]$/.test(w))) return bad.concat('mehrere Sätze');
  const klein = NAMEN.has(T[0]) ? T[0] : T[0][0].toLowerCase() + T[0].slice(1); // erstes Wort: groß nur wegen des Satzanfangs
  const W = T.map((w, i) => (!i && FIN.has(klein) && !gross(T[1] || '') ? klein : w));
  // „Mia mag Äpfel, aber keine Birnen.“: verkürzter zweiter Teil
  const kurz = /^(.*), aber (?:keine?|keinen|nicht) [A-ZÄÖÜ]\S+([.!?])$/.exec(text);
  if (kurz) return bad.concat(einfach(kurz[1] + kurz[2], o));
  // „Danach schneide die Gurke klein.“: Aufforderung nach einem Zeitwort
  const auff = /^(?:Zuerst|Dann|Danach|(?:Gleich|Kurz|Direkt|Bald) (?:danach|darauf)|(?:Etwas|Wenig|Kurze Zeit) später|Später|Bald|Endlich|Nach (?:einer Weile|kurzer Zeit)|Im (?:nächsten Schritt|Anschluss)|Zu guter Letzt|(?:Zum|Ganz zum) (?:Abschluss|Schluss)|Anschließend|Schließlich|Zuletzt|Als (?:Erstes|Nächstes|Zweites|Letztes)|Am (?:Ende|Schluss)|Sofort|Daraufhin|Nun|Jetzt) ([a-zäöüß]+) (.*)$/.exec(text);
  if (o && o.befehl && auff && BEFEHL.has(auff[1]) && !/^(du|er|wir|ich|man|ihr) /.test(auff[2])) return bad.concat(einfach(auff[1][0].toUpperCase() + auff[1].slice(1) + ' ' + auff[2], o));
  // Anleitung: „Schneide dann die Gurke klein.“
  if (o && o.befehl && BEFEHL.has(T[0][0].toLowerCase() + T[0].slice(1)) && !T.slice(1).some((w) => /^(du|er|wir|ich|man|ihr)$/.test(w)) && !T.slice(1).some((w) => FIN.has(w) && FIN.get(w).has(2) && !PARTIZIP.has(w) && !KEINEIG.has(w))) return bad.concat(aufzaehlung(T, 1, bis) || []);
  // „immer wenn“, „so dass“, „sodass“ wie ein einziges Bindewort lesen
  for (let i = 0; i < W.length; i++) {
    if (/^(immer|auch)$/i.test(W[i]) && W[i + 1] === 'wenn') W.splice(i, 2, i ? 'wenn' : 'Wenn');
    else if (W[i] === 'so' && W[i + 1] === 'dass') W.splice(i, 2, 'dass');
    else if (W[i] === 'sodass') W[i] = 'dass';
  }
  bis = W.length;
  let von = 0, davor = null, art = 'H';
  if (istSub(W, 0, true)) {
    // vorn steht ein Nebensatz: bis zu dem Komma, hinter dem das Verb kommt
    let k = -1;
    for (let i = 1; i < bis; i++) if (W[i] === ',' && finit(W[i - 1], true)) { k = i; break; }
    if (k < 0) return bad.concat(W.includes(',') ? 'Verb im Nebensatz nicht am Ende' : 'Komma nach dem Nebensatz fehlt');
    const e = nebensatz(W, 1, k);
    if (e) bad.push(e);
    von = k + 1; art = 'V';
    if (/^(dann|so)$/.test(W[von])) von++;
  }
  // Rest an Nebensätzen und nebengeordneten Hauptsätzen teilen
  const stelle = [];
  for (let i = von + 1; i < bis; i++) {
    if (/^(aber|jedoch)$/.test(W[i]) && W[i - 1] !== ',' && i === bis - 2) continue; // „Leon geht aber baden“
    if (istSub(W, i, false)) { stelle.push({ i, sub: true }); continue; }
    if (/^(denn|aber|doch|jedoch|und|sondern)$/.test(W[i]) && !(/^(aber|doch|jedoch)$/.test(W[i]) && W[i - 1] !== ',' && !W.slice(i + 1).some((x) => finit(x, true) && !PARTIZIP.has(x) && !VORSILBE.has(x)))) stelle.push({ i, w: W[i] });
    else if (FOLGEWORT.has(W[i]) && !/^(,|und|aber|doch)$/.test(W[i - 1]) && W.slice(von, i).some((x) => FIN.has(x)) && W.slice(i + 1).some((x, n, l) => FIN.has(x) && !PARTIZIP.has(x) && (FIN.get(x).has(2) || (n < l.length - 1 && !PARTIZIP.has(l[n + 1]))) && !KEINEIG.has(x))) return bad.concat(`Komma vor „${W[i]}“ fehlt`);
    else if (W[i] === ',' && W[i + 1] && !/^(denn|aber|doch|jedoch|und|sondern)$/.test(W[i + 1]) && !istSub(W, i + 1, false) && !(/(en|es|er|e)$/.test(W[i - 1]) && !FOLGEWORT.has(W[i + 1]) && !ARTIKEL.has(W[i + 1]) && /^[a-zäöüß]+(en|es|er|e)$/.test(W[i + 1]) && W[i + 2] && gross(W[i + 2]) && /^[a-zäöü]/.test(W[i - 1]))) stelle.push({ i, w: ',' });
  }
  const teile = []; // { von, bis, w, komma }
  let start = von, w = '', komma = true, sub = false;
  const zu = (ende) => teile.push({ von: start, bis: ende, w, komma, sub });
  stelle.forEach((s) => {
    const k = W[s.i - 1] === ',' || s.w === ',';
    if (!s.sub) { // Aufzählung oder neuer Hauptsatz? Nur teilen, wenn danach ein gebeugtes Verb an der richtigen Stelle steht
      const rest = s.i + 1, next = stelle.filter((x) => x.i > s.i && x.sub)[0], ende = next ? (W[next.i - 1] === ',' ? next.i - 1 : next.i) : bis;
      const V1 = FIN.has(W[rest]) && !(PARTIZIP.has(W[rest]) && W.slice(von, s.i).some((x) => HILF.test(x))) && !(FIN.get(W[rest]).has(3) && W.slice(von, s.i).some((x) => WILL.test(x))) && !(FIN.get(W[rest]).has(0) && FIN.get(W[rest]).size === 1);
      let V2 = false;
      for (let i = rest + 1; i < ende && !V2; i++) if (FIN.has(W[i]) && !(PARTIZIP.has(W[i]) && W.slice(von, s.i).some((x) => HILF.test(x))) && !(FIN.get(W[i]).has(3) && W.slice(von, s.i).some((x) => WILL.test(x)))) { const g = glieder(W, rest, i); V2 = !!g && !(s.w === 'und' && W.slice(rest, i).includes('und')); }
      if (s.w === 'und' || s.w === ',') { if (sub ? !V1 && !V2 : !(V1 || V2)) return; if (V2 && !V1 && sub && finit(W[ende - 1], true)) return; }
      if (s.w === ',' && !(V1 || V2)) return;
      if (s.w === ',' && start === von && art === 'H' && teile.length === 0 && !W.slice(start, s.i).some((x) => FIN.has(x))) return; // Tom, Mia und Ben schwimmen
      if (s.w === 'und' && start === von && !W.slice(start, s.i).some((x) => FIN.has(x))) return;
      zu(W[s.i - 1] === ',' ? s.i - 1 : s.i); start = rest; w = s.w; komma = k; sub = false;
      return;
    }
    zu(W[s.i - 1] === ',' ? s.i - 1 : s.i); start = s.i + 1; w = W[s.i]; komma = k; sub = true;
  });
  zu(bis);
  teile.forEach((t, n) => {
    if (n && t.sub && !t.komma) bad.push(`Komma vor „${t.w}“ fehlt`);
    if (n && /^(denn|aber|doch|jedoch|sondern)$/.test(t.w) && !t.komma) bad.push(`Komma vor „${t.w}“ fehlt`);
    if (t.sub) { const e = nebensatz(W, t.von, t.bis); if (e) bad.push(e); return; }
    if (n && t.w === 'und' && W[t.von] === 'zwar') return;
    const V1 = FIN.has(W[t.von]);
    if (n && /^(doch|jedoch)$/.test(t.w) && V1) { // „…, doch friert er“ oder „…, doch friert trotzdem“
      const r = haupt(W, t.von, t.bis, 'V'); if (!r.ok && (t.w === 'jedoch' || !haupt(W, t.von, t.bis, 'E', davor).ok)) bad.push(...r.fehler); return;
    }
    if (n && V1 && /^(und|aber|doch|,)$/.test(t.w)) {
      if (t.w === 'und' && t.komma && !teile[n - 1].sub) bad.push('Komma vor „und“ zu viel');
      const r = haupt(W, t.von, t.bis, 'E', davor); if (!r.ok) bad.push(...r.fehler); return;
    }
    if (n && t.w === 'denn' && V1) { bad.push('nach „denn“ steht das Verb zuerst'); return; }
    const r = haupt(W, t.von, t.bis, n ? 'H' : art);
    if (!r.ok) bad.push(...r.fehler); else if (r.wer) davor = r.wer;
  });
  if (/, (und|sowie) [A-ZÄÖÜa-zäöü]+( [A-ZÄÖÜ][a-zäöü]+)?[.!]$/.test(text) && teile.length < 2) bad.push('Komma vor „und“ in der Aufzählung');
  if (/,/.test(text) && teile.length < 2 && art === 'H' && /, und /.test(text)) bad.push('Komma vor „und“ in der Aufzählung');
  return bad;
}
/** Wörtliche Rede: Begleitsatz: „Rede.“ oder „Rede“, Begleitsatz. */
function rede(text) {
  const bad = [];
  let m = /^([^„“]+): „([^„“]+)“$/.exec(text);
  const redeText = (r, vorn) => {
    if (!/^[A-ZÄÖÜ0-9]/.test(r)) bad.push('Rede beginnt klein');
    if (vorn ? !/[.!?…]$/.test(r) : /\.$/.test(r)) bad.push(vorn ? 'Satzzeichen der Rede fehlt' : 'Punkt am Ende der Rede');
    if (/[,:;]$/.test(r) || /( und| oder)$/.test(r)) bad.push('Rede endet falsch');
    if (/: /.test(r)) bad.push('Begleitsatz in der Rede');
    const T = zerlege(r.replace(/^(\S+), /, (x, n) => (NAMEN.has(n) ? '' : x))), a = T[0] ? T[0][0].toLowerCase() + T[0].slice(1) : '';
    const frage = /^(wer|was|wo|wann|warum|wie|wohin|woher|welche[rsnm]?|wen|wem|wieso)$/.test(a) || /^(seit wann|um wie) /i.test(r) || (FIN.has(a) && !(FIN.get(a).size === 1 && FIN.get(a).has(0)) && (!FIN.get(a).has(4) || FUERWORT.has(T[1]) || T[1] === 'ihr') && (/^(du|ihr|ich|er|sie|es|jemand|wir|alle|da)$/.test(T[1] || '') || (T.length > 2 && !gross(T[1]) && !PRAEP.has(T[1]) && (glied(T, 1) || {}).art === 'NP' && werFall(glied(T, 1)) && passt(a, glied(T, 1)) && !/e$/.test(a))));
    if (frage && !/\?$/.test(r)) bad.push('Frage ohne Fragezeichen');
  };
  if (m) {
    redeText(m[2], true);
    if (!/ gab an$/.test(m[1]) && (ARTIKEL.has((m[1].match(/\S+$/) || [''])[0]) || PRAEP.has((m[1].match(/\S+$/) || [''])[0]))) bad.push('Doppelpunkt mitten im Begleitsatz');
    if (/[,.]$/.test(m[1])) bad.push('Zeichen vor dem Doppelpunkt');
    return bad.concat(einfach(m[1] + '.'));
  }
  m = /^„([^„“]+)“, ([^„“]+)\.$/.exec(text);
  if (m) {
    redeText(m[1], false);
    const T = zerlege(m[2]);
    if (!FIN.has(T[0])) return bad.concat('Begleitsatz beginnt nicht mit dem Verb');
    const u = T.findIndex((w) => w === 'und'), k = u > 0 && FIN.has(T[u + 1]) ? u : T.length;
    const r = haupt(T, 0, k, 'V');
    return bad.concat(r.ok ? [] : r.fehler);
  }
  return ['kein Bauplan für wörtliche Rede'];
}
/** Satzende im Text finden; eigene Trennung (nicht die des Kerns) */
function saetze(text) {
  const out = []; let akt = '';
  text.split(/(?<=[.!?“]) /).forEach((s) => { akt = akt ? akt + ' ' + s : s; const auf = (akt.match(/„/g) || []).length, zu = (akt.match(/“/g) || []).length; if (auf === zu && /([.!?]|[.!?]“)$/.test(akt)) { out.push(akt); akt = ''; } });
  if (akt) out.push(akt);
  return out;
}
function check(text, o) {
  if ((o && o.rede) || /[„“]/.test(text)) return rede(text);
  return einfach(text, o);
}
module.exports = { check, einfach, rede, saetze, FIN, PARTIZIP };
