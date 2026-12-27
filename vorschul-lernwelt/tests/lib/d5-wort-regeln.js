/* Zweite Quelle für die Prüfung der Station „Wortarten-Sortierer“: eigene Listen und Regeln, getrennt von js/games/gym/d5-wort-*.js getippt.
   Diese Datei liest weder die Daten der Station noch LT.k4.vd. Verbformen: tests/lib/verben-regeln.js (Regelkonjugator + zweite Stammformenliste).
     moeglich(w, grossErlaubt)  → Wortarten, die ein einzelnes Wort haben kann (geschlossene Listen, erzeugte Verbformen, Großschreibung)
     bestimme(tokens)           → Wortart je Wort eines Satzes ([{ w, p }]), aus Listen und Satzbau (Komma, Verbstellung, folgendes Wort)
     gruppe(...)                → deklinierte Wortgruppe, steigere(adj) → [Komparativ, Superlativ], zeit(inf, tempus, person) → { fin, ende } */
const { conj } = require('./verben-regeln');
const L = (s) => new Set(s.trim().split(/\s+/));

const ARTIKEL = L('der die das des dem den ein eine einen einem einer eines');
const PRONOMEN = L(`ich du er sie es wir ihr mir dir ihm ihn uns euch ihnen mich dich sich mein meine meinen meinem meiner meines dein deine deinen deinem deiner
  sein seine seinen seinem seiner seines unser unsere unseren unserem unserer euer eure euren eurem eurer ihre ihren ihrem ihrer ihres dieser diese dieses diesen diesem
  jener jene jenes jenen jemand niemand man wer wem wen nichts jede jeder jedes jeden jedem etwas jemandem niemandem jemanden niemanden`);
const PRAEP = L(`in im ins an am ans auf unter über vor hinter neben zwischen mit ohne für gegen aus bei beim von vom nach zu zum zur durch um seit während bis wegen trotz
  statt außer entlang gegenüber innerhalb außerhalb oberhalb unterhalb`);
const ADVERB = L(`heute gestern morgen übermorgen vorgestern jetzt bald oft manchmal immer nie niemals selten dort hier da drüben oben unten draußen drinnen links rechts überall nirgends
  nirgendwo irgendwo deshalb darum trotzdem deswegen abends morgens mittags nachts vormittags nachmittags sofort später gerade bisher damals neulich kürzlich bereits schon gern gerne vorn vorne hinten danach
  dann zuerst zuletzt endlich plötzlich leider hoffentlich vielleicht dorthin hierher dahinter davor daneben bergauf bergab vorwärts rückwärts montags sonntags samstags unterwegs
  wieder noch allein meistens zurück daheim anfangs einmal zweimal dreimal inzwischen vorher nachher stets irgendwann umsonst barfuß kopfüber`);
