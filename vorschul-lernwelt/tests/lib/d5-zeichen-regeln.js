/* Unabhängiger Nachlöser der Station „Zeichen-Setzer“ (D5.4). Bekommt nur die gezeigten WÖRTER (ohne Zeichen) und setzt Kommas, Schluss-
   und Redezeichen mit eigenem Wörterverzeichnis und eigenen Regeln. Teilt keinen Code und keine Listen mit js/games/gym/d5-zeichen-*.js.
   Benutzt von tests/lib/d5-zeichen-props.js.

   So arbeitet er:
   - Satzart: Fragewort oder Verb am Anfang, Stelle des konjugierten Verbs, Wörter wie „sofort, endlich, bloß“ bei Aufforderungen
   - Komma: (1) Nebensätze: Einleitewort und konjugiertes Verb am Ende, auch zwei mit „und“ verbundene; (2) Gegensatz; (3) Reihen:
     von „und/oder“ rückwärts, so lange gleichartige Teile kommen (Nomen, Wortgruppen, Adjektive, Verben, Gruppen mit Infinitiv)
   - Rede: Sprecher + Redeverb davor, dahinter oder in der Mitte; großgeschriebenes „kleines Wort“ = neuer Satz
   Grenzen: Das Wörterverzeichnis deckt nur die Sätze der Station ab. Neue Verben und Adjektive müssen hier eingetragen werden, sonst
   meldet die Prüfung einen Widerspruch (gewollt). Ob ein Satz natürlich klingt, prüft das nicht. */
'use strict';
const L = (s) => new Set(s.trim().split(/\s+/));
const low = (w) => w.toLocaleLowerCase('de');
const istGross = (w) => /^[A-ZÄÖÜ]/.test(w);

/* ---------------- Wörterverzeichnis ---------------- */
/** konjugierte Verben (auch die, die wie der Infinitiv aussehen) */
const FIN = L(`abfuhr abholt abnahm abstürzt ahnte änderte anfängt anhob ankam ankamen ankommt antworten antwortet antworte arbeitet atmen atmete aufgab aufgeht aufging aufhört
  aufpasste aufstieg aufwachte aufwärmt aufzieht aufziehen aufzog ausbricht ausfiel ausgeht ausging ausluden aussieht aussiehst austrägt backen backt badeten bauen baute bauten baut bebt befahl
  befiehlt befragt befreite befürchtet beginnen beginnt behandelt behauptet beißt bekam bekomme bekommen bekommt bellt bellte bemerkt berichtet beruhigt beschweren besitzt besorgt bestiegen betrat
  betraten beugte bewegst bewies bezweifelt bin bist bleibe bleiben bleibst bleibt blieb blieben blinkt blinzelte blühen brannte brauche brauchen brauchst braucht braute bremst bremste brennt bringe
  bringen bringt brüllt brüllte brummt brüten brütet dabeihatten darf darfst dauert dauerte deckt decken diskutiert drängelten duftet dürft dürfen duschen einkehrt einschläft einschlug empfahl endet
  entdeckten enterten enthält enthielt entkam entstand erkennt erklärt erklärte erlaubte erreichen erreichten ertönt erwischte erzählen erzählt erzählte erzählten esse essen fahre fahren fährt fällt
  faltet fand fanden fauchte fehlen fehlt fehlte fehlten feiern feststand fiel finde finden findet fliegen fliegt fliehen fließen flog flüstert flüsterte folgte formen formt frage fragt fragte fressen
  freut freue frieren friert frisst fühlen fuhr fuhren führt führte funktioniert fürchtet fürchteten füttert gab galt gefällt gehen gehört gehören geht gehst gesteht gewann gewinnt gibt gieße gießt
  ging gingen glänzt glaube glauben glitzert graben grillten grinst gruben habe haben hacke half halfen halten hält handelt hängen hängt hast hat hatte hatten heißt helfe helfen heult heulte hielt hilfst hilft
  hoffe hoffen hofft hole holen holt holte holten hören hört hörte hörten hüpfte hupt hustest isst ist jagt jubelt jubeln jubelte jubelten kam kamen kämpfst kämpfte kann kannst kannte kauft kaufen kaufte kauften
  kehrte kennt kenne kennen klang klatschen klatscht klatschten klaute klebt kletterte kletterten klingelt klingelte klirrte klopfte knackte knetet knickte kniete knurrte koche kocht komme kommen kommst
  kommt können könnt könnte könnten konnte konnten kontrolliert kosten krabbeln kreischt kroch kümmert lächelte lachst lacht lachte lachten lag lagen lagern landen landete las lauert laufen läuft lauscht läutet leben
  lebt legt legte legten leihst lernen lernt lernte lese leuchten leuchtet lief liefen liegen liegt lieh ließ liest locken löscht löschte losfahren losfährt losfuhr losfahrt lösten lügt machen machst macht machte machten mag magst
  mäht malen malt meint meldet merke merkt messen mischt mochte möchte möchten möchtest möchtet mündet murmelt murmelte murrten muss müssen musst musste nagt nahm nahmen nehme nehmen nickte nickten nieselt nimmt öffnen
  öffnet öffnete öffneten ölt packen packt packe packte passt pflückten pickt plant platzte prasselt proben probiert probt pumpt pustet putzen putzt putzte quaken rannte raschelt raucht regnet regnete reibe reicht reiste
  rennt reparieren repariert riecht rief riefen riet riss ritt roch rollen rollt rollte rückte rufe ruft rührte rumpelt rutschen rutschte rüttelte sage sagen sagt sagte sah sahen sammelt sammelten sang sangen saßen
  schälte schaute scheint schenkte scheppert schiebe schieben schiebt schiefgeht schimpft schlafen schläft schlägt schleicht schleift schlich schlichen schlief schließe schließt schloss schluckte schlug schmecken schmeckt
  schmeckte schmerzt schmerzten schmilzt schmücken schnappte schnarcht schneidet schneit schneite schnitt schnupperte schreibe schreibt schreit schrie schubsten schüttelt schüttelte schwärmt schwebt schweigen schweigt
  schwiegen schwimmen schwimmt sehen seht seid seufzte sehne serviert setzt setzte siehst sieht sind singen singt sitzen sitzt soll sollen spart sperrt sperrten spielen spielt spielten sprang spricht spritzte spuckte spukt spülen
  stammen stammt stand startet starteten staunt stattfindet stecke stecken steckt steckte stehen steht steigt stellen stellte stempelt stieg stiegen stieß stießen stimmt stöhnen stolpert stolperte stört strampelte streckte
  strickt stürmen stürmt stürmten suche suchen sucht suchte suchten summte tanzen tanzt tanzte tasteten taucht tauchen teilen telefoniert tragen trägt trafen trank traut trinken trinkt trommelt tropfte trug tut übernachtete
  übernimmt überlegt überlegen überwintern übt üben umstellen umstellt unterbrach unterging unterrichtet untersucht untersuchen untersuchte verabschiedet verbeugte verdächtigt verdunstet vergaß verkauft verkaufen verkriecht verkündet verlauft
  verließ verließen verlor vermisse vermute vermutet vermuteten verrät verschwand verschwindet verspricht versteckt verstummten verteilen verteilt verteilte vertrocknet vorbeihuscht wachsen wächst wandern wanderte war waren
  warf warnt warst warten wartet wartete warteten wasche waschen wäscht wechselt wedelte wehrt weht weiß weißt werden wiegt wiehert will willst winkte wird wirbelte wissen wisst witterte wittert wohnen wohnt wollen wollte wollten wünsche
  wünschen wünscht wünschte wurde wusste zeichne zeichnen zeigt zeigte zelten zerrt ziehen zieht zog züchtet zufriert zündet zündete zurückkam zwitschert riechst schmeckst erinnerst glaubst glaubt verstehst wäre könnt leihe spürst
  traf rennen trocknet meldete ruhen habt trägst mögt poltert durfte begann besuchen schreiben fällt hob schrieb gehe suchst stahl lassen besuchten rühre lesen drückt abschließen verwenden vergisst schließen reden redet stechen trage verstehen höre schafft klettert bricht putze fährst kicherte kennst wusstest rufst belegen dehnen angeln`);
