/* Zweite Quelle für die Prüfung der Station „Wortarten und Fälle“ (Klasse 4): eigene Listen und Regeln, getrennt von
   js/games/klasse4/wort-*.js getippt. Diese Datei liest weder die Daten noch die Erzeuger der Station.
     analyse(satz)      → { fehler, teile, loesungen }: Satzanalyse aus Artikel, Nomenliste, Verbliste und Vorwortliste. Jede Lösung gibt jeder
                          Wortgruppe einen Fall. Mehr als eine Lösung heißt: Der Satz ist doppeldeutig.
     fallVon(satz, gr)  → Fall der Wortgruppe gr, null bei Fehler oder Doppeldeutigkeit
     pronomen(g, k)     → Personalpronomen, steigere(adj) → [1., 2. Vergleichsstufe], bestimme(tokens) → Wortarten eines Satzes */
const words = (s) => s.split(/\s+/).filter(Boolean);
const low = (s) => s[0].toLocaleLowerCase('de') + s.slice(1);
const cap = (s) => s[0].toLocaleUpperCase('de') + s.slice(1);

/* ======================= Nomen: Geschlecht und Mehrzahlbildung ======================= */
const uml = (w) => { const i = Math.max(w.lastIndexOf('a'), w.lastIndexOf('o'), w.lastIndexOf('u'), w.lastIndexOf('A')); const j = w[i] === 'u' && w[i - 1] === 'a' ? i - 1 : i; return w.slice(0, j) + { a: 'ä', o: 'ö', u: 'ü', A: 'Ä' }[w[j]] + w.slice(j + 1); };
const BILDUNG = {
  gleich: (w) => w, uml: (w) => uml(w), e: (w) => w + 'e', umle: (w) => uml(w) + 'e', er: (w) => w + 'er', umler: (w) => uml(w) + 'er',
  n: (w) => w + 'n', en: (w) => w + 'en', nen: (w) => w + 'nen', s: (w) => w + 's', se: (w) => w + 'se',
};
const NOMEN = {
  m: {
    gleich: 'Bäcker Briefträger Busfahrer Enkel Förster Lehrer Onkel Schüler Spieler Trainer Zauberer Esel Hamster Igel Brunnen Drachen Knochen Koffer Kuchen Roller Schlitten Schlüssel Tunnel Roboter',
    e: 'Freund Torwart König Dachs Fisch Hund Dieb Brief Film Helm Käfig Kompass Stift Teppich', umle: 'Arzt Gast Koch Frosch Fuchs Ball Baum Hof Hut Korb Rucksack Schrank Stall Topf Turm Zaun Zug',
    uml: 'Vogel Apfel Hammer', umler: 'Wald', se: 'Bus', s: 'Trick', en: 'Papagei',
  },
  f: {
    n: 'Tante Ente Eule Katze Schildkröte Schnecke Ziege Blume Brille Brücke Fähre Geschichte Gitarre Jacke Karotte Kiste Lampe Landkarte Postkarte Regel Suppe Tasche Taschenlampe Wiese',
    en: 'Spur Straßenbahn Uhr Zeitung', nen: 'Ärztin Enkelin Freundin Köchin Königin Lehrerin Nachbarin Sängerin Schülerin Trainerin', uml: 'Großmutter Tochter', umle: 'Kuh Maus Stadt',
  },
  n: {
    gleich: 'Mädchen Eichhörnchen Kaninchen Fenster Messer', e: 'Pferd Reh Schaf Boot Brot Heft Paket Spiel Tor Zelt Schiff', er: 'Kind Bild Nest', umler: 'Buch Dorf Fahrrad Fernglas Haus', s: 'Auto Foto',
  },
};
/** Nomen mit -n/-en in allen Fällen außer dem ersten */
const SCHWACH = { Bauer: 'Bauern', Junge: 'Jungen', Nachbar: 'Nachbarn', Pilot: 'Piloten' };
const FORMEN = new Map(); // Form → [{ w, g, k, pl }]
const GENUS = {};
const merke = (f, x) => { if (!FORMEN.has(f)) FORMEN.set(f, []); FORMEN.get(f).push(x); };
function nomen(w, g, pl) {
  GENUS[w] = g;
  const gen = g === 'f' ? [w] : w === 'Bus' ? ['Busses'] : /(s|ß|x|z)$/.test(w) ? [w + 'es'] : [w + 's'].concat(/[^aeiou](el|er|en|chen)$|[ao]$/.test(w) ? [] : w + 'es');
  [1, 3, 4].forEach((k) => merke(w, { w, g, k, pl: false }));
  if (!pl) return;
  gen.forEach((f) => merke(f, { w, g, k: 2, pl: false }));
  [1, 2, 4].forEach((k) => merke(pl, { w, g, k, pl: true }));
  merke(/[ns]$/.test(pl) ? pl : pl + 'n', { w, g, k: 3, pl: true });
}
Object.keys(NOMEN).forEach((g) => Object.keys(NOMEN[g]).forEach((b) => words(NOMEN[g][b]).forEach((w) => nomen(w, g, BILDUNG[b](w)))));
Object.keys(SCHWACH).forEach((w) => { const f = SCHWACH[w]; GENUS[w] = 'm'; merke(w, { w, g: 'm', k: 1, pl: false }); [2, 3, 4].forEach((k) => merke(f, { w, g: 'm', k, pl: false })); [1, 2, 3, 4].forEach((k) => merke(f, { w, g: 'm', k, pl: true })); });
/* Nomen, die nur in festen Satzteilen stehen */
const NUR = {
  m: 'Ausgang Nachtisch Krebs Vorrat Zoo Platz Park Napf Preis Garten Rand Griff Fluss Fuchs Kater Storch Kapitän Forscher Polizist Tierarzt Schmetterling Tee Mantel Weg Schnabel Schwanz Käse Teich Ritter Maler Sturm Verband Text Regen Befehl Kohl Bach Hafen Keller Vater Flohmarkt Husten Schuh Tisch Regen Thron Bahnhof Winter Platten Wurm Opa Rand Boden Nachmittag Abend Morgen Mittag Schmutz Käse Tierarzt',
  f: 'Stimme Farbe Mähne Krone Sage Straße Küche Mauer Bühne Tür Hilfe Reise Nacht Pause Mütze Schule Decke Musik Prüfung',
  n: 'Fell Dach Ende Wasser Halsband Schloss Volk Laub Gras Spielfeld Metall Eis Museum Ufer Treppenhaus Nürnberg',
};
Object.keys(NUR).forEach((g) => words(NUR[g]).forEach((w) => { if (!GENUS[w]) nomen(w, g, null); }));
words('Eltern Räder Augen Reifen Spuren Blätter Ohren Segel Stangen Beine Arme').forEach((w) => [1, 4].forEach((k) => merke(w, { w, g: 'f', k, pl: true })));

