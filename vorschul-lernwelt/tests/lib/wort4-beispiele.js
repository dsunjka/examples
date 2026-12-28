/* Alle Beispiele aus dem Konzept der Station „Wortarten und Fälle“ (Klasse 4) als feste Fälle: Der eigene Löser aus wort4-props.js muss auf
   dieselbe Lösung kommen wie das Konzept, und der Aufgabentyp muss sie annehmen. Benutzt von tests/lib/wort4-props.js.
   Drei Beispiele mit Namen am Satzanfang sind so nicht eindeutig („Lukas dankt die Ärztin“ ginge auch, dann dankt die Ärztin); sie stehen unten in
   MEHRDEUTIG und müssen gemeldet werden, daneben steht jeweils die eindeutige Fassung. */
const sol = 'Festes Beispiel aus dem Konzept.', tip = 'Festes Beispiel.', T = { sol, tip };
const FALL = ['1. Fall: Wer oder was?', '2. Fall: Wessen?', '3. Fall: Wem?', '4. Fall: Wen oder was?'];
const w = (s) => s.split(', ');
const wahl = (k, satz, a, rest, q = 'Welches Wort passt?') => Object.assign({ type: 'd5-wort-wahl', k, satz, a, options: [a].concat(w(rest)), q }, T);
const choice = (k, q, a, ...rest) => Object.assign({ type: 'choice', k, q, a, options: [a].concat(rest) }, T);
const tippen = (k, q, satz, a, art = 'satz') => {
  const tokens = (art === 'karten' ? w(satz) : satz.split(' ')).map((x) => { const m = /^(.*?)([.,]?)$/.exec(x); return { w: m[1], p: m[2] }; }), ziel = w(a);
  return Object.assign({ type: 'd5-wort-tippen', art, k, q, tokens, a: tokens.map((x, i) => (ziel.includes(x.w) ? String(i) : null)).filter(Boolean) }, T);
};
/** Körbe: { Korb: 'Wort, Wort' } */
const koerbe = (k, o, satz, reihe) => {
  const a = {}, worte = [], zahl = {};
  Object.keys(o).forEach((korb) => w(o[korb]).forEach((x) => { const n = (zahl[x] = (zahl[x] || 0) + 1), v = x + n; worte.push({ v, text: x }); a[v] = korb; }));
  if (reihe) worte.sort((x, y) => reihe.indexOf(x.text) - reihe.indexOf(y.text));
  return Object.assign({ type: 'd5-wort-koerbe', k, q: 'Ordne zu.', satz, worte, koerbe: Object.keys(o), a }, T);
};
const teile = (k, q, muster, a, ...slots) => Object.assign({ type: 'd5-wort-teile', k, q, muster, wort: /\}\{/.test(muster), slots: slots.map((s, i) => ({ label: 'Feld ' + (i + 1), opts: w(s) })), a: w(a) }, T);
const luecke = (k, q, text, a, auswahl, bank) => Object.assign({ type: 'cloze', k, q, text, bank, gaps: w(a).map((x, i) => (bank ? { a: x } : auswahl ? { a: x, options: auswahl[i].split('/') } : { a: x, typed: true })) }, T);
const setze = (x) => `Setze „${x}“ richtig ein.`;
const ersetze = 'Ersetze die markierten Wörter durch ein Pronomen.', frage = (satz, a) => wahl('frage-1', satz, a, w('Wer oder was?, Wem?, Wen oder was?').filter((x) => x !== a).join(', ')), fall = (satz, n) => wahl('fall-' + n, satz, FALL[n - 1], FALL.filter((x, i) => i !== n - 1).join(', '));
const nurFall = (satz, n) => wahl('praep-' + n, satz, n + '. Fall', [1, 2, 3, 4].filter((x) => x !== n).map((x) => x + '. Fall').join(', '));
const tippeFall = (n, f) => `Tippe alle Wörter an, die im ${n}. Fall${f ? ` (${f})` : ''} stehen.`;
const baum = ['der alte Baum', 'des alten Baumes', 'dem alten Baum', 'den alten Baum'], eule = ['die kleine Eule', 'der kleinen Eule', 'die kleinen Eule'], gross = (l) => l.map((x) => x[0].toUpperCase() + x.slice(1)).join('/');