/** Partizipien, die wie ein konjugiertes Verb aussehen: „…, nachdem er es gehört hatte“ */
const PART2 = L('gehört verdunstet verabschiedet kontrolliert umstellt versteckt');
const MODAL = L('möchte möchtest möchten möchtet kann kannst können könnt könnte könnten konnte konnten will willst wollen wollte wollten soll sollen darf darfst durfte dürfen dürft muss musst müssen musste lass ließ lernte lernt lernen');
const SUBJ = L('weil da obwohl wenn als während nachdem bevor bis sobald solange damit falls seit dass ob');
const WWORT = L('wer wen wem was wann wo wohin woher warum weshalb wie welche welcher welches welchen wofür woran');
const REL = L('der die das den dem denen dessen deren');
const PREP = L('in im ins an am ans auf aufs aus bei beim durch durchs für gegen hinter mit nach neben ohne seit über um unter unten von vom vor zu zum zur zwischen trotz wegen bis statt während');
const DET = L(`der die das den dem des ein eine einen einem einer eines kein keine keinen mein meine meinen meiner dein deine sein seine seinen ihr ihre ihren unser unsere unseren zwei drei vier fünf sechs mehrere viele etwas alle jeden
  zwanzig wenig`);
const GENITIV = L('des meiner seiner ihrer unserer eines einer');
const PRON = L('ich du er sie es wir ihr mir dir ihm uns euch ihn ihnen mich dich sich man jemand niemand keiner');
const ADJ = L(`streng gerecht hungrig durstig müde klug treu verspielt rot leicht bequem spannend lustig lehrreich kalter nebliger stiller kleine dunkle feuchte laute tiefe raue schnelle kräftige geschickte alte krumme moosbedeckte helle klare
  klar sauber warm langen spitzen gelben glatt gefährlich unübersichtlich freundlicher hilfsbereiter geduldiger schief krumm dunkel groß stark laut schmal hoch uralt kalt feucht mutig`);
