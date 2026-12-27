/* ==========================================================================
   D5.2 „Satzglied-Werkstatt“ (Plan docs/gymnasium/KONZEPT.md 4.2): Erzeuger, Erklärungen und die Prüflogik der vier eigenen Aufgabentypen.
   Ohne Oberfläche und ohne DOM: läuft im Browser (LT.gym.d5satz) und in Node. Daten: d5-satz-daten.js (vorher laden), Oberfläche und
   Anmeldung: d5-satz.js (danach laden). Unabhängige Prüfung: tests/lib/d5-satz-regeln.js, tests/lib/d5-satz-props.js.

   Acht Fertigkeiten (Schlüssel d5-satz-…) mit je acht Stufen: umstellen, praedikat, subjekt, objekt, adverbiale, bestimmen, satzart, nebensatz.

   Eigene Aufgabentypen (Felder über die gemeinsamen hinaus):
     d5-satz-woerter    Wörter eines Satzes antippen. units: [Wort], end: '.', komma: [Nummern der Wörter mit Komma danach], a: [Nummern],
                        eins: true (genau ein Wort), glieder: [{ r, text, von, bis }] (für Erklärung und Auflösung). given: [Nummern]
     d5-satz-schnitt    Satz zerschneiden. units, end, a: [Nummern der Wörter, VOR denen geschnitten wird], glieder. given: [Nummern]
     d5-satz-umstellen  Blöcke verschieben. blocks: [{ v, text, r }], start: [v …], form: 'aussage' | 'frage' | 'wfrage', vorn: v | null,
                        nichtVorn: v | null, a: [v …] (eine gute Lösung), end. given: [v …]. Es gilt JEDE Reihenfolge, die ein richtiger Satz
                        ist (pruefeFolge): nicht nur die gespeicherte. Ungewohnte, aber mögliche Reihenfolgen bekommen erst einen Hinweis.
     d5-satz-namen      Blöcke benennen. blocks: [{ v, text, r }], namen: [{ v, text, klein }], a: { v: Name }, fest: { v: Text }. given: { v: Name }

   Umstellprobe mit EINDEUTIGEN Sätzen: ordnungen() lässt nur Reihenfolgen zu, in denen kein Satzglied als Beifügung des vorigen gelesen
   werden kann („das Fahrrad im Keller“, „am Samstag der alten Dame“) und ein Objekt nur dann vorn steht, wenn sein Fall erkennbar ist.
   ========================================================================== */