/* ======================= Artikel und Adjektivendung ======================= */
const ARTIKEL = {
  seinen: 'm4 p3', jeden: 'm4', der: 'm1 f2 f3 p2', die: 'f1 f4 p1 p4', das: 'n1 n4', des: 'm2 n2', dem: 'm3 n3', den: 'm4 p3',
  ein: 'm1 n1 n4', eine: 'f1 f4', einen: 'm4', einem: 'm3 n3', einer: 'f2 f3', eines: 'm2 n2',
};
/** welche Endung hat das Adjektiv nach diesem Artikel? */
function adjEndung(a, g, k) {
  if (a === 'ein') return g === 'm' ? 'er' : 'es';
  if (g === 'p' || k === 2 || k === 3 || (k === 4 && g === 'm')) return 'en';
  return 'e';
}
/** falsch gebeugt: doppeltes e in der Endung (müdee, müdeen, alteen) */
const GEBEUGT = /ee[nrsm]?$/;
/** Lesarten einer Wortgruppe: [{ g, k, pl }] */
function lesarten(gruppe) {
  const w = words(gruppe), a = low(w[0]), n = w[w.length - 1], adj = w.slice(1, -1);
  const erlaubt = words(ARTIKEL[a] || '');
  return (FORMEN.get(n) || []).filter((x) => { const g = x.pl ? 'p' : x.g; return erlaubt.includes(g + x.k) && adj.every((y) => y.endsWith(adjEndung(a, g, x.k)) && !GEBEUGT.test(y)); });
}

/* ======================= Verben: welche Fälle verlangen sie? =======================
   s Einzahl (3. Person), p Mehrzahl, i ich, d du. Mehrere Möglichkeiten mit „/“ */