/* „kleine Wörter“, die mitten im Satz nie großgeschrieben werden: groß heißt neuer Satz */
const KLEIN = new Set([...DET, ...PRON, ...PREP, ...WWORT, ...SUBJ, ...L(`gestern heute später danach morgen da meistens manche jeden sie dafür dort darin darüber wie was hör kommt habt kannst siehst hast hört bleibt öffnet alle niemand langsam hier diese dieser irgendwo rechts
  gleich zum`)]);

/* ---------------- Satzart ---------------- */
const DRAENGEN = L('sofort endlich bloß ja');
const IMPERATIV = L('hör fass lauf lass kommt bleib mach vergiss gib sei werft pass beeilt verschwinde rührt springt lauft bleibt hört hisst nimm geht halten öffnet füttert verlasst halt rennt stellt passt haltet komm verschwindet');
/** Schlusszeichen aus den Wörtern allein; innen = Kommastellen im Satz (für „…, was …“ und Ausrufe mit Komma) */
function satzzeichen(words) {
  const w = words.map(low), n = w.length;
  if (/^(achtung|vorsicht|hilfe|stopp)$/.test(w[0]) || (w[0] === 'halt' && w[1] === 'nicht')) return '!';
  if (w[0] === 'was' && w[1] === 'für') return w.slice(2, 6).some((x, i) => FIN.has(x) && !istGross(words[i + 2])) ? '?' : '!';
  if (w[0] === 'welch') return '!';
  const finit = w.map((x, i) => (FIN.has(x) && (i === 0 || !istGross(words[i])) ? i : -1)).filter((i) => i >= 0);
  if (WWORT.has(w[0]) || (PREP.has(w[0]) && WWORT.has(w[1]))) {
    if (w[0] === 'wie' && !WWORT.has(w[1])) {
      if (w[1] === 'ein') return '.'; // Vergleich: Wie ein Blitz rannte …
      if (w.indexOf('dass') === 2) return '!';
      const f = finit[0];
      // „Wie alt wird eine …?“ Verb nach „wie“ + höchstens einem Wort; „Wie schön der See glitzert!“ Verb ganz hinten
      if (f <= 2 && f < n - 1) return '?';
      if (finit.indexOf(n - 1) >= 0 || (n > 4 && f >= 3 && w[1] !== 'viele')) return f === 3 && /^(lange|viele)$/.test(w[1]) ? '?' : f <= 2 ? '?' : '!';
      return '?';
    }
    return '?';
  }
  if (FIN.has(w[0]) || IMPERATIV.has(w[0])) {
    const subjekt = /^(du|ihr|wir|ich|er|sie|es)$/.test(w[1]) && !(w[1] === 'sie' && DRAENGEN.has(w[2])) && !(w[1] === 'es' && /[^t]$/.test(w[0])); // mach es endlich …
    if (IMPERATIV.has(w[0]) && !subjekt && (w.some((x) => DRAENGEN.has(x)) || w[1] === 'doch' || (w[0] === 'lauf' && w[1] === 'um'))) return '!';
    return '?';
  }
  return '.';
}

