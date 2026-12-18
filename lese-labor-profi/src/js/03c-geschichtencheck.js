/* ===== Geschichten-Check: Punkte wie auf einem Bewertungsbogen =====
   Für Schreibaufträge mit profil "erzaehlung" oder "grusel". Jedes Kriterium ist ein Punkt.
   Geprüft wird nur, was sich am Text beobachten lässt (Überschrift, Absätze, wörtliche Rede und ihre Zeichen,
   Gefühle, Sinne, Präteritum …). Ob die Geschichte logisch und spannend ist, beurteilt der Eltern-Bogen.
   Das Modul ist rein (kein DOM) – tools/geschichte-pruefen.mjs prüft damit jede Beispielgeschichte. */
const GCB = '(^|[^a-zäöüß])'; // Wortanfang
const GC = {
  GEFUEHLE: [
    new RegExp(`vor freude|freute (mich|sich|uns)|überglücklich|strahlte (vor|über)|jubelte|juchzte|hüpfte vor|herz (hüpfte|machte einen (sprung|hüpfer))|${GCB}glücklich(?!erweise)|grinste|${GCB}froh(e|er|en)?(?![a-zäöüß])|fröhlich`),
    new RegExp(`traurig|tränen|weinte|schluchzte|enttäusch|kloß im hals|${GCB}unglücklich`),
    /wütend|zornig|ärgerte|vor wut|platzte[^.!?]{0,15}kragen|stinksauer|empört/,
    /staunte|traute[^.!?]{0,15}augen|mund[^.!?]{0,15}offen|verblüfft|überrascht|sprachlos|kinnlade/,
    new RegExp(`${GCB}stolz(e|er|en|es)?(?![a-zäöüß])`), /aufgeregt|kribbel|nervös|neugierig/, /schämte|peinlich|rot wie eine tomate|lief[^.!?]{0,10}rot an/,
    /mutig|nahm[^.!?]{0,15}mut zusammen|fasste mir ein herz|tapfer/, /lachte|kicherte|prustete/,
    new RegExp(`erschrak|erschrocken|zuckte zusammen|fürchtete|${GCB}angst`), /einsam|sehnsucht|vermisste|heimweh/, /erleichter|stein[^.!?]{0,25}herzen|atmete[^.!?]{0,20}auf/,
  ],
  SPANNUNG: /plötzlich|auf einmal|mit einem (mal|schlag)|im (selben|gleichen|nächsten) (moment|augenblick)|gerade als|in diesem (moment|augenblick)|da geschah|wie aus dem nichts|ohne vorwarnung|kaum hatte/,
  SINNE: {
    hören: new RegExp(`${GCB}hör|knarr|quietsch|knack|raschel|heult|heulte|flüster|polter|klirr|tropf|summ|kratz|pfiff|rauscht|wimmer|krach|stille|geräusch|(?<!herz)klopf|ächz|knister|zwitscher|brumm`),
    sehen: new RegExp(`${GCB}(sah|sahen|seh|sieh|sieht)(?!r)|schatten|finster|flacker|glitzer|leucht|blitz(?!schnell)|schimmer|nebel|umriss|gestalt|funkel|dämmer|grau(?!sam|en)|schwarz|bunt|${GCB}hell|dunkel|golden|${GCB}rot(e|er|en|es)?(?![a-zäöüß])|${GCB}blau|${GCB}grün`),
    riechen: new RegExp(`${GCB}roch|duft|gestank|${GCB}stank|modrig|muffig|riech|faulig|schimmel|${GCB}rauch`),
    fühlen: new RegExp(`kalt|eisig|feucht|klebrig|${GCB}rau(e|er|en)?(?![a-zäöüß])|glitschig|spürte|fühlte|zitter|gänsehaut|schauer|berühr|nass|frier|fror|weich|${GCB}warm|(?<!ich )heiß(?!t)|staubig|kitzel`),
    schmecken: new RegExp(`schmeck|geschmack|bitter(?!lich|kalt)|salzig|${GCB}süß|${GCB}sauer|auf der zunge`),
  },
  GRUSELZUTATEN: { 'Dunkelheit': /nacht|dunkel|finster|mitternacht|mond/, 'Wetter': /sturm|stürmisch|wind|nebel|regen|gewitter|donner|blitz/, 'unheimlicher Ort': /keller|dachboden|speicher|friedhof|wald|ruine|flur|treppe|gang|gruft|scheune|schuppen/, 'Geräusche': /knarr|quietsch|knack|raschel|heul|poltert|ächz|klirr|wimmer|kratz/, 'Schatten und Gestalten': /schatten|gestalt|umriss|augen/, 'Alleinsein': /allein|niemand/, 'Licht': /kerze|taschenlampe|flacker|laterne/ },
  SCHWACH: { ging: 'schlich, rannte, schlenderte, stapfte', gingen: 'schlichen, rannten, schlenderten', sagte: 'flüsterte, rief, murmelte, stammelte', sagten: 'flüsterten, riefen', machte: 'öffnete, baute, knipste an, riss auf', machten: 'öffneten, bauten', geht: 'schleicht → schlich', gehe: 'schleiche → schlich', sagt: 'ruft → rief', sage: 'rufe → rief', macht: 'öffnet → öffnete' },
  // Wörter, mit denen wörtliche Rede angekündigt oder begleitet wird
  SPRECH: new RegExp(`${GCB}(an|zu|nach|aus|los|ein|dazwischen|zurück|weiter|her|hin|ver|be|er)?(sag|rief|ruf|flüster|frag|antwort|schrie|schrei|brüll|murmel|wisper|stammel|keuch|meint|erklär|jubel|dacht|denk|lacht|kicher|seufz|stöhn|piep|knurr|zisch|jammer|befahl|erwider|entgegne|wiederhol|grinst|maunz|miau|bellt|quiek|krächz|hauch|tuschel|plapper|schimpf|lobt|staunt|juchz|kreisch|heul|wimmer|brumm|sprach|sprech|spricht|bettel|tröst|verkünd|ergänz|platzt|prust|japs|schluchz|stotter|befiehl|warnt|mahnt|drängel|nuschel|säusel|schnief|fauch|grummel|maul|motz|protestier|zwitscher|quengel|gähn|räusper|schnauf|ächz|kläff|wiehert|mecker|lispel|witzel|scherz|erzähl|bericht|versprach|verriet|gestand|beschwer|las vor|lese vor|liest vor)[a-zäöüß]*|${GCB}(bat|baten|bitte|bitten)(?![a-zäöüß])`),
  STOPP: new Set('mein meine meinen meinem meiner meines dein deine deinen deinem deiner sein seine seinen seinem seiner seines ihre ihren ihrem ihrer ihres unser unsere unseren unserem unserer euer eure der die das den dem des ein eine einen einem einer und oder aber ich du er sie es wir ihr mir mich dir dich ihm ihn uns euch sich ist war sind waren hat hatte haben hatten wird wurde würde nicht auch dann da mit von zu im in am an auf aus bei für nach so wie als wenn weil dass noch schon sehr ganz mal man was wer wo nur doch ja nein wieder konnte konnten wollte wollten musste mussten durfte sollte einmal etwas alles immer dort hier jetzt gerade denn also über unter vor hinter neben zwischen durch gegen ohne bis um diese dieser dieses diesen keine keinen kein einer ihnen sie seinem'.split(' ')),
};
/* Präsens erkennen: Formen häufiger Verben (ich lache / er lacht / wir lachen) plus unregelmäßige Formen.
   Nur kleingeschriebene Wörter außerhalb der wörtlichen Rede zählen (so ist „die Falle“ kein „ich falle“). */