const VERBEN = {};
const verb = (faelle, s) => words(s).forEach((x) => { const [f, zahl] = x.split(':'); VERBEN[f] = { zahl, faelle: faelle.split('/') }; });
verb('14', `repariert:s reparieren:p liest:s lesen:p lese:i probiert:s probieren:p verlässt:s verlassen:p betritt:s betreten:p sucht:s suchen:p suche:i findet:s finden:p findest:d
  pflückt:s pflücken:p öffnet:s öffnen:p versteckt:s verstecken:p besucht:s besuchen:p besuche:i erschreckt:s erschrecken:p fängt:s fangen:p sehe:i sehen:p weckt:s füttert:s bewacht:s treffen:p
  untersucht:s lobt:s verwandelt:s fotografiert:s verkaufen:p beschädigt:s wäscht:s reitet:s bürste:i jagt:s streichelt:s impft:s führt:s mag:s malt:s begrüßt:s begrüßen:p züchtet:s beobachten:p kennt:s schreibe:i bekomme:i brauchen:p spiele:i treffe:i suchst:d hat:s frisst:s`);
verb('1/14', 'gehen:p');
verb('1/13', 'schmeckt:s');
verb('14/134', 'backe:i backen:p trägt:s tragen:p trage:i verkauft:s kauft:s hören:p');
verb('134', 'schenkt:s zeigt:s bringt:s leiht:s gibt:s gebe:i geben:p erklärt:s schickt:s bauen:p erzählt:s');
verb('13', 'gehört:s hilft:s helfen:p danke:i dankt:s folgt:s folgen:p passt:s gratulieren:p gefällt:s antwortet:s vertraue:i entkommt:s begegnet:s begegnen:p glaube:i schadet:s dient:s');
verb('1', `wartet:s warten:p kriecht:s kriechen:p singt:s singen:p liegt:s liegen:p steht:s stehen:p hält:s halten:p schläft:s schlafen:p ist:s sind:p war:s klingt:s enden:p riecht:s führen:p quietschen:p leuchten:p klemmt:s
  sitzt:s glänzt:s trabt:s knabbert:s wohnt:s hockt:s verreisen:p fahre:i watschelt:s huscht:s klettert:s fahren:p fährt:s geht:s läuft:s kämpft:s übt:s kommt:s kommen:p wandern:p rennen:p spielt:s springt:s fliegt:s`);
/** Verb + abgetrennter Teil */
/* „hören“ allein: 4. Fall */
const GETEILT = { 'hören zu': '13', 'winkt zu': '13', 'werfe zu': '134', 'pfeift an': '14', 'bauen ab': '14', 'räumt auf': '14', 'hat umgeworfen': '14' };
['winkt', 'räumt'].forEach((v) => { VERBEN[v] = { zahl: 's', faelle: [] }; });
VERBEN.werfe = { zahl: 'i', faelle: [] };
VERBEN['erzählt'].faelle = ['134', '14'];
VERBEN.erschreckt.faelle = ['14'];
const VORWORT = { mit: 3, bei: 3, von: 3, zu: 3, aus: 3, nach: 3, seit: 3, 'für': 4, ohne: 4, gegen: 4, durch: 4, um: 4 };
const ORT = words('in an auf neben unter über vor hinter zwischen bis im am zum vom beim');
const PERSON = { ich: ['1', 'i'], du: ['1', 'd'], er: ['1', 's'], wir: ['1', 'p'], mir: ['3', ''] };
const NAMEN = words('Lena Mia Jonas Emma Tom Sofie Lukas Tim Oma Opa Papa');