/* ---------------- Kommas in einem Satz ---------------- */
const VORNAME_ODER_AMT = L('Frau Herr Tante Onkel');
const PERSON = L('Oma Opa Papa Mama Tim Emma Nils Ella Oskar Lars Hanna Lea Mira Emil Ben Jonas Karla Tom Elif Lena Paul Clara');
/** → { Lücke: Grund } mit Grund a | n | g */
function kommas(words) {
  const n = words.length, w = words.map(low), out = {};
  const f = w.map((x, i) => {
    if (!FIN.has(x) || (i && istGross(words[i]))) return false;
    if (PART2.has(x) && /^(ist|hat|hatte|hatten|war)$/.test(w[i + 1] || '')) return false;
    if (w[i - 1] === 'zu') return false; // zu sehen war
    if (/en$/.test(x) && /^(gehen|bleibt)$/.test(w[i + 1] || '')) return false; // schwimmen gehen, liegen bleibt
    if (x === 'stehen' && w.some((y) => /^(bleib|blieb)/.test(y)) && w[i + 1] !== 'geblieben') return false; // bleibt stehen
    if (/(en|ern|eln)$/.test(x) && !/^(waren|hatten|sind|haben|möchten|könnten|konnten|wollten|sollen|müssen|können|dürfen|wollen)$/.test(x)) {
      const y = w[i + 1] || '';
      if (MODAL.has(y) && !/^(du|ihr|wir|ich|er|man)$/.test(w[i + 2] || '')) return false; // zelten möchte; aber: … fahren, musst du …
      for (let j = i - 1; j >= 0 && !SUBJ.has(w[j]) && !WWORT.has(w[j]); j--) if (MODAL.has(w[j]) && !(j && istGross(words[j]))) { if (j === i - 1 && w.slice(0, j).some((y) => SUBJ.has(y))) break; return false; } // kann … sprechen; aber: …, zelten möchte, stellen wir …
    }
    if (x === 'da') return false;
    return true;
  });
  w.forEach((x, i) => { if (x === 'verlassen' && w[i + 1] === 'wir') f[i] = true; });
  const zahl = f.filter(Boolean).length;
  /* --- Nebensätze --- */
  const drin = new Array(n).fill(false);
  const anfang = (i) => {
    if (zahl < 2 && w[i] !== 'dass') return false; // Wie schön, dass …
    const x = w[i], next = w[i + 1] || '';
    if (i > 0 && istGross(words[i])) return false;
    if (x === 'da' && i > 0) return false;
    if (x === 'als' && next === 'auch') return false;
    if (/^(bis|seit|während)$/.test(x) && (PREP.has(next) || /^(des|der|dem)$/.test(next)) && !f.slice(i).some(Boolean)) return false;
    if (/^(bis|seit)$/.test(x) && PREP.has(next)) return false;
    if (SUBJ.has(x)) return true;
    if (i === 0) return false;
    if (WWORT.has(x)) return !(x === 'was' && next === 'für');
    // Relativsatz: Nomen + (Präposition) Relativpronomen … Verb Verb
    if (!istGross(words[i - 1])) return false;
    const r = REL.has(x) ? i : PREP.has(x) && REL.has(next) ? i + 1 : -1;
    if (r < 0) return false;
    if (f.slice(0, i).some(Boolean)) return false;
    for (let j = r + 1; j < n - 1; j++) if (f[j]) return f[j + 1] === true;
    return false;
  };
  for (let i = 0; i < n; i++) {
    if (!anfang(i)) continue;
    const s = i;
    let e = -1;
    for (let j = i + 1; j < n; j++) if (f[j]) { e = j; break; }
    if (e < 0) continue;
    // zwei Verben am Ende (kommen sollen): das letzte zählt; mit „und/oder“ verbundener zweiter Nebensatz: Verb steht wieder am Ende
    for (let guard = 0; guard < 3; guard++) {
      if (!(w[e + 1] === 'und' || w[e + 1] === 'oder')) break;
      let g = -1;
      for (let j = e + 2; j < n; j++) if (f[j]) { g = j; break; }
      if (g < 0 || !(g === n - 1 || f[g + 1])) break;
      const teile = g - (e + 2); // „und + ein Satzglied + Verb“ könnte auch ein Hauptsatz sein
      if (teile < 1 && s > 0) break;
      e = g;
    }
    if (s > 0) out[s] = 'n';
    if (e + 1 < n) out[e + 1] = 'n';
    for (let j = s; j <= e; j++) drin[j] = true;
    i = e;
  }
  const grenze = (j) => out[j] === 'n' || out[j] === 'g';
  /* --- Gegensatz --- */
  for (let i = 1; i < n; i++) {
    if (!/^(aber|sondern|doch|jedoch)$/.test(w[i]) || istGross(words[i])) continue;
    if (w[i] === 'doch' && IMPERATIV.has(w[0])) continue;
    if (f[i - 1]) out[i - 1] = 'g'; // schmeckt aber köstlich: vor dem Verb
    else out[i] = 'g';
  }
  /* --- Reihen: von und/oder rückwärts --- */
  const nomen = (i) => i >= 0 && i < n && istGross(words[i]) && words[i] !== 'Sie' && !(i === 0 && (DET.has(w[0]) || PREP.has(w[0]) || PRON.has(w[0]) || f[0] || SUBJ.has(w[0]) || ADJ.has(w[0]) || /^(nicht|weder|entweder)$/.test(w[0])));
  const wer = (i) => PERSON.has(words[i]);
  const inf = (i) => !istGross(words[i]) && !f[i] && ((/en$/.test(w[i]) && FIN.has(w[i])) || /^(klettern|angeln|sammeln|ausprobieren|grillen)$/.test(w[i]));
  for (let u = 1; u < n - 1; u++) {
    if (w[u] !== 'und' && w[u] !== 'oder') continue;
    const von = u + 1;
    if (ADJ.has(w[u - 1]) && ADJ.has(w[von]) && !istGross(words[u - 1])) { // klug, treu und verspielt
      for (let j = u - 1; j > 0 && ADJ.has(w[j - 1]) && !istGross(words[j]) && !grenze(j); j--) out[j] = 'a';
      continue;
    }
    let vf = -1; // Verb am Anfang des letzten Glieds
    if (f[von] && !drin[von]) vf = von;
    if (vf >= 0) { // schloss …, rannte … und erwischte
      let start = u;
      while (start > 0 && !grenze(start)) start--;
      const vs = [];
      for (let j = start; j < u; j++) if (f[j]) vs.push(j);
      vs.slice(1).forEach((j) => { if (!grenze(j) && w[j - 1] !== 'und') out[j] = 'a'; });
      continue;
    }
    if (f[u - 1]) continue; // „und“ verbindet zwei Nebensätze
    // Gruppe mit Infinitiv am Ende: nach jedem Infinitiv
    let ende = von;
    while (ende < n - 1 && !grenze(ende + 1)) ende++;
    if (inf(ende) && inf(u - 1)) {
      for (let j = u - 2; j > 0 && !grenze(j + 1); j--) if (inf(j) && w[j + 1] !== 'lernen') out[j + 1] = 'a'; // surfen lernen gehört zusammen
      continue;
    }
    // Wortgruppen mit Präposition oder Nomengruppen
    const prep = PREP.has(w[von]) && !(ADJ.has(w[von]));
    const start = (j) => (prep ? PREP.has(w[j]) : !PREP.has(w[j]) && !PRON.has(w[j]) && !f[j] && !GENITIV.has(w[j]) && !/^(und|oder|nicht|mit|auf|ein|los|sogar)$/.test(w[j] === 'ein' && nomen(j - 1) && !istGross(words[j + 1] || '') && !ADJ.has(w[j + 1]) && !/[a-zäöüß]e(s|n|r)?$/.test(w[j + 1] || '') ? 'ein' : w[j] === 'ein' ? 'x' : w[j]));
    // Subjekt nach dem Verb (findet Oskar …): Verb steht in der Einzahl, davor kein Subjekt
    let v = -1;
    for (let j = u; j >= 0; j--) if (f[j]) { v = j; break; }
    let sperre = -1;
    const npEnde = (k) => { while (k < n && !nomen(k)) k++; return k + 1; };
    if (v > 0 && v + 1 < n) {
      const k = w[v + 1] === 'sich' ? v + 2 : v + 1;
      const einzahl = !/(en|ten|sind)$/.test(w[v]);
      if (einzahl && wer(k)) sperre = k + 1;
      else if (/^(der|die|das)$/.test(w[k]) && PREP.has(w[0]) && (einzahl || (istGross(words[k + 1]) && nomen(k + 2)))) sperre = npEnde(k); // … formen die Kinder Schalen
    }
    // im Nebensatz: erstes Glied nach dem Einleitewort ist das Subjekt, wenn sein Verb in der Einzahl steht
    let sub = u;
    while (sub > 0 && !SUBJ.has(w[sub]) && !f[sub]) sub--;
    if (SUBJ.has(w[sub]) && !f[sub] && drin[sub]) { let k = u; while (k < n && !f[k]) k++; if (k < n && !PRON.has(w[sub + 1]) && !/(en|ten|sind)$/.test(w[k])) sperre = npEnde(sub + 1); }
    const stueckAnfang = (j) => { let k = j - 1; while (k > 0 && !nomen(k - 1) && !f[k - 1] && !PREP.has(w[k]) && w[k - 1] !== 'und' && !out[k]) k--; return k; };
    for (let j = u - 1; j > 1; j--) {
      if (grenze(j) || f[j - 1] || w[j - 1] === 'und' || w[j - 1] === 'oder') break;
      if (j === sperre) break;
      const endet = nomen(j - 1) || (prep && /^(vorbei|entlang)$/.test(w[j - 1]));
      if (!endet || (VORNAME_ODER_AMT.has(words[j - 1]) && nomen(j))) continue;
      const an = stueckAnfang(nomen(j - 1) ? j : j - 1), a = PREP.has(w[an]);
      if (!start(j)) continue;
      if (a && !prep) { if (an === j - 2 && nomen(j)) out[j] = 'a'; break; } // durch Italien, Slowenien und …: hier beginnt die Reihe
      if (a !== prep) break;
      out[j] = 'a';
    }
    if (nomen(0) && nomen(1) && !f[1] && !VORNAME_ODER_AMT.has(words[0]) && u <= 5 && [...Array(u - 1).keys()].every((j) => nomen(j) || j === 0)) out[1] = 'a';
  }
  return out;
}