const ZAHL = L('zwei drei vier fünf sechs sieben acht neun zehn elf zwölf zwanzig dreißig fünfzig hundert tausend vierzig sechzig achtzig fünfzehn dreizehn vierzehn siebzehn neunzig siebzig sechzehn achtzehn neunzehn');
const KONJ = L('und oder aber denn doch sondern sowie');
const SUBJ = L('weil dass ob wenn obwohl nachdem bevor damit als während sobald falls seit bis solange indem sodass ehe seitdem sofern obgleich');
const NIE = L('nicht kein keine keinen keinem keiner');
/** alles, was in den Sätzen der Station als Verb vorkommt: Infinitive mit Vorsilbenart, Formen baut der Regelkonjugator */
const INFS = `suchen fressen haben fliegen probieren:i finden tragen öffnen bauen reparieren:i halten stehen sein knacken verstecken:u zeigen verkaufen:u fangen ticken rascheln erzählen:u spucken
  füttern erhellen:u besitzen:u schaukeln schreiben sortieren:i malen klettern kochen glänzen bellen schlafen spielen warten legen liegen sitzen gehen kommen laufen essen lesen fahren sehen geben nehmen sprechen helfen
  schwimmen singen trinken bleiben fallen waschen lassen rufen heißen treffen werfen schneiden steigen springen schließen beißen ziehen schieben wachsen schlagen leihen scheinen riechen sinken binden bitten klingen gießen
  beginnen gewinnen verlieren vergessen verstehen:u bekommen bringen denken kennen nennen rennen werden wissen lernen putzen packen hören sagen fragen antworten leben wohnen lieben mögen kaufen holen tanzen lachen weinen
  hüpfen arbeiten rechnen zeichnen turnen basteln wandern feiern danken gehören:u folgen passen reichen führen drehen tauchen landen starten blühen leuchten regnen schneien donnern blitzen stürmen frieren backen graben
  lauschen gucken schauen machen brauchen glauben hoffen freuen ärgern wundern spüren fühlen merken meinen schicken stellen setzen hängen kleben füllen leeren heben senken pflücken ernten säen hüten jagen locken streicheln
  bürsten kehren fegen wischen spülen trocknen bewachen:u besuchen:u bemalen:u entdecken:u erklären:u erfinden:u erreichen:u erschrecken:u verlassen:u verschwinden:u vermissen:u versprechen:u verraten:u vertreiben:u vergraben:u beobachten:u
  bestellen:u bezahlen:u entkommen:u gefallen:u genießen:u untersuchen:u überqueren:u übernachten:u wechseln wackeln flattern kichern flüstern brüllen fauchen schnurren quaken summen brummen knurren zwitschern krähen
  schmecken duften stinken kosten dauern enden stoppen bremsen parken steuern lenken rudern segeln angeln trainieren:i telefonieren:i fotografieren:i notieren:i polieren:i studieren:i marschieren:i musizieren:i kontrollieren:i
  üben proben klatschen winken nicken grüßen tauschen teilen sammeln ordnen zählen messen wiegen schützen retten löschen brennen kühlen wärmen heizen schmelzen tropfen fließen strömen rollen rutschen gleiten stolpern stürzen
  pfeifen klopfen klingeln läuten schweigen reden plaudern streiten bohren sägen hämmern nähen stricken flicken falten schälen mischen rühren braten grillen salzen naschen kauen schlucken frühstücken zelten ruhen träumen
  gähnen husten niesen schwitzen zittern wecken bewegen:u stecken verfolgen:u schleichen verpassen:u jubeln empfehlen:u sparen benutzen:u verbessern:u belohnen:u stören fehlen gelingen:u verschlafen:u anfeuern verteilen:u wirken verschieben:u
  schnitzen formen testen planen dichten reimen bedeuten:u verlangen:u überraschen:u staunen warnen drohen erscheinen:u kämpfen siegen kratzen verletzen:u schnappen nagen picken brüten krabbeln kriechen schlüpfen summen speichern drucken tippen
  bestimmen:u schmücken stützen untergehen klirren knistern knarren quietschen funkeln glitzern strahlen dampfen brodeln überlegen:u betreten:u beladen:u entscheiden:u erwarten:u behalten:u erhalten:u erlauben:u verbieten:u gefährden:u
  balancieren:i lehnen handeln abstellen baden schenken joggen heulen schweben lächeln reisen rauschen fliehen trommeln fluchen prüfen erlöschen passieren:i atmen rodeln lügen zerbrechen`.trim().split(/\s+/);
/** starke Verben, die in der Liste von verben-regeln.js fehlen: er-Form Präsens, Präteritum, Partizip II */
const STARK = { frieren: 'friert fror gefroren', backen: 'backt backte gebacken', graben: 'gräbt grub gegraben', erfinden: 'erfindet erfand erfunden', erschrecken: 'erschrickt erschrak erschrocken', verlassen: 'verlässt verließ verlassen',
  verschwinden: 'verschwindet verschwand verschwunden', versprechen: 'verspricht versprach versprochen', verraten: 'verrät verriet verraten', vertreiben: 'vertreibt vertrieb vertrieben', vergraben: 'vergräbt vergrub vergraben', entkommen: 'entkommt entkam entkommen',
  gefallen: 'gefällt gefiel gefallen', genießen: 'genießt genoss genossen', messen: 'misst maß gemessen', wiegen: 'wiegt wog gewogen', brennen: 'brennt brannte gebrannt', schmelzen: 'schmilzt schmolz geschmolzen', fließen: 'fließt floss geflossen',
  gleiten: 'gleitet glitt geglitten', pfeifen: 'pfeift pfiff gepfiffen', schweigen: 'schweigt schwieg geschwiegen', streiten: 'streitet stritt gestritten', braten: 'brät briet gebraten', hängen: 'hängt hing gehangen', heben: 'hebt hob gehoben',
  schleichen: 'schleicht schlich geschlichen', empfehlen: 'empfiehlt empfahl empfohlen', gelingen: 'gelingt gelang gelungen', verschlafen: 'verschläft verschlief verschlafen', erscheinen: 'erscheint erschien erschienen', kriechen: 'kriecht kroch gekrochen',
  besitzen: 'besitzt besaß besessen', verschieben: 'verschiebt verschob verschoben', betreten: 'betritt betrat betreten', beladen: 'belädt belud beladen', entscheiden: 'entscheidet entschied entschieden', behalten: 'behält behielt behalten', erhalten: 'erhält erhielt erhalten', verbieten: 'verbietet verbot verboten',
  fliehen: 'flieht floh geflohen', erlöschen: 'erlischt erlosch erloschen', zerbrechen: 'zerbricht zerbrach zerbrochen',
  mögen: 'mag mochte gemocht', stinken: 'stinkt stank gestunken' };