/** Satz in Wortgruppen zerlegen und die Fälle verteilen */
function analyse(satz) {
  const roh = satz.replace(/[[\].]/g, '').trim(), tok = words(roh);
  let v = null, vf = null, vpos = -1;
  const teile = [], endteil = tok[tok.length - 1];
  for (let i = 0; i < tok.length; i++) {
    const t = i ? tok[i] : (GENUS[tok[i]] || NAMEN.includes(tok[i]) ? tok[i] : low(tok[i])), vor = i ? low(tok[i - 1]) : '';
    if (ARTIKEL[t]) {
      let j = i + 1;
      while (j < tok.length && /^[a-zäöü]/.test(tok[j])) j++;
      if (j >= tok.length) return { fehler: 'Wortgruppe ohne Nomen: ' + satz, teile, loesungen: [] };
      const text = [t].concat(tok.slice(i + 1, j + 1)).join(' '), les = lesarten(text), adv = VORWORT[vor] || (ORT.includes(vor) ? 34 : 0);
      if (!FORMEN.has(tok[j])) return { fehler: 'Nomen unbekannt: ' + tok[j], teile, loesungen: [] };
      teile.push({ text, les: les.filter((x) => !adv || String(adv).includes(x.k)), adv, von: i, bis: j, hinterNomen: i > 0 && /^[A-ZÄÖÜ]/.test(tok[i - 1]) && teile.length > 0 && teile[teile.length - 1].bis === i - 1 });
      i = j;
    } else if (PERSON[t] && !/^(im|am)$/.test(vor)) teile.push({ text: t, les: [{ k: Number(PERSON[t][0]), pl: false, person: PERSON[t][1] }], von: i, bis: i });
    else if (NAMEN.includes(t)) teile.push({ text: t, les: [1, 3, 4].map((k) => ({ k, pl: false })), von: i, bis: i });
    else if (VERBEN[t] && !v) { v = t; vf = VERBEN[t]; vpos = i; } else if (/^[A-ZÄÖÜ]/.test(t) && i && !ORT.includes(vor) && !VORWORT[vor] && !/^[a-zäöü]+(en|es|er)$/.test(tok[i - 1])) teile.push({ text: t, les: [{ k: 4, pl: true }], von: i, bis: i });
  }
  if (!v) return { fehler: 'Verb unbekannt: ' + satz, teile, loesungen: [] };
  const teil = GETEILT[`${v} ${endteil}`], faelle = teil ? [teil] : vf.faelle, loesungen = [];
  const frei = teile.filter((t) => !t.adv);
  if (teile.some((t) => !t.les.length)) return { fehler: null, teile, loesungen };
  (function rek(i, wahl) {
    if (i === frei.length) {
      const k = wahl.filter((x) => !x.attr).map((x) => x.k).sort().join('');
      if (faelle.some((f) => f === k)) loesungen.push(wahl.map((x) => x.k));
      return;
    }
    const t = frei[i], gesehen = new Set();
    t.les.forEach((l) => {
      const attr = l.k === 2;
      if (attr && !t.hinterNomen) return;
      // vor dem Verb steht nur ein Satzteil: Was dort hinter einem Nomen kommt, gehört zu diesem Nomen
      if (!attr && t.hinterNomen && t.bis < vpos) return;
      if (l.k === 1) { const z = l.person || (l.pl ? 'p' : 's'); if (z !== vf.zahl) return; }
      if (gesehen.has(l.k)) return;
      gesehen.add(l.k);
      rek(i + 1, wahl.concat({ k: l.k, attr }));
    });
  })(0, []);
  return { fehler: null, teile, frei, loesungen };
}
function fallVon(satz, gruppe) {
  const r = analyse(satz), g = gruppe && low(gruppe);
  if (r.fehler) return null;
  const adv = r.teile.find((t) => t.adv && t.text === g);
  if (adv && VORWORT[low(words(satz.replace(/[[\].]/g, ''))[adv.von - 1])] && adv.les.length) return adv.adv;
  const i = (r.frei || []).findIndex((t) => t.text === g);
  if (i < 0) return null;
  const k = Array.from(new Set(r.loesungen.map((l) => l[i])));
  return k.length === 1 ? k[0] : null;
}
/** Ist der Satz (mit eingesetzter Form) grammatisch möglich? */
const moeglich = (satz) => { const r = analyse(satz); return !r.fehler && r.loesungen.length > 0; };

/* ======================= Pronomen ======================= */
const PRON = { m: 'er - ihm ihn', f: 'sie - ihr sie', n: 'es - ihm es', p: 'sie - ihnen sie' };
const pronomen = (g, k) => PRON[g].split(' ')[k - 1];
const PERSONAL = { ich: 'ich - mir mich', du: 'du - dir dich' };
/** Verlangt das Verb bei einer Person den 3. Fall? (liest nur den Teilsatz) */
const WEM = /folg|geschrieben|macht .*Angst|gehört|passt|vertrau|schmeckt|leiht|leihe|antwortet|zeigt|gefällt|erzählt|helfen|hilft|gratuliere|gibt|winkt|flüstert|schenkt|schadet|glaubt/;
/** weitere Nomen in den Bezugssätzen */
const BEZUG = {
  m: 'Vogel Trainer Junge Fluss Hund Schrank Drachen Kapitän Käse Pilot Förster Kalender Zauberer Graben Wind Ast', f: 'Katze Spielerin Vase Forscherin Zeitung Köchin Wand Bucht Maus Tasche Tante Lichtung Lehrerin Kiste Reiterin Mütze Eule',
  n: 'Gebüsch Regal Skelett Haus Messer Kind Schiff Sofa Fernglas Reh Fenster Kaninchen Pferd Wasser',
};