GC.PRAESENS = (() => {
  const s = new Set('ist sind bin bist hat habe hast gibt wird werde will kann muss darf soll mag möchte weiß läuft fährt trägt hält lässt sieht liest nimmt gibt isst spricht trifft hilft wirft fällt schläft stößt wäscht schließt bläst gräbt rät brät'.split(' '));
  const wir = new Set('sind haben werden wollen können müssen dürfen sollen mögen'.split(' '));
  const staemme = ('lach spiel such wart land bell schimpf wink kau frühstück kletter wackel schweb lausch flüster kicher klopf hüpf tanz sing spring renn schau guck hol leg stell setz dreh öffn zitter stolper flitz rutsch pack zieh schieb drück zeig hör mach sag geh steh komm bleib schlaf lieg sitz schrei ruf fühl spür merk denk glaub hoff wünsch freu ärger wein schluchz seufz staun grins schnupper riech schmeck blick starr lächel nick tast schleich krabbel kriech flieg fall lauf fahr trag halt lass seh les nehm ess sprech treff helf werf find schwimm klingel knurr quietsch knarr polter raschel flacker leucht glitzer kling brumm summ pfeif heul tropf rausch wach wohn bau mal schreib rechn lern putz räum koch back kauf bring renn schleuder sprint jubel kuschel streichel füttr bürst kämm wasch träum wink rodel radel paddel tauch fang sammel ruder hämmer kratz schnapp schleck lutsch knabber kicher brüll piep zisch').split(' ');
  for (const st of staemme) {
    s.add(st + 'e'); s.add(/[dt]$|[^aeiouäöülrh]n$/.test(st) ? st + 'et' : st + 't');
    wir.add(/[lr]$/.test(st) && /e[lr]$/.test(st) ? st + 'n' : st + 'en');
  }
  return { s, wir };
})();
/** Wort am Wortanfang finden; lange Wörter ohne Endung (-e, -n, -en), damit „Spuren“ auch „Spur“ findet. */
function gcEnthaelt(wort, klein) {
  let s = String(wort).toLowerCase().trim();
  if (s.length > 5) s = s.replace(/(en|n|e)$/, '');
  return new RegExp(`${GCB}${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(klein);
}
/** Gerade und französische Anführungszeichen in „…“ umwandeln, damit alle Prüfungen sie gleich behandeln. */
function gcAnfuehrung(t) {
  return String(t).replace(/»/g, '„').replace(/«/g, '“').replace(/”/g, '“')
    .replace(/(^|[\s(:\-–])"(?=\S)/g, '$1„').replace(/"/g, '“');
}
/** Text ohne wörtliche Rede, Groß-/Kleinschreibung bleibt. */
const gcOhneRede = (t) => String(t).replace(/„[^„“]*(“|$)/g, ' ');
/** Verneinte Gefühle („nicht traurig“, „keine Angst“) zählen nicht. */
const gcOhneVerneinung = (klein) => klein.replace(/(^|[^a-zäöüß])(nicht|kein|keine|keinen|keiner)\s+(so\s+|mehr\s+|sehr\s+|gar\s+|einmal\s+)?[a-zäöüß]+/g, ' ');
/** Sätze: Abkürzungen bleiben ganz, „…!“, rief sie. gehört zum vorigen Satz, … vor kleinem Wort trennt nicht. */
function gcSaetze(text) {
  const P = '\u2024';
  const roh = String(text).replace(/\n+/g, ' ')
    .replace(/\b(?:z\.\s?B|u\.\s?a|d\.\s?h|usw|bzw|ca|etc|Nr|vgl|evtl|ggf|Std|Min|Hr|Fr|Dr)\.(?=\s+[a-zäöüß0-9])/g, (m) => m.replace(/\./g, P))
    .replace(/(\d)\.(?=\s+[a-zäöüß0-9])/g, '$1' + P)
    .replace(/(\.\.\.|…)(?=\s+[a-zäöüß])/g, P + P + P);
  return (roh.match(/[^.!?…]+[.!?…]+[“"»«]?|[^.!?…]+$/g) || [])
    .map((s) => s.trim().split(P).join('.'))
    .reduce((alle, s) => { if (alle.length && (/^,/.test(s) || (/[“"»«]$/.test(alle[alle.length - 1]) && /^[a-zäöüß]/.test(s)))) alle[alle.length - 1] += ' ' + s; else alle.push(s); return alle; }, [])
    .filter((s) => FT.woerter(s).length);
}
/** Wörtliche Reden: „…“ mit Redebegleitsatz (Sprechwort davor/danach) oder Doppelpunkt davor. Namen und Schilder zählen nicht. */
function gcReden(t) {
  const out = [];
  const re = /„([^„“]*)(“|$)/g; let m;
  while ((m = re.exec(t))) {
    const vor = t.slice(Math.max(0, m.index - 70), m.index), nach = t.slice(m.index + m[0].length, m.index + m[0].length + 70);
    const vorSatz = vor.split(/[.!?…]\s|“/).pop(), nachSatz = nach.split(/[.!?…](\s|$)|„/)[0];
    if (/:\s*$/.test(vor) || GC.SPRECH.test(vorSatz.toLowerCase()) || GC.SPRECH.test(nachSatz.toLowerCase())) out.push({ index: m.index, inhalt: m[1], zu: !!m[2] });
  }
  return out;
}
/** Zeichensetzung bei der wörtlichen Rede → Liste kindgerechter Fehlerhinweise. */
function gcRedeZeichen(t) {
  const f = [];
  const auf = (t.match(/„/g) || []).length, zu = (t.match(/“/g) || []).length;
  if (auf !== zu) f.push('Zu jedem Anführungszeichen unten („) gehört eines oben (“).');
  const sprech = GC.SPRECH.source, kl = t.toLowerCase();
  if (new RegExp(`“(?:${sprech})`).test(kl)) f.push('Nach der wörtlichen Rede kommt vor dem Begleitsatz ein Komma: „Komm mit!“, rief sie.');
  if (/[.]“\s*,/.test(t)) f.push('Steht der Begleitsatz hinten, fällt der Punkt in der Rede weg: „Ich komme“, sagte er.');
  if (new RegExp(`(?:${sprech})(\\s+[a-zäöüß]+){0,4}\\s+„`).test(kl)) f.push('Steht der Begleitsatz vorne, kommt ein Doppelpunkt: Sie rief: „Hilfe!“');
  return f;
}
const gcGross = (s) => s[0].toUpperCase() + s.slice(1);
/** Prüft eine Geschichte → { kriterien: [{ name, ok, t }], ok, gesamt }. */
function geschichteCheck(text, a) {
  const grusel = a.profil === 'grusel';
  const z = Object.assign(grusel ? { angst: 3, erleichterung: 1, rede: 3, sinne: 4, zutaten: 4 } : { rede: 2, sinne: 3, gefuehle: 3 }, a.ziele || {});
  const K = [], punkt = (name, ok, gutText, tippText) => K.push({ name, ok: !!ok, t: ok ? gutText : tippText });
  const zeilen = gcAnfuehrung(text || '').split('\n').map((x) => x.trim());
  const erste = zeilen.find((x) => x) || '';
  const hatTitel = !!erste && FT.woerter(erste).length >= 1 && FT.woerter(erste).length <= 8 && !/[.,:;“]\s*$/.test(erste) && zeilen.filter((x) => x).length > 1;
  const koerper = hatTitel ? zeilen.slice(zeilen.indexOf(erste) + 1).join('\n') : zeilen.join('\n');
  const klein = koerper.toLowerCase(), ohneR = gcOhneRede(koerper), ohne = ohneR.toLowerCase();
  const w = FT.woerter(koerper), nw = w.length;
  const absaetze = koerper.split(/\n+/).map((x) => x.trim()).filter((x) => FT.woerter(x).length >= 3);
  const saetze = gcSaetze(koerper);

  punkt('Überschrift', hatTitel, `Überschrift: „${erste}“`, 'Schreib in die erste Zeile eine kurze Überschrift, die neugierig macht – ohne Punkt und ohne das Ende zu verraten.');
  const rw = a.reizwoerter || [];
  if (rw.length) {
    const fehlt = rw.filter((x) => !gcEnthaelt(x, klein));
    punkt('Reizwörter', !fehlt.length, `Alle Reizwörter sind eingebaut (${rw.join(', ')}).`, `Es fehlt noch ${fehlt.map((x) => `„${x}“`).join(', ')}. Baue ${fehlt.length === 1 ? 'es' : 'sie'} sinnvoll ein.`);
  }
  for (const zs of a.zusatz || []) {
    const bereich = zs.anfang ? (absaetze[0] || '').toLowerCase() : klein;
    const n = zs.woerter.filter((x) => gcEnthaelt(x, bereich)).length;
    punkt(zs.titel, n >= (zs.min || 1), zs.gut || `${zs.titel}: gelungen.`, zs.tipp);
  }
  punkt('Länge', nw >= a.minWoerter, `${nw} Wörter – lang genug.`, `${nw} von mindestens ${a.minWoerter} Wörtern. Erzähle im Hauptteil Schritt für Schritt, was passiert, was die Figuren denken, fühlen und sagen.`);
  {
    const zuViele = absaetze.length > Math.max(3, Math.ceil(saetze.length / 2));
    punkt('Absätze', absaetze.length >= 3 && !zuViele, `${absaetze.length} Absätze – gut gegliedert.`,
      zuViele ? 'Ein Absatz besteht aus mehreren Sätzen, die zusammengehören. Schreib nicht jeden Satz in eine neue Zeile, sondern beginne einen neuen Absatz, wenn etwas Neues passiert.'
        : `Gliedere in Absätze (jetzt ${absaetze.length}): ${a.einleitung ? 'mehrere Absätze für den Hauptteil und einen kurzen Schluss' : 'Einleitung, mehrere Absätze für den Hauptteil, Schluss'}. Beginne jeden Absatz in einer neuen Zeile.`);
  }
  const wz = absaetze.map((x) => FT.woerter(x).length);
  const mitEinl = !a.einleitung && wz.length >= 3;
  {
    const schluss = wz.length >= 2 ? wz[wz.length - 1] : 0, einl = mitEinl ? wz[0] : 0;
    const haupt = nw - schluss - einl;
    const ok = wz.length >= 2 && haupt > 2 * schluss && haupt > 2 * einl && haupt >= 40;
    punkt('Hauptteil am längsten', ok, `Aufbau: Der Hauptteil (${haupt} Wörter) ist der längste Teil.`, wz.length < 2 ? 'Der Hauptteil soll der längste Teil sein – Einleitung und Schluss sind kurz (2–3 Sätze).' : `Der Hauptteil (${haupt} Wörter) soll viel länger sein als ${einl > schluss ? `die Einleitung (${einl} Wörter)` : `der Schluss (${schluss} Wörter)`}. Erzähle dort mehr und fasse ${einl > schluss ? 'die Einleitung' : 'den Schluss'} in 2–3 Sätzen.`);
  }
  {
    // Der Höhepunkt gehört in den Hauptteil, nicht in Einleitung oder Schluss.
    const haupt = absaetze.length >= 3 ? absaetze.slice(mitEinl ? 1 : 0, -1).join(' ') : koerper;
    punkt('Höhepunkt', GC.SPANNUNG.test(gcOhneRede(haupt).toLowerCase()), 'Im Hauptteil gibt es einen spannenden Moment (z. B. „plötzlich“, „im selben Augenblick“).', 'Mach den Höhepunkt im Hauptteil spürbar: Wörter wie „Plötzlich …“, „Im selben Augenblick …“, „Gerade als …“ zeigen, dass jetzt etwas Wichtiges passiert.');
  }
  const gefText = gcOhneVerneinung(klein);
  if (grusel) {
    const angst = FT.ANGST.filter((r) => r.test(gefText)).length;
    punkt('Angst zeigen', angst >= z.angst, `${angst} Redewendungen für Angst – stark!`, `Redewendungen für Angst: ${angst} von mindestens ${z.angst}. Zum Beispiel: „Mein Herz rutschte mir in die Hose.“, „Ein eiskalter Schauer lief mir über den Rücken.“`);
    const erl = FT.ERLEICHTERUNG.filter((r) => r.test(gefText)).length;
    punkt('Erleichterung', erl >= z.erleichterung, 'Du zeigst die Erleichterung am Ende.', 'Zeig die Erleichterung mit einer Redewendung, z. B. „Mir fiel ein Stein vom Herzen.“ oder „Ich atmete erleichtert auf.“');
    const zut = Object.entries(GC.GRUSELZUTATEN).filter(([, r]) => r.test(ohne)).map(([k]) => k);
    punkt('Gruselzutaten', zut.length >= z.zutaten, `Gruselzutaten: ${zut.join(', ')}.`, `Gruselzutaten: ${zut.length ? zut.join(', ') : 'noch keine'}. Nimm mehr dazu, z. B. ${Object.keys(GC.GRUSELZUTATEN).filter((k) => !zut.includes(k)).slice(0, 3).join(', ')}.`);
  } else {
    const gef = GC.GEFUEHLE.filter((r) => r.test(gefText)).length;
    punkt('Gefühle zeigen', gef >= z.gefuehle, `Man spürt die Gefühle der Figuren (${gef} verschiedene).`, `Gefühle: ${gef} von mindestens ${z.gefuehle}. Zeig, wie es den Figuren geht: „Mein Herz hüpfte vor Freude.“, „Ich traute meinen Augen nicht.“, „Vor Wut wurde ich rot.“`);
  }
  const reden = gcReden(koerper);
  punkt('Wörtliche Rede', reden.length >= z.rede, `${reden.length} wörtliche Reden – deine Figuren sprechen und denken.`, `Wörtliche Rede: ${reden.length} von mindestens ${z.rede}. Lass die Figuren sprechen, rufen oder flüstern – mit Begleitsatz: „Schnell, komm!“, rief ich.`);
  {
    const f = gcRedeZeichen(koerper);
    punkt('Zeichen der wörtlichen Rede', reden.length > 0 && !f.length, 'Die Zeichen bei der wörtlichen Rede stimmen.', reden.length ? f[0] : 'Schreib wörtliche Rede mit Anführungszeichen und Begleitsatz: „Wer ist da?“, flüsterte ich. / Sie rief: „Hilfe!“');
  }
  {
    const sinne = Object.entries(GC.SINNE).filter(([, r]) => r.test(ohne)).map(([k]) => k);
    punkt('Mit allen Sinnen', sinne.length >= z.sinne, `Sinne: ${sinne.map(gcGross).join(', ')}.`, `Sinne: ${sinne.length ? sinne.map(gcGross).join(', ') : 'noch keine'} (Ziel: ${z.sinne}). Ergänze, was die Figur ${['hören', 'sehen', 'riechen', 'fühlen'].filter((s) => !sinne.includes(s)).join(', ')} kann.`);
  }
  {
    const tok = FT.woerter(ohneR);
    const praes = new Set();
    tok.forEach((x, i) => {
      if (!/^[a-zäöüß]/.test(x)) return;
      if (GC.PRAESENS.s.has(x)) praes.add(x);
      else if (GC.PRAESENS.wir.has(x) && i && tok[i - 1].toLowerCase() === 'wir') praes.add('wir ' + x);
    });
    const p = [...praes];
    punkt('Präteritum', p.length < 2, 'Du erzählst im Präteritum.', `Bleib im Präteritum: ${p.slice(0, 4).map((x) => `„${x}“`).join(', ')} stehen im Präsens (ist → war, geht → ging, lache → lachte). In der wörtlichen Rede darf das Präsens stehen.`);
  }
  if (a.erzaehlform === 'ich' || a.erzaehlform === 'er') {
    const ichRe = /\b(ich|mich|mir|mein|meine|meinen|meinem|meiner|meines)\b/g;
    const ich = (ohne.match(ichRe) || []).length;
    const hinten = (ohne.slice(Math.floor(ohne.length * 0.6)).match(ichRe) || []).length;
    const ok = a.erzaehlform === 'ich' ? ich >= 4 && hinten >= 1 : ich <= 1;
    punkt('Erzählform', ok, a.erzaehlform === 'ich' ? 'Du bleibst beim Ich-Erzähler.' : 'Du bleibst beim Er-/Sie-Erzähler.', a.erzaehlform === 'ich' ? 'Erzähle durchgehend in der Ich-Form – bis zum Schluss: „Ich hörte …“, „Mir lief …“.' : 'Erzähle durchgehend in der Er-/Sie-Form (außer in der wörtlichen Rede): „Sie lief …“, „Er rief …“.');
  }
  {
    const anf = {};
    for (const s of saetze) { const x = (FT.woerter(s)[0] || '').toLowerCase(); if (x) anf[x] = (anf[x] || 0) + 1; }
    const grenze = Math.max(3, Math.ceil(saetze.length / 5));
    const wieder = Object.entries(anf).filter(([x, n]) => n >= grenze || (['dann', 'und', 'da'].includes(x) && n >= 2)).sort((p, q) => q[1] - p[1]);
    punkt('Satzanfänge', !wieder.length, 'Deine Satzanfänge sind abwechslungsreich.', `Satzanfänge: ${wieder.map(([x, n]) => `„${gcGross(x)}“ (${n}×)`).join(', ')}. Probiere: Plötzlich, Kurz darauf, Am Abend, Zum Glück, Vorsichtig …`);
  }
  {
    const schwach = Object.keys(GC.SCHWACH).map((v) => [v, (ohne.match(new RegExp(`\\b${v}\\b`, 'g')) || []).length]).filter(([, n]) => n);
    const summe = schwach.reduce((s, [, n]) => s + n, 0);
    punkt('Treffende Verben', summe < 3, 'Du benutzt treffende Verben.', `Treffende Verben: ${schwach.map(([v, n]) => `„${v}“ (${n}×)`).join(', ')}. Probiere: ${schwach.slice(0, 2).map(([v]) => `${v} → ${GC.SCHWACH[v]}`).join('; ')}.`);
  }
  {
    // Verben/Adjektive ab der 3. Wiederholung (längere Texte etwas mehr); Nomen erst bei sehr vielen Wiederholungen.
    const n = {}, schreib = {};
    for (const x of w) {
      const k = x.toLowerCase(); if (k.length < 4 || GC.STOPP.has(k) || rw.some((r) => r.toLowerCase() === k)) continue;
      n[k] = (n[k] || 0) + 1; if (!schreib[k] || x !== k) schreib[k] = x;
    }
    const grenzeKlein = Math.max(3, Math.ceil(nw / 70)), grenzeGross = Math.max(8, Math.ceil(nw / 25));
    const oft = Object.entries(n).filter(([k, c]) => c >= (schreib[k] === k ? grenzeKlein : grenzeGross)).sort((p, q) => q[1] - p[1]).slice(0, 4);
    punkt('Wortwiederholungen', !oft.length, 'Du wiederholst kaum Wörter.', `Diese Wörter kommen oft vor: ${oft.map(([k, c]) => `„${schreib[k]}“ (${c}×)`).join(', ')}. Ersetze manche durch ein anderes Wort oder ein Pronomen (er, sie, es).`);
  }
  {
    const klein1 = saetze.filter((s) => /^„?[a-zäöüß]/.test(s));
    const ende = koerper.trim();
    const schluss = !ende || /[.!?…“]\s*$/.test(ende);
    punkt('Satzanfang groß, Satzende mit Zeichen', !klein1.length && schluss, 'Satzanfänge groß und Satzschlusszeichen gesetzt.', [klein1.length ? `Diese Sätze beginnen klein: ${klein1.slice(0, 2).map((s) => `„${s.replace(/^„/, '').slice(0, 24)}…“`).join(', ')}. Satzanfänge schreibt man groß.` : '', schluss ? '' : 'Am Ende fehlt ein Satzschlusszeichen (. ! ?).'].filter(Boolean).join(' '));
  }
  const ok = K.filter((k) => k.ok).length;
  return { kriterien: K, ok, gesamt: K.length };
}
/** Eltern-Bogen: Was der Computer nicht beurteilen kann. Je 0–2 Punkte. */
const ELTERN_BOGEN = [
  'Passt zum Auftrag (Thema, Einleitung, Bilder bzw. Reizwörter sinnvoll genutzt)',
  'Roter Faden: logisch und verständlich erzählt, nichts Wichtiges fehlt',
  'Spannung steigt bis zu einem Höhepunkt',
  'Der Schluss passt und rundet die Geschichte ab',
  'Gedanken und Gefühle der Figuren werden lebendig',
  'Eigene, fantasievolle Ideen und anschauliche Wörter',
  'Rechtschreibung (kaum Fehler)',
  'Zeichensetzung (Satzzeichen, Kommas, wörtliche Rede)',
];