const VERB = L(`kann kannst können könnt konnte konnten will willst wollen wollt wollte wollten muss musst müssen müsst musste mussten darf darfst dürfen dürft durfte durften soll sollst sollen sollt sollte sollten
  möchte möchten möchtest mag magst mögen mögt mochte mochten kommen ist sind war waren hat hatte hatten haben wird werden wurde wurden aufgehört aufgeht abfährt ausbrach`);
INFS.forEach((x) => {
  const [inf, kind] = x.split(':');
  VERB.add(inf);
  if (STARK[inf]) {
    const [er, pt, pii] = STARK[inf].split(' '), st = inf.replace(/e?n$/, '');
    [er, pt, pii, st + 'e', st + 't', st + 'et', pt + 'en', pt + 't', pt + 'st', pt + 'n'].forEach((f) => VERB.add(f));
    return;
  }
  const c = conj(inf, { kind });
  c.pr.concat(c.pt, c.pii).forEach((f) => f && VERB.add(f));
});

const lowf = (w) => w[0].toLocaleLowerCase('de') + w.slice(1);
/** Wortarten eines einzelnen Wortes ohne Zusammenhang */
function moeglich(w) {
  const x = lowf(w), out = [];
  if (x !== w) return ['N'];
  if (ARTIKEL.has(x)) out.push('R');
  if (PRONOMEN.has(x)) out.push('P');
  if (PRAEP.has(x)) out.push('F');
  if (ADVERB.has(x)) out.push('D');
  if (ZAHL.has(x)) out.push('Z');
  if (KONJ.has(x)) out.push('K');
  if (SUBJ.has(x)) out.push('S');
  if (VERB.has(x)) out.push('V');
  return out.length ? out : ['A']; // was in keiner Liste steht, gilt als Adjektiv; eine falsche Kennzeichnung fällt so auf
}
/** Wortarten im Satz. Groß geschriebene Wörter: Nomen, am Satzanfang nur, wenn die Kleinschreibung in keiner Liste steht. */
function bestimme(tok) {
  const n = tok.length;
  const roh = tok.map((t, i) => { const w = t.w; if (/^[A-ZÄÖÜ]/.test(w)) { if (i > 0) return ['N']; const m = moeglich(lowf(w)); return m[0] === 'A' && !/(e|er|es|en)$/.test(w) ? ['N'] : m[0] === 'A' ? ['A', 'N'] : m; } return moeglich(w); });
  const ende = (i) => { let j = i; while (j < n - 1 && !/[,.!?:;]/.test(tok[j].p)) j++; return j; };
  return tok.map((t, i) => {
    const m = roh[i], w = lowf(t.w);
    if (NIE.has(w)) return '?';
    if (/^(heiße|leere|kühlen)$/.test(w) && (roh[i + 1] || []).includes('N') && !t.p) return 'A'; // hier nicht „ich heiße“, „ich leere“, „wir kühlen“
    if (m.length === 1) return m[0];
    const nx = roh[i + 1] || [], j = ende(i), am = roh[j] || [];
    if (m.includes('A') && m.includes('N')) return nx.includes('N') && !tok[i].p ? 'A' : 'N';
    if (m.includes('S') && m.includes('F')) return am.includes('V') && roh.slice(i + 1, j).some((x) => x.includes('N') || x.includes('P')) ? 'S' : 'F'; // während, seit, bis, nach-
    if (m.includes('K') || m.includes('S')) return m.includes('S') ? 'S' : 'K';
    if (m.includes('F') && m.includes('V')) return 'F';
    if (m.includes('P') && m.includes('V')) return nx.includes('N') || nx.includes('A') ? 'P' : 'V'; // sein
    if (m.includes('D') && m.includes('A')) return 'D';
    return m[0];
  });
}