/* ======================= Steigern ======================= */
const UMLAUT = words('lang kurz alt jung kalt warm stark schwach hart scharf klug groß');
const SONDER = { gut: ['besser', 'besten'], viel: ['mehr', 'meisten'], hoch: ['höher', 'höchsten'], nah: ['näher', 'nächsten'], 'groß': ['größer', 'größten'] };
function steigere(a) {
  if (SONDER[a]) return SONDER[a];
  const s = UMLAUT.includes(a) ? uml(a) : a;
  if (a.endsWith('e')) return [s + 'r', s + 'sten'];
  // nach d, t, s, ß, z und nach einem Vokal mit h ein e zum Sprechen
  return [s + 'er', s + (/[dtsßz]$|üh$/.test(s) ? 'esten' : 'sten')];
}

/* ======================= Wortarten im Satz ======================= */
const WA = {
  R: words('der die das dem den ein eine einen einem einer'),
  P: words('ich du er sie es wir ihr mir dir ihm ihn mich dich uns euch'),
  K: words('und oder aber denn weil dass wenn als bevor nachdem obwohl damit bis ob doch während sobald'),
  X: words(`heute gestern morgen dort hier bald immer jetzt oft nachher draußen drinnen abends nachts morgens nie vielleicht gleich noch schon links rechts leider überall manchmal oben zuerst danach vorhin
    sofort hierhin nicht an auf durch in unter mit nach hinter neben vor über ohne zwischen seit für von bei gegen`),
  '-': words('mehr im am zum gern'),
};
const VERBFORMEN = words(`füttert frisst klaut striegelt sucht gähnt malt rüttelt knabbert überholt knetet quietscht verliert klettert gräbt baut prüft weckt begrüßt enthält schneidet löscht entdeckt beleuchtet bewacht
  legt suchen liegt ist leihe zeigst bringt schreiben findet helft danken sind kenne kennt haben gibt findest ruft erzählt folgen male malst besuchen schläft tragt trage wartet kommt brauchen kennst glaube glaubt hörst hören
  bleiben regnet nimmst läufst schmilzt blühen weiß bellt hat essen waschen schneit trägt schnurrt erlosch schrie übt gewinnt geläutet rennen tickt magst öffne fragt duftet nehmen laufen friert vergessen geht klettern singen kocht decke
  klingeln stolpert lacht kam liefen lachten bring erreichen sitzt singt lag fahren wohnt steht treffen wirft stürmt läuft versteckt beginnt sitzen fehlt passt tanzt leuchten stelle scheint hängen hilft öffnet sehen schält backt flog
  bleibt spielen kriecht trinkt verkauft rudern liest zeige leihst schickt rufe antwortest erkläre hält frage warten mitkommt rennt erreicht hast tropft aufhört`);
const ADJEKTIVE = words(`hungrig klein fett frech reif jung braun müde trocken dick neu lustig kalt alt grün hart schnell weich rostig mutig steil schlau lang fein defekt laut ganz freundlich schwer bunt wild kräftig gefährlich klug
  frisch scheu saftig hell schmal fremd leer heiß blau warm klar steinig dunkel streng gerecht dicht sauer gruselig eng ruhig dünn leicht kühl still geheim spannend gemütlich voll kurz schlecht pünktlich fertig breit hoch
  nass krank tief langsam rund stark sicher nah rot kaputt`);