/* ---------------- wörtliche Rede ---------------- */
const REDEVERB = L(`fragt sagt erklärt erzählt flüstert verkündet antwortet murmelt meint berichtet verrät behauptet ruft schreit brüllt jubelt jubeln staunt schimpft warnt schwärmt kreischt befiehlt antworten meldet gesteht will möchte gibt schlägt`);
const AN = { will: 'wissen', möchte: 'wissen', gibt: 'zu', schlägt: 'vor' };
/** Sprecher ab Wort i → Zahl der Wörter oder 0 */
function sprecher(words, i, vorn) {
  const w = words[i];
  if (w === undefined || !istGross(w) && !DET.has(w)) return 0;
  if (VORNAME_ODER_AMT.has(w)) return 2;
  if (DET.has(low(w))) return istGross(w) !== vorn ? 0 : istGross(words[i + 1] || '') ? 2 : istGross(words[i + 2] || '') ? 3 : 0;
  return KLEIN.has(low(w)) || FIN.has(low(w)) || IMPERATIV.has(low(w)) || /^(früher|irgendetwas|eigentlich)$/.test(low(w)) ? 0 : 1;
}
/** Begleitsatz ab Wort i: vorn (Sprecher + Verb) oder hinten (Verb + Sprecher) → Ende (erstes Wort danach) oder 0 */
function begleit(words, i, vorn) {
  if (vorn) {
    const s = sprecher(words, i, true);
    const v = words[i + s];
    if (!s || !v || !REDEVERB.has(v)) return 0;
    const e = i + s + 1;
    return AN[v] ? (words[e] === AN[v] ? e + 1 : 0) : e;
  }
  const v = words[i];
  if (!REDEVERB.has(v)) return 0;
  const s = sprecher(words, i + 1, false);
  if (!s) return 0;
  const e = i + 1 + s;
  return AN[v] ? (words[e] === AN[v] ? e + 1 : 0) : e;
}
/** Hier beginnt sichtbar ein neuer Satz: großgeschriebenes „kleines Wort“ (nicht das höfliche „Sie/Ihr“ nach dem Verb) */
const neuerSatz = (words, j) => istGross(words[j]) && !(words[j] === 'Morgen' && j > 0 && DET.has(low(words[j - 1]))) && KLEIN.has(low(words[j])) && !(/^(Sie|Ihr)$/.test(words[j]) && j > 0 && FIN.has(low(words[j - 1])) && !REDEVERB.has(words[j - 1]));
/** alle Lesarten von Wort i an → Liste von Lücken-Objekten */
function redeLesarten(words, i) {
  const n = words.length;
  if (i === n) return [{}];
  const out = [];
  const add = (o, g, z) => Object.assign({}, o, { [g]: (o[g] ? z + o[g] : z) });
  const satzEnden = (from) => { const l = []; for (let j = from + 1; j <= n; j++) if (j === n || (!VORNAME_ODER_AMT.has(words[j - 1]) && (neuerSatz(words, j) || begleit(words, j, true)))) l.push(j); return l; };
  // Begleitsatz vorn, danach genau ein Satz
  const v = begleit(words, i, true);
  if (v) satzEnden(v).forEach((e) => redeLesarten(words, e).forEach((rest) => { const s = words.slice(v, e); if (einSatz(s)) out.push(add(add(rest, e, satzzeichen(s) + '“'), v, ':„')); }));
  // Rede zuerst: Begleitsatz ab k, dann Ende, neuer Satz der Rede oder Fortsetzung
  for (let k = i + 1; k < n; k++) {
    if (k - 1 > i && neuerSatz(words, k - 1)) break; // davor hat schon ein neuer Satz begonnen
    const e = begleit(words, k, false);
    if (!e) continue;
    const s = words.slice(i, k), z = satzzeichen(s);
    const zu = (z === '.' ? '' : z) + '“,';
    const neu = e < n && (neuerSatz(words, e) || !!begleit(words, e, true));
    if (e === n) { if (einSatz(s)) out.push({ [i]: '„', [k]: zu, [e]: '.' }); continue; }
    if (neu) {
      if (!einSatz(s)) continue;
      if (begleit(words, e, true) || redetWeiter(words, e)) redeLesarten(words, e).forEach((rest) => out.push(add(add(add(rest, e, '.'), k, zu), i, '„')));
      else { const s2 = words.slice(e); if (einSatz(s2)) out.push({ [i]: '„', [k]: zu, [e]: '.„', [n]: satzzeichen(s2) + '“' }); }
    } else {
      const ganz = s.concat(words.slice(e));
      if (einSatz(ganz)) out.push({ [i]: '„', [k]: '“,', [e]: ',„', [n]: satzzeichen(ganz) + '“' });
    }
  }
  return out;
}
/** Beginnt bei e eine zweite Rede mit eigenem Begleitsatz? */
const redetWeiter = (words, e) => { for (let k = e + 1; k < words.length; k++) if (begleit(words, k, false)) return true; return false; };
/** genau ein Satz: mindestens ein konjugiertes Verb oder ein Ausruf ohne Verb, kein groß geschriebenes „kleines Wort“ in der Mitte */
function einSatz(s) {
  if (!s.length) return false;
  if (s.some((x, i) => i > 0 && (neuerSatz(s, i) || begleit(s, i, true) || begleit(s, i, false)))) return false;
  if (/^(Was für|Welch)/.test(s.join(' '))) return true;
  return s.some((x, i) => (FIN.has(low(x)) || IMPERATIV.has(low(x))) && (i === 0 || !istGross(x)));
}
const rede = (words) => { const seen = {}; return redeLesarten(words, 0).filter((o) => { const k = JSON.stringify(Object.keys(o).map(Number).sort((a, b) => a - b).map((i) => [i, o[i]])); if (seen[k]) return false; seen[k] = 1; return true; }); };