/* ---------------- Deklination ---------------- */
const ART = { m: { Nominativ: 'der', Genitiv: 'des', Dativ: 'dem', Akkusativ: 'den' }, f: { Nominativ: 'die', Genitiv: 'der', Dativ: 'der', Akkusativ: 'die' }, n: { Nominativ: 'das', Genitiv: 'des', Dativ: 'dem', Akkusativ: 'das' }, p: { Nominativ: 'die', Genitiv: 'der', Dativ: 'den', Akkusativ: 'die' } };
const EINART = { m: { Nominativ: 'ein', Genitiv: 'eines', Dativ: 'einem', Akkusativ: 'einen' }, f: { Nominativ: 'eine', Genitiv: 'einer', Dativ: 'einer', Akkusativ: 'eine' }, n: { Nominativ: 'ein', Genitiv: 'eines', Dativ: 'einem', Akkusativ: 'ein' } };
/** Schwache Maskulina: überall außer im Nominativ -n/-en */
const SCHWACH = { Nachbar: 'n', Junge: 'n', Held: 'en', Prinz: 'en', Riese: 'n', Löwe: 'n', Affe: 'n', Bär: 'en', Hase: 'n', Rabe: 'n', Elefant: 'en', Pirat: 'en', Bote: 'n', Drache: 'n', Mensch: 'en', Neffe: 'n', Kunde: 'n', Zeuge: 'n', Astronaut: 'en', Student: 'en', Polizist: 'en' };
/** Adjektivstamm vor einer Endung */
const stamm = (a) => (a === 'hoch' ? 'hoh' : /(el)$/.test(a) ? a.replace(/el$/, 'l') : /(eu|au)er$/.test(a) ? a.replace(/er$/, 'r') : a.replace(/e$/, ''));
/** mögliche Formen des Nomens im Singular */
function nomenSg(nom, g, k) {
  if (SCHWACH[nom]) return [k === 'Nominativ' ? nom : nom + SCHWACH[nom]];
  if (g === 'f' || k !== 'Genitiv') return [nom];
  if (/(s|ß|x|z|sch)$/.test(nom)) return [nom.replace(/nis$/, 'niss') + 'es'];
  if (/(än|iv)$/.test(nom)) return [nom + 's']; // Fremdwörter, auf der letzten Silbe betont: des Kapitäns
  if (/(el|er|en|chen|lein)$/.test(nom) || /[aeiouy]$/.test(nom)) return [nom + 's'];
  return [nom + 's', nom + 'es'];
}
/** alle richtigen Schreibungen von Artikel + Adjektiv + Nomen. pl = Plural (Nominativ) */
function gruppe(nom, g, pl, o) {
  const p = o.plural, art = (p ? ART.p : (o.ein ? EINART : ART)[g])[o.k];
  let end = 'en';
  if (!p && !o.ein && (o.k === 'Nominativ' || (o.k === 'Akkusativ' && g !== 'm'))) end = 'e';
  if (!p && o.ein && (o.k === 'Nominativ' || (o.k === 'Akkusativ' && g !== 'm'))) end = g === 'm' ? 'er' : g === 'f' ? 'e' : 'es';
  const ns = p ? [o.k === 'Dativ' && !/[ns]$/.test(pl) ? pl + 'n' : pl] : nomenSg(nom, g, o.k);
  return ns.map((n) => [art, o.adj ? stamm(o.adj) + end : null, n].filter(Boolean).join(' '));
}

/* ---------------- Steigerung ---------------- */
const UNREGEL = { gut: ['besser', 'besten'], hoch: ['höher', 'höchsten'], nah: ['näher', 'nächsten'], groß: ['größer', 'größten'] };
const UMLAUT = L('alt arg arm hart kalt klug krank kurz lang scharf schwach schwarz stark warm grob jung dumm');
function steigere(a) {
  if (UNREGEL[a]) return UNREGEL[a];
  const um = UMLAUT.has(a) ? a.replace(/a(?!.*a)/, 'ä').replace(/u(?!.*u)/, 'ü').replace(/o(?!.*o)/, 'ö') : a;
  const kompStamm = /el$/.test(um) ? um.replace(/el$/, 'l') : /(eu|au)er$/.test(um) ? um.replace(/er$/, 'r') : um.replace(/e$/, '');
  const kern = um.replace(/e$/, ''), est = /(d|t|s|ß|z|x|sch)$/.test(kern) || /(eu|au|ei)$/.test(kern);
  return [kompStamm + 'er', kern + (est ? 'esten' : 'sten')];
}