const FAELLE = [
  /* Wortarten */
  koerbe('karten', { Nomen: 'Löffel, Wolke', Verb: 'klettern, schreiben', Adjektiv: 'mutig, rund' }),
  koerbe('karten', { Nomen: 'Brücke, Freundin', Verb: 'lesen, tauchen', Adjektiv: 'eckig, hungrig' }),
  Object.assign(tippen('satz-V', 'Tippe das Verb an.', 'Morgens füttert Lena die hungrigen Enten.', 'füttert'), { lv: 2 }),
  tippen('satz-A', 'Tippe alle Adjektive an.', 'Der kleine Igel frisst eine fette Raupe.', 'kleine, fette'),
  koerbe('satzkorb', { Pronomen: 'sie', Verb: 'legt', Artikel: 'einen', Adjektiv: 'alten', Nomen: 'Schlüssel' }, '[Sie] [legt] [einen] [alten] [Schlüssel] auf den Tisch.'),
  koerbe('staemme', { Nomen: 'MUT, WÄRME', Adjektiv: 'MUTIG, WARM', Verb: 'ERMUTIGEN, ERWÄRMEN' }),
  tippen('satz-P', 'Tippe alle Pronomen an.', 'Wir suchen den Ball, aber er liegt nicht mehr im Garten.', 'Wir, er'),
  tippen('satz-A', 'Tippe alle Adjektive an.', 'Die Suppe ist heiß, aber der frische Saft ist kalt.', 'heiß, frische, kalt'),
  tippen('satz-K', 'Tippe alle Bindewörter an.', 'Mia wartet, weil der Bus noch nicht kommt, und liest ein Heft.', 'weil, und'),
  koerbe('satzkorb', { Pronomen: 'wir, es', Verb: 'bleiben', Nomen: 'Haus', Bindewort: 'denn' }, '[Wir] [bleiben] im [Haus], [denn] [es] regnet.', ['wir', 'bleiben', 'Haus', 'denn', 'es']),
  koerbe('satzkorb', { 'sonstige Wörter': 'heute, auf, dort', Adjektiv: 'kleiner', Bindewort: 'und', Pronomen: 'er' }, '[Heute] sitzt ein [kleiner] Vogel [auf] dem Dach, [und] [er] singt [dort].', ['heute', 'kleiner', 'auf', 'und', 'er', 'dort']),
  tippen('satz-X', 'Tippe alle sonstigen Wörter an (kein Nomen, Verb, Adjektiv, Artikel, Pronomen, Bindewort).', 'Gestern lag der Brief unter dem Sofa.', 'Gestern, unter'),
  koerbe('satzkorb', { Pronomen: 'ich', Verb: 'kenne', Artikel: 'einen, den', Adjektiv: 'geheimen, dunklen', Nomen: 'Weg, Wald' }, '[Ich] [kenne] [einen] [geheimen] [Weg] durch [den] [dunklen] [Wald].', ['ich', 'kenne', 'einen', 'geheimen', 'Weg', 'den', 'dunklen', 'Wald']),
  tippen('gross-N', 'Tippe alle Nomen an.', 'DER KALTE WIND RÜTTELT AN DEM ALTEN FENSTER.', 'WIND, FENSTER'),
  wahl('doppel', 'DER KÖNIG IST REICH, DER BETTLER IST [ARM].', 'Adjektiv', 'Nomen, Verb, Pronomen'),
  wahl('doppel', 'ICH [FLIEGE] MORGEN NACH ROM.', 'Verb', 'Nomen, Adjektiv, Pronomen'),
  /* Pronomen */
  wahl('pron-1', '[Der Apfel] schmeckt süß.', 'Er', 'Sie, Es', ersetze),
  wahl('pron-1', '[Das Fahrrad] hat einen Platten.', 'Es', 'Er, Sie', ersetze),
  wahl('gruppen-wir', '[Tim und ich] bauen ein Floß.', 'Wir', 'Ihr, Sie, Ich', ersetze),
  wahl('gruppen-ihr', '[Du und Lea] seid heute dran.', 'Ihr', 'Wir, Sie, Du', ersetze),
  wahl('pron-4', 'Ich suche [den Schlüssel] schon lange.', 'ihn', 'er, ihm, es', ersetze),
  wahl('pron-4', 'Der Onkel repariert [die Uhr].', 'sie', 'ihr, ihn, er', ersetze),
  luecke('pron-schreiben-4', 'Schreibe das passende Pronomen für „den Stift“.', 'Oma sucht den Stift.\nOma sucht [[0]].', 'ihn'),
  wahl('pron-3', 'Der Hund folgt [dem Kind].', 'ihm', 'ihn, es, ihr', ersetze),
  wahl('pron-3', 'Der Hut passt [der Lehrerin].', 'ihr', 'sie, ihm, ihn', ersetze),
  luecke('pron-schreiben-3', 'Schreibe das passende Pronomen für „dem Busfahrer“.', 'Ich danke dem Busfahrer.\nIch danke [[0]].', 'ihm'),
  wahl('pron-3pl', 'Wir helfen [den Nachbarn].', 'ihnen', 'sie, ihr, euch', ersetze),
  wahl('bezug', 'Die Katze jagt den Vogel durch das Gebüsch. Plötzlich fliegt [er] davon.', 'den Vogel', 'die Katze, das Gebüsch', 'Wofür steht „er“?'),
  tippen('bezug-tippen', 'Tippe im ersten Satz die Wörter an, für die „sie“ steht.\nDer Trainer lobt die Spielerin im Bus. Danach bekommt sie einen Pokal.', 'Der Trainer lobt die Spielerin im Bus.', 'die, Spielerin'),
  wahl('person-ich', 'Kannst du ___ helfen? Ich schaffe das nicht allein.', 'mir', 'mich, ich'),
  wahl('person-du', 'Du hast gewonnen! Ich gratuliere ___.', 'dir', 'dich, du'),
  luecke('person-schreiben', 'Schreibe „mich“ oder „mir“ in die Lücken.', 'Der Hund hat [[0]] gesehen und folgt [[1]] nach Hause.', 'mich, mir'),
  teile('doppelersatz', 'Ersetze beide Wortgruppen durch Pronomen:\nLena gibt dem Hund den Knochen.', 'Lena gibt {0} {1}.', 'ihn, ihm', 'ihn, es, sie, er', 'ihm, ihn, ihr, ihnen'),
  teile('doppelersatz', 'Ersetze beide Wortgruppen durch Pronomen:\nOpa zeigt der Enkelin die Fotos.', 'Opa zeigt {0} {1}.', 'sie, ihr', 'sie, ihnen, es, ihn', 'ihr, sie, ihm, ihnen'),
  luecke('text-fest', 'Setze ein.', 'Ben trifft seine Tante am Bahnhof. Er umarmt [[0]] und trägt [[1]] den Koffer. Dafür schenkt sie [[2]] ein Eis.', 'sie, ihr, ihm', ['sie/ihr/ihn', 'ihr/sie/ihm', 'ihm/ihn/ihr']),
  luecke('text-fest', 'Setze ein.', 'Meine Brüder haben ein Zelt. [[0]] bauen [[1]] im Garten auf. Ich helfe [[2]] dabei.', 'Sie, es, ihnen', ['Sie/Er/Es', 'es/ihn/sie', 'ihnen/sie/ihm']),
  /* Fälle erkennen */
  frage('Der Torwart fängt [den Ball].', 'Wen oder was?'), frage('[Der Koch] probiert die Suppe.', 'Wer oder was?'),
  frage('Das Fahrrad gehört [dem Briefträger].', 'Wem?'), frage('Morgens füttert Lena [den Esel].', 'Wen oder was?'),
  fall('Das Fell [des Hundes] ist nass.', 2), fall('Die Ärztin hilft [dem Mädchen].', 3),
  tippen('tippen-fall-3', tippeFall(3, 'Wem?'), 'Der Onkel schenkt dem Jungen einen Drachen.', 'dem, Jungen'),
  fall('Der Vater weckt [die Tochter].', 4), fall('Der Koffer [der Tante] ist schwer.', 2),
  tippen('tippen-fall-3', tippeFall(3, 'Wem?'), 'Der Opa gibt der Katze einen Fisch.', 'der, Katze'),
  fall('Der Trainer dankt [den Spielern].', 3), fall('Die Eltern [der Kinder] warten am Tor.', 2),
  tippen('tippen-fall-3', tippeFall(3, 'Wem?'), 'Der Lehrer zeigt den Kindern einen Igel.', 'den, Kindern'),
  koerbe('fallkorb-geben', { '1. Fall (Wer oder was?)': 'die Großmutter', '3. Fall (Wem?)': 'dem Enkel', '4. Fall (Wen oder was?)': 'den Kompass' }, '[Die Großmutter] schenkt [dem Enkel] [den Kompass].'),
  koerbe('fallkorb-besitz', { '1. Fall (Wer oder was?)': 'der Hund', '2. Fall (Wessen?)': 'des Försters', '4. Fall (Wen oder was?)': 'den Dachs' }, '[Der Hund] [des Försters] findet [den Dachs].'),
  nurFall('Wir fahren mit [dem Zug] nach Nürnberg.', 3), nurFall('Ohne [den Schlüssel] kommen wir nicht hinein.', 4),
  tippen('tippen-praep-3', tippeFall(3), 'Mit dem Bus fährt der Onkel durch den Wald.', 'dem, Bus'),
  choice('gleich-2', 'In welchem Satz steht „der Katze“ im 2. Fall?', 'Der Napf der Katze ist leer.', 'Tom folgt der Katze.', 'Wir geben der Katze Milch.'),
  choice('gleich-4', 'In welchem Satz steht „die Schüler“ im 4. Fall?', 'Die Lehrerin lobt die Schüler.', 'Im Hof warten die Schüler.', 'Morgen verreisen die Schüler.'),
  /* Einsetzen */
  wahl('artikel-4', 'Ich sehe ___ Vogel am Fenster.', 'den', 'der, dem'), wahl('artikel-1', '___ Vogel singt am Fenster.', 'Der', 'Den, Dem'),
  wahl('artikel-3', 'Das Heft gehört ___ Schüler.', 'dem', 'den, der'), wahl('artikel-4', 'Der Hund bewacht ___ Hof.', 'den', 'dem, der'),
  wahl('artikel-3ein', 'Der Ball gehört ___ Jungen.', 'einem', 'einen, ein'), wahl('artikel-4ein', 'Morgen treffe ich ___ Freund.', 'einen', 'einem, ein'),
  luecke('ein-schreiben-4', 'Schreibe „einen“ oder „einem“.', 'Der Vogel frisst [[0]] Wurm.', 'einen'),
  wahl('artikel-3', 'Der Junge dankt ___ Ärztin.', 'der', 'die, den, dem'), wahl('artikel-3', 'Der Arzt bringt ___ Kind eine Decke.', 'dem', 'das, den, der'),
  luecke('artikel-schreiben', 'Schreibe die passenden Artikel.', 'Ich fahre mit [[0]] Fahrrad.\nDu suchst [[1]] Lampe.', 'dem, die'),
  teile('teile-adj-4', setze('der grüne Frosch'), 'Der Zauberer verwandelt {0} {1} Frosch.', 'den, grünen', 'den, dem, der', 'grünen, grüner, grünem'),
  teile('teile-adj-3', setze('der kleine Hund'), 'Das Halsband gehört {0} {1} Hund.', 'dem, kleinen', 'dem, den, der', 'kleinen, kleiner, kleine'),
  teile('teile-2', setze('der Hund'), 'Der Napf {0} {1} ist leer.', 'des, Hundes', 'des, dem, den', 'Hund, Hundes, Hunde'),
  teile('teile-2', setze('das Auto'), 'Die Farbe {0} {1} gefällt mir.', 'des, Autos', 'des, dem, das', 'Auto, Autos'),
  teile('teile-pl-3', setze('die Kinder'), 'Der Förster zeigt {0} {1} die Spuren.', 'den, Kindern', 'den, die, der', 'Kindern, Kinder, Kind'),
  teile('teile-pl-3praep', setze('die Äpfel'), 'Wir backen einen Kuchen mit {0} {1}.', 'den, Äpfeln', 'den, die, der', 'Äpfeln, Äpfel, Apfel'),
  luecke('vierer', 'Setze „der alte Baum“ überall richtig ein.', '[[0]] steht im Hof.\nDie Blätter [[1]] sind gelb.\nWir geben [[2]] Wasser.\nDer Sturm hat [[3]] umgeworfen.', ['Der alte Baum'].concat(baum.slice(1)).join(', '), [gross(baum), baum.join('/'), baum.join('/'), baum.join('/')]),
  luecke('vierer', 'Setze „die kleine Eule“ überall richtig ein.', '[[0]] sitzt im Baum.\nDas Nest [[1]] ist versteckt.\nDer Tierarzt hilft [[2]].\nAm Abend hören wir [[3]].', 'Die kleine Eule, der kleinen Eule, der kleinen Eule, die kleine Eule', [gross(eule), eule.join('/'), eule.join('/'), eule.join('/')]),
  /* Steigern */
  wahl('steig-k-r', 'Ein Zug ist ___ als ein Fahrrad.', 'schneller', 'schnell, am schnellsten', setze('schnell')), wahl('steig-k-r', 'Ein Kissen ist ___ als ein Brett.', 'weicher', 'weich, am weichsten', setze('weich')),
  wahl('steig-s-r', 'Von Maus, Hund und Pferd ist die Maus am ___.', 'kleinsten', 'kleiner, klein', setze('klein')), wahl('steig-s-r', 'Von Roller, Auto und Flugzeug ist das Flugzeug am ___.', 'schnellsten', 'schneller, schnell', setze('schnell')),
  wahl('steig-k-u', 'Die Nacht im Dezember ist ___ als die im Juni.', 'länger', 'langer, längsten, lang', setze('lang')), wahl('steig-s-u', 'Von Eis, Wasser und Dampf ist Eis am ___.', 'kältesten', 'kaltesten, kälter, kalt', setze('kalt')),
  luecke('steig-schreiben-k', 'Schreibe „stark“ in der richtigen Stufe.', 'Der Elefant ist [[0]] als der Esel.', 'stärker'),
  choice('alswie-satz', 'Welcher Satz ist richtig?', 'Mein Bruder ist größer als ich.', 'Mein Bruder ist größer wie ich.', 'Mein Bruder ist so größer als ich.'),
  wahl('alswie-gleich', 'Meine Tasche ist genauso schwer ___ deine.', 'wie', 'als, als wie'),
  luecke('alswie-schreiben', 'Schreibe „als“ oder „wie“.', 'Eine Schnecke ist langsamer [[0]] ein Hase, aber mein Rad ist so schnell [[1]] deines.', 'als, wie'),
  wahl('stufe-k', 'Dieser Weg ist [kürzer].', '1. Vergleichsstufe', 'Grundform, 2. Vergleichsstufe'), wahl('steig-k-x', 'Heute ist das Wetter ___ als gestern.', 'besser', 'guter, güter, am besten', setze('gut')),
  Object.assign({ type: 'order', k: 'ordnen', q: 'Ordne von der Grundform bis zur 2. Vergleichsstufe.', items: ['am meisten', 'viel', 'mehr'], a: ['viel', 'mehr', 'am meisten'] }, T),
  choice('ende-er', 'In welchem Satz steht die 1. Vergleichsstufe?', 'Der Saft ist süßer.', 'Der Tee ist bitter.', 'Das Hemd ist sauber.'),
  wahl('steig-s-x', 'Von allen Bergen in Deutschland ist die Zugspitze am ___.', 'höchsten', 'hochsten, höhsten, höher', setze('hoch')),
  luecke('steig-schreiben-k', 'Schreibe „nah“ in der richtigen Stufe.', 'Der Bäcker ist [[0]] als der Bahnhof.', 'näher'),
  wahl('vor-nomen', 'Das ist der ___ Baum im ganzen Park.', 'älteste', 'alteste, ältesten, am ältesten', setze('alt')), wahl('vor-nomen', 'Ich brauche einen ___ Stift als diesen.', 'dünneren', 'dünnen, dünner, dünnsten', setze('dünn')),
  teile('vor-nomen-teile', 'Baue „alt“ in der richtigen Form.', 'Das ist der {0}{1} Turm der Stadt.', 'ältest, e', 'ältest, ältes, altest', 'e, en, er'),
  luecke('reihe-schreiben', 'Schreibe die fehlenden Formen.', 'warm – [[0]] – am [[1]]', 'wärmer, wärmsten'),
  luecke('alter-schreiben', 'Schreibe die Wörter in Klammern in der 1. Vergleichsstufe.', 'Ben ist 10 Jahre alt, Lea ist 9 Jahre alt.\nBen ist [[0]] als Lea (alt).\nLea ist [[1]] als Ben (jung).', 'älter, jünger'),
  /* Wortbau */
  tippen('familie-karten-1', 'Welche Wörter gehören zur Wortfamilie „fahren“?', 'Fahrer, Abfahrt, fahrbar, Farbe, Faden, Vater', 'Fahrer, Abfahrt, fahrbar', 'karten'),
  choice('zusammen-artikel', 'Welcher Artikel gehört zu „Gartentor“?', 'das', 'der', 'die'),
  wahl('vorsilbe', 'Wir haben den falschen Weg genommen und uns ___laufen.', 'ver', 'be, ent, zer'), wahl('vorsilbe', 'Die Vase fällt auf den Boden und ___bricht.', 'zer', 'ent, be, ver'),
  choice('nachsilbe-nomen', 'Mache aus „frei“ ein Nomen.', 'Freiheit', 'Freikeit', 'Freischaft', 'Freinis'),
  choice('nachsilbe-art', 'Aus „Sand“ wird mit -ig ein neues Wort: SANDIG. Welche Wortart hat es?', 'Adjektiv', 'Nomen', 'Verb'),
  teile('nomen-bauen', 'Baue ein Nomen.', 'Alle freuen sich über die {0}{1}.', 'Sauber, keit', 'Sauber, Mut, Kraft', 'keit, heit, ung'),
  wahl('bedeutung', 'Tim hat lange nicht geübt und das Jonglieren ___.', 'verlernt', 'erlernt, gelernt, angelernt'),
  choice('ohne', 'Welches Wort bedeutet „ohne Wolken“?', 'wolkenlos', 'wolkig', 'bewölkt'),
  luecke('gegenteil', 'Bilde das Gegenteil mit einer Vorsilbe.', 'glücklich – [[0]]\nsichtbar – [[1]]', 'unglücklich, unsichtbar'),
  choice('familie-nomen', 'Welches Nomen gehört zur Wortfamilie „springen“?', 'Sprung', 'Spruch', 'Sprache', 'Spannung'), choice('familie-nomen', 'Welches Nomen gehört zur Wortfamilie „werfen“?', 'Wurf', 'Wurm', 'Wurst', 'Warnung'),
  tippen('familie-karten-5', 'Welche Wörter gehören zur Wortfamilie „springen“?', 'Sprung, Springer, gesprungen, Spruch, Sprache, Spange', 'Sprung, Springer, gesprungen', 'karten'),
  choice('zusammen-art', 'Welche Wortart hat das neue Wort?\nZucker + süß = zuckersüß', 'Adjektiv', 'Nomen', 'Verb'),
  choice('was-ist', 'Was ist eine Hausschuhtasche?', 'eine Tasche für Hausschuhe', 'ein Schuh mit einer Tasche', 'ein Haus für Taschen'),
  koerbe('zusammen-korb', { Adjektiv: 'HAUSHOCH, FEDERLEICHT', Nomen: 'HOCHHAUS, SCHREIBTISCH' }),
  teile('dreiteilig', 'Baue das passende Wort.', 'Was man bezahlen kann, ist {0}{1}{2}.', 'be, zahl, bar', 'be, ver, ent', 'zahl, zeig, lauf', 'bar, lich, ung'),
  teile('dreiteilig', 'Baue das passende Wort.', 'Wer nicht aufpasst, ist {0}{1}{2}.', 'un, aufmerk, sam', 'un, ver, be', 'aufmerk, aufsteh, aufräum', 'sam, lich, bar'),
  luecke('familie-text', 'Setze die Wörter ein.', 'Lea strahlt vor Freude, sie ist [[0]].\nWir wünschen dir viel [[1]] für die Prüfung.\nNach der Niederlage weint Tom, er ist [[2]].', 'glücklich, Glück, unglücklich', null, w('glücklich, Glück, unglücklich, beglücken')),
  luecke('familie-text', 'Setze die Wörter ein.', 'Der Ringer hat starke Muskeln, er ist [[0]].\nMit letzter [[1]] erreicht sie das Ziel.\nDer kranke Vogel ist müde und [[2]].', 'kräftig, Kraft, kraftlos', null, w('kräftig, Kraft, kraftlos, bekräftigen')),
];
const MEHRDEUTIG = [
  wahl('pron-4', 'Papa repariert [die Uhr].', 'sie', 'ihr, ihn, er', ersetze),
  wahl('artikel-3', 'Lukas dankt ___ Ärztin.', 'der', 'die, den, dem'),
  wahl('artikel-3', 'Sofie bringt ___ Kind eine Decke.', 'dem', 'das, den, der'),
];

module.exports = (env, nachpruefen) => {
  const bad = [], { G } = env, lauf = (t) => { try { return nachpruefen(env, t); } catch (e) { return 'Prüfer: ' + e.message; } };
  FAELLE.forEach((t) => {
    const wo = `Konzept-Beispiel ${t.k}: ${t.satz || t.text || t.muster || t.q}`, r = lauf(t);
    if (r) bad.push(`${wo}: ${r}`);
    if (!G.check(t, G.types[t.type].solution(t)).ok) bad.push(`${wo}: Aufgabentyp nimmt die Lösung nicht an`);
    if (G.check(t, G.types[t.type].wrong(t)).ok) bad.push(`${wo}: Aufgabentyp nimmt eine falsche Antwort an`);
  });
  MEHRDEUTIG.forEach((t) => { if (!lauf(t)) bad.push('mehrdeutiges Beispiel nicht bemerkt: ' + t.satz); });
  return { bad, count: FAELLE.length + MEHRDEUTIG.length };
};