/** Wortart je Wort; '?' = in keiner Liste oder in mehreren */
function bestimme(tok) {
  return tok.map((x, i) => {
    const w = x.w, l = low(w), gross = w !== l && i > 0, anfang = i === 0;
    if (gross) return 'N';
    const c = ['R', 'P', 'K', 'X', '-'].filter((k) => WA[k].includes(l));
    if (VERBFORMEN.includes(l)) c.push('V');
    if (ADJEKTIVE.some((a) => [a, a.replace(/kel$/, 'kl'), a.replace(/uer$/, 'ur'), a === 'hoch' ? 'hoh' : a].some((s) => ['', 'e', 'er', 'es', 'en', 'em'].some((e) => s + e === l || (s.endsWith('e') && s.slice(0, -1) + e === l))))) c.push('A');
    if (!c.length && anfang && w !== l) return 'N';
    if (c.length > 1) {
      // „decke“, „weiß“: nach „ich“ ein Verb; „die/das“ vor einem Wort ist Artikel; „als“ am Satzanfang mit Nebensatz Bindewort
      if (c.includes('V') && i && /^(ich|du|er|sie|es|wir|ihr)$/i.test(tok[i - 1].w)) return 'V';
      return '?';
    }
    return c[0] || '?';
  });
}
/** Wortart eines einzelnen Wortes aus den Karten: Verb in der Grundform auf -n, Nomen groß, sonst Adjektiv aus der Endung oder Liste */
const ADJKARTEN = words(`mutig rund eckig hungrig weich traurig bunt schnell lustig kalt feucht neugierig glatt freundlich schwer langsam spitz hell gemütlich sauer fleißig durstig krumm leise stark müde giftig tief frech reif
  warm lang kurz scharf ängstlich glücklich ruhig schmutzig gefährlich salzig hoch dunkel wunderbar kräftig freudig`);
const wortart = (w) => (/^[A-ZÄÖÜ]/.test(w) ? 'N' : ADJKARTEN.includes(w) ? 'A' : /(en|ern|eln|n)$/.test(w) ? 'V' : '?');

