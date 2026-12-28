/* ==========================================================================
   Kern der „Schreib-Schmiede“ (Deutsch Klasse 4): getippte Sätze beurteilen, ohne sie zu „verstehen“. Reine Logik ohne Oberfläche.

   Grundsatz: „falsch“ sagt die App nur, wenn die Antwort GENAU einer erzeugten Fehlerfassung mit benannter Regel entspricht.
   Ähnlichkeit hilft nur in Richtung „Versehen“ (Tippfehler). Alles Unbekannte ist „unklar“ und wird nicht gewertet.

   1. Text:      S.norm (Anführungszeichen, Leerzeichen, Uhrzeiten …), S.weich, Buchstabenabstand
   2. Satzbau:   S.satz('Ben | mitnehmen | o:den Schirm') → Bausteine; S.stelle(…) → alle Stellungen als Listen von Satzteilen
      Bausteine: t Zeit, l Ort, a Art und Weise, o Objekt, i Objekt mit unbestimmtem Artikel, d Objekt im 3. Fall, r Richtung oder feste
      Ergänzung, x fester Schluss (krank, baden, Hunger), n nicht, p Fürwort oder „sich“ (steht gleich beim Verb),
      q Bindewort im Satz (deshalb, aber).
      „~“ trennt gleichwertige Fassungen, „-“ heißt: darf fehlen. Subjekt: Name | der Bus | +die Kinder (Mehrzahl) | @ (dieselbe
      Person wie im Satz davor) | *der Hund (im Satz davor schon genannt: Fürwort erlaubt) | ein Zettel=er (Fürwort ausdrücklich)
   3. Sammler:   A richtige Fassungen, U „guter Satz, aber Auftrag nicht erfüllt“, F Fehlerfassungen mit Regel. A schlägt U schlägt F.
   4. S.urteil:  Vergleich einer Antwort mit einem Sammler je Satz
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const K = LT.k4;
  const S = K.schreib;
  const D = S.D;

  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const uniq = (l) => Array.from(new Set(l));
  S.cap = cap;
  S.uniq = uniq;

  /* ======================= 1. Text ======================= */
  const UHR = ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn', 'zwanzig'];
  const GLATT = /^[A-ZÄÖÜa-zäöüß0-9]+(?:[,.!?]? [A-ZÄÖÜa-zäöüß0-9]+)*[.!?]?$/;
  /** Einheitliche Form: Jede Art Anführungszeichen gilt, sie werden der Reihe nach als öffnend und schließend gelesen. */
  S.norm = function (s) {
    let x = String(s == null ? '' : s).replace(/(stecken|stehen)geblieben/gi, '$1 geblieben'); // beide Schreibungen sind richtig
    if (x.includes('zuhause')) x = x.replace(/ zuhause(?=[ .,!?]|$)/g, ' zu Hause');
    if (/\d\. /.test(x)) x = x.replace(/((?:^| )(?:im|am|zum|vom|den|dem) )([1-9])\. (?=[A-ZÄÖÜ])/gi, (m, a, z) => `${a}${['', 'ersten', 'zweiten', 'dritten', 'vierten', 'fünften', 'sechsten', 'siebten', 'achten', 'neunten'][z]} `); // im 2. Stock
    if (GLATT.test(x) && !/uhr/i.test(x)) return x; // schon in einheitlicher Form (spart bei den vielen Fassungen Zeit)
    if (x.normalize) x = x.normalize('NFC');
    x = x.replace(/[\u200b-\u200d\ufeff]/g, '').replace(/[\s\u00a0\u202f\u2000-\u200a]+/g, ' ');
    x = x.replace(/(^|[^,]),,(?=\S)/g, '$1"').replace(/''/g, '"').replace(/[„“”»«‟]/g, '"').replace(/[‚‘’´`′]/g, "'");
    x = x.replace(/(^|[ :(])'(?=\S)/g, '$1"').replace(/([.,!?…])'(?=[ ,.!?]|$)/g, '$1"'); // einfache Zeichen als Anführungszeichen, nicht der Apostroph
    if ((x.match(/"/g) || []).length % 2) x = x.replace(/([^\s"])'(?=[ ,.!?]|$)/, '$1"');
    x = x.replace(/\.\.\.+/g, '…').replace(/[–—]/g, '-');
    let auf = true;
    x = x.replace(/ ?" ?/g, () => { const z = auf ? ' „' : '“ '; auf = !auf; return z; });
    x = x.replace(/ +([.,!?:;…])/g, '$1').replace(/\.( ?\.)+/g, '.').replace(/“ +([.,!?:;])/g, '“$1').replace(/ +/g, ' ').trim();
    x = x.replace(/\b(\d{1,2}):(\d{2})\b/g, '$1.$2').replace(/\b0(\d[.]\d{2} Uhr)/g, '$1').replace(/\b(\d{1,2})\.00 Uhr/g, '$1 Uhr');
    x = x.replace(/(^|[ „])([a-zäöüß]+)( Uhr)/gi, (m, a, w, u) => { const i = UHR.indexOf(w.toLowerCase()); return i > 0 ? a + i + u : m; });
    return x;
  };
  /** Weich: Groß und klein, Schlusspunkt, ß/ss und Abstände an Satzzeichen zählen nicht. */
  S.weich = (n) => n.toLowerCase().replace(/ß/g, 'ss').replace(/ ?([.,!?:;„“]) ?/g, '$1').replace(/[.]$/, '');
  const eng = (n) => S.weich(n).replace(/ /g, '');
  const teileVon = (n) => (n.match(/[a-zäöüß0-9'-]+(?:\.\d+)?|[^\sa-zäöüß0-9]/gi) || []);
  const istWort = (w) => /[a-zäöüß0-9]/i.test(w);

  /** Buchstabenabstand, Vertauschen zweier Nachbarn zählt als 1 */
  S.abstand = function (a, b) {
    if (a === b) return 0;
    if (Math.abs(a.length - b.length) > 2) return 9;
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[a.length][b.length];
  };
  const nurVertauscht = (a, b) => a.length === b.length && a !== b && a.split('').sort().join('') === b.split('').sort().join('') && S.abstand(a, b) === 1;

  /* ======================= 2. Satzbau ======================= */
  const eigene = new Map();
  /** regelmäßige Verben: aus der Grundform die Zeile wie in D.VERBEN bauen */
  const zeile = (x) => {
    const [w, aux] = x.split(':'), i = w.indexOf('.'), pre = i < 0 ? '' : w.slice(0, i), roh = w.slice(i + 1);
    const st = /(el|er)n$/.test(roh) ? roh.slice(0, -1) : roh.replace(/en$/, '');
    const er = st + (/([dt]|[bdfgkpt][mn]|ch[mn])$/.test(st) ? 'et' : 't');
    const ohneGe = (/ieren$/.test(roh) && !/^(st|schm)ieren$/.test(roh)) || /^(be(?!tteln|ichten|llen)|er|ver|zer(?!ren)|ent|über|unter)/.test(roh);
    return [pre + roh, er, er + 'e', pre + (ohneGe ? '' : 'ge') + er, aux || 'h', pre].join(' ').trim();
  };
  /** du-Form aus der er-Form: schneidet → schneidest, gießt → gießt, hält → hältst */
  const duForm = (inf, er) => ({ sein: 'bist', haben: 'hast', werden: 'wirst', wissen: 'weißt' }[inf]) || er.split('/').map((f) => (/[sßxz]t$/.test(f) ? f : /[^e]t$/.test(f) && !/[td]e?n$/.test(inf) || /et$/.test(f) ? f.slice(0, -1) + 'st' : f === 'lädt' ? 'lädst' : f + 'st')).join('/');
  D.SCHWACH.map(zeile).concat(D.VERBEN).forEach((z) => {
    const [inf, er, pt, pii, aux, pre] = z.split(' ').map((w) => (w === '-' ? '' : w));
    const roh = pre ? inf.slice(pre.length) : inf;
    const ich = /eln$/.test(roh) ? roh.slice(0, -3) + 'le' : /ern$/.test(roh) ? roh.slice(0, -1) + 'e' : /en$/.test(roh) ? roh.slice(0, -1) : roh;
    const alt = (w, f) => w.split('/').map(f).join('/');
    const wirP = alt(pt, (w) => (/e$/.test(w) ? w + 'n' : w + 'en'));
    eigene.set(inf, { inf, pr: [D.ICH[inf] || ich, duForm(inf, er), er, roh, null, roh], pt: [pt, null, pt, wirP, null, wirP], pii, aux: aux || 'h', pre: pre || '' });
  });
  const HILF = { h: { pr: ['habe', 'hast', 'hat', 'haben', 'habt', 'haben'] }, s: { pr: ['bin', 'bist', 'ist', 'sind', 'seid', 'sind'] } };
  const OHNE_PERFEKT = ['sein', 'haben', 'werden', 'können', 'müssen', 'wollen', 'dürfen', 'sollen', 'mögen'];
  S.verb = function (inf) {
    const v = eigene.get(inf) || (K.vd && K.vd.byInf.get(inf));
    if (!v) throw new Error('Verb fehlt: ' + inf);
    return v;
  };
  /** Formen im Satz: [{ v: gebeugtes Verb, e: zweiter Teil }], zeit = pr | pt | pf */
  /** Sonderlagen beim Bau der Fassungen: hilf Hilfsverb dazu, ohne Satzteil weglassen, tausch zwei Handlungen vertauscht; verben und teile sammeln mit */
  S.lage = {};
  const MODAL = ['können', 'müssen', 'wollen', 'dürfen', 'sollen', 'mögen', 'werden'];
  S.ohnePerfekt = (inf) => OHNE_PERFEKT.includes(inf);
  S.formen = function (inf, p, zeit) {
    const v = S.verb(inf);
    if (zeit === 'pf') {
      if (OHNE_PERFEKT.includes(inf) || !v.pii) return [];
      return [].concat(...v.pii.split('/').map((e) => (v.aux === 'b' ? ['h', 's'] : [v.aux]).map((a) => ({ v: HILF[a].pr[p], e, pf: true }))));
    }
    const f = v[zeit][p] || (zeit === 'pr' && p === 1 ? duForm(inf, v.pr[2]) : null);
    if (!f) return [];
    const l = f.split('/').map((w) => ({ v: w, e: v.pre || '' }));
    // „muss im Bett bleiben“ neben „bleibt im Bett“: nur, wenn die Antwort so ein Hilfsverb enthält (S.lage.hilf)
    if (S.lage.hilf === 'plus') { if (zeit === 'pt') S.formen(inf, p, 'pf').forEach((x) => l.push({ v: { hat: 'hatte', haben: 'hatten', habe: 'hatte', ist: 'war', sind: 'waren', bin: 'war' }[x.v] || x.v, e: x.e, pf: true, hilf: true })); } else if (S.lage.hilf && !MODAL.includes(inf)) S.verb(S.lage.hilf)[zeit][p].split('/').forEach((w) => l.push({ v: w, e: inf, pf: true, hilf: true }));
    if (S.lage.verben) l.forEach((x) => { S.lage.verben.add(x.v); S.lage.verben.add(x.e + x.v); if (x.e && !x.pf && S.lage.trennt) S.lage.trennt.set(x.e + x.v, [x.v, x.e, inf]); });
    return l;
  };
  /** übliche falsche Formen: Grundform statt gebeugt, „lauft“ statt läuft, „rufte“ statt rief → [Form] */
  S.fehlformen = function (inf, p, zeit) {
    const v = S.verb(inf);
    if (!v.pr[p] || OHNE_PERFEKT.includes(inf)) return [];
    const st = v.pr[3].replace(/e?n$/, ''), et = /([dt]|[bdfgkpt][mn]|ch[mn])$/.test(st) ? 'e' : '';
    const gut = [].concat(...[v.pr[p], v.pt[p]].filter(Boolean).map((f) => f.split('/')));
    const l = zeit === 'pt' ? (/^(hängen|wiegen|schleifen|bewegen|erschrecken)$/.test(inf) ? [] : [st + et + 'te' + (p > 2 ? 'n' : '')]) : p === 2 ? [v.pr[3], st + et + 't'] : p > 2 ? [st + et + 't'] : [v.pr[3]];
    return uniq(l).filter((f) => !gut.includes(f));
  };
  S.form = (inf, p, zeit) => S.formen(inf, p, zeit || 'pr').map((f) => f.v);

  const PERSON = { ich: 0, du: 1, er: 2, sie: 2, es: 2, man: 2, niemand: 2, jemand: 2, wir: 3, ihr: 4 };
  /** Subjekt: { n: Text, pr: Fürwort, p: Person 0..5, gleich, link } */
  S.subjekt = function (s) {
    let x = s.trim();
    if (x === '@') return { gleich: true };
    const link = x[0] === '*';
    if (link) x = x.slice(1);
    const pl = x[0] === '+';
    if (pl) x = x.slice(1);
    let pr = '';
    if (x.includes('=')) [x, pr] = x.split('=');
    if (has(PERSON, x) && !pl) return { n: x, pr: x === 'man' || x === 'niemand' || x === 'jemand' ? '' : x, p: PERSON[x], kurz: true };
    if (pl) return { n: x, pr: x === 'alle' ? '' : 'sie', p: 5, link };
    if (!pr) pr = has(D.NAMEN, x) ? D.NAMEN[x] : { der: 'er', die: 'sie', das: 'es', eine: 'sie' }[x.split(' ')[0].toLowerCase()] || (/^(ihre|seine|meine|unsere) /i.test(x) ? 'sie' : '');
    if (!pr) throw new Error('Fürwort fehlt: ' + s);
    return { n: x, pr, p: 2, link };
  };
  /** Verben, bei denen „wie?“ nicht fehlen darf: „weil sie krank ist“ */
  const BRAUCHTART = ['sein', 'werden', 'bleiben', 'aussehen', 'fühlen', 'schmecken', 'riechen', 'klingen', 'heißen', 'finden', 'machen', 'dastehen', 'kosten', 'wiegen', 'dauern'];
  const FUERWORT = ['ihn', 'sie', 'es', 'ihm', 'ihr', 'ihnen', 'uns', 'mich', 'mir', 'sich', 'das'];
  /* Zeitangaben, die dasselbe sagen */
  const GLEICHZEIT = { nachts: 'in der Nacht', morgens: 'am Morgen', abends: 'am Abend', mittags: 'am Mittag', nachmittags: 'am Nachmittag', vormittags: 'am Vormittag' };
  Object.keys(GLEICHZEIT).forEach((k) => { GLEICHZEIT[GLEICHZEIT[k]] = k; });
  /** Satz aus der Kurzschrift lesen; vor = Satz davor (für „@“) */
  S.satz = function (z, vor) {
    if (typeof z !== 'string') return z;
    const f = z.split('|').map((x) => x.trim());
    let sub = S.subjekt(f[0]);
    if (sub.gleich) sub = Object.assign({}, vor.sub, { gleich: true });
    const teile = f.slice(2).filter(Boolean).map((x) => {
      const i = x.indexOf(':');
      const typ = x.slice(0, i), alt = x.slice(i + 1).split('~');
      if (typ === 't' && has(GLEICHZEIT, alt[0]) && !alt.includes(GLEICHZEIT[alt[0]])) alt.push(GLEICHZEIT[alt[0]]);
      if (S.lage.teile && 'tlaoidr'.includes(typ) && !FUERWORT.includes(alt[0])) S.lage.teile.set(alt[0], typ === 'a' && BRAUCHTART.includes(f[1]) ? 'x' : typ);
      return { typ, alt };
    }).filter((x) => !S.lage.ohne || x.alt[0] !== S.lage.ohne);
    return { sub, inf: f[1], teile };
  };
  const SICH = ['mich', 'dich', 'sich', 'uns', 'euch', 'sich'];
  /** Reihenfolge der Satzteile zwischen Verb und Satzende */
  function erlaubt(l) {
    const at = (ty) => l.findIndex((x) => x.typ === ty);
    const n = l.length;
    for (let i = 0; i < n; i++) {
      const a = l[i].typ, b = i + 1 < n ? l[i + 1].typ : '';
      if (a !== 'p' && b === 'p') return false;
      if (b === 'q' && a !== 'p') return false; // „deshalb“, „aber“ gleich nach Verb und Fürwort
      if (a === 'x' && i !== n - 1) return false;
      if (a === 'r' && b && b !== 'x') return false;
      if (a === 'n' && b && !['a', 'l', 'r', 'x'].includes(b)) return false;
      if (a === 'i' && (b === 'a' || b === 'd' || b === 'o')) return false;
    }
    if (at('a') >= 0) {
      const z = l.findIndex((x) => x.typ === 't' && x !== l[at('a')]);
      if (z > at('a') && l[z].nr < l[at('a')].nr && !/ /.test(l[z].t)) return false; // Zeit vor Art und Weise, außer die Vorlage macht es anders
      if (at('a') === n - 1 && n > 1 && !['t', 'o', 'p', 'n', 'l', 'q'].includes(l[n - 2].typ)) return false;
    }
    return true;
  }
  function reihen(teile) {
    if (teile.length < 2) return [teile];
    const out = [];
    teile.forEach((x, i) => reihen(teile.slice(0, i).concat(teile.slice(i + 1))).forEach((r) => out.push([x].concat(r))));
    return out;
  }
  function fassungenDerTeile(c, fuer) {
    let l = [[]];
    c.teile.forEach((t, nr) => {
      const alt = t.alt.map((a) => (a === '-' ? null : { nr, typ: FUERWORT.includes(a) && 'odip'.includes(t.typ) ? 'p' : t.typ, t: a === 'sich' ? SICH[c.sub.p] : a, sich: a === 'sich' }));
      if (alt.length > 1 && alt.every(Boolean) && fuer !== 'wie') alt.sort((a, b) => ((a.typ === 'p') === (b.typ === 'p') ? 0 : (a.typ === 'p') === !!fuer ? -1 : 1));
      l = [].concat(...l.map((v) => alt.map((a) => (a ? v.concat(a) : v))));
    });
    return l;
  }
  /** „hat“ oder „ist“: mit einem Ziel nur „ist in die Küche gehetzt“, mit einem Objekt nur „hat den Hof gefegt“, „hat sich den Arm gebrochen“ */
  const WEG = /^(über (den|die|das|einen|eine|ein)|durch|zu[mr]?|in (den|die|das|einen|eine|ein)|ins|aufs?|nach|vom|von|aus|gegen|ans?) /;
  const MITOBJEKT = ['brechen', 'zerbrechen', 'rollen', 'fahren', 'fliegen', 'reißen', 'schmelzen', 'starten', 'kippen'];
  function perfekt(c, l) {
    if (l.some((f) => f.hilf) || (S.verb(c.inf).aux !== 'b' && !MITOBJEKT.includes(c.inf))) return l;
    const nur = c.teile.some((x) => 'oi'.includes(x.typ) && x.alt[0] !== '-' && !/^(vom|über|gegen|auf|in|an|mit) /.test(x.alt[0])) ? 'h'
      : MITOBJEKT.includes(c.inf) || c.teile.some((x) => x.typ === 'r' || ('li'.includes(x.typ) && WEG.test(x.alt[0]) && !/^(auf|an) (dem|der) /.test(x.alt[0]))) ? 's' : '';
    if (!nur) return l;
    return l.filter((f, i) => !f.pf || i === l.findIndex((g) => g.pf && g.e === f.e)).map((f) => (f.pf ? { v: HILF[nur].pr[c.sub.p], e: f.e, pf: true } : f));
  }
  S.perfekt = perfekt;
  const VORN = ['t', 'l', 'a', 'o', 'i', 'd', 'r'];
  /**
   * Alle Stellungen eines Satzes als Listen von Satzteilen (Textstücke).
   * art: 'H' Hauptsatz | 'S' Hauptsatz mit dem Subjekt vorn | 'V' Verb zuerst (nach einem Satzteil oder Nebensatz) | 'N' Nebensatz (Verb am Ende)
   *      | 'E' ohne Subjekt, Verb zuerst (… und liest ein Buch) | 'I' ohne Subjekt, Verb am Ende
   * o: { zeit: 'pr', sub: ['Ben','er'], einfach: nur die geschriebene Reihenfolge, vorn: Satzteil, der vorn steht, fuer: true Fürwort, false Nomen, 'wie' geschriebene Reihenfolge der „~“-Fassungen zuerst,
   *      formen: [{ v, e }] statt der richtigen Verbformen (für Fehlerfassungen) }
   */
  S.stelle = function (z, art, o) {
    o = o || {};
    const c = S.satz(z);
    const out = [];
    const subs = o.sub || [c.sub.n];
    (o.formen || perfekt(c, S.formen(c.inf, c.sub.p, o.zeit || 'pr'))).forEach((f) => {
      fassungenDerTeile(c, o.fuer).slice(0, o.einfach ? 1 : undefined).forEach((tl) => {
        const alle = o.einfach ? [tl.filter((x) => x.typ === 'p').concat(tl.filter((x) => x.typ !== 'p'))] : reihen(tl).filter(erlaubt);
        const liste = alle.length ? alle : [tl];
        liste.forEach((r) => {
          const w = (l) => l.map((x) => x.t);
          const ende = f.e ? [f.e] : [];
          if (art === 'E') { out.push([f.v].concat(w(r), ende)); return; }
          if (art === 'I') { out.push(w(r).concat(f.pf ? [f.e, f.v] : [f.e + f.v])); return; }
          subs.forEach((s) => {
            const kurz = has(PERSON, s) || (c.sub.p === 5 && s === 'sie');
            const mitS = (l) => { // Stellen, an denen das Subjekt hinter dem Verb stehen kann
              const erg = [[s].concat(w(l))];
              if (!kurz) {
                const k = l.filter((x) => x.typ === 'p').length;
                if (k) erg[o.einfach && art === 'V' && l[0].sich ? 'unshift' : 'push'](w(l.slice(0, k)).concat([s], w(l.slice(k)))); // bewegte sich der Vorhang
                if (l[k] && (l[k].typ === 't' || (art === 'N' && l[k].typ === 'l')) && !o.einfach) erg.push(w(l.slice(0, k + 1)).concat([s], w(l.slice(k + 1))));
                if (/^(ein|eine|zwei|drei|viele|einige|mehrere) /.test(s) && !o.einfach) { // Um acht Uhr brannte im Hof ein Papierkorb.
                  for (let i = k; i < l.length && 'tla'.includes(l[i].typ); i++) erg.push(w(l.slice(0, i + 1)).concat([s], w(l.slice(i + 1))));
                }
              }
              return erg;
            };
            if (art === 'N') {
              mitS(r).filter((l) => l[0] === s || !r.some((x) => x.typ === 'p' && !x.sich && x.t === 'sie')).forEach((l) => out.push(l.concat(f.pf ? [f.e, f.v] : [f.e + f.v])));
              return;
            }
            if (art === 'V') { mitS(r).forEach((l) => out.push([f.v].concat(l, ende))); return; }
            if (!o.vorn) out.push([s, f.v].concat(w(r), ende));
            if (art === 'H' && !o.einfach) {
              r.forEach((x, i) => {
                if (!VORN.includes(x.typ) || (o.vorn && x.t !== o.vorn)) return;
                mitS(r.slice(0, i).concat(r.slice(i + 1))).forEach((l) => out.push([x.t, f.v].concat(l, ende)));
              });
            }
          });
        });
      });
    });
    const gesehen = new Set();
    return out.filter((l) => { const k = l.join('|'); if (gesehen.has(k)) return false; gesehen.add(k); return true; });
  };
  /** Satzteile zu Text; Kommas hängen am Stück davor */
  S.text = (l, ende) => cap(l.join(' ')) + (ende == null ? '.' : ende);
  /** letzter Satzteil mit Zeichen */
  S.mit = (l, z) => l.slice(0, -1).concat(l[l.length - 1] + z);

  /* ======================= 3. Sammler ======================= */
  S.Sammler = function () {
    const A = new Map(), F = new Map(), U = new Map();
    let erste = null;
    const roh = (x) => (Array.isArray(x) ? S.text(x) : x);
    return {
      A, F, U,
      /** richtige Fassung (Liste von Satzteilen oder Text); die erste ist die Lösung */
      ok(x, note, meta) {
        const t = roh(x), n = S.norm(t);
        if (!erste) erste = { text: t, stuecke: Array.isArray(x) ? x.slice() : null };
        if (!A.has(n)) A.set(n, { t, note: note || '', meta, stuecke: Array.isArray(x) ? x : null });
        else { const v = A.get(n); if (!note) v.note = ''; if (!v.stuecke && Array.isArray(x)) v.stuecke = x; }
      },
      auftrag(x, text, meta) { const n = S.norm(roh(x)); if (!U.has(n)) U.set(n, { text, meta }); },
      fehler(x, regel, info, meta) { const n = S.norm(roh(x)); if (!F.has(n)) F.set(n, { regel, info: info || '', meta }); },
      get erste() { return erste; },
      /** A schlägt U schlägt F; streit = Zahl der Überschneidungen (Lint) */
      fertig() {
        const streit = [];
        F.forEach((v, n) => { if (A.has(n)) { streit.push(n); F.delete(n); } else if (U.has(n)) F.delete(n); });
        U.forEach((v, n) => { if (A.has(n)) U.delete(n); });
        return { A, F, U, erste, streit };
      },
    };
  };

  /** Fehlerregeln: Meldung nach dem Fehler. info = Bindewort, Anfang oder fertiger Zusatz */
  S.REGELN = {
    verbende: (i) => `Nach „${i}“ rückt das gebeugte Verb ans Ende des Teilsatzes. So steht es in geschriebenen Sätzen.`,
    verbnormal: (i) => `Nach „${i}“ bleibt die Reihenfolge wie im einfachen Satz: erst wer oder was, dann das Verb.`,
    verbzwei: (i) => i || 'Nach dem ersten Satzteil kommt sofort das Verb. Erst danach steht, wer etwas tut.',
    verbkomma: () => 'Nach dem Komma kommt gleich das Verb des zweiten Teils. Erst danach steht, wer etwas tut.',
    komma: (i) => (i ? `Vor „${i}“ steht ein Komma.` : 'Zwischen den beiden Teilsätzen steht ein Komma.'),
    kommazuviel: (i) => `Vor „${i}“ steht hier kein Komma.`,
    kommaliste: () => 'In der Aufzählung fehlt ein Komma.',
    sinn: (i) => i || 'So stimmt der Sinn nicht mehr. Lies noch einmal, was zuerst da ist und was daraus folgt.',
    anfang: () => 'Zwei Sätze fangen noch gleich an.',
    form: (i) => i || 'Die Verbform passt noch nicht zu der Person.',
    passtnicht: (i) => i || 'Dieses Verb hat eine andere Bedeutung.',
    wahl: (i) => i || 'Dieses Wort passt hier nicht.',
    verbdoppelt: () => 'Zweimal dasselbe Verb. Gesucht sind zwei verschiedene.',
    trennrest: (i) => `„${i}“ gehörte zum alten Verb. Beim neuen Verb fällt es weg.`,
    trennbar: (i) => `Das Verb „${i}“ teilt sich im Satz. Der erste Teil wandert ans Satzende.`,
    fuerwort: (i) => i || 'Das Fürwort passt nicht zum Nomen.',
    artikel: (i) => `Vor „${i}“ fehlt noch ein Begleiter, zum Beispiel „der“ oder „ein“.`,
    begleiter: (i) => `Schau auf den Begleiter. Hier muss er „${i}“ heißen.`,
    fall: (i) => `Frag: Wen oder was? Dann heißt es „${i}“.`,
    satz: (i) => i || 'Das ist noch kein vollständiger Satz.',
    zeichenfehlt: () => 'Die Anführungszeichen fehlen. Rahme genau das ein, was gesprochen wird.',
    zeichenzu: () => 'Ein Anführungszeichen fehlt. Es braucht eines am Anfang und eines am Ende der Rede.',
    zeichenumfang: () => 'Der Begleitsatz ist nicht gesprochen. Er bleibt außerhalb der Anführungszeichen.',
    zeichenort: () => 'Die Anführungszeichen sitzen an der falschen Stelle. Rahme genau das ein, was gesprochen wird.',
    zeichenende: () => 'Das Satzzeichen der Rede gehört vor das schließende Anführungszeichen.',
    doppelpunkt: () => 'Nach dem Begleitsatz kündigt ein Doppelpunkt die Rede an.',
    redeende: () => 'Am Ende der Rede fehlt das Satzzeichen.',
    redekomma: () => 'Zwischen der Rede und dem Begleitsatz fehlt ein Komma.',
    redekommainnen: () => 'Das Komma steht nach dem schließenden Anführungszeichen, nicht davor.',
    redepunkt: () => 'Steht der Begleitsatz hinten, fällt der Punkt am Ende der Rede weg.',
    redezeichenweg: (i) => `Das ${i === '?' ? 'Fragezeichen' : 'Ausrufezeichen'} bleibt in der Rede stehen, auch wenn der Begleitsatz folgt.`,
    redeverb: () => 'Nach der Rede kommt im Begleitsatz zuerst das Verb, dann die Person.',
    redefrage: () => 'Das ist eine Frage. Welches Satzzeichen gehört ans Ende der Rede?',
    redeperson: (i) => i || 'In der Rede spricht die Person über sich selbst.',
  };

  /* ======================= 4. Urteil ======================= */
  /** Wörter, bei denen ein Buchstabe den Sinn ändert: nie ein bloßes Versehen */
  const SPERRE = 'den dem der denn wen wenn wem wer die das dass dies ein eine einen einem einer eines kein keine keinen ihn ihm ihr ihre ihren ihrem ihrer sein seine seinen seinem seiner war wahr waren seid seit in im ihn man mann mein meine meinen meinem dein deine deinen es er sie wir und um am an vor von zu zum zur ist isst sind hat hast habe haben als also da dann danach so nun nur noch nicht nichts'.split(' ');
  let lex = null;
  /** alle bekannten Wörter (klein): Daten der Station, Verbformen, Sperrliste */
  S.lexikon = function () {
    if (lex) return lex;
    lex = new Set(SPERRE);
    const wort = (s) => String(s).toLowerCase().replace(/ß/g, 'ss').split(/[^a-zäöü]+/).forEach((w) => { if (w.length > 1) lex.add(w); });
    const lauf = (o) => { if (typeof o === 'string') wort(o); else if (o && typeof o === 'object') Object.keys(o).forEach((k) => { wort(k); lauf(o[k]); }); };
    lauf(D);
    eigene.forEach((v) => { v.pr.concat(v.pt, v.pii, v.inf).forEach((f) => f && wort(f)); });
    if (K.vd) K.vd.VERBS.forEach((v) => { v.pr.concat(v.pt, v.pii, v.inf).forEach((f) => f && wort(f)); });
    return lex;
  };
  const nachbar = (t, w) => { // getipptes t könnte ein vertipptes w sein
    if (t === w) return true;
    if (!istWort(t) || !istWort(w) || /\d/.test(t + w)) return false;
    if (S.lexikon().has(t)) return false;
    const d = S.abstand(t, w);
    return (d === 1 && (w.length >= 4 || (w.length === 3 && (nurVertauscht(t, w) || (t.length === 4 && t.replace(/(.)\1/, '$1') === w))))) || (d === 2 && w.length >= 8);
  };
  const klein = (w) => w.toLowerCase().replace(/ß/g, 'ss');
  /** nächste Fassung, die sich nur durch Tippfehler unterscheidet: { n, i: Wortnummer, wort } oder null */
  function vertippt(n, map) {
    const a = teileVon(n.replace(/[.]$/, ''));
    const al = a.map(klein);
    const zahl = al.filter(istWort).length;
    const hoechst = Math.max(1, Math.floor(zahl / 4));
    let best = null;
    if (!map.woerter) map.woerter = Array.from(map.keys()).map((x) => { const t = teileVon(x.replace(/[.]$/, '')); return { n: x, t, l: t.map(klein) }; });
    map.woerter.forEach((c) => {
      if (c.l.length !== al.length || (best && best.fehl === 1)) return;
      let fehl = 0, wo = -1;
      for (let i = 0; i < al.length; i++) {
        if (al[i] === c.l[i]) continue;
        if (!nachbar(al[i], c.l[i])) return;
        if (++fehl > hoechst) return;
        if (wo < 0) wo = i;
      }
      if (fehl && (!best || fehl < best.fehl)) best = { n: c.n, fehl, i: wo };
    });
    return best ? { n: best.n, wort: a[best.i], i: a.slice(0, best.i).filter(istWort).length } : null;
  }
  const weichMap = (map, f, name) => { if (!map[name]) { map[name] = new Map(); map.forEach((v, n) => { const w = f(n); if (!map[name].has(w)) map[name].set(w, n); }); } return map[name]; };
  /* „so“, „sehr“, „ganz“ vor einem Eigenschaftswort ändern nichts an der Lösung: „weil die Sonne so heiß brennt“ */
  const EIG = {};
  (JSON.stringify(D).match(/[|~] ?[ax]:[a-zäöüß ~]+/g) || []).forEach((x) => x.replace(/^.*?[ax]:/, '').split(/[ ~]/).forEach((w) => { if (w.length > 2 && !/^(zusammen|gemeinsam|dadurch|damit|dann|nicht|sehr|ganz|schon|noch|wieder|zurück|offen|geschlossen|besetzt|kaputt|leer)$/.test(w)) EIG[w] = 1; }));
  S.istEigenschaft = (w) => has(EIG, w);
  /* ---- grobe Form: Begleiter, zusammengezogene Wörter und Zeitangaben vereinheitlicht. Nur für „richtig“ und „Auftrag“, nie für „falsch“. ---- */
  const KURZFORM = { ins: 'in das', aufs: 'auf das', ans: 'an das', im: 'in dem', am: 'an dem', zum: 'zu dem', zur: 'zu der', vom: 'von dem', beim: 'bei dem', durchs: 'durch das', ums: 'um das', übers: 'über das', unters: 'unter das', hinters: 'hinter das', vors: 'vor das', hinterm: 'hinter dem', unterm: 'unter dem', überm: 'über dem', vorm: 'vor dem' };
  /* Begleiter → [einheitlicher Begleiter, erlaubte Endungen des Eigenschaftsworts] */
  const BEGL = { den: ['den', 'en'], einen: ['den', 'en'], die: ['die', 'e en'], eine: ['die', 'e'], das: ['das', 'e'], ein: ['das', 'es er'], dem: ['dem', 'en'], einem: ['dem', 'en'], der: ['der', 'e en'], einer: ['der', 'en'] };
  const ALLEINER = ['sein', 'ihr', 'mein', 'dein', 'unser', 'eur', 'euer'];
  const begleiter = (w, eigen) => {
    if (has(BEGL, w)) return BEGL[w];
    const st = eigen.find((e) => w.startsWith(e) && ['', 'e', 'en', 'em', 'er'].includes(w.slice(e.length)));
    return st ? { '': ['das', 'es er'], e: ['die', 'e en'], en: ['den', 'en'], em: ['dem', 'en'], er: ['der', 'en'] }[w.slice(st.length)] : null;
  };
  const NACKT = {};
  Object.keys(D.NACKT).forEach((a) => D.NACKT[a].split(' ').forEach((n) => { NACKT[n] = a; }));
  const ZAHLWORT = { 2: 'zwei', 3: 'drei', 4: 'vier', 5: 'fünf', 6: 'sechs', 7: 'sieben', 8: 'acht', 9: 'neun', 10: 'zehn', 11: 'elf', 12: 'zwölf' };
  /** eigen: besitzanzeigende Wörter, die als Begleiter gelten dürfen (bei den Fassungen selbst alle) */
  S.grob = function (n, eigen) {
    eigen = eigen || ALLEINER;
    let x = n.charAt(0).toLowerCase() + n.slice(1);
    x = x.replace(/([.!?] )([A-ZÄÖÜ])/g, (m, a, b) => a + b.toLowerCase());
    Object.keys(GLEICHZEIT).forEach((k) => { if (k.includes(' ')) x = x.replace(k, GLEICHZEIT[k]); });
    x = x.replace(/kennen (?=lern)/, 'kennen').replace(/weh tut/, 'schmerzt').replace(/zuhause/i, 'zu Hause').replace(/so dass/, 'sodass').replace(/(^| )(\d{1,2}) (?!Uhr)/g, (m, a, z) => a + (ZAHLWORT[z] || z) + ' ');
    x = x.replace(/(^| )(?:so|sehr|ganz|wirklich|besonders|ziemlich|schon|noch) (?:(?:so|sehr|ganz) )?([a-zäöüß]+)/g, (m, v, w) => (has(EIG, w) ? v + w : m));
    const w = [].concat(...x.split(' ').map((y) => (has(KURZFORM, y) ? KURZFORM[y].split(' ') : y)));
    for (let i = 0; i < w.length; i++) {
      const nackt = w[i].replace(/[.,!?“]+$/, '');
      if (has(D.GLEICH, nackt)) w[i] = D.GLEICH[nackt] + w[i].slice(nackt.length);
      const auf = w[i][0] === '„' ? '„' : '', b = begleiter(w[i].slice(auf.length), eigen);
      if (!b) continue;
      let j = i + 1;
      while (j < w.length && j - i < 4 && /^[a-zäöüß]+,?$/.test(w[j])) j++;
      if (j >= w.length || !/^[A-ZÄÖÜ]/.test(w[j])) continue;
      const end = b[1].split(' '), adj = w.slice(i + 1, j).map((a) => { const m = /^([a-zäöüß]{2,}?)(en|es|er|e)(,?)$/.exec(a); return m && end.includes(m[2]) ? [m[1] + (m[2] === 'en' && end.length > 1 ? '~' : '') + m[3], m[2]] : null; });
      if (adj.some((a) => !a)) continue;
      w[i] = auf + (b[0] === 'das' && adj.length && adj[0][1] === 'er' ? 'der' : b[0]);
      adj.forEach((a, k) => { w[i + 1 + k] = a[0] + '*'; });
      if (j === i + 1 && NACKT[w[j].replace(/[^A-ZÄÖÜa-zäöüß]+$/, '')] === w[i]) { w[i] = auf; if (!auf) { w.splice(i, 1); i--; } }
    }
    return w.join(' ');
  };
  /* Verglichen wird nur mit Fassungen, die gleich enden: „nachts“ wie „Nacht“, „wehtut“ wie „schmerzt“ */
  const endung = (n) => { const w = n.replace(/weh ?tut/g, 'schmerzt').replace(/[.!?“]+$/, '').split(' ').pop(); return (has(D.GLEICH, w) ? D.GLEICH[w] : w).replace(/s$/, '').slice(-3); };
  const grobSuche = (map, g, n) => {
    if (!map.enden) { map.enden = new Map(); map.forEach((v, k) => { const e = endung(k); if (map.enden.has(e)) map.enden.get(e).push(k); else map.enden.set(e, [k]); }); map.grob = new Map(); }
    const e = endung(n);
    if (!map.enden.has(e)) return undefined;
    if (!map.grob.has(e)) { const m = new Map(); map.enden.get(e).forEach((k) => { const w = S.grob(k); if (!m.has(w)) m.set(w, k); }); map.grob.set(e, m); }
    return map.grob.get(e).get(g);
  };
  const ohneKomma = (n) => S.weich(n).replace(/,/g, ' ').replace(/ +/g, ' ').trim();

  /** Urteil über einen einzelnen Satz (normalisiert). → { r, … } */
  function einSatz(teil, n, eigen) {
    const { A, F, U } = teil;
    if (eigen) { // grober Vergleich: nur „richtig“ oder „Auftrag“
      const g = S.grob(n, eigen), a = grobSuche(A, g, n), u = a ? null : grobSuche(U, g, n);
      if (a) return { r: 'ok', n: a, v: A.get(a) };
      if (u) return { r: 'auftrag', n: u, v: U.get(u) };
    }
    if (A.has(n)) return { r: 'ok', n, v: A.get(n) };
    if (F.has(n)) return { r: 'falsch', n, v: F.get(n) };
    if (U.has(n)) return { r: 'auftrag', n, v: U.get(n) };
    const w = S.weich(n);
    let m = weichMap(A, S.weich, 'weich').get(w);
    if (m) {
      const a = teileVon(n), b = teileVon(m);
      const i = a.findIndex((x, k) => x !== b[k] && istWort(x));
      if (i >= 0 && b[i]) return { r: 'versehen', art: klein(a[i]) === a[i].toLowerCase() && a[i].toLowerCase() === b[i].toLowerCase() ? 'gross' : 'wort', wort: a[i], i: a.slice(0, i).filter(istWort).length, n: m, v: A.get(m) };
      return { r: 'versehen', art: /[.]$/.test(m) && !/[.]$/.test(n) ? 'punkt' : 'abstand', n: m, v: A.get(m) };
    }
    m = weichMap(F, S.weich, 'weich').get(w);
    if (m) return { r: 'falsch', n: m, v: F.get(m) };
    m = weichMap(U, S.weich, 'weich').get(w);
    if (m) return { r: 'auftrag', n: m, v: U.get(m) };
    m = weichMap(A, eng, 'eng').get(eng(n));
    if (m) return { r: 'versehen', art: 'abstand', n: m, v: A.get(m) };
    // ein Komma zu viel: nur, wenn sonst alles stimmt und kein verlangtes fehlt
    if (n.includes(',')) {
      m = weichMap(A, ohneKomma, 'okomma').get(ohneKomma(n));
      if (m && !/[„“]/.test(n)) {
        const zuviel = (x) => { const h = S.weich(x).split(','); let i = 0; const r = []; h.forEach((q) => { i += q.replace(/ /g, '').length; r.push(i); }); return r.slice(0, -1); };
        const passt = Array.from(A.keys()).find((x) => ohneKomma(x) === ohneKomma(n) && zuviel(x).every((i) => zuviel(n).includes(i)));
        if (passt) return { r: 'versehen', art: 'komma', n: passt, v: A.get(passt) };
      }
    }
    m = vertippt(n, A);
    if (m) return { r: 'versehen', art: 'wort', wort: m.wort, i: m.i, n: m.n, v: A.get(m.n) };
    m = vertippt(n, F) || vertippt(n, U); // erst den Tippfehler, der Rest zeigt sich danach
    if (m) return { r: 'versehen', art: 'wort', wort: m.wort, i: m.i, n: null };
    return { r: 'unklar' };
  }

  /** true, wenn jeder Satz eine richtige Fassung des Sammlers an seiner Stelle ist */
  S.stimmt = (teile, stueck) => teile.length === stueck.length && teile.every((t, i) => ['ok', 'versehen'].includes(einSatz(t, stueck[i]).r));

  /** Sätze trennen: nach . ! ? und Leerzeichen; Anführungszeichen gehören zum Satz davor. „14.05 Uhr“ bleibt ganz. */
  S.saetze = function (n) {
    const out = [];
    let von = 0;
    for (let i = 0; i < n.length; i++) {
      if (!'.!?'.includes(n[i])) continue;
      let j = i + 1;
      while (n[j] === '“') j++;
      if (j < n.length && n[j] !== ' ') continue;
      if (n.includes('„') && /^ [a-zäöü]/.test(n.slice(j))) continue; // „Wer ruft?“ fragt Ben.
      out.push(n.slice(von, j).trim());
      von = j;
    }
    if (n.slice(von).trim()) out.push(n.slice(von).trim());
    return out;
  };

  const MELDUNG = {
    wort: (w) => `Fast. Schau dir das Wort „${w}“ noch einmal an.`,
    gross: (w) => `Fast. Groß oder klein? Schau dir „${w}“ noch einmal an.`,
    punkt: () => 'Fast. Am Ende fehlt noch ein Punkt.',
    abstand: () => 'Fast. Achte auf die Abstände zwischen den Wörtern und Zeichen.',
    komma: () => 'Fast. Ein Komma brauchst du hier nicht.',
    trennung: () => 'Fast. Zwischen zwei Sätzen fehlt ein Punkt.',
  };
  /**
   * Antwort beurteilen. spec: { teile: [Sammler.fertig()], ganz(liste der Treffer) → null | { r, regel, info, text }, ausruf: ! am Ende gilt wie Punkt }
   * → { r: 'leer' | 'ok' | 'versehen' | 'auftrag' | 'falsch' | 'unklar', text, regel, art, wort, i (Nummer des Worts), soll (richtige Fassung), note }
   */
  S.urteil = function (spec, eingabe, eigen) {
    let n = S.norm(eingabe);
    if ((n.match(/[a-zäöüß]/gi) || []).length < (spec.min || 3)) return { r: 'leer', text: 'Schreib erst eine Antwort.' };
    if (spec.ausruf !== false) n = n.replace(/!$/, '.').replace(/! (?=[A-ZÄÖÜ])/g, '. ');
    const T = spec.teile;
    const stueck = T.length === 1 && !spec.auch ? [n] : S.saetze(n);
    let liste = null;
    if (stueck.length !== T.length) {
      liste = ohnePunkt(T, n);
      if (liste) return { r: 'versehen', art: 'trennung', text: MELDUNG.trennung(), soll: liste.join(' ') };
      const zweite = (spec.auch || []).find((x) => x.teile.length === stueck.length); // dieselbe Lösung mit anderer Satzzahl
      const anders = (zweite && S.urteil(Object.assign({ ausruf: spec.ausruf }, zweite), n, eigen)) || (spec.anders && spec.anders(n, stueck));
      return anders || { r: 'unklar', text: S.UNKLAR };
    }
    let worte = 0;
    liste = stueck.map((s, i) => { const u = einSatz(T[i], s, eigen); u.vor = worte; worte += teileVon(s).filter(istWort).length; return u; });
    const erst = (r) => liste.find((u) => u.r === r);
    const f = erst('falsch');
    if (f) return { r: 'falsch', regel: f.v.regel, text: S.REGELN[f.v.regel](f.v.info), satz: liste.indexOf(f) };
    const u = erst('unklar');
    if (u) { const a = spec.anders && spec.anders(n, stueck); return a || { r: 'unklar', text: S.UNKLAR, satz: liste.indexOf(u) }; }
    const g = spec.ganz && spec.ganz(liste);
    if (g && g.r === 'falsch') return Object.assign({ text: S.REGELN[g.regel](g.info) }, g);
    const v = erst('versehen');
    if (v) return { r: 'versehen', art: v.art, text: MELDUNG[v.art](v.wort), wort: v.wort, i: v.i == null ? undefined : v.vor + v.i, soll: liste.every((x) => x.n) && !erst('auftrag') ? liste.map((x) => (x.v && x.v.t) || x.n).join(' ') : undefined, satz: liste.indexOf(v) };
    const a = erst('auftrag');
    if (a && a.v.meta && a.v.meta.versehen) return { r: 'versehen', art: 'zeichen', text: a.v.text, soll: liste.length === 1 ? a.v.meta.versehen : undefined, satz: liste.indexOf(a) };
    if (a) return { r: 'auftrag', text: a.v.text, satz: liste.indexOf(a) };
    if (g) return g;
    const note = liste.map((x) => x.v.note).find(Boolean);
    return { r: 'ok', text: 'Richtig.', note: note || '', soll: liste.map((x) => x.v.t).join(' ') };
  };
  S.UNKLAR = 'Diese Fassung kenne ich nicht. Sie kann trotzdem richtig sein.';
  /** Fehlt nur der Punkt zwischen zwei Sätzen? Vergleicht Wort für Wort von vorn. */
  function ohnePunkt(T, n) {
    const w = teileVon(S.weich(n)).filter((x) => x !== '.');
    const such = (i, von) => {
      if (i === T.length) return von === w.length ? [] : null;
      const m = weichMap(T[i].A, S.weich, 'weich');
      for (const [k, voll] of m) {
        const t = teileVon(k);
        if (t.length && t.every((x, j) => x === w[von + j])) { const r = such(i + 1, von + t.length); if (r) return [T[i].A.get(voll).t].concat(r); }
      }
      return null;
    };
    return such(0, 0);
  }
  /** Stelle des i-ten Wortes in der Eingabe: [von, bis] zum Markieren im Feld */
  S.wortStelle = function (eingabe, i) {
    const re = /[a-zäöüß0-9'-]+(?:[.:]\d+)?/gi;
    let m, k = 0;
    while ((m = re.exec(String(eingabe)))) { if (k++ === i) return [m.index, m.index + m[0].length]; }
    return null;
  };
})();