/* ---------------- Satzgrenzen ohne Großschreibung ---------------- */
/** Ist words (kleingeschriebener Satzanfang, Nomen groß) als ein Satz möglich? Wörter vor dem Verb müssen genau ein Satzglied sein. */
function vorfeld(p) {
  const w = p.map(low), cap = (i) => istGross(p[i]);
  let i = 0;
  if (!p.length) return false;
  if (p.length === 1 && (PRON.has(w[0]) || cap(0) || DET.has(w[0]) || /^(jeder|hier|dort|da|gleich|schon)$/.test(w[0]))) return true;
  const np = () => { let k = i; if (DET.has(w[k]) || /^(jeder|der)$/.test(w[k])) k++; while (k < p.length && !cap(k) && !PREP.has(w[k]) && !PRON.has(w[k]) && !DET.has(w[k]) && !WWORT.has(w[k]) && !/^(ge|ver).*en$/.test(w[k]) && !/^(wieder|herunter|weiter|unten)$/.test(w[k]) && /e[nrsm]?$/.test(w[k])) k++; if (k < p.length && cap(k)) { k++; if (VORNAME_ODER_AMT.has(p[k - 1]) && k < p.length) k++; i = k; return true; } if (k > i + 1 && k === p.length) { i = k; return true; } return false; };
  // „mit eine Kiste“, „an unser Hund“, „an der Fahrer“: falscher Fall, das Wort davor gehört zum Verb des vorigen Satzes
  const fall = (k) => !(/^(mit|aus|von|nach|zu|bei)$/.test(w[k]) && /^(ein|eine|unser|unsere|ihre|seine|die|das)$/.test(w[k + 1])) && !/^(ein|unser|mein)$/.test(w[k + 1]) && !(w[k + 1] === 'der' && MASK.has(p[k + 2]));
  if (PREP.has(w[0])) { i = 1; return fall(0) && np() && i === p.length; }
  if (!np()) return false;
  if (i < p.length && PREP.has(w[i])) { if (!fall(i)) return false; i++; if (!np()) return false; }
  return i === p.length;
}
const MASK = L('Fahrer Schulranzen Schaffner Aufzug Zettel Wind');
const OHNE_OBJEKT = L('schweigen stöhnen fehlt klingelt klatschen');
function satzMoeglich(p) {
  const w = p.map(low);
  if (/^(was für|welch) /.test(w.join(' '))) return p.length <= 6 && istGross(p[p.length - 1]) && !w.some((x, i) => i > 1 && FIN.has(x) && !istGross(p[i]));
  const fin = w.map((x, i) => (FIN.has(x) || (i === 0 && IMPERATIV.has(x))) && (i === 0 || !istGross(p[i])) ? i : -1).filter((i) => i >= 0);
  if (!fin.length || p.length < 2) return false;
  if (fin[0] === p.length - 1 && !WWORT.has(w[0]) && !OHNE_OBJEKT.has(w[fin[0]])) return false; // „Mama zündet“, „er ist“ sind nicht fertig
  // Satzklammer: nach dem Partizip kommt kein weiteres Satzglied
  const part = w.findIndex((x, i) => i > fin[0] && !istGross(p[i]) && /^(ge|ver|zu|um|aus|hin|be).*(t|en)$/.test(x) && !FIN.has(x) && !/^(begeistert|bekannt|genauso|zuletzt)$/.test(x));
  if (part >= 0 && part < p.length - 1 && /^(ist|sind|hat|haben|habt|hast|war)$/.test(w[fin[0]])) return false;
  if (/^(hat|haben)$/.test(w[fin[0]]) && part < 0 && /^(ihn|sie|es)$/.test(w[p.length - 1])) return false;
  if (WWORT.has(w[0])) return p.length > 2 || fin[0] === 1;
  if (fin[0] === 0) { // Verb vorn: Frage mit Subjekt gleich dahinter oder Aufforderung mit Nachdruck
    if (IMPERATIV.has(w[0]) && w.some((x) => DRAENGEN.has(x))) return true;
    const x = w[1], mehrzahl = /(en|sind)$/.test(w[0]);
    if (x === 'sich') return /^(jemand|er|sie|es)$/.test(w[2]);
    if (x === 'ihr') return /^(habt|hört|kommt|seid|wisst)$/.test(w[0]) && p.length > 2;
    return PRON.has(x) && !/^(mich|dich|dir|mir|uns|euch|ihm|ihn|ihnen)$/.test(x) ? p.length > 2 : w[0] === 'ist' && x === 'dir'; // Fragen mit Nomen als Subjekt gibt es in den Texten nicht: von Hand durchgesehen
  }
  return vorfeld(p.slice(0, fin[0]));
}
/** alle Zerlegungen in genau k mögliche Sätze → Liste von Grenzen */
function zerlegungen(alle, k) {
  const words = alle.slice(), n = words.length, out = [], w0 = low(words[0]);
  if (KLEIN.has(w0) || FIN.has(w0) || IMPERATIV.has(w0) || ADJ.has(w0)) words[0] = w0; // das erste Wort des Textes steht groß da
  const go = (from, left, acc) => {
    if (left === 1) { if (gut(words.slice(from))) out.push(acc.concat(n)); return; }
    for (let e = from + 2; e <= n - 2 * (left - 1); e++) if (trennbar(e) && gut(words.slice(from, e))) go(e, left - 1, acc.concat(e));
  };
  const memo = {};
  // mitten in einer Wortgruppe endet kein Satz: nach Artikel, Präposition, Fragewort oder gebeugtem Adjektiv vor seinem Nomen
  const trennbar = (e) => {
    const a = words[e - 1], b = words[e] || '';
    if (words[e - 2] === 'wie' && !FIN.has(b)) return false; // wie süß | er ist
    if (istGross(a)) return !VORNAME_ODER_AMT.has(a);
    if (a === 'unten' || a === 'herunter' || (/^(sein|etwas)$/.test(a) && !istGross(b))) return true;
    if (/^(ab|an|auf|aus|mit|zu|ein|weiter|nach|vor)$/.test(a)) return !(/^(aus|nach)$/.test(a) && istGross(b) && b !== 'Forscher') && !(a === 'nach' && /^(oben|unten)$/.test(b)) && !(a === 'zu' && /en$/.test(b) && !FIN.has(a) && b === 'sehen') && !(a === 'ein' && (istGross(b) || /e[rs]?$/.test(b)));
    if (DET.has(a) || PREP.has(a) || WWORT.has(a) || (istGross(b) && /(e|er|es|en)$/.test(a) && !/^(ge|ver).*en$/.test(a) && !FIN.has(a))) return false;
    if (/^(ich|er|es|wir|sie|du|jeder|jemand)$/.test(a)) return FIN.has(words[e - 2]); // nur „… wird sie“
    return a !== 'wie';
  };
  const gut = (p) => { const key = p.join(' '); return key in memo ? memo[key] : (memo[key] = satzMoeglich(p) && eineVerbgruppe(p)); };
  go(0, k, []);
  return out;
}
/** genau ein konjugiertes Verb (dazu Infinitive nach einem Modalverb und „…, wie …“ kommen in diesen Texten nicht vor) */
function eineVerbgruppe(p) {
  const w = p.map(low);
  const l = w.map((x, i) => ((FIN.has(x) || (i === 0 && IMPERATIV.has(x))) && (i === 0 || !istGross(p[i])) ? i : -1)).filter((i) => i >= 0);
  if (/^(was für|welch) /.test(w.join(' '))) return true;
  if (l.length === 1) return true;
  return l.length === 2 && l[1] === p.length - 1 && (MODAL.has(w[l[0]]) || /^(hat|haben|ist)$/.test(w[l[0]]) || w[l[1] - 1] === 'zu');
}