/* ======================= Wortbau ======================= */
/** Wortfamilien: Muster, das jedes Mitglied trägt und kein Fremder */
const FAMILIE = {
  fahren: /fahr/i, lesen: /les/i, spielen: /spiel/i, malen: /mal/i, kochen: /k[oö]ch/i, Freund: /freund/i, wohnen: /wohn/i, Schule: /schul(?!ter|d)|schül/i, lernen: /lern/i, Sonne: /sonn/i, baden: /bad/i, Wind: /wind/i, danken: /dank/i,
  Farbe: /f[aä]rb/i, Garten: /g[aä]rt/i, Salz: /salz/i, springen: /spr[iu]ng/i, werfen: /w[eoü]rf|^wurf|einwurf/i, singen: /s[aäiu]ng/i, trinken: /tr[aäiu]nk/i, fliegen: /fl[iu]e?g|flog/i, schreiben: /schreib|schrieb|schrift/i, ziehen: /zieh|zug|zog/i,
  finden: /(^|[^p])f[iu]nd/i, binden: /b[aiu]nd/i, brechen: /br[eiuo]ch/i, sprechen: /spr[aäeou]ch/i, schneiden: /schnei?d|schnitt/i, 'schießen': /sch[iu]e?[sß]|schoss|schütz/i, 'schließen': /schl[iuoü]e?[sß]/i, helfen: /h[eio]lf/i, wachsen: /w[aä]chs|wachst/i,
  backen: /b[aä]ck(en|er|o|$)/i, bauen: /b[aä]u(?!ch)/i, messen: /messe|messg|ma[ß]/i, raten: /rat[eg]|rät/i, reiten: /reit|ritt/i, 'gießen': /g[iuo]e?[sß]/i, treiben: /tr(ei|ie)b/i, stehlen: /st[aeio]e?hl/i,
};
/** Wörter in den Familientexten, zweites Mal getippt: Stichwort aus dem Satz → Wort */
const FAMSATZ = {
  strahlt: 'glücklich', 'für die Prüfung': 'Glück', Niederlage: 'unglücklich', Lied: 'beglücken', Muskeln: 'kräftig', letzter: 'Kraft', 'müde und': 'kraftlos', Handschlag: 'bekräftigen',
  Sprung: 'Mut', Ritterin: 'mutig', 'vier Niederlagen': 'mutlos', Auftritt: 'ermutigen', 'bester .*\\.': 'Freund', 'Verkäuferin': 'freundlich', 'grüßt': 'unfreundlich', Unsere: 'Freundschaft',
  'Baby braucht': 'Schlaf', 'gähnt': 'schläfrig', 'Auge zu': 'schlaflos', Nachtlicht: 'einschlafen', dunkle: 'Wolke', kaum: 'wolkig', strahlend: 'wolkenlos', 'Am Abend soll': 'bewölken', Welche: 'Farbe', 'schwarz-weiß': 'farbig', durchsichtig: 'farblos', Ostern: 'färben',
  rief: 'Hilfe', packt: 'hilfsbereit', zappelt: 'hilflos', Kannst: 'helfen', 'dünnen Eis': 'Gefahr', Feuer: 'gefährlich', Schlange: 'ungefährlich', Steine: 'gefährden', Lesezimmer: 'Ruhe', Wellen: 'ruhig', Gewitter: 'unruhig', weinende: 'beruhigen',
  Rennen: 'Durst', gierig: 'durstig', 'Wüste': 'verdursten', Tee: 'durstlöschend', Pilz: 'Gift', Beeren: 'giftig', 'Diese Farbe': 'ungiftig', 'Märchen': 'vergiften', verletzt: 'Wunder', Urlaub: 'wunderbar', Turnerin: 'bewundern', 'leere Glas': 'verwundert',
  Sieben: 'Zahl', Papagei: 'zählen', Kasse: 'bezahlen', Sterne: 'zahllos', 'zu zwei': 'Spiel', 'drei Tore': 'Spieler', Karten: 'spielen', 'Kätzchen': 'verspielt', Nimm: 'Dank', 'freut sich': 'dankbar', mault: 'undankbar', Paket: 'bedanken',
};
/** passendes Wort zu einem Satz mit Lücke, null bei keinem oder mehreren Treffern */
const famWort = (satz) => { const l = Object.keys(FAMSATZ).filter((s) => new RegExp(s).test(satz)).sort((a, b) => b.length - a.length); const w = Array.from(new Set(l.map((s) => FAMSATZ[s]))); return w.length === 1 || (w.length === 2 && /vier Niederlagen/.test(satz)) ? w[0] : null; };
/** Sätze in GROSSBUCHSTABEN: Jeder Satz hat genau ein gebeugtes Verb. Steht ein anderes aus dieser Liste da, ist das markierte Wort keines. */
const GEBEUGTES = words('JUCKT IST SUMMT DAUERT HAT FEIERT MACHT SPIELT SCHLÄFT WAR HÄLT GAB SCHREIBT LIEGEN GLITZERT RÄUMEN TROPFT QUIETSCHT SCHÜTZT LIEGT KAM STEHT BEGINNT GLÄNZT WECHSELT FÜHRT ANGELT WIRD NIMMT BELLT BEKOMMT');
function doppelArt(satz) {
  const l = words(satz.replace(/[.,]/g, '')), i = l.findIndex((w) => w[0] === '[');
  if (!l.some((w) => GEBEUGTES.includes(w))) return 'Verb';
  if (/^(HUND|NADEL|DECKE|SCHEIBE)$/.test(l[i + 1] || '') || /^(IST|ZU|SCHON|IMMER)$/.test(l[i - 1] || '')) return 'Adjektiv';
  return 'Nomen';
}
/** Geschlecht des letzten Teils zusammengesetzter Nomen */
const LETZTER = { Tor: 'das', 'Tür': 'die', Hof: 'der', Tuch: 'das', Mannschaft: 'die', Jacke: 'die', Schirm: 'der', 'Bürste': 'die', Handlung: 'die', Messer: 'das', Kompott: 'das', Teller: 'der', Marke: 'die', Hahn: 'der', Schild: 'das', Kugel: 'die', Brot: 'das', Diele: 'die', Tag: 'der', Nacht: 'die', Korb: 'der', Feuer: 'das', Licht: 'das', Haus: 'das', Tisch: 'der', Schrank: 'der', Bad: 'das', Strecke: 'die', Papier: 'das', Platz: 'der', Pfanne: 'die' };
/** Wortart aus der Nachsilbe */
const nachsilbenArt = (w) => (/(ig|lich|bar|sam|isch|los)$/i.test(w) ? 'A' : /(ung|heit|keit|nis|schaft|tum|er)$/i.test(w) ? 'N' : '?');

module.exports = { words, low, cap, analyse, fallVon, moeglich, lesarten, GENUS, FORMEN, pronomen, PERSONAL, WEM, BEZUG, steigere, bestimme, wortart, GEBEUGT, famWort, doppelArt, FAMILIE, LETZTER, nachsilbenArt, ARTIKEL, UMLAUT, SONDER, NAMEN };