(function (root) {
  'use strict';
  const D = root ? root.LT.gym.d5satz.data : require('./d5-satz-daten').data;
  const S = {};

  /* ---------------- Satzglieder ---------------- */
  const INFO = {
    S: { name: 'Subjekt', art: 'das Subjekt', ein: 'ein Subjekt', frage: 'Wer oder was?', klein: '' },
    P: { name: 'Prädikat', art: 'das Prädikat', ein: 'ein Teil des Prädikats', frage: 'Was tut jemand? Was geschieht?', klein: '' },
    D: { name: 'Dativobjekt', art: 'das Dativobjekt', ein: 'ein Dativobjekt', frage: 'Wem?', klein: '' },
    A: { name: 'Akkusativobjekt', art: 'das Akkusativobjekt', ein: 'ein Akkusativobjekt', frage: 'Wen oder was?', klein: '' },
    L: { name: 'Lokaladverbiale', art: 'das Lokaladverbiale', ein: 'ein Lokaladverbiale', frage: 'Wo? Wohin? Woher?', klein: 'Ort' },
    T: { name: 'Temporaladverbiale', art: 'das Temporaladverbiale', ein: 'ein Temporaladverbiale', frage: 'Wann? Wie lange? Seit wann? Wie oft?', klein: 'Zeit' },
    M: { name: 'Modaladverbiale', art: 'das Modaladverbiale', ein: 'ein Modaladverbiale', frage: 'Wie? Auf welche Weise?', klein: 'Art und Weise' },
    K: { name: 'Kausaladverbiale', art: 'das Kausaladverbiale', ein: 'ein Kausaladverbiale', frage: 'Warum? Aus welchem Grund?', klein: 'Grund' },
  };
  const FRAGE = { S: 'Wer oder was', D: 'Wem', A: 'Wen oder was', L: 'Wo', Lw: 'Wohin', Lh: 'Woher', T: 'Wann', Td: 'Wie lange', Ts: 'Seit wann', Th: 'Wie oft', M: 'Wie', K: 'Warum' };
  const ADV = ['L', 'T', 'M', 'K'];
  const role = (r) => (r === 'Q' ? 'P' : r[0]);
  const PRON = ['ich', 'du', 'er', 'sie', 'wir', 'ihr'];
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const words = (s) => s.split(' ');
  const quote = (s) => '„' + s + '“';
  const upper = (w) => /^[A-ZÄÖÜ]/.test(w);
  const uniq = (l) => Array.from(new Set(l));
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

  /** „S:Mia|Jonas / P:füttert / …“ → [{ r, alts }] */
  S.plan = (line) => line.split(' / ').map((x) => { const i = x.indexOf(':'); return { r: x.slice(0, i), alts: x.slice(i + 1).split('|') }; });

  const FRAMES = [];
  Object.keys(D.GLIEDER).forEach((g) => D.GLIEDER[g].forEach((e, i) => {
    const items = S.plan(e[1]);
    const rs = items.map((x) => x.r);
    FRAMES.push({ id: g + (i + 1), g, inf: e[0], items, fest: rs[0] !== 'S', zwei: rs.includes('Q'), n: rs.filter((r) => r !== 'Q').length, roles: uniq(rs.map(role)), rs });
  }));
  S.FRAMES = FRAMES;
  const has = (f, ...r) => r.every((x) => f.roles.includes(x));
  const advs = (f) => f.items.filter((x) => ADV.includes(role(x.r))).length;

  /* ---------------- Reihenfolgen ---------------- */
  const pron = (t) => PRON.includes(t);
  const last = (t) => { const w = words(t); return w[w.length - 1]; };
  const nounEnd = (t) => upper(last(t)) || /^\d+[a-z]$/.test(last(t));
  /** Gattungsname („der Hund“, „Comics“), kein Eigenname („Mia“, „Frau Albers“) und kein Pronomen */
  const common = (p) => !pron(p.text) && nounEnd(p.text) && (role(p.r) === 'A' || !upper(p.text));
  const PREP = /^(am|an|auf|aus|beim|bei|durch|gegen|hinter|im|in|ins|innerhalb|kurz|mitten|nach|neben|seit|über|um|unter|vom|von|vor|während|zu|zum|zur|zwischen) /;
  /** Zeitwörter, an die sich keine Ortsangabe als Beifügung hängen kann („am Abend im Park“; aber „nach der Vorstellung in der Aula“) */
  const CAL = /(abend|morgen|mittag|nacht|mitternacht|tag|woche|wochen|wochenende|monaten|jahr|jahre|jahren|frühjahr|jahrhunderten|jahrzehnten|frühling|sommer|spätsommer|herbst|winter|januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember|uhr|minute|minuten|sekunden|stunde|stunden|ostern|zeit|mittelalter|sonnenaufgang|sonnenuntergang|dämmerung|morgendämmerung|tagesanbruch|monatsende|ende|anfang|augenblick)$/i;
  const GENIT = /^(der|einer|meiner|deiner|seiner|ihrer|unserer|eurer|dieser|aller|keiner) /; // Dativ weiblich = Genitiv
  const DAUER = /^nach .*(sekunden?|minuten?|stunden?|tagen?|wochen?|monate?n?|jahre?n?|zeit|weile|reise|suche)$/i; // „nach wenigen Minuten auf dem Sofa“
  /** Ereignisse, Wetter, Geräusche, Fahrten: Hier kann eine Zeitangabe zum Nomen gehören („das Konzert am Abend“, „der letzte Bus um 21 Uhr“) */
  const ZEITNOMEN = /(^| )(Schnee|Wolkenbruch|Frost|Trockenheit|Wind|Brise|Hochwasser|Erdbeben|Donner|Nebel|Dunkelheit|Eis|Duft|Geruch|Klopfen|Summen|Musik|Geräusch|Lachen|Husten|Gähnen|Rufen|Klingeln|Singen|Üben|Wettrennen|Glocken|Kirchenglocken|Schulfest|Flohmarkt|Konzert|Vorstellung|Ausstellung|Film|Führung|Rundgang|Unterricht|Spiel|Experiment|Zufall|Nachtzug|Zug|U-Bahn|Bus|Straßenbahn|Schiff|Flugzeug)( |$)/;
  /** Könnte b als Beifügung zu a gelesen werden, wenn b direkt dahinter steht? Dann ist die Zerlegung nicht eindeutig. */
  function haengt(a, b) {
    const ra = role(a.r), rb = role(b.r);
    if (rb === 'P' || ra === 'P') return false;
    const nominal = ra === 'T' || ra === 'L' || ra === 'M' || ra === 'K' ? nounEnd(a.text) : common(a);
    if (!nominal) return false;
    if (GENIT.test(b.text)) return true;
    if (rb === 'L' && ra === 'T' && DAUER.test(a.text)) return true;
    if (rb === 'L' && b.r !== 'Lw') return ra === 'S' || ra === 'D' || ra === 'A' || ra === 'K' || (ra === 'T' && !CAL.test(last(a.text)));
    if (rb === 'T' && PREP.test(b.text)) return ra === 'A' || ra === 'D' || ra === 'K' || (ra === 'S' && ZEITNOMEN.test(a.text) && !/^seit /.test(b.text)); // „der erste Schnee im Oktober“, „die laute Musik in der Nacht“
    if (rb === 'M' && /^(mit|ohne|in|auf) /.test(b.text)) return ra !== 'T';
    return false;
  }
  const AKK = /^(den|einen|meinen|deinen|seinen|ihren|unseren|euren|keinen|jeden|diesen) /;
  /** Steht ein Objekt vorn, muss am Artikel zu sehen sein, dass es kein Subjekt ist (oder das Subjekt ist eindeutig). */
  function fallKlar(order) {
    const f = order[0], rf = role(f.r);
    if (rf !== 'A' && rf !== 'D') return true;
    if (rf === 'D') return !upper(f.text);
    const s = order.find((p) => p.r === 'S').text;
    return AKK.test(f.text) || /^der /.test(s) || /^(ein|mein|unser) [a-zäöü]+er /.test(s) || ['ich', 'du', 'er', 'wir'].includes(s);
  }
  const klar = (order) => order.every((p, i) => i === 0 || !haengt(order[i - 1], p)) && fallKlar(order)
    && order.every((p, i) => p.r !== 'Q' || order[i - 1].r !== 'P');
  /** Satzglied x nach vorn: gebeugtes Verb an zweiter Stelle, dann das Subjekt, der Rest in der Grundordnung. */
  function nachVorn(parts, x) {
    if (x === parts[0]) return parts.slice();
    const p = parts.find((y) => y.r === 'P'), s = parts.find((y) => y.r === 'S');
    const rest = parts.filter((y) => y !== x && y !== p && y !== s);
    return x === s ? [s, p].concat(rest) : [x, p, s].concat(rest);
  }
  /** alle eindeutigen Aussagesätze aus diesen Satzgliedern (als Listen) */
  S.ordnungen = function (parts) {
    if (parts[0].r !== 'S') return klar(parts) ? [parts.slice()] : [];
    return parts.filter((x) => role(x.r) !== 'P').map((x) => nachVorn(parts, x)).filter(klar);
  };
  S.fallKlar = fallKlar;
  S.haengt = haengt;

  /* ---------------- Satz als Text ---------------- */
  const text = (order) => order.map((p) => p.text).join(' ');
  const satz = (order, mark) => cap(text(order)) + (mark == null ? '.' : mark);
  /** Wörter und Satzglieder mit Wortnummern */
  function zerlegt(order) {
    const units = [], glieder = [];
    order.forEach((p) => { const w = words(p.text); glieder.push({ r: p.r, text: p.text, von: units.length, bis: units.length + w.length - 1 }); units.push(...w); });
    units[0] = cap(units[0]);
    return { units, glieder };
  }
  const range = (g) => { const o = []; for (let i = g.von; i <= g.bis; i++) o.push(i); return o; };
  /** Nach dem Subjekt fragt man immer in der 3. Person Singular: „Die Biber bauen …“ → „Wer oder was baut …?“ */
  const EINZAHL = {};
  ('bauen baut wohnen wohnt finden findet begegnen begegnet malen malt wachsen wächst sammeln sammelt fahren fährt hängen hängt laufen läuft haben hat hatten hatte dürfen darf müssen muss mussten musste rennen rennt tragen trägt tanzen tanzt ziehen zieht '
    + 'jubeln jubelt kehren kehrt verließen verließ verstehe versteht vermisst vermisst triffst trifft läuten läutet beobachten beobachtet bringen bringt übernachten übernachtet pflanzen pflanzt bewundern bewundert stehen steht erreichten erreichte '
    + 'suchen sucht zählen zählt lernen lernt begeistern begeistert steigen steigt werden wird').split(' ').forEach((w, i, l) => { if (i % 2 === 0) EINZAHL[w] = l[i + 1]; });
  S.EINZAHL = EINZAHL;
  /** gebeugtes Verb in der 3. Person Singular? (nur dann stimmt „Wer oder was …?“ mit derselben Verbform; „kann“ und „gewann“ sind Singular) */
  const singular = (order) => { const v = order.find((p) => p.r === 'P').text, s = order.find((p) => p.r === 'S').text; return !EINZAHL[v] && !['ich', 'du', 'ihr'].includes(s); };
  /** ganze Frage nach dem Satzglied x: „Wem hilft Emil am Samstag?“ – null beim Prädikat */
  function frage(order, x) {
    if (role(x.r) === 'P') return null;
    const v0 = order.find((p) => p.r === 'P'), s = order.find((p) => p.r === 'S');
    const v = x === s && EINZAHL[v0.text] ? { r: 'P', text: EINZAHL[v0.text] } : v0;
    const rest = order.filter((p) => p !== x && p !== v0 && p !== s);
    return FRAGE[x.r] + ' ' + text([v].concat(x === s ? [] : [s], rest)) + '?';
  }
  S.frage = frage;
  /** „antwortet auf …“ für ein Satzglied */
  const probe = (g) => (role(g.r) === 'P' ? `${quote(g.text)} gehört zum Prädikat.` : `${quote(g.text)} antwortet auf die Frage ${quote(FRAGE[g.r] + '?')}. Das ist ${INFO[role(g.r)].ein}.`);
  /** Lösungsweg: Frageprobe mit dem ganzen Satz */
  function weg(order, x) {
    if (role(x.r) === 'P') {
      const p = order.find((y) => y.r === 'P').text, q = order.find((y) => y.r === 'Q');
      return `Das Prädikat ist ${quote(p + (q ? ' … ' + q.text : ''))}: ${quote(p)} ist die gebeugte Verbform${q ? `, ${quote(q.text)} steht am Satzende` : ' an zweiter Stelle'}.`;
    }
    const f = frage(order, x);
    return `Frageprobe: ${f ? quote(f) : quote(FRAGE[x.r] + ' …?')} – ${quote(x.text)}. Also ist das ${INFO[role(x.r)].art.replace(/^das /, '')}.`.replace('Also ist das ', 'Also ist es ' + 'das ');
  }

  /* ---------------- Satz auswählen ---------------- */
  const pools = {};
  const pool = (key, pred) => (pools[key] = pools[key] || FRAMES.filter(pred));
  /** Satz aus der Liste ziehen: o = { key, pred, front(x, parts) → bool, order(order) → bool }. → { fr, order } | null
      Bei fix.id genau dieser Eintrag; es werden gleich viele Zufallszahlen gezogen. */
  function ziehe(R, fix, o) {
    const list = pool(o.key, o.pred);
    let fr = R.pick(list);
    if (fix && fix.id) fr = list.find((x) => x.id === fix.id) || fr;
    for (let i = 0; i < 24; i++) {
      const parts = fr.items.map((x) => ({ r: x.r, text: R.pick(x.alts) }));
      let ok = S.ordnungen(parts);
      if (o.front) ok = ok.filter((x) => o.front(x[0], x));
      if (o.order) ok = ok.filter(o.order);
      if (ok.length) return { fr, order: R.pick(ok), parts };
    }
    return null;
  }
  S.ziehe = ziehe;
  S.pools = pools;
  const g = (...names) => (f) => names.includes(f.g);

  /* ---------------- Erklärungen zu markierten Wörtern ---------------- */
  /** Was wurde statt des gesuchten Satzglieds markiert? ziel: Rolle, art: „das Subjekt“ */
  function erklaereWoerter(t, ziel) {
    const art = INFO[ziel].art;
    return (given) => {
      const sel = (given || []).map(Number), a = t.a;
      const inA = sel.filter((i) => a.includes(i)), out = sel.filter((i) => !a.includes(i));
      const gl = t.glieder;
      if (!out.length) {
        if (ziel === 'P') {
          const q = gl.find((x) => x.r === 'Q');
          if (q && !sel.includes(gl.find((x) => x.r === 'P').von)) return 'Es fehlt die gebeugte Verbform. Sie steht im Aussagesatz an zweiter Stelle.';
          return q && q.bis > q.von && inA.length > 1 ? 'Am Satzende gehört noch ein Wort zum Prädikat.' : 'Das Prädikat ist hier mehrteilig. Lies den Satz bis zum Ende: Welches Wort gehört noch zum Verb?';
        }
        return 'Das ist erst ein Teil des Satzglieds. Nimm alle Wörter dazu, die beim Umstellen zusammenbleiben.';
      }
      const fremd = gl.find((x) => range(x).some((i) => out.includes(i)));
      const ganz = range(fremd).every((i) => sel.includes(i));
      if (inA.length === a.length) return `Du hast zu viel markiert: ${quote(t.units[out[0]])} gehört nicht zum gesuchten Satzglied.`;
      if (ziel === 'P') {
        const w = t.units[out[0]];
        if (fremd.von === fremd.bis && role(fremd.r) !== 'P') return `${quote(fremd.text)} ist ${INFO[role(fremd.r)].ein}. Das Prädikat besteht nur aus Verbformen.`;
        if (upper(w) && out[0] > 0) return `${quote(w)} ist hier ein Nomen und gehört zu ${quote(fremd.text)}. Das Prädikat besteht nur aus Verbformen.`;
        return `${quote(t.units[out[0]])} gehört zum Satzglied ${quote(fremd.text)}, nicht zum Prädikat.`;
      }
      if (inA.length) return 'Deine Wörter gehören zu verschiedenen Satzgliedern. Prüfe mit der Umstellprobe, was zusammenbleibt.';
      const andere = uniq(out.map((i) => gl.findIndex((x) => i >= x.von && i <= x.bis)));
      if (andere.length > 1) return `Deine Wörter gehören zu verschiedenen Satzgliedern. Gesucht ist ${art}: ${INFO[ziel].frage}`;
      if (role(fremd.r) === 'P') return `${quote(t.units[out[0]])} gehört zum Prädikat. Gesucht ist ${art}: ${INFO[ziel].frage}`;
      return `${ganz ? '' : quote(t.units[out[0]]) + ' gehört zu ' + quote(fremd.text) + '. '}${probe(fremd)} Gesucht ist ${art}.`;
    };
  }
  const TIPP = {
    S: 'Stelle dir den Satz als Frage vor: Wer oder was tut etwas? Die Antwort ist das ganze Subjekt.',
    P: 'Suche zuerst die gebeugte Verbform. Lies dann bis zum Satzende: Oft steht dort ein zweiter Teil (Vorsilbe, Partizip oder Infinitiv).',
    D: 'Das Dativobjekt antwortet auf die Frage „Wem?“. Suche zuerst das Prädikat und frage dann damit.',
    A: 'Das Akkusativobjekt antwortet auf die Frage „Wen oder was?“. Suche zuerst das Prädikat und frage dann damit.',
    L: 'Das Lokaladverbiale nennt den Ort. Frage: Wo? Wohin? Woher?',
    T: 'Das Temporaladverbiale nennt die Zeit. Frage: Wann? Wie lange? Seit wann? Wie oft?',
    M: 'Das Modaladverbiale nennt die Art und Weise. Frage: Wie? Auf welche Weise?',
    K: 'Das Kausaladverbiale nennt den Grund. Frage: Warum? Aus welchem Grund?',
  };
  const mitKlein = (r) => INFO[r].art + (INFO[r].klein ? ` (${INFO[r].klein})` : '');
  /** Wörter des Satzglieds mit der Rolle ziel antippen */
  function tippAufgabe(z, ziel, o = {}) {
    if (!z) return null;
    const form = o.form || 'aussage';
    const order = form === 'frage' ? alsFrage(z.parts) : z.order; // Frage immer aus der Grundordnung, nicht aus dem umgestellten Satz
    const { units, glieder } = zerlegt(order);
    const x = glieder.filter((y) => role(y.r) === ziel);
    if (!x.length || (ziel !== 'P' && x.length > 1)) return null;
    const t = {
      type: 'd5-satz-woerter', k: o.k || 'tipp-' + ziel.toLowerCase(), id: z.fr.id,
      q: o.q || (ziel === 'P' ? 'Tippe auf das ganze Prädikat.' : `Tippe auf ${mitKlein(ziel)}. Markiere alle Wörter, die dazugehören.`),
      units, end: form === 'frage' ? '?' : '.', a: [].concat(...x.map(range)), glieder,
      tip: TIPP[ziel], sol: weg(z.parts, z.order.find((p) => role(p.r) === ziel)), form,
      say: satz(order, form === 'frage' ? '?' : '.') + ' ' + (ziel === 'P' ? 'Was ist das Prädikat?' : `Was ist ${INFO[ziel].art}?`),
    };
    if (ziel === 'P' && x.length === 1 && o.einteilig) t.tip = 'Das Prädikat sagt, was jemand tut oder was geschieht. Im Aussagesatz steht die gebeugte Verbform an zweiter Stelle.';
    t.explain = erklaereWoerter(t, ziel);
    return t;
  }
  /** Entscheidungsfrage aus einem Aussagesatz: gebeugtes Verb, Subjekt, Rest */
  function alsFrage(order) {
    const v = order.find((p) => p.r === 'P'), s = order.find((p) => p.r === 'S');
    return [v, s].concat(order.filter((p) => p !== v && p !== s));
  }
  S.alsFrage = alsFrage;

  /* ---------------- Umstellen: Regeln ---------------- */
  /** „Vergessen hat Nora die Noten.“: Partizip oder Infinitiv darf (betont) allein vorn stehen, eine Vorsilbe („ein“, „ab“) oder zwei Verbformen nicht */
  const HILFSVERB = /^(ha(be|ben|st|t|bt)|hatte|hatten|hattest|ist|sind|bin|bist|war|waren|wird|werden|wurde|wurden|kann|können|konnte|konnten|muss|müssen|musste|mussten|soll|sollen|sollte|sollten|will|wollen|wollte|wollten|darf|dürfen|durfte|durften|möchte|möchten)$/;
  const partizipVorn = (l) => l[0].r === 'Q' && !!l[1] && l[1].r === 'P' && HILFSVERB.test(l[1].text) && words(l[0].text).length === 1 && !l.some((b) => b.r === 'N');
  /** Darf der Satz so heißen? → { ok, code, why }. Es gilt jede grammatisch mögliche Reihenfolge der Satzglieder. */
  function pruefeFolge(t, given) {
    const by = {};
    t.blocks.forEach((b) => { by[b.v] = b; });
    const l = (given || []).map((v) => by[String(v)]);
    const no = (code, why) => ({ ok: false, code, why });
    if (l.length !== t.blocks.length || l.some((b) => !b) || new Set(l).size !== l.length) return no('unvollstaendig', null);
    const fin = l.findIndex((b) => b.r === 'P');
    const soll = t.form === 'frage' ? 0 : 1;
    if (t.form === 'wfrage' && l[0].r !== 'W') return no('fragewort', 'Eine Ergänzungsfrage beginnt mit dem Fragewort.');
    if (t.vorn && l[0].v !== t.vorn) return no('anfang', t.vornText || `Am Anfang soll ${quote(by[t.vorn].text)} stehen.`);
    if (t.nichtVorn && l[0].v === t.nichtVorn) return no('anfang', 'Der Satz beginnt noch mit dem Subjekt. Stelle ein anderes Satzglied an den Anfang.');
    if (fin !== soll) {
      if (t.form === 'frage') return no('verb', `In der Entscheidungsfrage steht die gebeugte Verbform ganz vorn: Hier ist das ${quote(by[t.blocks.find((b) => b.r === 'P').v].text)}.`);
      if (t.form === 'wfrage') return no('verb', 'Nach dem Fragewort kommt sofort die gebeugte Verbform.');
      if (fin === 0) return no('verb', 'Wenn das gebeugte Verb am Anfang steht, klingt der Satz wie eine Frage. Im Aussagesatz steht es an zweiter Stelle.');
      return no('verb', `Vor ${quote(l[fin].text)} stehen ${fin === 2 ? 'zwei' : 'mehrere'} Satzglieder. Im Aussagesatz passt genau ein Satzglied vor die gebeugte Verbform.`);
    }
    const q = l.findIndex((b) => b.r === 'Q');
    if (q >= 0 && !(q === 0 && partizipVorn(l)) && !(q === l.length - 1 || (q === l.length - 2 && l[l.length - 1].r === 'N'))) return no('klammer', `${quote(l[q].text)} ist der zweite Teil des Prädikats und steht am Satzende.`);
    const s = l.findIndex((b) => b.r === 'S');
    if (s > 0 && pron(l[s].text) && s !== soll + 1) return no('pronomen', `Das Pronomen ${quote(l[s].text)} steht direkt nach der gebeugten Verbform.`);
    return { ok: true, code: 'ok', why: null };
  }
  S.pruefeFolge = pruefeFolge;
  /** Mögliche, aber ungewohnte Reihenfolge → Hinweis (kein Fehler), sonst null */
  S.ungewohnt = function (t, given) {
    const l = (given || []).map((v) => t.blocks.find((b) => b.v === String(v)));
    if (l.some((b) => !b) || !pruefeFolge(t, given).ok) return null;
    const start = l.findIndex((b) => b.r === 'P') + 1;
    const mid = l.slice(start).filter((b) => b.r !== 'Q' && b.r !== 'N');
    const s = mid.findIndex((b) => b.r === 'S');
    const at = (f) => mid.findIndex(f);
    let odd = null;
    if (l[0].r === 'Q') odd = 'Der zweite Teil des Prädikats steht fast immer am Satzende.';
    else if (s > 0 && mid.slice(0, s).some((b) => ['A', 'D', 'M'].includes(role(b.r)) || b.r === 'Lw')) odd = 'Meist steht das Subjekt gleich nach der gebeugten Verbform.';
    else if (at((b) => b.r === 'Lw') >= 0 && at((b) => b.r === 'Lw') !== mid.length - 1) odd = 'Meist steht das Ziel („Wohin?“) weiter hinten im Satz.';
    else if (at((b) => b.r === 'A') >= 0 && at((b) => b.r === 'D') > at((b) => b.r === 'A') && /^(ein|eine|einen) /.test(mid[at((b) => b.r === 'A')].text)) odd = 'Meist steht das Dativobjekt vor dem Akkusativobjekt.';
    return odd ? `Diesen Satz gibt es, er klingt aber ungewohnt. ${odd} Du kannst ihn ändern oder noch einmal auf „Fertig“ tippen.` : null;
  };
  /** Blöcke → Satz mit Zeichen (Nebensatz mit Komma abgetrennt) */
  S.zusammen = function (blocks, end) {
    let out = '';
    blocks.forEach((b, i) => {
      const komma = i && (b.r === 'N' || blocks[i - 1].r === 'N');
      out += (i ? (komma ? ', ' : ' ') : '') + b.text;
    });
    return cap(out) + end;
  };
  const alsBloecke = (order) => order.map((p, i) => ({ v: 'b' + i, text: p.text, r: p.r }));
  /** Blöcke mischen: nicht schon richtig */
  function gemischt(R, t, ids) {
    let s = R.shuffle(ids);
    for (let i = 0; i < 12 && pruefeFolge(t, s).ok; i++) s = R.shuffle(ids);
    return pruefeFolge(t, s).ok ? ids.slice().reverse() : s;
  }

  /* ======================= Fertigkeit: Umstellprobe ======================= */
  function umAuswahl(R, fix) {
    const z = ziehe(R, fix, { key: 'um1', pred: (f) => f.g === 'a' && f.n === 4, front: (x) => x.r === 'S' });
    if (!z) return null;
    const xs = S.ordnungen(z.parts).filter((o) => o[0].r !== 'S' && words(o[0].text).length > 1);
    if (!xs.length) return null;
    const neu = R.pick(xs), x = neu[0], v = neu[1], s = neu[2], rest = neu.slice(3);
    const w = words(x.text);
    const right = satz(neu);
    const opts = [
      { v: 'r', text: right },
      { v: 'dritte', text: satz([x, s, v].concat(rest)), why: `Vor ${quote(v.text)} stehen hier zwei Satzglieder. Im Aussagesatz steht die gebeugte Verbform an zweiter Stelle.` },
      R.chance(0.5)
        ? { v: 'ende', text: satz([x, s].concat(rest, [v])), why: `${quote(v.text)} steht hier am Satzende. Das passt zu einem Nebensatz, nicht zu einem Aussagesatz.` }
        : { v: 'riss', text: cap(w[w.length - 1]) + ' ' + text([v, s]) + ' ' + w.slice(0, -1).join(' ') + ' ' + text(rest) + '.', why: `Hier wurde ${quote(x.text)} auseinandergerissen. Ein Satzglied bleibt beim Umstellen immer zusammen.` },
    ];
    return { type: 'choice', k: 'um-auswahl', id: z.fr.id, q: `${satz(z.order)}\nWelcher Satz ist richtig umgestellt?`, options: opts, a: 'r',
      tip: 'Beim Umstellen wandert ein ganzes Satzglied an den Anfang. Die gebeugte Verbform bleibt an zweiter Stelle.',
      sol: `${quote(x.text)} ist als Ganzes nach vorn gewandert, ${quote(v.text)} bleibt an zweiter Stelle.` };
  }
  function umVorn(R, fix, o) {
    const z = ziehe(R, fix, { key: o.key, pred: o.pred, front: (x) => x.r === 'S' });
    if (!z) return null;
    const xs = z.order.filter((x) => x.r !== 'S' && role(x.r) !== 'P' && fallKlar(nachVorn(z.order, x)));
    const ys = o.name ? xs.filter((x) => z.order.filter((y) => role(y.r) === role(x.r)).length === 1) : xs;
    if (!ys.length) return null;
    const x = R.pick(ys);
    const blocks = alsBloecke(z.order);
    const id = (p) => blocks[z.order.indexOf(p)].v;
    const t = { type: 'd5-satz-umstellen', k: o.k, id: z.fr.id, blocks, start: blocks.map((b) => b.v), form: 'aussage', vorn: id(x), nichtVorn: null,
      a: nachVorn(z.order, x).map(id), end: '.',
      q: o.name ? `Stelle den Satz um: ${cap(mitKlein(role(x.r)))} soll am Anfang stehen.` : `Stelle den Satz um. ${quote(cap(x.text))} soll am Anfang stehen.`,
      tip: 'Schiebe zuerst das gesuchte Satzglied an den Anfang. Danach muss die gebeugte Verbform an die zweite Stelle' + (z.fr.zwei ? '; der zweite Teil des Prädikats bleibt am Ende.' : '.'),
      sol: `${quote(x.text)} steht vorn, dann kommt sofort ${quote(z.order.find((p) => p.r === 'P').text)}. Das Subjekt rückt hinter die gebeugte Verbform.` };
    if (o.name) {
      t.vornText = `Am Anfang steht noch nicht ${INFO[role(x.r)].art}. Suche es mit der Frage ${quote(FRAGE[x.r] + '?')}.`;
      t.sol = `${cap(INFO[role(x.r)].art)} ist ${quote(x.text)} (Frage: ${FRAGE[x.r]}?). ` + t.sol;
    }
    t.explain = (given) => pruefeFolge(t, given).why;
    return t;
  }
  function umSchnitt(R, fix, o) {
    const z = ziehe(R, fix, o);
    if (!z) return null;
    const { units, glieder } = zerlegt(z.order);
    const t = { type: 'd5-satz-schnitt', k: o.k || 'schnitt', id: z.fr.id, units, end: '.', glieder, a: glieder.slice(1).map((x) => x.von),
      q: 'Zerschneide den Satz in seine Satzglieder. Tippe auf jedes Wort, mit dem ein neues Satzglied beginnt.',
      tip: 'Mach die Umstellprobe im Kopf: Wörter, die nur zusammen an den Satzanfang wandern können, gehören zu einem Satzglied.'
        + (z.fr.zwei ? ' Der zweite Teil des Prädikats steht für sich am Satzende.' : ''),
      sol: `Die Satzglieder (Prädikat: ${quote(z.order.filter((x) => role(x.r) === 'P').map((x) => x.text).join(' … '))}): ` + glieder.map((x) => x.text).join(' | '),
      say: satz(z.order) + ' Zerschneide den Satz in seine Satzglieder.' };
    t.explain = (given) => {
      const c = (given || []).map(Number), zuviel = c.filter((i) => !t.a.includes(i)), fehlt = t.a.filter((i) => !c.includes(i));
      if (zuviel.length) {
        const x = glieder.find((y) => zuviel[0] > y.von && zuviel[0] <= y.bis);
        return `Vor ${quote(units[zuviel[0]])} darfst du nicht schneiden: ${quote(x.text)} bleibt beim Umstellen zusammen.`;
      }
      const x = glieder.find((y) => y.von === fehlt[0]), i = glieder.indexOf(x);
      if (role(x.r) === 'P' || role(glieder[i - 1].r) === 'P') return 'Es fehlt ein Schnitt am Prädikat. Die Teile des Prädikats stehen für sich.';
      return 'Es fehlt noch ein Schnitt. In einem deiner Stücke stecken zwei Satzglieder, die du einzeln an den Anfang stellen kannst.';
    };
    return t;
  }
  function umZahl(R, fix) {
    const z = ziehe(R, fix, { key: 'um5z', pred: (f) => (f.g === 'f' || f.zwei) && f.g !== 'h' && f.n >= 4 });
    if (!z) return null;
    const n = z.order.length - (z.fr.zwei ? 1 : 0);
    const lo = Math.max(2, n - R.int(1, 2));
    const nW = words(text(z.order)).length;
    return { type: 'choice', k: 'zahl', id: z.fr.id, q: `${satz(z.order)}\nAus wie vielen Satzgliedern besteht der Satz? Das Prädikat zählt als ein Satzglied, auch wenn es zwei Teile hat.`,
      options: [0, 1, 2, 3].map((i) => ({ v: String(lo + i), text: String(lo + i) })), a: String(n), shuffle: false,
      tip: 'Zerlege den Satz mit der Umstellprobe. Zähle dann die Stücke, nicht die Wörter.',
      explain: (given) => (Number(given) < n ? 'Es sind mehr. In einem deiner Stücke stecken zwei Satzglieder, die sich einzeln umstellen lassen.'
        : z.fr.zwei && Number(given) === n + 1 ? 'Du hast ein Stück zu viel. Zähle beide Teile des Prädikats nur einmal.' : `Es sind weniger. Der Satz hat zwar ${nW} Wörter, aber manche bleiben beim Umstellen zusammen.`),
      sol: `Es sind ${n} Satzglieder: ` + z.order.filter((p) => p.r !== 'Q').map((p) => (p.r === 'P' && z.fr.zwei ? p.text + ' … ' + z.order.find((y) => y.r === 'Q').text : p.text)).join(' | ') };
  }
  function umBauen(R, fix) {
    const z = ziehe(R, fix, { key: 'um6', pred: (f) => f.n >= 4 && !f.fest && !['g', 't', 'h'].includes(f.g) && (f.zwei || f.n >= 5), order: (o) => fallKlar(o) && !upper((o.find((p) => p.r === 'D') || { text: 'x' }).text) && o[0].r !== 'S' });
    if (!z) return null;
    const blocks = R.shuffle(z.order).map((p, i) => ({ v: 'b' + i, text: p.text, r: p.r, p }));
    const id = (p) => blocks.find((b) => b.p === p).v;
    const a = z.order.map(id), s = id(z.order.find((p) => p.r === 'S'));
    blocks.forEach((b) => { delete b.p; });
    const t = { type: 'd5-satz-umstellen', k: 'bauen', id: z.fr.id, blocks, form: 'aussage', vorn: null, nichtVorn: s, a, end: '.',
      q: 'Baue einen Aussagesatz. Beginne nicht mit dem Subjekt. Mehrere Lösungen sind richtig.',
      tip: 'Suche zuerst das Subjekt (Wer oder was?) und die gebeugte Verbform. Ein anderes Satzglied kommt an den Anfang, die gebeugte Verbform an die zweite Stelle.',
      sol: `Eine Möglichkeit: ${quote(satz(z.order))} Andere Reihenfolgen sind auch richtig, wenn die gebeugte Verbform an zweiter Stelle bleibt.` };
    t.start = gemischt(R, t, blocks.map((b) => b.v));
    t.explain = (given) => pruefeFolge(t, given).why;
    return t;
  }

  /* ======================= Fertigkeit: Prädikat ======================= */
  /** andere Verben mit demselben Kern (für den Infinitiv trennbarer Verben) */
  const ANDERS = { abschließen: 'aufschließen', aufräumen: 'einräumen', einladen: 'ausladen', ankommen: 'mitkommen', abfahren: 'losfahren', aufwachen: 'überwachen', vorlesen: 'ablesen', zuhören: 'aufhören', zuschauen: 'nachschauen',
    ausweichen: 'abweichen', mitbringen: 'wegbringen', anzünden: 'entzünden', ausleihen: 'verleihen', aufsetzen: 'absetzen', ausschalten: 'einschalten', weglaufen: 'nachlaufen', losfahren: 'wegfahren', abtrocknen: 'austrocknen',
    aufhängen: 'abhängen', einsammeln: 'aufsammeln', anrufen: 'aufrufen', zurückgeben: 'aufgeben', nachlaufen: 'weglaufen', anhalten: 'aufhalten', vorstellen: 'aufstellen', abbrechen: 'aufbrechen', einschlafen: 'ausschlafen',
    festhalten: 'anhalten', zulächeln: 'belächeln', aufbauen: 'abbauen', wegwerfen: 'umwerfen', umkippen: 'auskippen' };
  S.ANDERS = ANDERS;
  function infinitiv(R, fix) {
    const z = ziehe(R, fix, { key: 'p6', pred: (f) => (f.g === 'b' && !!ANDERS[f.inf]) || f.g === 'c' });
    if (!z) return null;
    const p = z.order.find((x) => x.r === 'P').text, q = z.order.find((x) => x.r === 'Q').text, inf = z.fr.inf;
    const opts = [{ v: inf, text: inf }];
    const add = (v, why) => { if (!opts.some((x) => x.v === v)) opts.push({ v, text: v, why }); };
    if (z.fr.g === 'b') {
      const kern = inf.slice(q.length);
      add(kern, `Lies bis zum Satzende: Dort steht noch ein Teil des Prädikats, nämlich ${quote(q)}.`);
      add(ANDERS[inf], `Achte auf die Vorsilbe am Satzende: Sie heißt hier ${quote(q)}.`);
      add(q + p, 'Das ist die gebeugte Form. Der Infinitiv ist die Grundform und endet auf -en oder -n.');
    } else {
      const hilf = /^(ist|sind|war|waren)$/.test(p) ? 'sein' : 'haben';
      add(hilf, `${quote(p)} ist hier nur das Hilfsverb. Die Bedeutung steckt im Partizip am Satzende.`);
      add(q, `${quote(q)} ist das Partizip II, nicht der Infinitiv.`);
      const o = R.pick(['gehen', 'machen', 'nehmen'].filter((x) => x !== inf));
      add(o, `Die Bedeutung steckt im Partizip ${quote(q)} am Satzende. Bilde davon die Grundform.`);
    }
    return { type: 'choice', k: 'infinitiv', id: z.fr.id, q: `${satz(z.order)}\nSuche das Prädikat. Wie heißt der Infinitiv dieses Verbs?`, options: opts, a: inf,
      tip: 'Das Prädikat hat hier zwei Teile. Nimm beide zusammen und bilde dann die Grundform.',
      sol: `Das Prädikat ist ${quote(p + ' … ' + q)}. Der Infinitiv dazu heißt ${quote(inf)}.` };
  }

  /* ======================= Auswahl: welches Satzglied, welche Frage ======================= */
  function welches(R, fix, o) {
    const z = ziehe(R, fix, o);
    if (!z) return null;
    const xs = z.order.filter((x) => o.ziel(x, z.order));
    if (!xs.length) return null;
    const x = R.pick(xs), ro = role(x.r);
    if (!o.namen.includes(ro)) return null;
    return { type: 'choice', k: o.k, id: z.fr.id, q: `${satz(z.order)}\nWelches Satzglied ist ${quote(x.text)}?`,
      options: o.namen.map((n) => ({ v: n, text: INFO[n].name + (INFO[n].klein ? ` (${INFO[n].klein})` : ''), why: `Auf ${quote(x.text)} passt die Frage ${quote(INFO[n].frage.split('? ')[0].replace(/\??$/, '?'))} nicht. Setze die Frage zusammen mit dem Prädikat ein.` })),
      a: ro, shuffle: false,
      tip: 'Bilde mit dem Prädikat eine Frage, auf die genau diese Wörter antworten: Wer oder was? Wen oder was? Wem? Wann? Wo? Wie? Warum?',
      sol: weg(z.parts, x) };
  }
  const NACH = { S: 'dem Subjekt', D: 'dem Dativobjekt', A: 'dem Akkusativobjekt', L: 'dem Ort', T: 'der Zeit', M: 'der Art und Weise', K: 'dem Grund' };
  const FRAGEN_FALSCH = { S: 'Wer oder was', D: 'Wem', A: 'Wen oder was', L: 'Wo', T: 'Wann', M: 'Wie', K: 'Warum' };
  function fragewort(R, fix, o) {
    const z = ziehe(R, fix, o);
    if (!z) return null;
    const xs = z.order.filter((x) => o.rollen.includes(role(x.r)));
    if (!xs.length) return null;
    const x = R.pick(xs), ro = role(x.r);
    const other = R.sample(o.rollen.filter((r) => r !== ro), o.zahl - 1);
    const opts = [ro].concat(other).map((r) => ({ v: r, text: (r === ro ? FRAGE[x.r] : FRAGEN_FALSCH[r]) + '?' }));
    opts.forEach((y) => { if (y.v !== ro) y.why = `Mit ${quote(y.text)} fragst du nach ${NACH[y.v]}. Darauf ist ${quote(x.text)} keine Antwort.`; });
    return { type: 'choice', k: 'fragewort', id: z.fr.id, q: `${satz(z.order)}\nMit welchem Fragewort fragst du nach ${quote(x.text)}?`, options: opts, a: ro,
      tip: 'Sprich die Frage mit dem Prädikat aus. Die gesuchten Wörter müssen genau die Antwort sein.', sol: weg(z.parts, x) };
  }
  function ganzeFrage(R, fix) {
    const z = ziehe(R, fix, { key: 'b3', pred: (f) => ['a', 'b', 'c', 'm', 'k'].includes(f.g) && f.n >= 4 });
    if (!z || !singular(z.order)) return null;
    const xs = z.order.filter((x) => role(x.r) !== 'P');
    const x = R.pick(xs), y = R.pick(xs.filter((p) => p !== x)), ganz = frage(z.parts, x);
    // zwei Fragen lassen dasselbe Satzglied weg, fragen aber mit dem falschen Wort: Vergleichen der Wörter genügt nicht
    const falsch = R.sample(['S', 'D', 'A', 'L', 'T', 'M', 'K'].filter((r) => r !== role(x.r)), 2);
    return { type: 'choice', k: 'ganze-frage', id: z.fr.id, q: `${satz(z.order)}\nWelche Frage fragt nach ${quote(x.text)}?`,
      options: [{ v: 'r', text: ganz }].concat(falsch.map((r) => ({ v: 'f' + r, text: FRAGEN_FALSCH[r] + ganz.slice(FRAGE[x.r].length), why: `Mit ${quote(FRAGEN_FALSCH[r] + '?')} fragst du nach ${NACH[r]}. Darauf ist ${quote(x.text)} keine Antwort.` })),
        [{ v: 'y', text: frage(z.parts, y), why: `In dieser Frage kommt ${quote(x.text)} schon vor. Sie fragt nach ${quote(y.text)}.` }]),
      a: 'r', tip: 'Das gesuchte Satzglied darf in der Frage nicht mehr vorkommen, und das Fragewort muss zu ihm passen. Prüfe beides.', sol: weg(z.parts, x) };
  }
  function fragenZuordnen(R, fix) {
    const z = ziehe(R, fix, { key: 'b4', pred: (f) => ['a', 'b', 'c', 'd', 'm', 'k', 'f'].includes(f.g) && f.n >= 4 });
    if (!z) return null;
    const xs = R.sample(z.order.filter((x) => role(x.r) !== 'P'), 3);
    if (uniq(xs.map((x) => role(x.r))).length < 3) return null;
    // Kurzfrage nur aus Fragewort, Prädikat und Subjekt: Wer bloß nachsieht, welche Wörter fehlen, kommt nicht weiter
    const q = z.order.find((p) => p.r === 'Q');
    const kurz = (x) => { const f = frage(z.parts.filter((p) => p === x || p.r === 'S' || p.r === 'P'), x).slice(0, -1); return `${f} …${q ? ' ' + q.text : ''}?`; };
    const a = {}, why = {};
    xs.forEach((x) => { a[x.r] = 'x' + x.r; why[x.r] = `Mit ${quote(FRAGE[x.r] + '?')} fragst du nach ${NACH[role(x.r)]}. Setze deine Antwort hinter die Frage: Passt sie dazu?`; });
    return { type: 'match', k: 'fragen', id: z.fr.id, q: `${satz(z.order)}\nOrdne jeder Frage die Antwort zu.`,
      left: xs.map((x) => ({ v: x.r, text: kurz(x) })), right: xs.map((x) => ({ v: 'x' + x.r, text: x.text })), a, why, reuse: false,
      tip: 'Achte auf das Fragewort: Wer oder was? Wem? Wen oder was? Wann? Wo? Wie? Warum? Sprich dann Frage und Antwort zusammen aus.',
      sol: xs.map((x) => `${quote(x.text)}: ${INFO[role(x.r)].name}`).join('; ') + '.' };
  }

  /* ======================= Blöcke benennen ======================= */
  const namenListe = (rs) => rs.map((r) => ({ v: r, text: INFO[r].name, klein: INFO[r].klein }));
  function benennen(R, fix, o) {
    const z = ziehe(R, fix, o);
    if (!z) return null;
    const blocks = alsBloecke(z.order);
    blocks[0].text = cap(blocks[0].text);
    const a = {}, fest = {};
    blocks.forEach((b) => { const ro = role(b.r); if (o.nur && !o.nur.includes(ro)) fest[b.v] = INFO[ro].name; else a[b.v] = ro; });
    if (Object.keys(a).length < 2 || Object.values(a).some((r) => !o.namen.includes(r))) return null;
    const t = { type: 'd5-satz-namen', k: o.k || 'namen', id: z.fr.id, blocks, namen: namenListe(o.namen), a, fest, end: '.',
      q: o.q || 'Bestimme jedes Satzglied. Tippe erst das Satzglied an, dann den Fachbegriff.',
      tip: 'Beginne mit dem Prädikat. Frage dann der Reihe nach: Wer oder was? Wen oder was? Wem? Wann? Wo? Wie? Warum?' + (z.fr.zwei ? ' Beide Teile des Prädikats bekommen denselben Namen.' : ''),
      sol: blocks.filter((b) => a[b.v] && b.r !== 'P' && b.r !== 'Q').map((b) => `${FRAGE[b.r]}? ${quote(b.text)}`).join('; ') + '.',
      say: satz(z.order) };
    t.explain = (given, res) => {
      const b = blocks.find((x) => x.v === res.wrong[0]), got = given[b.v], ro = role(b.r);
      if (ro === 'P') return `${quote(b.text)} ist eine Verbform${b.r === 'Q' ? ' oder eine Vorsilbe des Verbs' : ''} und kein ${INFO[got].name}.`;
      if (got === 'P') return `${quote(b.text)} enthält kein gebeugtes Verb. Das Prädikat sagt, was jemand tut oder was geschieht.`;
      return `Prüfe ${quote(b.text)}: Die Frage ${quote(INFO[got].frage.split('? ')[0].replace(/\??$/, '?'))} passt hier nicht, also ist es kein ${INFO[got].name}.`;
    };
    return t;
  }
  const PLAN = (order) => order.map((p) => INFO[role(p.r)].name + (p.r === 'Q' ? ' (2. Teil)' : '')).join(' – ');
  function bauplan(R, fix) {
    const pred = (f) => !['h', 'u'].includes(f.g) && f.n >= 4;
    const z = ziehe(R, fix, { key: 'b7', pred });
    if (!z) return null;
    const plans = [PLAN(z.order)], opts = [{ v: 'r', text: satz(z.order) }], kand = [];
    const wieviel = z.order.length;
    for (let i = 0; i < 40; i++) {
      const y = ziehe(R, {}, { key: 'b7', pred });
      if (!y || y.order.length !== wieviel || y.fr === z.fr || plans.includes(PLAN(y.order))) continue;
      plans.push(PLAN(y.order));
      kand.push({ y, i0: y.order.findIndex((p, j) => role(p.r) !== role(z.order[j].r)) });
    }
    // möglichst Sätze, die gleich anfangen wie der Bauplan und erst später abweichen: Das erste Satzglied allein darf nicht reichen
    kand.sort((a, b) => b.i0 - a.i0).slice(0, 2).forEach(({ y, i0 }) => {
      const p = y.order[i0], ro = role(p.r);
      opts.push({ v: 'f' + opts.length, text: satz(y.order), why: ro === 'P' ? 'Hier steht der zweite Teil des Prädikats an einer Stelle, an der der Bauplan etwas anderes verlangt.' : `In diesem Satz ist ${quote(p.text)} ${INFO[ro].art}. Der Bauplan verlangt dort etwas anderes.` });
    });
    if (opts.length < 3) return null;
    return { type: 'choice', k: 'bauplan', id: z.fr.id, q: `Welcher Satz passt zu diesem Bauplan?\n${PLAN(z.order)}`, options: opts, a: 'r',
      tip: 'Zerlege jeden Satz in Satzglieder und bestimme sie der Reihe nach. Die Sätze fangen oft gleich an: Vergleiche Stelle für Stelle mit dem Bauplan.',
      sol: z.order.map((p) => `${quote(p.text)}: ${INFO[role(p.r)].name}`).join('; ') + '.' };
  }
  function vorhanden(R, fix) {
    const z = ziehe(R, fix, { key: 'b8', pred: (f) => f.n >= 5 && ['a', 'b', 'c', 'd', 'f', 'k', 'm', 't', 'h', 'g', 'u'].includes(f.g) && f.roles.length >= 5 });
    if (!z) return null;
    const alle = ['D', 'A', 'L', 'T', 'M', 'K'], da = alle.filter((r) => z.order.some((p) => role(p.r) === r));
    return { type: 'choice', k: 'vorhanden', id: z.fr.id, q: `${satz(z.order)}\nWelche dieser Satzglieder enthält der Satz außer Subjekt und Prädikat?`,
      options: alle.map((r) => ({ v: r, text: INFO[r].name + (INFO[r].klein ? ` (${INFO[r].klein})` : '') })), a: da, multi: true, shuffle: false,
      tip: 'Zerlege den Satz Stück für Stück mit der Umstellprobe. Stelle dann zu jedem Stück die passende Frage.',
      explain: (given, res) => (res.wrong.length ? `Auf die Frage ${quote(INFO[res.wrong[0]].frage.split('? ')[0].replace(/\??$/, '?'))} gibt dieser Satz keine Antwort: ${INFO[res.wrong[0]].name} kommt nicht vor.`
        : `Es fehlt noch etwas: Du hast ${given.length} von ${da.length} Satzgliedern gefunden. Prüfe jedes Stück des Satzes.`),
      sol: z.order.filter((p) => alle.includes(role(p.r))).map((p) => `${quote(p.text)}: ${INFO[role(p.r)].name}`).join('; ') + '.' };
  }
  function praepositionen(R, fix) {
    const L = D.PRAEP;
    const zu = (x) => words(x[1])[0];
    // im Mittelpunkt steht immer ein Paar mit gleicher Präposition und verschiedener Bedeutung („vor der Haustür“ – „vor Freude“)
    const paarig = L.map((x, i) => i).filter((i) => L.some((y) => zu(y) === zu(L[i]) && y[3] !== L[i][3]));
    let first = R.pick(paarig);
    if (fix && fix.id) { const i = Number(fix.id.slice(2)) - 1; if (paarig.includes(i)) first = i; }
    const e = L[first];
    // möglichst gleiche oder verwandte Präposition mit anderer Bedeutung dazu, dann weitere Arten
    const other = R.shuffle(L.filter((x) => x !== e));
    const list = [e];
    const nimm = (f) => { const x = other.find((y) => !list.includes(y) && f(y)); if (x) list.push(x); };
    nimm((y) => zu(y) === zu(e) && y[3] !== e[3]);
    nimm((y) => !list.some((x) => x[3] === y[3]));
    nimm((y) => !list.some((x) => x[3] === y[3]));
    while (list.length < 4) nimm(() => true);
    const a = {}, why = {};
    const left = R.shuffle(list).map((x) => {
      const v = 'p' + (L.indexOf(x) + 1);
      a[v] = x[3];
      why[v] = `Prüfe ${quote(x[1])}: Welche Frage passt – Wo, wohin oder woher? Wann? Wie? Warum? Die Präposition allein verrät die Art noch nicht.`;
      return { v, text: `${x[0]} [${x[1]}]${x[2] ? ' ' + x[2] : ''}.` };
    });
    const kein = { L: 'keinen Ort', T: 'keine Zeit', M: 'keine Art und Weise', K: 'keinen Grund' };
    const explain = (given, res) => {
      const v = (res.wrong || [])[0], g2 = v && given ? given[v] : null;
      if (!v || !kein[g2]) return null;
      const x = L[Number(v.slice(1)) - 1], paar = list.find((y) => y !== x && zu(y) === zu(x) && y[3] === g2);
      return `${quote(x[1])} nennt hier ${kein[g2]}: Auf die Frage ${quote(INFO[g2].frage.split('? ')[0].replace(/\??$/, '?'))} passt es nicht als Antwort.` + (paar ? ` Bei ${quote(paar[1])} ist das anders, obwohl die Präposition gleich ist.` : '');
    };
    return { type: 'match', k: 'praeposition', id: 'pr' + (first + 1), explain, q: 'Welche Art von Adverbiale steht in der eckigen Klammer? Die Arten dürfen mehrmals vorkommen.',
      left, right: ADV.map((r) => ({ v: r, text: `${INFO[r].name} (${INFO[r].klein})` })), a, why, reuse: true,
      tip: 'Lass dich nicht von der Präposition täuschen: „vor der Tür“, „vor dem Essen“ und „vor Freude“ antworten auf drei verschiedene Fragen.',
      sol: list.map((x) => `${quote(x[1])}: ${INFO[x[3]].klein}`).join('; ') + '.' };
  }

  /* ======================= Fertigkeit: Satzarten ======================= */
  const alt = (R, list, pre, fix) => {
    let i = R.int(0, list.length - 1);
    if (fix && fix.id && fix.id.indexOf(pre) === 0) { const j = Number(fix.id.slice(pre.length)) - 1; if (list[j]) i = j; }
    const e = list[i];
    return { id: pre + (i + 1), e, text: typeof e === 'string' ? R.pick(e.split('|')) : null };
  };
  const ART = {
    a: { text: 'Aussagesatz', merk: 'Im Aussagesatz steht die gebeugte Verbform an zweiter Stelle.' },
    e: { text: 'Entscheidungsfrage', merk: 'Die Entscheidungsfrage beginnt mit der gebeugten Verbform und lässt sich mit Ja oder Nein beantworten.' },
    w: { text: 'Ergänzungsfrage', merk: 'Die Ergänzungsfrage beginnt mit einem Fragewort, danach kommt sofort die gebeugte Verbform.' },
    f: { text: 'Fragesatz', merk: 'Ein Fragesatz beginnt mit einem Fragewort oder mit der gebeugten Verbform, auf die das Subjekt folgt.' },
    b: { text: 'Aufforderungssatz', merk: 'Im Aufforderungssatz steht die Befehlsform (Imperativ) am Anfang.' },
    r: { text: 'Ausrufesatz', merk: 'Der Ausrufesatz drückt Staunen oder ein starkes Gefühl aus. Die gebeugte Verbform steht darin oft am Ende.' },
  };
  S.ART = ART;
  /** Ausrufe ganz ohne Verb: „So ein Pech“, „Was für ein tolles Tor“ */
  const ohneVerb = (s) => /^(So ein|Welch ein|Was für eine? )/.test(s);
  S.ohneVerb = ohneVerb;
  /** Erklärung zur falsch gewählten Satzart v (a Aussage, f Frage, e, w, b, r): sagt, was an DIESEM Satz (Art art) nicht dazu passt */
  function artHinweis(v, art, s) {
    const fw = quote((/^(Seit wann|Wie viele|Wie lange|\S+)/.exec(s) || [s])[0]), leer = ohneVerb(s);
    const H = {
      a: { w: `Vorn steht das Fragewort ${fw}. Zwar kommt bald danach die gebeugte Verbform, aber der Satz teilt nichts mit: Er will eine Auskunft.`, e: 'Im Aussagesatz steht die gebeugte Verbform an zweiter Stelle. Hier steht sie ganz vorn.',
        b: 'Im Aussagesatz steht vor dem Verb noch ein Satzglied. Hier beginnt der Satz mit dem Verb, und jemand soll etwas tun.', r: leer ? 'Im Aussagesatz steht die gebeugte Verbform an zweiter Stelle. Hier gibt es gar kein Verb.' : 'Im Aussagesatz steht die gebeugte Verbform an zweiter Stelle. Hier steht sie ganz am Ende.' },
      f: { a: 'Ein Fragesatz beginnt mit einem Fragewort oder mit der gebeugten Verbform. Hier steht vorn etwas anderes.', b: 'Vorn steht zwar ein Verb, aber danach fehlt das Subjekt: Hier fragt niemand, sondern jemand soll etwas tun.',
        r: leer ? 'Hier will niemand eine Auskunft. Der Satz hat nicht einmal ein Verb.' : `Nach einem Fragewort käme schnell die gebeugte Verbform. Hier steht sie erst ganz am Ende, und niemand will eine Auskunft.` },
      e: { a: 'Dann müsste die gebeugte Verbform ganz vorn stehen. Hier steht vorn ein anderes Satzglied.', w: `Auf diesen Satz kann man nicht mit Ja oder Nein antworten: Vorn steht das Fragewort ${fw}.` },
      w: { a: 'Dann müsste vorn ein Fragewort stehen. Hier steht vorn ein anderes Satzglied.', e: 'Vorn steht kein Fragewort, sondern die gebeugte Verbform. Überlege: Kann man mit Ja oder Nein antworten?' },
      b: { a: 'Der Aufforderungssatz beginnt mit der Befehlsform. Hier steht vor dem Verb noch ein anderes Satzglied.', e: 'Vorn steht zwar ein Verb, aber keine Befehlsform: Gleich danach kommt das Subjekt.', w: `Der Aufforderungssatz beginnt mit der Befehlsform. Hier steht vorn das Fragewort ${fw}.`, r: 'Eine Befehlsform fehlt: Hier soll niemand etwas tun.' },
      r: { a: 'Hier staunt niemand: Der Satz teilt einfach etwas mit. Prüfe, wo die gebeugte Verbform steht.', e: 'Hier staunt niemand: Vorn steht die gebeugte Verbform, gleich danach das Subjekt.', w: `Hier staunt niemand: Auf das Fragewort ${fw} folgt bald die gebeugte Verbform, und jemand will eine Auskunft.`, b: 'Hier staunt niemand: Vorn steht eine Befehlsform.' },
    };
    return H[v][art];
  }
  const SA_POOL = (f) => ['a', 'b', 'c', 'd', 'm', 'k', 'u'].includes(f.g) && f.n >= 3;
  /** er-Formen auf -t, die nicht zugleich Befehlsform für mehrere sind (ihr helft, lauft …) */
  const NUR_ER = /^(hat|ist|hilft|fällt|gefällt|läuft|hält|fährt|schläft|spricht|gibt|liest|trägt|wächst|lädt|wirft|bricht|verrät|befiehlt|trifft|wäscht|fängt|misst|nimmt|isst|sieht|lässt|vergisst|schmilzt)$/;
  /** Ließe sich die Frage ohne Schlusszeichen auch als Aufforderung lesen? „Schließt das Freibad am Montag“, „Rollt eine Melone auf die Straße“, „Bauen wir einen Staudamm“ */
  function auchBefehl(parts) {
    const v = parts.find((p) => p.r === 'P').text, s = parts.find((p) => p.r === 'S').text;
    if (s === 'wir' || (s === 'sie' && /en$/.test(v))) return true;
    if (!/t$/.test(v) || NUR_ER.test(v) || parts.some((p) => p.r === 'A')) return false; // zwei Akkusativobjekte gibt es nicht
    return !(/^(der |er$|ich$)/.test(s) || /^(ein|mein|dein|sein|unser|euer|kein) [a-zäöüß]+er /.test(s)); // eindeutig Nominativ
  }
  S.auchBefehl = auchBefehl;
  const grund = (f, s) => f.items.map((x) => ({ r: x.r, text: x.r === 'S' ? s : x.alts[0] }));
  /** ein Satz ohne Schlusszeichen der Art a, e, w, b, r → { id, text, art } */
  function satzVon(R, fix, art) {
    if (art === 'a' || art === 'e') {
      // Aussagen mit „du“ oder „ihr“ könnten auch Fragen sein (Du kommst morgen?); „Schreibt Lena eine Karte“ könnte auch eine
      // Aufforderung sein (an Lena), deshalb Entscheidungsfragen nur ohne Eigennamen als Subjekt
      const gut = (s, parts) => !['du', 'ihr'].includes(s) && !(art === 'e' && (upper(s) || auchBefehl(parts)));
      const z = ziehe(R, fix, { key: 'sa' + art, pred: (f) => SA_POOL(f) && f.items.find((x) => x.r === 'S').alts.some((s) => gut(s, grund(f, s))), order: (o) => gut(o.find((p) => p.r === 'S').text, o) });
      if (!z) return null;
      return { id: z.fr.id, art, text: cap(text(art === 'e' ? alsFrage(z.parts) : z.order)) };
    }
    const src = art === 'w' ? [D.WFRAGEN, 'wf'] : art === 'b' ? [D.BITTEN, 'bi'] : [D.RUFE, 'ru'];
    const x = alt(R, src[0], src[1], fix);
    return { id: x.id, art, text: x.text };
  }
  function satzart(R, fix, o) {
    const art = R.pick(o.arten);
    const s = satzVon(R, fix, art);
    if (!s) return null;
    const richtig = o.fragen === 'zusammen' && (art === 'e' || art === 'w') ? 'f' : art;
    return { type: 'choice', k: 'satzart', id: s.id, q: `${s.text}\nWelche Satzart ist das? Das Schlusszeichen fehlt.`,
      options: o.wahl.map((v) => (v === richtig ? { v, text: ART[v].text } : { v, text: ART[v].text, why: artHinweis(v, art, s.text) })), a: richtig, shuffle: false,
      tip: o.wahl.includes('r') ? 'Achte auf den Anfang des Satzes und auf die Stelle der gebeugten Verbform. Findest du gar kein Verb, dann überlege, was der Satz ausdrückt.' : 'Achte auf den Anfang des Satzes und auf die Stelle der gebeugten Verbform.',
      sol: art === 'r' && ohneVerb(s.text) ? 'Der Satz hat gar kein Verb. Er teilt nichts mit und fragt nichts: Er drückt Staunen oder ein starkes Gefühl aus.' : ART[art].merk };
  }
  function verbstelle(R, fix) {
    const art = R.pick(['a', 'a', 'e', 'w', 'b', 'r', 'r']);
    let s;
    if (art === 'r') { const x = alt(R, D.PAARE, 'pa', fix); s = { id: x.id, text: x.e[0] }; } else s = satzVon(R, fix, art);
    if (!s) return null;
    const a = art === 'e' || art === 'b' ? '1' : art === 'r' ? '3' : '2';
    const opt = { 1: 'an erster Stelle', 2: 'an zweiter Stelle', 3: 'an letzter Stelle' };
    return { type: 'choice', k: 'verbstelle', id: s.id, q: `${s.text}\nAn welcher Stelle steht die gebeugte Verbform? Zähle Satzglieder, nicht Wörter.`,
      options: ['1', '2', '3'].map((v) => ({ v, text: opt[v] })), a, shuffle: false,
      tip: 'Suche die gebeugte Verbform. Alles davor, was sich nur zusammen verschieben lässt, zählt als eine Stelle.',
      explain: (given) => (given === '3' ? 'Das letzte Wort ist hier nicht die gebeugte Verbform.' : given === '1' ? 'Vor der gebeugten Verbform steht noch etwas.' : a === '1' ? 'Vor der gebeugten Verbform steht hier gar nichts.' : 'Zwischen dem ersten Satzglied und der gebeugten Verbform steht hier noch etwas.'),
      sol: `Die gebeugte Verbform steht ${opt[a]}. ` + (art === 'e' ? 'So beginnt eine Entscheidungsfrage.' : art === 'b' ? 'So beginnt ein Aufforderungssatz.' : art === 'r' ? 'Das ist typisch für einen Ausrufesatz mit „wie“ am Anfang.' : 'Davor steht genau ein Satzglied, auch wenn es mehrere Wörter hat.') };
  }
  function zurFrage(R, fix) {
    const z = ziehe(R, fix, { key: 'sa5', pred: (f) => SA_POOL(f) && f.n >= 4, order: (o) => !['ich'].includes(o.find((p) => p.r === 'S').text) });
    if (!z) return null;
    const blocks = alsBloecke(z.order), id = (p) => blocks[z.order.indexOf(p)].v;
    const t = { type: 'd5-satz-umstellen', k: 'zur-frage', id: z.fr.id, blocks, start: blocks.map((b) => b.v), form: 'frage', vorn: null, nichtVorn: null, a: alsFrage(z.parts).map(id), end: '?',
      q: 'Mach aus dem Aussagesatz eine Entscheidungsfrage. Verschiebe die Satzglieder.',
      tip: 'Eine Entscheidungsfrage kann man mit Ja oder Nein beantworten. Sie beginnt mit der gebeugten Verbform.',
      sol: `Die gebeugte Verbform ${quote(z.order.find((p) => p.r === 'P').text)} rückt an den Anfang.` + (z.fr.zwei ? ' Der zweite Teil des Prädikats bleibt am Ende.' : '') };
    t.explain = (given) => pruefeFolge(t, given).why;
    return t;
  }
  function wFrage(R, fix) {
    const z = ziehe(R, fix, { key: 'sa6', pred: (f) => ['a', 'b', 'c', 'd', 'm', 'k'].includes(f.g) && f.n >= 4 });
    if (!z) return null;
    const xs = z.order.filter((x) => role(x.r) !== 'P' && (x.r !== 'S' || singular(z.order)));
    const x = R.pick(xs);
    const v = z.order.find((p) => p.r === 'P'), s = z.order.find((p) => p.r === 'S');
    const w = { r: 'W', text: FRAGE[x.r] };
    const good = [w, v].concat(x === s ? [] : [s], z.parts.filter((p) => p !== x && p !== v && p !== s));
    if (good.length < 4) return null;
    const blocks = R.shuffle(good).map((p, i) => ({ v: 'b' + i, text: p.r === 'W' ? p.text.toLowerCase() : p.text, r: p.r, p }));
    const id = (p) => blocks.find((b) => b.p === p).v;
    const t = { type: 'd5-satz-umstellen', k: 'w-frage', id: z.fr.id, form: 'wfrage', vorn: null, nichtVorn: null, end: '?', a: good.map(id),
      q: `${satz(z.order)}\nBaue die Ergänzungsfrage nach ${quote(x.text)}.`,
      tip: 'Zuerst kommt das Fragewort, dann die gebeugte Verbform, dann der Rest.' + (z.fr.zwei ? ' Der zweite Teil des Prädikats steht am Ende.' : ''),
      sol: `Das Fragewort ersetzt ${quote(x.text)}. Direkt danach steht die gebeugte Verbform.` };
    blocks.forEach((b) => { delete b.p; });
    t.blocks = blocks;
    t.start = gemischt(R, t, blocks.map((b) => b.v));
    t.explain = (given) => pruefeFolge(t, given).why;
    return t;
  }
  function gegensatz(R, fix) {
    const ruf = R.chance(0.5), x = alt(R, D.PAARE, 'pa', fix), e = ruf ? x.e[0] : x.e[1];
    const wahl = ['r', 'w', 'e'];
    return { type: 'choice', k: 'gegensatz', id: x.id, q: `${e}\nWelche Satzart ist das? Das Schlusszeichen fehlt.`,
      options: wahl.map((v) => ({ v, text: ART[v].text, why: v === 'e' ? 'Eine Entscheidungsfrage beginnt mit der gebeugten Verbform. Hier steht am Anfang „Wie“.' : v === 'r' ? 'Im Ausrufesatz mit „wie“ steht die gebeugte Verbform meist ganz am Ende. Prüfe das letzte Wort. Hier will jemand etwas wissen.' : 'In der Ergänzungsfrage folgt die gebeugte Verbform sofort auf das erste Satzglied mit „wie“. Prüfe, wo sie hier steht.' })), a: ruf ? 'r' : 'w', shuffle: false,
      tip: 'Beide Satzarten können mit „Wie“ beginnen. Achte darauf, wo die gebeugte Verbform steht und ob jemand eine Antwort haben möchte.',
      sol: ruf ? 'Die gebeugte Verbform steht am Ende: Der Satz drückt Staunen aus, das ist ein Ausrufesatz.' : 'Die gebeugte Verbform steht an zweiter Stelle: Der Satz fragt nach etwas, das ist eine Ergänzungsfrage.' };
  }
  function absicht(R, fix) {
    const x = alt(R, D.ABSICHT, 'ab', fix), e = x.e, s = R.pick(e[0].split('|'));
    const formen = ['e', 'w', 'a'];
    const why = { form: 'Schau nur auf den Bau des Satzes: Was steht am Anfang, wo steht die gebeugte Verbform?', wille: 'Überlege, was die Person erreichen will: Soll jemand etwas tun oder lassen, oder braucht sie eine Auskunft?' };
    return { type: 'match', k: 'absicht', id: x.id, q: `${e[3]} ${quote(s)}\nBestimme die Form des Satzes und die Absicht.`,
      left: [{ v: 'form', text: 'Der Form nach ist der Satz …' }, { v: 'wille', text: 'Die Person will …' }],
      right: formen.map((v) => ({ v, text: 'ein' + (v === 'a' ? ' ' : 'e ') + ART[v].text })).concat([{ v: 'b', text: 'jemanden auffordern' }, { v: 'i', text: 'etwas erfahren' }]),
      a: { form: e[1], wille: e[2] }, why, reuse: false,
      tip: 'Bestimme zuerst nur den Bau: Womit beginnt der Satz, und wo steht die gebeugte Verbform? Überlege dann, was die Person erreichen will: eine Auskunft, oder dass jemand etwas tut oder lässt? Beides muss nicht zusammenpassen.',
      sol: `${ART[e[1]].merk} ${e[2] === 'b' ? 'Gemeint ist aber eine Aufforderung: Jemand soll etwas tun oder lassen.' : 'Die Person möchte damit etwas erfahren.'}` };
  }

  /* ======================= Fertigkeit: Haupt- und Nebensatz ======================= */
  const GEF = D.GEFUEGE.map((e, i) => {
    const [conj, subj, rest, nonfin, fin] = e[1].split(';');
    const sep = fin.split('+');
    return { id: 'ns' + (i + 1), items: S.plan(e[0]), conj: conj.split('|'), subj, rest, nonfin, fin: sep.join(''), sep, ein: e[2] === 'e' };
  });
  S.GEF = GEF;
  const voll = (...l) => l.filter(Boolean).join(' ');
  /** Satzgefüge ziehen → { id, hs: [Satzglieder], conj, ns, v2 (derselbe Inhalt als Hauptsatz), nsGlieder } */
  function gefuege(R, fix, pred) {
    const list = GEF.filter(pred || (() => true));
    let e = R.pick(list);
    if (fix && fix.id) e = list.find((x) => x.id === fix.id) || e;
    const hs = e.items.map((x) => ({ r: x.r, text: R.pick(x.alts) })), conj = R.pick(e.conj);
    return { e, id: e.id, hs, conj, ns: voll(conj, e.subj, e.rest, e.nonfin, e.fin), v2: voll(e.subj, e.sep.length > 1 ? e.sep[1] : e.fin, e.rest, e.nonfin, e.sep.length > 1 ? e.sep[0] : '') };
  }
  /** Reihenfolge der Teile: 'nach' (HS, NS), 'vor' (NS, HS), 'ein' (HS mit eingeschobenem NS) → Blöcke */
  function stelle(z, wo) {
    const n = { r: 'N', text: z.ns }, h = z.hs;
    if (wo === 'vor') return [n, h[1], h[0]].concat(h.slice(2));
    if (wo === 'ein') return [h[0], h[1], n].concat(h.slice(2));
    return h.concat([n]);
  }
  /** Wörter mit Nummern: Kommas stehen hinter dem Wort */
  function gefWoerter(blocks) {
    const units = [], komma = [];
    let ns = null;
    blocks.forEach((b, i) => {
      if (i && (b.r === 'N' || blocks[i - 1].r === 'N')) komma.push(units.length - 1);
      const w = words(b.text);
      if (b.r === 'N') ns = { von: units.length, bis: units.length + w.length - 1 };
      units.push(...w);
    });
    units[0] = cap(units[0]);
    return { units, komma, ns };
  }
  const NS_REGEL = 'Ein Nebensatz beginnt meist mit einer Subjunktion (weil, dass, wenn, als …), und die gebeugte Verbform steht am Ende.';
  function hsOderNs(R, fix) {
    const neben = R.chance(0.5);
    // als Hauptsatz nur, was nach dem gebeugten Verb noch weitergeht („die Sonne scheint“ endete wie ein Nebensatz mit dem Verb)
    const z = gefuege(R, fix, (e) => neben || !!(e.rest || e.nonfin || e.sep.length > 1));
    const s = neben ? z.ns : z.v2, f = z.e.sep.length > 1 && !neben ? z.e.sep[1] : z.e.fin;
    return { type: 'choice', k: 'hs-ns', id: z.id, q: `… ${s} …\nIst das ein Hauptsatz oder ein Nebensatz? Satzanfang und Satzzeichen fehlen.`,
      options: [{ v: 'H', text: 'Hauptsatz', why: `Am Anfang steht die Subjunktion ${quote(z.conj)}, und ${quote(f)} steht am Ende.` }, { v: 'N', text: 'Nebensatz', why: `Hier gibt es keine Subjunktion am Anfang, und die gebeugte Verbform ${quote(f)} steht an zweiter Stelle.` }], a: neben ? 'N' : 'H', shuffle: false,
      tip: NS_REGEL, sol: neben ? `${quote(z.conj)} leitet den Nebensatz ein, die gebeugte Verbform ${quote(f)} steht am Ende. Er kann nicht allein stehen.` : `Die gebeugte Verbform ${quote(f)} steht an zweiter Stelle. Der Satz kann allein stehen: ein Hauptsatz.` };
  }
  /** Einen Teilsatz unter vieren finden: drei sind Hauptsätze und einer ein Nebensatz oder umgekehrt */
  function hsWahl(R, fix) {
    const neben = R.chance(0.6), da = [], opts = [];
    for (let i = 0; i < 40 && opts.length < 4; i++) {
      const n = opts.length ? !neben : neben;
      const z = gefuege(R, opts.length ? {} : fix, (e) => n || !!(e.rest || e.nonfin || e.sep.length > 1));
      if (da.includes(z.id)) continue;
      da.push(z.id);
      const f = !n && z.e.sep.length > 1 ? z.e.sep[1] : z.e.fin;
      opts.push({ v: String(opts.length), text: '… ' + (n ? z.ns : z.v2) + ' …', why: n ? `Am Anfang steht die Subjunktion ${quote(z.conj)}, die gebeugte Verbform ${quote(f)} steht am Ende.` : `Hier gibt es keine Subjunktion am Anfang, und die gebeugte Verbform ${quote(f)} steht an zweiter Stelle.` });
    }
    const sol = opts[0].why;
    delete opts[0].why;
    return { type: 'choice', k: 'hs-wahl', id: da[0], q: `Welcher Teilsatz ist ein ${neben ? 'Nebensatz' : 'Hauptsatz'}? Satzanfang und Satzzeichen fehlen.`, options: opts, a: '0', tip: NS_REGEL, sol };
  }
  function subjunktion(R, fix) {
    const z = gefuege(R, fix), wo = R.chance(0.35) ? 'vor' : 'nach';
    const w = gefWoerter(stelle(z, wo));
    const t = { type: 'd5-satz-woerter', k: 'subjunktion', id: z.id, units: w.units, komma: w.komma, end: '.', a: [w.ns.von], eins: true, ns: w.ns,
      q: 'Tippe auf die Subjunktion, die den Nebensatz einleitet.',
      tip: 'Suche den Satzteil, in dem die gebeugte Verbform am Ende steht. Sein erstes Wort ist die Subjunktion.',
      sol: `${quote(cap(z.ns))} ist der Nebensatz. Er beginnt mit der Subjunktion ${quote(z.conj)}.`, say: S.zusammen(stelle(z, wo), '.') + ' Welches Wort leitet den Nebensatz ein?' };
    t.explain = (given) => {
      const i = Number(given[0]);
      if (i >= w.ns.von && i <= w.ns.bis) return i === w.ns.bis ? `${quote(w.units[i])} ist die gebeugte Verbform am Ende des Nebensatzes. Gesucht ist das Wort an seinem Anfang.` : `${quote(w.units[i])} steht schon im richtigen Satzteil, leitet ihn aber nicht ein.`;
      return `${quote(w.units[i])} steht im Hauptsatz. Das Komma trennt die beiden Teilsätze.`;
    };
    return t;
  }
  function nsWoerter(R, fix, o) {
    const z = gefuege(R, fix, o.ein ? (e) => e.ein && e.items.length > 2 : (e) => e.subj.length > 0);
    const b = stelle(z, o.ein ? 'ein' : R.chance(0.6) ? 'vor' : 'nach'), w = gefWoerter(b);
    const t = { type: 'd5-satz-woerter', k: o.ein ? 'ns-ein' : 'ns-woerter', id: z.id, units: w.units, komma: w.komma, end: '.', a: range(w.ns), ns: w.ns,
      q: 'Tippe auf alle Wörter des Nebensatzes.',
      tip: NS_REGEL + (o.ein ? ' Er kann auch mitten im Hauptsatz stehen.' : ''),
      sol: `Der Nebensatz heißt ${quote(z.ns)}. ${o.ein ? `Lässt man ihn weg, bleibt der Hauptsatz übrig: ${quote(S.zusammen(z.hs, '.'))}` : `${quote(z.conj)} steht am Anfang, ${quote(z.e.fin)} am Ende.`}`, say: S.zusammen(b, '.') + ' Wie heißt der Nebensatz?' };
    t.explain = (given) => {
      const g2 = given.map(Number), out = g2.filter((i) => !t.a.includes(i)), miss = t.a.filter((i) => !g2.includes(i));
      if (out.length === g2.length) return 'Das gehört zum Hauptsatz. Suche den Teilsatz, der mit einer Subjunktion beginnt und mit der gebeugten Verbform endet.';
      if (out.length) return `${quote(w.units[out[0]])} gehört zum Hauptsatz. Der Nebensatz reicht von der Subjunktion bis zur gebeugten Verbform.`;
      if (miss.includes(w.ns.von)) return 'Die Subjunktion am Anfang gehört auch zum Nebensatz.';
      if (miss.includes(w.ns.bis)) return 'Die gebeugte Verbform am Ende gehört auch zum Nebensatz.';
      return 'Es fehlt noch ein Wort: Zum Nebensatz gehört alles von der Subjunktion bis zur gebeugten Verbform.';
    };
    return t;
  }
  function nsVerb(R, fix) {
    const z = gefuege(R, fix), wo = R.chance(0.5) ? 'vor' : 'nach', w = gefWoerter(stelle(z, wo));
    const t = { type: 'd5-satz-woerter', k: 'ns-verb', id: z.id, units: w.units, komma: w.komma, end: '.', a: [w.ns.bis], eins: true, ns: w.ns,
      q: 'Tippe auf die gebeugte Verbform des Nebensatzes.', tip: 'Finde zuerst den Nebensatz: Er beginnt mit einer Subjunktion. Seine gebeugte Verbform steht ganz am Ende.',
      sol: `Im Nebensatz ${quote(z.ns)} steht die gebeugte Verbform ${quote(z.e.fin)} am Ende.`, say: S.zusammen(stelle(z, wo), '.') + ' Welches ist die gebeugte Verbform im Nebensatz?' };
    const hv = z.hs.find((p) => p.r === 'P').text;
    t.explain = (given) => {
      const i = Number(given[0]), x = w.units[i];
      if (i >= w.ns.von && i <= w.ns.bis) return z.e.nonfin && words(z.e.nonfin).includes(x) ? `${quote(x)} ist ${/^(kann|will|muss|soll|darf|wird)$/.test(z.e.fin) ? 'ein Infinitiv' : 'ein Partizip'}, keine gebeugte Form: Das Wort ändert sich nicht, wenn du ein anderes Subjekt einsetzt.` : `${quote(x)} steht im Nebensatz, ist aber nicht die gebeugte Verbform.`;
      return x.toLowerCase() === hv.toLowerCase() ? `${quote(x)} ist die gebeugte Verbform des Hauptsatzes. Gesucht ist die im Nebensatz.` : `${quote(x)} steht im Hauptsatz.`;
    };
    return t;
  }
  function gefuegeArt(R, fix) {
    const wahl = { HH: 'Hauptsatz + Hauptsatz', HN: 'Hauptsatz + Nebensatz', NH: 'Nebensatz + Hauptsatz' };
    const a = R.pick(['HH', 'HH', 'HN', 'NH']);
    let q, sol, id;
    if (a === 'HH') {
      const x = alt(R, D.REIHEN, 'hh', fix), e = x.e, c = R.pick(e[1].split('|'));
      id = x.id; q = `${R.pick(e[0].split('|'))}, ${c} ${e[2]}.`;
      sol = `Beide Teile sind Hauptsätze: Nach ${quote(c)} steht die gebeugte Verbform nicht am Ende.`;
    } else {
      const z = gefuege(R, fix); id = z.id; q = S.zusammen(stelle(z, a === 'NH' ? 'vor' : 'nach'), '.');
      sol = `${quote(z.ns)} ist der Nebensatz: ${quote(z.conj)} steht am Anfang, ${quote(z.e.fin)} am Ende.`;
    }
    return { type: 'choice', k: 'gefuege-art', id, q: `${q}\nWelche Teilsätze sind hier verbunden?`, options: Object.keys(wahl).map((v) => ({ v, text: wahl[v] })), a, shuffle: false,
      tip: 'Suche in jedem Teilsatz die gebeugte Verbform. Steht sie am Ende, ist es ein Nebensatz. Sieh dir auch das Wort nach dem Komma an.',
      explain: (given) => (a === 'HH' ? 'In keinem der beiden Teile steht die gebeugte Verbform am Ende. Das Verbindungswort leitet hier keinen Nebensatz ein.'
        : given === 'HH' ? 'In einem der beiden Teile steht die gebeugte Verbform am Ende. Dieser Teil kann nicht allein stehen.' : 'Beide Arten von Teilsätzen hast du erkannt, aber die Reihenfolge stimmt nicht.'), sol };
  }
  function nsVorn(R, fix) {
    const z = gefuege(R, fix, (e) => e.items.length <= 5);
    const order = stelle(z, 'nach'), blocks = alsBloecke(order), good = stelle(z, 'vor');
    // stelle() baut den Nebensatz neu: über Rolle und Text zuordnen
    const id = (p) => blocks.find((b) => b.r === p.r && b.text === p.text).v;
    const t = { type: 'd5-satz-umstellen', k: 'ns-vorn', id: z.id, blocks, start: blocks.map((b) => b.v), form: 'aussage', vorn: blocks[blocks.length - 1].v, nichtVorn: null, a: good.map(id), end: '.',
      vornText: 'Der Nebensatz steht noch nicht am Anfang. Er wandert als Ganzes nach vorn.',
      q: 'Stelle den Nebensatz an den Anfang. Verschiebe danach, was im Hauptsatz nicht mehr passt.',
      tip: 'Steht der Nebensatz vorn, besetzt er die erste Stelle. Dann folgt nach dem Komma sofort die gebeugte Verbform des Hauptsatzes.',
      sol: `Nach dem Nebensatz kommt sofort ${quote(z.hs.find((p) => p.r === 'P').text)}, erst dann das Subjekt des Hauptsatzes.` };
    t.explain = (given) => { const r = pruefeFolge(t, given); return r.code === 'verb' ? 'Nach dem Komma muss sofort die gebeugte Verbform des Hauptsatzes kommen: Der Nebensatz besetzt schon die erste Stelle.' : r.why; };
    return t;
  }
  function dreier(R, fix) {
    const x = alt(R, D.DREIER, 'dr', fix);
    const teile = x.e.map((s) => ({ r: s[0], text: R.pick(s.slice(2).split('|')) }));
    const blocks = teile.map((b, i) => ({ v: 'b' + i, r: b.r, text: (i ? b.text : cap(b.text)) + (i < teile.length - 1 ? ',' : '.') }));
    const a = {};
    blocks.forEach((b) => { a[b.v] = b.r; });
    const t = { type: 'd5-satz-namen', k: 'dreier', id: x.id, blocks, namen: [{ v: 'H', text: 'Hauptsatz', klein: '' }, { v: 'N', text: 'Nebensatz', klein: '' }], a, fest: {}, end: '',
      q: 'Haupt- oder Nebensatz? Bestimme jeden der drei Teilsätze.', tip: 'Prüfe in jedem Teilsatz, wo die gebeugte Verbform steht. Am Ende: Nebensatz. An zweiter Stelle: Hauptsatz. Nach einem vorangestellten Nebensatz beginnt der Hauptsatz mit dem Verb.',
      sol: teile.filter((b) => b.r === 'N').map((b) => `${quote(b.text)} ist ein Nebensatz (${quote(words(b.text)[0])} am Anfang, Verb am Ende)`).join('; ') + '.', say: blocks.map((b) => b.text).join(' ') };
    t.explain = (given, res) => {
      const b = blocks.find((y) => y.v === res.wrong[0]), s = b.text.replace(/[,.]$/, '');
      return b.r === 'N' ? `${quote(s)} kann nicht allein stehen: Die gebeugte Verbform steht am Ende.` : `Bei ${quote(s)} steht die gebeugte Verbform nicht am Ende. So ist ein Hauptsatz gebaut.`;
    };
    return t;
  }

  /* ======================= Prüflogik der eigenen Typen (Oberfläche: d5-satz.js) ======================= */
  const nums = (l) => uniq((l || []).map(Number)).sort((a, b) => a - b);
  const wort = (t, i) => t.units[i];
  /** Wortbereiche als Text: [0,1,5] → „Am Abend … ab“ */
  const stueck = (t, l) => { let out = '', prev = null; nums(l).forEach((i) => { out += (prev === null ? '' : i === prev + 1 ? ' ' : ' … ') + wort(t, i); prev = i; }); return out; };
  const lintUnits = (t) => {
    const bad = [];
    if (!Array.isArray(t.units) || t.units.length < 3 || t.units.length > 24) bad.push('units: 3 bis 24 Wörter');
    else if (t.units.some((w) => !w || /\s/.test(w))) bad.push('units: ein Wort je Eintrag');
    if (!Array.isArray(t.a) || !t.a.length || t.a.some((i) => !(i >= 0 && i < t.units.length)) || !same(nums(t.a), t.a)) bad.push('a: aufsteigende Wortnummern');
    return bad;
  };
  S.types = {
    'd5-satz-woerter': {
      lint(t) { const bad = lintUnits(t); if (t.a.length >= t.units.length) bad.push('a: alle Wörter ist keine Aufgabe'); if (t.eins && t.a.length !== 1) bad.push('eins: genau ein Wort'); return bad; },
      check(t, given) {
        const sel = nums(given);
        if (!sel.length) return { ok: false, code: 'leer', wrong: [], why: null };
        const wrong = sel.filter((i) => !t.a.includes(i)), fehlt = t.a.filter((i) => !sel.includes(i));
        return { ok: !wrong.length && !fehlt.length, code: !wrong.length && !fehlt.length ? 'ok' : !wrong.length ? 'teil' : !fehlt.length ? 'zuviel' : 'wert', wrong, why: null };
      },
      solution: (t) => t.a.slice(),
      wrong(t) { const i = t.units.findIndex((_, j) => !t.a.includes(j)); return [i]; },
      solutionText: (t) => quote(stueck(t, t.a)),
      say: () => 'Diese Wörter sind noch nicht richtig.',
    },
    'd5-satz-schnitt': {
      lint(t) { const bad = lintUnits(t); if (t.a.includes(0)) bad.push('a: kein Schnitt vor dem ersten Wort'); return bad; },
      check(t, given) {
        const sel = nums(given);
        if (!sel.length) return { ok: false, code: 'leer', wrong: [], why: null };
        const wrong = sel.filter((i) => !t.a.includes(i)), fehlt = t.a.filter((i) => !sel.includes(i));
        return { ok: !wrong.length && !fehlt.length, code: !wrong.length && !fehlt.length ? 'ok' : wrong.length ? 'zuviel' : 'teil', wrong, why: null };
      },
      solution: (t) => t.a.slice(),
      wrong(t) { const i = t.units.findIndex((_, j) => j > 0 && !t.a.includes(j)); return i > 0 ? t.a.concat(i).sort((x, y) => x - y) : t.a.slice(0, -1).length ? t.a.slice(0, -1) : [t.a[0] + 1]; },
      solutionText: (t) => [0].concat(t.a).map((v, i, l) => t.units.slice(v, l[i + 1]).join(' ')).join(' | '),
      say: () => 'Die Schnitte stimmen noch nicht.',
    },
    'd5-satz-umstellen': {
      lint(t) {
        const bad = [], ids = (t.blocks || []).map((b) => b.v);
        if (ids.length < 3 || ids.length > 8 || uniq(ids).length !== ids.length) bad.push('blocks: 3 bis 8 verschiedene');
        if (!Array.isArray(t.start) || t.start.length !== ids.length || uniq(t.start).some((v) => !ids.includes(v))) bad.push('start: jede Kennung einmal');
        if ((t.blocks || []).filter((b) => b.r === 'P').length !== 1) bad.push('blocks: genau eine gebeugte Verbform');
        if (!['aussage', 'frage', 'wfrage'].includes(t.form)) bad.push('form');
        if (!bad.length && pruefeFolge(t, t.start).ok) bad.push('start ist schon richtig');
        if (!bad.length && !pruefeFolge(t, t.a).ok) bad.push('a ist kein richtiger Satz: ' + pruefeFolge(t, t.a).code);
        return bad;
      },
      check(t, given) { const r = pruefeFolge(t, given); return { ok: r.ok, code: r.code, wrong: [], why: r.why }; },
      solution: (t) => t.a.slice(),
      wrong: (t) => t.start.slice(),
      solutionText: (t) => S.zusammen(t.a.map((v) => t.blocks.find((b) => b.v === v)), t.end),
      say: () => 'Diese Reihenfolge ergibt noch keinen richtigen Satz.',
    },
    'd5-satz-namen': {
      lint(t) {
        const bad = [], ids = (t.blocks || []).map((b) => b.v), n = (t.namen || []).map((x) => x.v);
        if (ids.length < 3 || ids.length > 8) bad.push('blocks: 3 bis 8');
        if (n.length < 2 || n.length > 8 || uniq(n).length !== n.length) bad.push('namen: 2 bis 8 verschiedene');
        if (ids.some((v) => !(v in t.a) === !(t.fest && v in t.fest))) bad.push('jeder Block entweder in a oder in fest');
        if (Object.values(t.a).some((v) => !n.includes(v))) bad.push('a: Name nicht zur Wahl');
        return bad;
      },
      check(t, given) {
        const gv = given || {}, keys = Object.keys(t.a);
        if (keys.some((k) => gv[k] == null)) return { ok: false, code: 'unvollstaendig', wrong: [], why: null };
        const wrong = t.blocks.map((b) => b.v).filter((k) => k in t.a && String(gv[k]) !== t.a[k]);
        return { ok: !wrong.length, code: wrong.length ? 'wert' : 'ok', wrong, why: null };
      },
      solution: (t) => Object.assign({}, t.a),
      wrong(t) { const o = Object.assign({}, t.a), k = Object.keys(o)[0]; o[k] = t.namen.find((x) => x.v !== o[k]).v; return o; },
      solutionText: (t) => t.blocks.filter((b) => b.v in t.a).map((b) => `${quote(b.text.replace(/[,.]$/, ''))}: ${t.namen.find((x) => x.v === t.a[b.v]).text}`).join('\n'),
      say: (t, res) => (res.wrong.length === 1 ? 'Ein Name passt noch nicht (rot markiert).' : `${res.wrong.length} Namen passen noch nicht (rot markiert).`),
    },
  };
  S.INFO = INFO;
  S.role = role;
  S.stueck = stueck;

  /* ======================= Fertigkeiten und Stufen ======================= */
  const einfach = ['a', 'm', 'k'];
  const isS = (x) => x.r === 'S';
  const notS = (x) => x.r !== 'S';
  const obj = (x) => x.r === 'A' || x.r === 'D';
  const oneOf = (order, r) => order.filter((p) => role(p.r) === r).length === 1;
  const tipp = (key, pred, ziel, o = {}) => (R, fix) => tippAufgabe(ziehe(R, fix, { key, pred, front: o.front, order: o.order }), ziel, o);
  /** Rolle erst nach dem Satz wählen (eine von mehreren, die im Satz genau einmal vorkommt) */
  const tippEine = (key, pred, ziele, o = {}) => (R, fix) => {
    const z = ziehe(R, fix, { key, pred, front: o.front, order: o.order });
    if (!z) return null;
    const da = ziele.filter((r) => oneOf(z.order, r));
    return da.length ? tippAufgabe(z, R.pick(da), o) : null;
  };
  const oder = (p, f, h) => (R, fix) => (R.chance(p) ? f(R, fix) : h(R, fix));

  const GEN = {
    umstellen: [
      umAuswahl,
      (R, fix) => umVorn(R, fix, { key: 'um2', k: 'vorn', pred: (f) => einfach.includes(f.g) && !f.zwei && f.n === 4 }),
      (R, fix) => umSchnitt(R, fix, { key: 'um3', pred: (f) => einfach.includes(f.g) && !f.zwei && f.n <= 4 }),
      (R, fix) => umVorn(R, fix, { key: 'um4', k: 'vorn-klammer', pred: (f) => ['b', 'c', 'd'].includes(f.g) && f.n >= 4 }),
      oder(0.6, (R, fix) => umSchnitt(R, fix, { key: 'um5', pred: g('f') }), umZahl),
      umBauen,
      (R, fix) => umSchnitt(R, fix, { key: 'um7', pred: (f) => f.zwei && f.n >= 4 && !f.fest && f.g !== 'h' }),
      (R, fix) => umVorn(R, fix, { key: 'um8', k: 'vorn-name', name: true, pred: (f) => !f.fest && f.n >= 5 && !['g', 't'].includes(f.g) }),
    ],
    praedikat: [
      tipp('p1', (f) => f.g === 'a' && f.n <= 4, 'P', { front: isS, einteilig: true }),
      tipp('p2', (f) => einfach.concat('u', 'i').includes(f.g) && !f.zwei && f.n >= 4, 'P', { front: notS, einteilig: true }),
      tipp('p3', g('b'), 'P'),
      tipp('p4', g('c'), 'P'),
      tipp('p5', g('d'), 'P'),
      infinitiv,
      tipp('p7', g('g'), 'P'),
      tipp('p8', g('h'), 'P'),
    ],
    subjekt: [
      tipp('s1', (f) => f.g === 'a', 'S', { front: isS }),
      tipp('s2', (f) => einfach.includes(f.g) && !f.zwei, 'S', { front: notS }),
      tipp('s3', g('b', 'c', 'd'), 'S', { front: notS }),
      tipp('s4', g('u'), 'S'),
      tipp('s5', g('f'), 'S'),
      tipp('s6', (f) => ['a', 'b', 'c', 'd', 'm', 'k', 'u'].includes(f.g) && (has(f, 'A') || has(f, 'D')), 'S', { front: obj }),
      oder(0.6, tipp('s7', g('i'), 'S'), tipp('s7f', (f) => ['a', 'b', 'c', 'd', 'm'].includes(f.g) && f.n >= 4, 'S', { form: 'frage', order: (o) => isS(o[0]) && frageKlar(o) })),
      oder(0.7, tipp('s8', (f) => f.g === 'f' && f.n >= 4, 'S', { front: notS }), tipp('s8i', (f) => f.g === 'i' && f.items.some((x) => x.r === 'S' && x.alts.some((y) => words(y).length > 3)), 'S', { order: (o) => words(o.find(isS).text).length > 3 })),
    ],
    objekt: [
      tipp('o1', (f) => ['a', 'm', 'k', 'u'].includes(f.g) && !f.zwei && has(f, 'A') && !has(f, 'D') && f.n <= 4, 'A', { front: isS }),
      tipp('o2', (f) => !['g', 't', 'h', 'i', 'f'].includes(f.g) && has(f, 'D') && !has(f, 'A'), 'D', { front: notD }),
      tippEine('o3', (f) => !['g', 't'].includes(f.g) && has(f, 'A', 'D'), ['A', 'D']),
      (R, fix) => welches(R, fix, { key: 'o4', k: 'welches-objekt', pred: (f) => !['g', 'h'].includes(f.g) && (has(f, 'A') || has(f, 'D')), namen: ['S', 'D', 'A'], ziel: (x) => ['S', 'D', 'A'].includes(role(x.r)) }),
      tippEine('o5', (f) => (f.zwei || f.g === 'u' || f.g === 'i') && !['g', 'h', 't'].includes(f.g) && (has(f, 'A') || has(f, 'D')), ['A', 'D'], { front: (x) => !isS(x) }),
      tippEine('o6', (f) => f.g === 'f' && (has(f, 'A') || has(f, 'D')), ['A', 'D']),
      oder(0.5, tippEine('o7', g('t'), ['A', 'D']), (R, fix) => welches(R, fix, { key: 'o7w', k: 'welches-falle', pred: g('t'), namen: ['A', 'D', 'T'], ziel: (x) => ['A', 'D', 'T'].includes(role(x.r)) })),
      (R, fix) => benennen(R, fix, { key: 'o8', k: 'namen-objekte', pred: (f) => (f.g === 't' && f.n >= 4) || (has(f, 'A', 'D') && has(f, 'T') && !['g', 'h', 'm', 'k'].includes(f.g)), namen: ['S', 'P', 'D', 'A', 'T'] }),
    ],
    adverbiale: [
      tipp('ad1', (f) => !['g', 'h', 'f'].includes(f.g) && has(f, 'L') && advs(f) === 1, 'L'),
      tipp('ad2', (f) => ['a', 'b', 'c', 'd', 'u'].includes(f.g) && has(f, 'T') && advs(f) === 1, 'T'),
      tippEine('ad3', (f) => !['g', 'h'].includes(f.g) && has(f, 'L', 'T'), ['L', 'T']),
      tipp('ad4', (f) => !['g', 'h'].includes(f.g) && has(f, 'M'), 'M'),
      tipp('ad5', (f) => has(f, 'K'), 'K'),
      (R, fix) => welches(R, fix, { key: 'ad6', k: 'welches-adverbiale', pred: (f) => !['g'].includes(f.g) && advs(f) >= 1, namen: ADV, ziel: (x, o) => ADV.includes(role(x.r)) && (!o.some((p) => ['M', 'K'].includes(role(p.r))) || ['M', 'K'].includes(role(x.r)) || words(x.text).length > 2) }),
      (R, fix) => benennen(R, fix, { key: 'ad7', k: 'namen-adverbiale', pred: (f) => advs(f) >= 2 && f.g !== 'g' && new Set(f.rs.filter((r) => ADV.includes(role(r))).map(role)).size >= 2, namen: ADV, nur: ADV, q: 'Bestimme die Adverbialien. Tippe erst das Satzglied an, dann den Fachbegriff.' }),
      praepositionen,
    ],
    bestimmen: [
      (R, fix) => fragewort(R, fix, { key: 'be1', pred: (f) => f.g === 'a' && (has(f, 'A') || has(f, 'D')), rollen: ['S', 'D', 'A'], zahl: 3, front: isS }),
      (R, fix) => fragewort(R, fix, { key: 'be2', pred: (f) => einfach.concat('u').includes(f.g) && f.n >= 4, rollen: ['S', 'D', 'A', 'L', 'T', 'M', 'K'], zahl: 4 }),
      ganzeFrage,
      fragenZuordnen,
      (R, fix) => benennen(R, fix, { key: 'be5', pred: (f) => ['a', 'b', 'u'].includes(f.g) && f.n >= 4 && f.n <= 6 && has(f, 'L') && !has(f, 'M') && !has(f, 'K'), namen: ['S', 'P', 'D', 'A', 'L', 'T'] }),
      (R, fix) => benennen(R, fix, { key: 'be6', pred: (f) => !['g', 'u', 'h', 't'].includes(f.g) && (f.zwei || f.g === 'm' || f.g === 'k') && f.n >= 4 && advs(f) >= 1, namen: ['S', 'P', 'D', 'A', 'L', 'T', 'M', 'K'] }),
      bauplan,
      vorhanden,
    ],
    satzart: [
      (R, fix) => satzart(R, fix, { arten: ['a', 'e', 'w', 'b'], wahl: ['a', 'f', 'b'], fragen: 'zusammen' }),
      (R, fix) => satzart(R, fix, { arten: ['a', 'e', 'w', 'b', 'r', 'r'], wahl: ['a', 'f', 'b', 'r'], fragen: 'zusammen' }),
      (R, fix) => satzart(R, fix, { arten: ['a', 'e', 'w', 'w', 'e'], wahl: ['e', 'w', 'a'] }),
      verbstelle,
      zurFrage,
      wFrage,
      gegensatz,
      absicht,
    ],
    nebensatz: [
      oder(0.3, hsOderNs, hsWahl), subjunktion, (R, fix) => nsWoerter(R, fix, {}), nsVerb, gefuegeArt, nsVorn, (R, fix) => nsWoerter(R, fix, { ein: true }), dreier,
    ],
  };
  function notD(x) { return x.r !== 'D'; }
  /** Entscheidungsfrage eindeutig? Kein Satzglied als Beifügung lesbar; Subjekt und Akkusativobjekt an der Form zu unterscheiden oder das Subjekt vorn */
  function frageKlar(o) { const q = alsFrage(o); return q.every((p, i) => i === 0 || !haengt(q[i - 1], p)) && !(q.length === 2); }
  S.GEN = GEN;

  const SKILL = {
    umstellen: { title: 'Umstellprobe', icon: '🔀',
      levels: ['richtig umgestellten Satz erkennen', 'ein Satzglied an den Anfang schieben', 'kurzen Satz in Satzglieder zerschneiden', 'umstellen mit zweiteiligem Prädikat', 'lange Satzglieder abgrenzen, Satzglieder zählen', 'aus gemischten Satzgliedern einen Satz bauen', 'zerschneiden mit zweiteiligem Prädikat', 'umstellen nach dem Fachbegriff'],
      card: { title: 'Umstellprobe', text: ['Wörter, die beim Umstellen immer zusammenbleiben, bilden ein Satzglied. Jedes Satzglied (außer dem Prädikat) kann allein vor der gebeugten Verbform stehen.', 'Im Aussagesatz bleibt die gebeugte Verbform an der zweiten Stelle.'],
        example: ['Der Koch | probiert | am Abend | die Suppe.', 'Am Abend | probiert | der Koch | die Suppe.'] } },
    praedikat: { title: 'Prädikat', icon: '⚙️',
      levels: ['einteiliges Prädikat, Subjekt vorn', 'einteiliges Prädikat, anderes Satzglied vorn', 'trennbare Verben (Vorsilbe am Ende)', 'Perfekt und Plusquamperfekt', 'Modalverben und Futur', 'Infinitiv zum mehrteiligen Prädikat', 'Nomen und Adjektive, die wie Verben aussehen', 'dreiteiliges Prädikat'],
      card: { title: 'Prädikat', text: ['Das Prädikat sagt, was jemand tut oder was geschieht. Es besteht aus Verbformen; eine davon ist gebeugt (sie passt zum Subjekt).', 'Oft ist es mehrteilig: Ein Teil steht an zweiter Stelle, der andere am Satzende. Beide zusammen bilden die Satzklammer.'],
        example: ['Die Kinder räumen die Küche auf.', 'Der Clown hat laut gelacht.'] } },
    subjekt: { title: 'Subjekt', icon: '🙋',
      levels: ['Subjekt am Satzanfang', 'Subjekt nach dem Verb', 'Subjekt bei zweiteiligem Prädikat', 'Pronomen, Dinge und Gedanken als Subjekt', 'lange Subjekte mit Beifügungen', 'Objekt am Satzanfang', 'Subjekt am Satzende und in Fragen', 'lange Subjekte an ungewohnter Stelle'],
      card: { title: 'Subjekt', text: ['Das Subjekt antwortet auf die Frage „Wer oder was?“. Es steht im Nominativ und kann an verschiedenen Stellen im Satz stehen.', 'Zum Subjekt gehören auch alle Beifügungen: „der Bruder meiner Freundin“.'],
        example: ['Morgen backt der Bruder meiner Freundin Pizza.', 'Wer oder was backt morgen Pizza? → der Bruder meiner Freundin'] } },
    objekt: { title: 'Objekte', icon: '🎁',
      levels: ['Akkusativobjekt in kurzen Sätzen', 'Dativobjekt', 'Dativ- und Akkusativobjekt in einem Satz', 'Subjekt, Dativ- oder Akkusativobjekt?', 'Objekte bei anderer Wortstellung', 'lange Objekte mit Beifügungen', 'Objekt oder Zeitangabe („jeden Tag“)?', 'alle Satzglieder rund um die Objekte benennen'],
      card: { title: 'Objekte', text: ['Das Akkusativobjekt antwortet auf die Frage „Wen oder was?“, das Dativobjekt auf die Frage „Wem?“. Frage immer zusammen mit dem Prädikat.', 'Vorsicht: „den ganzen Tag“ antwortet auf „Wie lange?“ und ist deshalb kein Objekt, sondern ein Temporaladverbiale.'],
        example: ['Der Koch gibt dem Kellner den Teller.', 'Wem? → dem Kellner (Dativobjekt)', 'Wen oder was? → den Teller (Akkusativobjekt)'] } },
    adverbiale: { title: 'Adverbialien', icon: '🧭',
      levels: ['Ort: Wo? Wohin? Woher?', 'Zeit: Wann? Seit wann?', 'Ort und Zeit unterscheiden', 'Art und Weise: Wie?', 'Grund: Warum?', 'alle vier Arten unterscheiden', 'mehrere Adverbialien in einem Satz', 'gleiche Präposition, andere Bedeutung'],
      card: { title: 'Adverbialien', text: ['Adverbialien (Einzahl: das Adverbiale) nennen die Umstände: Lokaladverbiale (Wo? Wohin? Woher?), Temporaladverbiale (Wann? Wie lange?), Modaladverbiale (Wie?), Kausaladverbiale (Warum?).', 'Achte auf die Frage, nicht auf das erste Wort: „vor der Tür“, „vor dem Essen“, „vor Freude“.'],
        example: ['Heute (Zeit) singt Ali aus Freude (Grund) laut (Art und Weise) im Bad (Ort).'] } },
    bestimmen: { title: 'Satzglieder bestimmen', icon: '🏷️',
      levels: ['Fragewort zu Subjekt und Objekten', 'Fragewort zu allen Satzgliedern', 'passende Frage zum Satzglied', 'kurzen Fragen die Antworten zuordnen', 'Satzglieder mit Ort und Zeit benennen', 'Satzglieder mit allen Adverbialien benennen', 'Satz zum Bauplan finden (ähnliche Sätze)', 'alle Satzglieder eines langen Satzes finden'],
      card: { title: 'Frageprobe', text: ['So bestimmst du alle Satzglieder: Suche zuerst das Prädikat. Bilde dann mit dem Prädikat Fragen.', 'Wer oder was? Subjekt. Wem? Dativobjekt. Wen oder was? Akkusativobjekt. Wo, wohin, woher? Ort. Wann, wie lange? Zeit. Wie? Art und Weise. Warum? Grund.'],
        example: ['Tom | schickt | heute | seiner Tante | ein Foto.', 'Wem schickt Tom heute ein Foto? → seiner Tante'] } },
    satzart: { title: 'Satzarten', icon: '💬',
      levels: ['Aussage-, Frage- und Aufforderungssatz', 'dazu der Ausrufesatz', 'Entscheidungsfrage oder Ergänzungsfrage', 'Stelle der gebeugten Verbform', 'aus der Aussage eine Entscheidungsfrage bauen', 'Ergänzungsfragen bauen', 'Ausruf oder Frage mit „wie“', 'Form und Absicht vergleichen'],
      card: { title: 'Satzarten', text: ['Aussagesatz: gebeugte Verbform an zweiter Stelle. Entscheidungsfrage (Ja oder Nein): gebeugte Verbform vorn. Ergänzungsfrage: Fragewort vorn, dann die gebeugte Verbform.', 'Aufforderungssatz: Befehlsform vorn. Ausrufesatz: drückt Staunen oder ein starkes Gefühl aus.'],
        example: ['Du malst einen Löwen. – Malst du einen Löwen? – Was malst du?', 'Mal einen Löwen! – Was für ein Löwe!'] } },
    nebensatz: { title: 'Haupt- und Nebensatz', icon: '🧩',
      levels: ['Haupt- und Nebensätze erkennen', 'Subjunktion finden', 'Nebensatz markieren', 'gebeugte Verbform im Nebensatz', 'Hauptsatz + Hauptsatz oder Nebensatz?', 'Nebensatz an den Anfang stellen', 'eingeschobener Nebensatz', 'drei Teilsätze bestimmen'],
      card: { title: 'Haupt- und Nebensatz', text: ['Ein Hauptsatz kann allein stehen; die gebeugte Verbform steht an zweiter Stelle.', 'Ein Nebensatz kann nicht allein stehen. Er beginnt oft mit einer Subjunktion (weil, dass, wenn, als, obwohl …), und die gebeugte Verbform steht am Ende. Ein Komma trennt ihn ab.'],
        example: ['Ali lacht, weil der Clown stolpert.', 'Weil der Clown stolpert, lacht Ali.'] } },
  };
  S.skills = Object.keys(SKILL).map((k) => Object.assign({ id: 'd5-satz-' + k, minVariety: 30, gen: (lv, R, fix) => { const t = GEN[k][lv - 1](R, fix || {}); return t; } }, SKILL[k]));

  if (root) Object.assign(root.LT.gym.d5satz, S); else module.exports = S;
})(typeof window !== 'undefined' && window.LT ? window : null);