/* ---------------- ganzer Text mit Zeichen (Lücken wie in der Lösung) nachrechnen ---------------- */
const REDEVERB_ALT = L('fragte sagte rief flüsterte erzählte murmelte erklärte wollte stand verspricht');
/** words und gaps (n + 1 Zeichenketten) → Liste der Widersprüche; leer = alles bestätigt */
function textPruefen(words, gaps) {
  const n = words.length, bad = [], grund = {};
  const satz = (from, to, name) => {
    const w = words.slice(from, to), k = kommas(w);
    for (let i = from + 1; i < to; i++) {
      const soll = !!k[i - from], ist = gaps[i] === ',';
      if (soll) grund[i] = k[i - from];
      if (soll !== ist) bad.push(`${name}: Komma vor „${words[i]}“ ${soll ? 'fehlt' : 'zu viel'}`);
      else if (!ist && gaps[i]) bad.push(`${name}: „${gaps[i]}“ vor „${words[i]}“`);
    }
    return satzzeichen(w);
  };
  const begleitOk = (from, to) => words.slice(from, to).some((x) => REDEVERB.has(x) || REDEVERB_ALT.has(x));
  let i = 0;
  while (i < n) {
    const auf = /„$/.test(gaps[i]);
    let e = i + 1;
    if (!auf) { // Erzählsatz oder Begleitsatz vorn
      while (e < n && !/[.?!:]/.test(gaps[e])) e++;
      if (gaps[e][0] === ':') { if (gaps[e] !== ':„' || !begleitOk(i, e) || Object.keys(kommas(words.slice(i, e))).length) bad.push('Begleitsatz vorn ' + words.slice(i, e).join(' ')); } else {
        const z = satz(i, e, words.slice(i, i + 3).join(' '));
        if (gaps[e].replace('„', '') !== z) bad.push(`Schlusszeichen ${gaps[e]} statt ${z}: ${words.slice(i, e).join(' ')}`);
      }
      i = e;
      continue;
    }
    while (e < n && gaps[e].indexOf('“') < 0) e++;
    const z = satz(i, e, 'Rede ' + words.slice(i, i + 3).join(' ')), g = gaps[e];
    if (g.indexOf('“,') >= 0) { // Begleitsatz folgt
      if (g !== (z === '.' ? '' : z) + '“,') bad.push(`Rede endet mit ${g}, erwartet ${z}: ${words.slice(i, e).join(' ')}`);
      let k = e + 1;
      while (k < n && !gaps[k]) k++;
      if (gaps[k].replace('„', '') !== '.' || !begleitOk(e, k) || !(REDEVERB.has(words[e]) || REDEVERB_ALT.has(words[e]))) bad.push('Begleitsatz hinten ' + words.slice(e, k).join(' '));
      i = k;
    } else {
      if (g.replace('„', '') !== z + '“') bad.push(`Rede endet mit ${g}, erwartet ${z}“: ${words.slice(i, e).join(' ')}`);
      i = e;
    }
  }
  return { bad, grund };
}

module.exports = { textPruefen, IMPERATIV, satzzeichen, kommas, rede, zerlegungen, FIN, ADJ, KLEIN, low, istGross };