/* ---------------- Tempora ---------------- */
const HILF = { haben: conj('haben', {}), sein: conj('sein', {}), werden: conj('werden', {}) };
/** eigene Liste: Verben mit „sein“ (Bewegung zu einem Ziel, Veränderung) */
const MIT_SEIN = L(`gehen kommen laufen fahren schwimmen bleiben fallen steigen fliegen springen wachsen sinken rennen reisen wandern klettern landen hüpfen folgen starten ankommen aufstehen aufwachen einschlafen abfahren wegfahren
  wegfliegen weglaufen losfahren losgehen loslaufen hinfallen umziehen aussteigen einsteigen umsteigen zurückkommen mitkommen herunterfallen spazieren rutschen platzen explodieren schlüpfen verschwinden aufgehen untergehen abbiegen
  weggehen ausgehen heimkommen heimgehen passieren abreisen verreisen segeln rudern tauchen stürzen stolpern wegrennen losrennen herauskommen hinaufsteigen hinunterfallen hochklettern umfallen`);
const FEHLT = { verlassen: { pr: ['verlasse', 'verlässt', 'verlässt', 'verlassen', 'verlasst', 'verlassen'], pt: ['verließ', null, 'verließ', 'verließen', 'verließt', 'verließen'], pii: 'verlassen' } };
/** Verbform, unabhängig gebaut */
function zeit(inf, tempus, person, o) {
  const c = FEHLT[inf] || conj(inf, o), i = person - 1, sein = MIT_SEIN.has(inf);
  if (tempus === 'Präsens') return { fin: c.pr[i], ende: o.pre || '' };
  if (tempus === 'Präteritum') return { fin: c.pt[i], ende: o.pre || '' };
  if (tempus === 'Futur I') return { fin: HILF.werden.pr[i], ende: inf };
  return { fin: HILF[sein ? 'sein' : 'haben'][tempus === 'Perfekt' ? 'pr' : 'pt'][i], ende: c.pii };
}
const mitSein = (inf) => MIT_SEIN.has(inf);
/** zweite richtige Form starker Verben auf -d/-t bei „du“ im Präteritum: fandest/fandst, standest auf/standst auf → kurze Form | null */
const kurzDu = (f) => (/[dt]est( |$)/.test(f || '') ? f.replace(/([dt])est( |$)/, '$1st$2') : null);
/** ohne Satz mit „haben“ und mit „sein“ möglich */
const HABEN_SEIN = L('schwimmen klettern fahren fliegen laufen springen rennen tauchen reiten joggen');

/** Artikel zu Nomen, die das Kind schreibt (eigene Liste; ohne Eintrag: der). „der/die“: beide, je nach Bedeutung */
const GENUS = {};
L('Bank Birne Maus Mutter Note Schale Linse Decke Fliege Karte Krone Scheibe Schlange Tafel Bremse Kapelle Nadel Zelle Finsternis Kiefer Leiter').forEach((w) => { GENUS[w] = ['die']; });
L('Schloss Blatt Tor Pflaster Gericht Horn Erlebnis Hindernis Geheimnis Wagnis Ärgernis Tau Pony Schild').forEach((w) => { GENUS[w] = ['das']; });
L('Kiefer Leiter Tau Schild Pony').forEach((w) => { GENUS[w].push('der'); });
const artikel = (w) => GENUS[w] || (/(heit|keit|ung|schaft)$/.test(w) || /^(Fäulnis|Irrnis)$/.test(w) ? ['die'] : ['der']);
/** Verben, die auch zu einem zweiten Wortfeld passen: dort nie als falsche Antwort */
const ZWEITFELD = { pfeffern: ['kochen', 'essen'], schmieren: ['essen', 'kochen'], berichten: ['schreiben'], hacken: ['kochen'], raspeln: ['kochen'], schnippeln: ['kochen'], zerteilen: ['kochen'] };
/** Bedeutungen, die sich überschneiden: Eine Nadel ist auch „Teil einer Pflanze“, eine Bremse auch „Insekt“ */
const TEILMENGE = { 'Teil einer Pflanze': L('Blatt Nadel Krone Schale Zelle Stock Linse Birne Kiefer Strauß'), Insekt: L('Fliege Bremse'), 'Insekt, das sticht': L('Fliege Bremse'), Kleidungsstück: L('Rock Boxer'), 'Stück Papier': L('Blatt Karte Pass'), 'spitzer Stift aus Metall': L('Nagel Nadel'), Obst: L('Birne Linse'), 'gewölbtes Glas': L('Linse Scheibe') };

module.exports = { artikel, ZWEITFELD, TEILMENGE, kurzDu, HABEN_SEIN, moeglich, bestimme, gruppe, steigere, zeit, mitSein, lowf, ART, stamm, KONJ, SUBJ, PRAEP };
