/* ==========================================================================
   Station „Rechtschreib-Detektiv 5“ (D5.3, Klasse 5): Erzeuger, Prüfung, Diagnose und Erklärungen (ohne Oberfläche, läuft auch in Node).
   Daten: d5-recht-daten.js, d5-recht-texte.js und die Wörter der Klasse-4-Station (js/games/klasse4/fehler-daten.js, nur gelesen).
   Oberfläche der eigenen Typen: d5-recht.js. Prüfung: tests/lint-d5-recht.js, tests/lib/d5-recht-props.js.

   EIGENE TYPEN (given = Antwort im Format, das check und explain sehen)
     d5-recht-wahl     Felder und Verhalten wie der Rahmentyp choice (_typen.js)
     d5-recht-text     Satz oder Text überarbeiten. tokens: [{ v, w, n, r, c, b, s, si }]  v/n Zeichen davor/danach, w = steht da, r = richtig,
                       c = Fehlerart, b = Beweiswort, s = Satznummer, si = erlaubte Trennung. modus: schreiben | gross | marke.
                       given: { Index: Wort } nur für geänderte Wörter (modus marke: { Index: true })
     d5-recht-schreib  ein markiertes Wort: Strategie wählen, Beweiswort wählen (beides nur, wenn die Aufgabe es hat), dann schreiben
                       given: { strategie, beweis, w }
     d5-recht-trenn    Trennstriche in ein Wort setzen. fugen: erlaubte Stellen (Zahl der Buchstaben davor); modus alle | zeile. given: [Stelle …]
     d5-recht-diktat   Lückenwörter (luecken) oder ganze Sätze nach Gehör oder aus dem Gedächtnis. given: [Text je Feld]
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const G = LT.gym;
  const D = G.d5recht;
  const FD = LT.k4.fd;

  /* ======================= Texthilfen ======================= */
  const up = (w) => w.charAt(0).toUpperCase() + w.slice(1);
  const low = (w) => w.charAt(0).toLowerCase() + w.slice(1);
  const isUp = (w) => w.charAt(0) !== w.charAt(0).toLowerCase();
  const likeCase = (w, model) => (isUp(model) ? up(w) : low(w));
  const norm = (s) => String(s == null ? '' : s).normalize('NFC').replace(/[\u00ad\u200b]/g, '').replace(/[\u2010\u2011\u2013]/g, '-').trim();
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  const uniq = (list) => Array.from(new Set(list));
  const list = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' und ' + a[a.length - 1]);
  D.norm = norm;

  /* ======================= Daten lesen ======================= */
  const lines = (s) => s.split('\n').map((x) => x.trim()).filter(Boolean);
  const FAM = { dehnung: ['ie', 'h', 'aa', 'l'], schaerfung: ['dk', 'ck', 'tz', 'z', 'k'], slaute: ['ss', 'sz', 's'], gross: ['g', 'nv', 'na', 'kl'], strategie: ['ae', 'aeu', 'bdg'], klang: ['hom'] };
  // die Marke „k“ in den Sätzen (klein) heißt intern „kl“, damit sie nicht mit „k nach Konsonant“ der Schärfung zusammenfällt
  D.FAM = FAM;
  const FAMILIENWORT = ['Oma', 'Opa', 'Papa']; // Nomen, die im Text wie Namen ohne Artikel stehen
  const NAMEN = ['Norwegen', 'Oma', 'Opa', 'Papa', 'Nordsee'];

  /** Ausgezeichneten Text lesen → [{ v, r, n, s, marks: [{ c, f: [falsch …], b }] }] */
  D.lies = function (src) {
    let satz = 0, start = true;
    return src.split(' ').map((raw) => {
      const m = /^([„(]*)([A-Za-zÄÖÜäöüß-]+)(?:\{([^}]*)\})?([.,:;!?“)]*)$/.exec(raw);
      if (!m) throw new Error('Text nicht lesbar: ' + raw + ' in ' + src.slice(0, 60));
      const t = { v: m[1], r: m[2], n: m[4], s: satz, marks: [] };
      let name = NAMEN.includes(t.r);
      (m[3] || '').split('|').filter(Boolean).forEach((x) => {
        const q = /^([a-z]+)(?::([^~]+))?(?:~(.+))?$/.exec(x);
        if (!q) throw new Error('Marke nicht lesbar: ' + raw);
        if (q[1] === 'n') name = true;
        else if (q[1] === 'k' && !q[2]) t.marks.push({ c: 'kl', f: [up(t.r)], b: '' });
        else if (q[1] === 'nv' || q[1] === 'na') t.marks.push({ c: q[1], f: [low(t.r)], b: '' });
        else t.marks.push({ c: q[1], f: q[2].split(','), b: q[3] || '' });
      });
      if (!start && isUp(t.r) && !name && !t.marks.some((y) => y.c === 'nv' || y.c === 'na')) t.marks.push({ c: 'g', f: [low(t.r)], b: '' });
      if (start) t.marks = t.marks.filter((y) => FAM.gross.indexOf(y.c) < 0);
      if (name) t.name = true;
      start = /[.:!?]/.test(t.n);
      if (/[.!?]/.test(t.n)) satz++;
      return t;
    });
  };
  const klar = (toks) => toks.map((t) => t.v + t.r + t.n).join(' ');
  D.klar = klar;

  const BY = new Map(); // id → Eintrag (für die Wiederholung am Folgetag)
  const merke = (e) => { if (BY.has(e.id)) throw new Error('doppelt: ' + e.id); BY.set(e.id, e); return e; };
  D.saetze = {};
  Object.keys(D.SAETZE).forEach((f) => {
    D.saetze[f] = lines(D.SAETZE[f]).map((src) => { const toks = D.lies(src), text = klar(toks); return merke({ id: 's' + hash(text), f, toks, text, len: text.length }); });
  });
  D.texte = lines(D.TEXTE).map((l) => { const i = l.indexOf(' | '), toks = D.lies(l.slice(i + 3)); return merke({ id: 't' + hash(l.slice(0, i)), titel: l.slice(0, i), toks, text: klar(toks) }); });

  D.woerter = [];
  { let g = null;
    const own = new Set();
    lines(D.WOERTER).forEach((l) => { if (l[0] === '@') { g = l.slice(1); return; } const w = FD.parseLine(l, g); own.add(w.w); D.woerter.push(w); });
    const groups = [].concat(FAM.dehnung, FAM.schaerfung, FAM.slaute, FAM.strategie);
    // aus der Klasse-4-Liste nur Falschschreibungen, die zur Regel der Gruppe passen (nicht a statt ä, nicht ts statt z)
    const NUR = { ae: /^e/i, aeu: /^eu/i, z: /^tz$/ };
    const GILT = /^(Bahner|[A-ZÄÖÜ]{2}.*)$/; // „Bahner“ ist ein gültiges Wort, zwei Großbuchstaben am Anfang sehen nach einem Druckfehler aus
    const BELEG = { gratulieren: 'Gratulation', Hausaufgabe: 'Häuser', Dienstag: '' }; // Dienstag ist nicht mit „Dienst“ verwandt
    // nicht aus der Klasse-4-Liste: Verlängern beweist das b nicht (Krebse), „dt“ wäre die einzige, künstliche Alternative (Schild, Wert, Wort)
    const OHNE = ['Krebs', 'Schild', 'Wert', 'Wort'];
    FD.all.forEach((w) => {
      if (w.t < 3 || !groups.includes(w.g) || OHNE.includes(w.w) || own.has(w.w)) return;
      const alts = w.alts.filter((x) => (!NUR[w.g] || NUR[w.g].test(x)) && !GILT.test(w.pre + x + w.suf));
      if (!alts.length) return;
      own.add(w.w);
      D.woerter.push(Object.assign({}, w, { alts, beleg: w.w in BELEG ? BELEG[w.w] : w.beleg, wrongWords: alts.map((x) => w.pre + x + w.suf) }));
    }); }
  D.woerter.forEach((w) => merke({ id: 'w' + w.id, wort: w }));
  const wids = (cats) => D.woerter.filter((w) => cats.includes(w.g)).map((w) => BY.get('w' + w.id));

  D.paare = lines(D.PAARE).map((l) => {
    const seiten = l.split(' || ').map((h) => { const f = h.split(' | '); return { w: f[0], bed: f[1], saetze: f.slice(2) }; });
    return merke({ id: 'p' + seiten[0].w, seiten });
  });
  D.klangSaetze = [];
  D.paare.forEach((p) => p.seiten.forEach((x, i) => x.saetze.forEach((src) => {
    let at = -1;
    const roh = src.split(' ').map((y, j) => { const z = y.replace('*', ''); if (z !== y) at = j; return z; });
    const toks = D.lies(roh.join(' '));
    toks[at].marks = [{ c: 'hom', f: [likeCase(p.seiten[1 - i].w, toks[at].r)], b: x.bed }].concat(toks[at].marks.filter((m) => m.c === 'g'));
    D.klangSaetze.push(merke({ id: 'k' + hash(klar(toks)), f: 'klang', paar: p, seite: i, at, toks, text: klar(toks) }));
  })));

  D.silben = { a: [], b: [], c: [], d: [], e: [] };
  D.trennung = new Map(); // Wort klein → Stellen
  { let g = null;
    lines(D.SILBEN).forEach((l) => {
      if (l[0] === '@') { g = l.slice(1); return; }
      l.split(/\s+/).forEach((x) => {
        const teile = x.split('-'), w = teile.join('');
        let p = 0;
        const fugen = teile.slice(0, -1).map((y) => (p += y.length));
        const e = merke({ id: 'z' + w, w, fugen, teile });
        D.silben[g].push(e);
        D.trennung.set(w.toLowerCase(), fugen);
      });
    }); }
  const alleSilben = [].concat(...Object.values(D.silben));

  D.nomen = lines(D.GROSSKLEIN).map((l) => { const x = l.split(' | '); return merke({ id: 'n' + x[0], w: x[0], klein: x[1].split(', ') }); });

  /* ======================= Regeln und Erklärungen ======================= */
  /** Beleg in Klammern: Silbentrennung nur, wenn wirklich dieses Wort getrennt ist („Mannschaft“ ist mit „Männer“ verwandt, nicht so getrennt) */
  const ganz = (b) => b.replace(/-/g, '');
  const mit = (b, w) => (!b ? '' : b.includes('-') && ganz(b) === w ? ` (getrennt: ${b})` : ` (verwandt: ${ganz(b)})`);
  /** Verben auf -ieren und ihre Formen (telefonieren, sortiert), nicht frieren, verlieren, verzieren, schmieren */
  const IEREN = /ier(en|t|te|ten)$/, KEIN_IEREN = /(^|ge|ver|er|zu)(fr|l|z|schm|st)ier/i;
  /** Warum das richtige Wort so geschrieben wird. Erscheint erst mit der Lösung. */
  const REGEL = {
    ie: (w, b) => (IEREN.test(w) && !KEIN_IEREN.test(w) ? `${w}: Verben auf -ieren schreibt man mit ie.` : `${w}: Das lange i schreibt man hier ie${/ie/i.test(b) ? mit(b, w) : ''}.`),
    h: (w, b) => (/[aeiouäöü]h[aeiouäöü]/.test(w.toLowerCase()) ? `${w}: Das h beginnt eine neue Silbe, sprich langsam${mit(b, w)}.` : b ? `${w}: h wie im verwandten Wort (${b}).` : `${w}: Merkwort mit Dehnungs-h.`),
    aa: (w, b) => `${w}: Merkwort mit doppeltem Vokal${mit(b, w)}.`,
    l: (w) => `${w}: langer Vokal ohne Dehnungszeichen.`,
    dk: (w, b) => `${w}: kurzer Vokal, darum doppelter Konsonant${mit(b, w)}.`,
    ck: (w, b) => `${w}: nach kurzem Vokal ck${mit(b, w)}.`,
    tz: (w, b) => `${w}: nach kurzem Vokal tz${mit(b, w)}.`,
    z: (w) => `${w}: nach Konsonant oder Diphthong einfaches z.`,
    k: (w) => `${w}: nach Konsonant oder Diphthong einfaches k.`,
    ss: (w, b) => `${w}: nach kurzem Vokal ss${mit(b, w)}.`,
    sz: (w, b) => `${w}: scharfer s-Laut nach langem Vokal oder Diphthong, darum ß${mit(b, w)}.`,
    s: (w, b) => (b && ganz(b) !== w ? `${w}: einfaches s, im verwandten Wort hörst du es summen (${b}).` : `${w}: gesummter s-Laut, darum einfaches s.`),
    ae: (w, b) => `${w}: ä, denn es ist mit „${b}“ verwandt.`,
    aeu: (w, b) => `${w}: äu, denn es ist mit „${b}“ verwandt.`,
    bdg: (w, b) => `${w}: verlängert „${b}“, dann hörst du den Laut.`,
    g: (w) => `${w}: Nomen, darum groß.`,
    nv: (w) => `${w}: Verb als Nomen gebraucht, darum groß.`,
    na: (w) => `${w}: Adjektiv als Nomen gebraucht, darum groß.`,
    kl: (w) => `${w}: kein Nomen, darum klein.`,
    hom: (w, b) => `${w}: ${b}.`,
  };
  const regel = (c, w, b) => REGEL[c](w, b || '');
  const kurz = (saetze, max) => { let s = ''; for (const x of saetze) { if ((s + ' ' + x).length > max) break; s = s ? s + ' ' + x : x; } return s; };
  D.regel = regel;

  /** Worauf man bei einer Fehlerart achten muss (Hinweis ohne Lösung) */
  const BLICK = {
    ie: 'Prüfe die langen Vokale: Fehlt irgendwo ein Dehnungszeichen?', h: 'Prüfe die langen Vokale: Steht ein Dehnungs-h, wo es hingehört?',
    aa: 'Prüfe die Merkwörter mit doppeltem Vokal.', l: 'Prüfe die langen Vokale: Manche brauchen gar kein Dehnungszeichen.',
    dk: 'Sprich die Wörter deutlich: Folgt auf einen kurzen betonten Vokal nur ein Konsonant?', ck: 'Achte auf den k-Laut nach kurzem Vokal.', tz: 'Achte auf den z-Laut nach kurzem Vokal.',
    z: 'Achte auf den z-Laut nach einem Konsonanten oder Diphthong.', k: 'Achte auf den k-Laut nach einem Konsonanten oder Diphthong.',
    ss: 'Achte auf die s-Laute: kurzer oder langer Vokal davor?', sz: 'Achte auf die s-Laute: kurzer oder langer Vokal davor?', s: 'Achte auf die s-Laute: Summt das s im verlängerten Wort?',
    ae: 'Achte auf e und ä: Gibt es ein verwandtes Wort mit a?', aeu: 'Achte auf eu und äu: Gibt es ein verwandtes Wort mit au?', bdg: 'Achte auf b oder p, d oder t, g oder k am Ende eines Wortes oder Wortstamms: Verlängere!',
    g: 'Achte auf die Nomen: Mache die Artikelprobe.', nv: 'Auch Verben können zu Nomen werden, zum Beispiel nach „beim“ oder „das“.', na: 'Auch Adjektive können zu Nomen werden, zum Beispiel nach „etwas“ oder „nichts“.',
    kl: 'Nicht jedes großgeschriebene Wort ist ein Nomen.', hom: 'Ein Wort klingt richtig, bedeutet aber etwas anderes. Lies jeden Satz für sich.', trenn: 'Sprich die Wörter langsam in Silben.',
  };
  D.BLICK = BLICK;

  /* ---------------- Diagnose: Worin unterscheidet sich die eigene Schreibung? (verrät die Lösung nicht) ---------------- */
  const S1 = (w) => w.replace(/[ßs]+/g, 's');
  const K1 = (w) => w.replace(/ck/g, 'k').replace(/tz/g, 'z').replace(/([b-df-hj-np-tv-z])\1/g, '$1');
  const V1 = (w) => w.replace(/ie[h]?/g, 'i').replace(/([aeiouäöü])\1/g, '$1').replace(/([aeiouäöü])h(?![aeiouäöü])/g, '$1');
  const H1 = (w) => w.replace(/([aeiouäöü])h/g, '$1');
  const A1 = (w) => w.replace(/äu/g, 'eu').replace(/ä/g, 'e');
  const B1 = (w) => w.replace(/(dt|d)(?=$|[^aeiouäöü])/g, 't').replace(/b(?=$|[^aeiouäöülr])/g, 'p').replace(/(g|ch)(?=$|[^aeiouäöülr])/g, 'k');
  function dist(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  const DIAG = {
    gross: 'Achte auf den Anfangsbuchstaben: groß oder klein? Mache die Artikelprobe.',
    klang: 'Dieses Wort gibt es, aber es bedeutet etwas anderes. Welche Bedeutung passt in den Satz?',
    s: 'Der s-Laut stimmt noch nicht. Ist der Vokal davor kurz oder lang? Wird das s gesummt oder scharf gesprochen?',
    schaerfung: 'Prüfe die Stelle nach dem Vokal: Ist er kurz? Und folgt nur ein Konsonant oder folgen mehrere?',
    dehnung: 'Prüfe den langen Vokal: Braucht er ein Dehnungszeichen (ie, Dehnungs-h oder doppelten Vokal) oder keines?',
    ae: 'Prüfe ä oder e, äu oder eu: Gibt es ein verwandtes Wort mit a oder au?',
    bdg: 'Prüfe den Laut am Wort- oder Silbenende: Verlängere das Wort.',
    dreher: 'Zwei Buchstaben sind vertauscht.',
    kurz: 'Da fehlt noch mindestens ein Buchstabe.',
    lang: 'Da ist mindestens ein Buchstabe zu viel.',
    buchstabe: 'Ein Buchstabe stimmt noch nicht.',
    anders: 'Das ist noch nicht das gesuchte Wort. Vergleiche Buchstabe für Buchstabe.',
  };
  D.DIAG = DIAG;
  const PARTNER = new Map();
  D.paare.forEach((p) => p.seiten.forEach((x, i) => PARTNER.set(x.w.toLowerCase(), p.seiten[1 - i].w.toLowerCase())));
  D.diagnose = function (r, g) {
    const a = norm(r), b = norm(g);
    const code = (c) => ({ code: c, text: DIAG[c] });
    if (a === b) return { code: 'ok', text: '' };
    const x = a.toLowerCase(), y = b.toLowerCase();
    if (x === y) return code('gross');
    if (PARTNER.get(x) === y) return code('klang');
    if (S1(x) === S1(y)) return code('s');
    if (V1(x) === V1(y) || H1(x) === H1(y)) return code('dehnung');
    if (K1(x) === K1(y)) return code('schaerfung');
    if (K1(V1(x)) === K1(V1(y))) return code(K1(x) === x ? 'dehnung' : 'schaerfung');
    if (A1(x) === A1(y)) return code('ae');
    if (B1(x) === B1(y)) return code('bdg');
    const srt = (w) => w.split('').sort().join('');
    if (srt(x) === srt(y)) return code('dreher');
    if (dist(x, y) <= 2) return code(y.length < x.length ? 'kurz' : y.length > x.length ? 'lang' : 'buchstabe');
    return code('anders');
  };

  /* ======================= Typ: Auswahl wie „choice“, nur mit breiteren Knöpfen für lange Wörter ======================= */
  const T = {};
  D.types = T;
  T['d5-recht-wahl'] = Object.assign({}, G.types.choice);
  delete T['d5-recht-wahl'].widget;

  /* ======================= Typ: Text überarbeiten ======================= */
  /** Ist die Trennung g von Wort r (mit erlaubten Stellen) richtig? Mindestens ein Trennstrich, jeder an erlaubter Stelle. */
  D.trennOk = function (r, fugen, g) {
    const teile = norm(g).split('-');
    if (teile.length < 2 || teile.join('') !== r) return false;
    let p = 0;
    return teile.slice(0, -1).every((x) => fugen.includes(p += x.length));
  };
  const passt = (tok, g) => (tok.si ? D.trennOk(tok.r, tok.si, g) : norm(g) === tok.r);
  const fehler = (t) => t.tokens.map((x, i) => (x.c ? i : -1)).filter((i) => i >= 0);
  const zeig = (x) => (x.si ? strich(x.r, x.si) : x.r);
  function strich(w, fugen) { let s = '', p = 0; fugen.forEach((f) => { s += w.slice(p, f) + '-'; p = f; }); return s + w.slice(p); }
  D.strich = strich;
  const wortOk = (s) => /^[A-Za-zÄÖÜäöüß-]+$/.test(s);
  T['d5-recht-text'] = {
    lint(t) {
      const bad = [];
      if (!Array.isArray(t.tokens) || t.tokens.length < 3) return ['tokens fehlen'];
      if (!['schreiben', 'gross', 'marke'].includes(t.modus)) bad.push('modus');
      t.tokens.forEach((x) => {
        if (!wortOk(x.w) || !wortOk(x.r)) bad.push('Wort: ' + x.w + '/' + x.r);
        const falsch = !(x.si ? !x.w.includes('-') || D.trennOk(x.r, x.si, x.w) : x.w === x.r);
        if (falsch !== !!x.c) bad.push('Fehlermarke passt nicht: ' + x.w);
        if (x.c && t.modus === 'gross' && x.w.toLowerCase() !== x.r.toLowerCase()) bad.push('nicht umschaltbar: ' + x.w);
      });
      if (!fehler(t).length) bad.push('kein Fehler im Text');
      return bad;
    },
    check(t, given) {
      const g = given || {}, heil = [], daneben = [], fehlt = [];
      t.tokens.forEach((x, i) => {
        const v = g[i];
        if (t.modus === 'marke') { if (v && !x.c) heil.push(i); else if (!v && x.c) fehlt.push(i); return; }
        const neu = v == null ? x.w : norm(v);
        if (!x.c) { if (neu !== x.w && !(x.si && passt(x, neu))) heil.push(i); return; }
        if (passt(x, neu)) return;
        (neu === x.w ? fehlt : daneben).push(i);
      });
      const code = heil.length ? 'heil' : daneben.length ? 'daneben' : fehlt.length ? 'fehlt' : 'ok';
      return { ok: code === 'ok', code, wrong: heil.concat(daneben), heil, daneben, fehlt, why: null };
    },
    solution(t) { const g = {}; fehler(t).forEach((i) => { const x = t.tokens[i]; g[i] = t.modus === 'marke' ? true : zeig(x); }); return g; },
    wrong(t) { const g = this.solution(t); delete g[Object.keys(g)[0]]; if (!Object.keys(g).length) { const i = t.tokens.findIndex((x) => !x.c); g[i] = t.modus === 'marke' ? true : isUp(t.tokens[i].w) ? low(t.tokens[i].w) : up(t.tokens[i].w); } return g; },
    solutionText: (t) => (t.ganz ? t.tokens.map((x) => x.v + x.r + x.n).join(' ') : fehler(t).map((i) => `${t.tokens[i].w} → ${zeig(t.tokens[i])}`).join(', ')),
    say(t, res) {
      if (res.code === 'heil') {
        const x = t.tokens[res.heil[0]];
        if (t.modus === 'marke') return x.w.includes('-') ? `„${x.w}“ ist richtig getrennt.` : `„${x.w}“ enthält gar keinen Trennstrich.`;
        return `„${x.w}“ war schon richtig.` + (!res.fehlt.length ? '' : t.einer ? ' Das falsche Wort steht woanders.' : ' Und es fehlt noch mindestens eine Stelle.');
      }
      if (res.code === 'daneben') {
        const i = res.daneben[0], x = t.tokens[i], own = norm(res.given && res.given[i]);
        if (x.si) return own.replace(/-/g, '') === x.r ? `„${own}“ ist noch nicht richtig getrennt.` : `Schreibe „${x.r}“ mit Trennstrich, ohne die Buchstaben zu ändern.`;
        return `Das falsche Wort hast du gefunden. Aber: ${D.diagnose(x.r, own).text}`;
      }
      return (t.modus === 'marke' ? 'Was du angetippt hast, stimmt.' : 'Was du geändert hast, stimmt.') + ' Es fehlt aber noch mindestens eine Stelle. ' + BLICK[t.tokens[res.fehlt[0]].c];
    },
  };

  /* ======================= Typ: ein Wort ======================= */
  const STRATEGIEN = [
    { v: 'ableiten', text: 'Ableiten', hilft: 'Ableiten hilft bei ä oder e und bei äu oder eu: Du suchst ein verwandtes Wort mit a oder au.' },
    { v: 'verlaengern', text: 'Verlängern', hilft: 'Verlängern hilft beim letzten Laut eines Wortes oder Wortstamms: Du bildest eine längere Form und hörst genau hin.' },
    { v: 'artikel', text: 'Artikelprobe', hilft: 'Die Artikelprobe hilft bei groß oder klein: Du prüfst, ob ein Artikel davor passt.' },
  ];
  D.STRATEGIEN = STRATEGIEN;
  const stratOf = (c) => (c === 'ae' || c === 'aeu' ? 'ableiten' : c === 'bdg' ? 'verlaengern' : 'artikel');
  const stratName = (v) => STRATEGIEN.find((s) => s.v === v).text;
  const UNKLAR = { ae: 'Unklar ist: ä oder e?', aeu: 'Unklar ist: äu oder eu?', bdg: 'Unklar ist der letzte Laut des Wortes oder Wortstamms.', g: 'Unklar ist: groß oder klein?', nv: 'Unklar ist: groß oder klein?' };
  T['d5-recht-schreib'] = {
    lint(t) {
      const bad = [];
      if (!Array.isArray(t.tokens) || !t.tokens[t.at]) return ['tokens/at'];
      if (t.tokens[t.at].r !== t.a) bad.push('a passt nicht zum Satz');
      if (t.zeigt === t.a) bad.push('Lösung steht schon da');
      if (t.wahl && (t.wahl.length < 2 || !t.wahl.includes(t.a) || uniq(t.wahl).length !== t.wahl.length)) bad.push('wahl');
      if (t.strategie && !STRATEGIEN.some((s) => s.v === t.strategie)) bad.push('strategie');
      if (t.beweis && (!t.strategie || !t.beweise.includes(t.beweis) || uniq(t.beweise).length !== t.beweise.length)) bad.push('beweis');
      return bad;
    },
    check(t, given) {
      const g = given || {};
      if (!norm(g.w) || (t.strategie && !g.strategie) || (t.beweis && !g.beweis)) return { ok: false, code: 'unvollstaendig', wrong: [], why: null };
      const wrong = [];
      if (t.strategie && g.strategie !== t.strategie) wrong.push('strategie');
      if (t.beweis && g.beweis !== t.beweis) wrong.push('beweis');
      if (norm(g.w) !== t.a) wrong.push('w');
      return { ok: !wrong.length, code: wrong[0] || 'ok', wrong, why: null };
    },
    solution(t) { const g = { w: t.a }; if (t.strategie) g.strategie = t.strategie; if (t.beweis) g.beweis = t.beweis; return g; },
    wrong(t) { const g = this.solution(t); g.w = t.wahl ? t.wahl.find((x) => x !== t.a) : t.falsch; return g; },
    solutionText: (t) => (t.strategie ? stratName(t.strategie) + ', ' : '') + (t.beweis ? 'Beweiswort „' + t.beweis + '“, ' : '') + '„' + t.a + '“',
    say(t, res) {
      const g = res.given || {}, c = t.c;
      if (res.code === 'strategie') return STRATEGIEN.find((s) => s.v === g.strategie).hilft + ' ' + UNKLAR[c] + (res.wrong.includes('w') ? ' Auch die Schreibung stimmt noch nicht.' : '');
      if (res.code === 'beweis') return `Die Strategie passt. Aber „${g.beweis}“ ist ${c === 'bdg' ? 'keine längere Form dieses Wortes' : 'mit diesem Wort nicht verwandt'}.` + (res.wrong.includes('w') ? ' Auch die Schreibung stimmt noch nicht.' : '');
      const own = norm(g.w);
      if (own === t.falsch && !t.wahl) return 'So steht das Wort schon da. ' + BLICK[c];
      return (t.strategie ? 'Die Strategie passt. Wende sie jetzt an: ' : '') + D.diagnose(t.a, own).text;
    },
    tries: () => 2,
  };

  /* ======================= Typ: Silbentrennung ======================= */
  const zeileBest = (t) => t.fugen.filter((f) => f + 1 <= t.platz).pop();
  T['d5-recht-trenn'] = {
    lint(t) {
      const bad = [];
      if (!wortOk(t.w || '') || !Array.isArray(t.fugen) || !t.fugen.length || t.fugen.some((f, i) => f < 1 || f >= t.w.length || (i && f <= t.fugen[i - 1]))) bad.push('w/fugen');
      else if (t.modus === 'zeile' && (!zeileBest(t) || t.w.length <= t.platz)) bad.push('platz');
      if (!['alle', 'zeile'].includes(t.modus)) bad.push('modus');
      return bad;
    },
    check(t, given) {
      const g = uniq((given || []).map(Number)).sort((a, b) => a - b);
      const no = (code, wrong) => ({ ok: false, code, wrong: wrong || [], why: null });
      if (!g.length) return no('unvollstaendig');
      const falsch = g.filter((f) => !t.fugen.includes(f));
      if (t.modus === 'zeile') {
        if (g.length > 1) return no('viele', g);
        if (falsch.length) return no('fuge', falsch);
        if (g[0] + 1 > t.platz) return no('breit', g);
        return g[0] === zeileBest(t) ? { ok: true, code: 'ok', wrong: [], why: null } : no('kurz', g);
      }
      if (falsch.length) return no('fuge', falsch);
      return g.length < t.fugen.length ? no('fehlt') : { ok: true, code: 'ok', wrong: [], why: null };
    },
    solution: (t) => (t.modus === 'zeile' ? [zeileBest(t)] : t.fugen.slice()),
    wrong: (t) => { for (let p = 1; p < t.w.length; p++) if (!t.fugen.includes(p)) return [p]; return [t.fugen[0]]; },
    solutionText: (t) => strich(t.w, t.modus === 'zeile' ? [zeileBest(t)] : t.fugen),
    say(t, res) {
      if (res.code === 'viele') return 'Am Zeilenende trennst du ein Wort nur an einer Stelle.';
      if (res.code === 'breit') return `Dieser Teil passt nicht mehr in die Zeile: Mit dem Trennstrich braucht er ${res.wrong[0] + 1} Plätze, frei sind ${t.platz}.`;
      if (res.code === 'kurz') return 'Hier darfst du trennen, aber es passt noch mehr in die Zeile.';
      if (res.code === 'fehlt') return 'Die gesetzten Striche stimmen. Es gibt aber noch mindestens eine weitere Trennstelle.';
      return D.trennGrund(t.w, t.fugen, res.wrong[0]);
    },
  };
  /** Warum an Stelle p nicht getrennt wird */
  D.trennGrund = function (w, fugen, p) {
    const x = w.toLowerCase(), paar = x.slice(p - 1, p + 1), v = (c) => /[aeiouäöüy]/.test(c || '');
    if (!v(x.slice(0, p))) return 'Vor dem Strich steht kein Vokal. Jede Silbe braucht einen Vokal oder Diphthong.';
    if (!v(x.slice(p))) return 'Hinter dem Strich steht kein Vokal. Jede Silbe braucht einen Vokal oder Diphthong.';
    if (x.slice(p - 1, p + 2) === 'sch' || x.slice(p - 2, p + 1) === 'sch') return 'Die Buchstaben s, c und h bilden hier einen Laut und bleiben zusammen.';
    if (paar === 'ck' || paar === 'ch') return `Die Verbindung ${paar} bleibt beim Trennen zusammen.`;
    if (['ei', 'ai', 'au', 'eu', 'äu', 'ie'].includes(paar)) return `Die Verbindung ${paar} bildet einen Laut und bleibt zusammen.`;
    if (p === 1 && v(x[0])) return 'Ein einzelner Vokal am Wortanfang wird nicht abgetrennt.';
    if (v(x[p - 1]) && !v(x[p]) && !v(x[p + 1])) return 'Hier stehen mehrere Konsonanten zwischen den Vokalen. Prüfe, wie viele davon zur nächsten Silbe gehören. In zusammengesetzten Wörtern trennst du zwischen den Bausteinen.';
    if (!v(x[p - 1]) && v(x[p])) return 'Zwischen zwei Vokalen beginnt die nächste Silbe mit einem Konsonanten. In zusammengesetzten Wörtern trennst du zwischen den Bausteinen.';
    return 'An dieser Stelle endet keine Sprechsilbe. Sprich das Wort langsam und klatsche mit.';
  };

  /* ======================= Typ: Diktat ======================= */
  const worte = (s) => norm(s).replace(/[.,:;!?„“”"‚‘'»«()…]/g, ' ').split(/\s+/).filter((x) => x && x !== '-');
  D.worte = worte;
  /** Eigene Wörter den richtigen zuordnen → [{ r, g, i }] (r oder g fehlt bei „fehlt“ bzw. „zu viel“; i = Stelle des eigenen Worts) */
  D.reihe = function (soll, ist) {
    const cost = (a, b) => (a === b ? 0 : dist(a.toLowerCase(), b.toLowerCase()) <= Math.max(2, a.length / 3) ? 0.6 : 1.4);
    const n = soll.length, m = ist.length, d = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = 1; i <= n; i++) d[i][0] = i;
    for (let j = 1; j <= m; j++) d[0][j] = j;
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) d[i][j] = Math.min(d[i - 1][j - 1] + cost(soll[i - 1], ist[j - 1]), d[i - 1][j] + 1, d[i][j - 1] + 1);
    const out = [];
    let i = n, j = m;
    while (i || j) {
      if (i && j && Math.abs(d[i][j] - d[i - 1][j - 1] - cost(soll[i - 1], ist[j - 1])) < 1e-9) { out.push({ r: soll[--i], g: ist[--j], i: j }); }
      else if (i && Math.abs(d[i][j] - d[i - 1][j] - 1) < 1e-9) out.push({ r: soll[--i], g: null, i: -1 });
      else out.push({ r: null, g: ist[--j], i: j });
    }
    return out.reverse();
  };
  const sollWorte = (t) => t.tokens.map((x) => x.r);
  T['d5-recht-diktat'] = {
    lint(t) {
      const bad = [];
      if (!Array.isArray(t.tokens) || t.tokens.length < 3) return ['tokens'];
      if (t.luecken && (!t.luecken.length || t.luecken.some((i) => !t.tokens[i]))) bad.push('luecken');
      if (!Array.isArray(t.saetze) || !t.saetze.length || t.saetze.join(' ') !== t.tokens.map((x) => x.v + x.r + x.n).join(' ')) bad.push('saetze passen nicht zu tokens');
      return bad;
    },
    check(t, given) {
      const g = [].concat(given == null ? [] : given);
      if (t.luecken) {
        if (t.luecken.some((_, i) => !norm(g[i]))) return { ok: false, code: 'unvollstaendig', wrong: [], why: null };
        const wrong = t.luecken.map((_, i) => i).filter((i) => worte(g[i]).join(' ') !== t.tokens[t.luecken[i]].r);
        return { ok: !wrong.length, code: wrong.length ? 'wort' : 'ok', wrong, why: null };
      }
      const ist = worte(g[0]);
      if (!ist.length) return { ok: false, code: 'leer', wrong: [], why: null };
      const reihe = D.reihe(sollWorte(t), ist), schlecht = reihe.filter((x) => x.r !== x.g);
      const ersetzt = schlecht.find((x) => x.r && x.g);
      return { ok: !schlecht.length, code: !schlecht.length ? 'ok' : ersetzt ? 'wort' : schlecht[0].r ? 'fehlt' : 'zuviel', wrong: schlecht.filter((x) => x.g).map((x) => x.i), paar: ersetzt || schlecht[0], why: null };
    },
    solution: (t) => (t.luecken ? t.luecken.map((i) => t.tokens[i].r) : [t.saetze.join(' ')]),
    wrong(t) { const g = this.solution(t); g[0] = t.luecken ? (isUp(g[0]) ? low(g[0]) : up(g[0])) : g[0].split(' ').slice(1).join(' '); return g; },
    solutionText: (t) => (t.luecken ? t.luecken.map((i) => t.tokens[i].r).join(', ') : t.saetze.join(' ')),
    say(t, res) {
      if (t.luecken) { const i = res.wrong[0], own = norm(res.given[i]); return `„${own}“: ${D.diagnose(t.tokens[t.luecken[i]].r, own).text}`; }
      const p = res.paar || {};
      if (res.code === 'fehlt') return 'Es fehlt mindestens ein Wort. Vergleiche deinen Satz noch einmal Wort für Wort.';
      if (res.code === 'zuviel') return `„${p.g}“ ist zu viel oder steht getrennt, obwohl es zusammengehört.`;
      return `„${p.g}“: ${D.diagnose(p.r, p.g).text}` + (res.wrong.length > 1 ? ' Schau dir auch die anderen markierten Wörter an.' : '');
    },
  };
  /* say braucht die eigene Antwort: check legt sie dem Ergebnis bei */
  Object.keys(T).forEach((k) => { const check = T[k].check; T[k].check = function (t, given) { const res = check.call(T[k], t, given); res.given = given; return res; }; });

  /* ======================= Erzeuger: Bausteine ======================= */
  /** n verschiedene Einträge; bei der Wiederholung dieselben wie damals (fix.id = Kennungen mit +). R2 = eigener Zufall für alles Weitere. */
  function ziehe(R, pool, n, fix) {
    const R2 = G.rng(R.int(1, 2000000000));
    let got;
    if (n === 1) got = [R.pick(pool)]; else { const p = pool.slice(); got = []; while (got.length < n && p.length) got.push(p.splice(R.int(0, p.length - 1), 1)[0]); }
    if (fix && fix.id) { const f = String(fix.id).split('+').map((id) => BY.get(id)); if (f.length === n && f.every(Boolean)) got = f; }
    return { got, R: R2, id: got.map((e) => e.id).join('+') };
  }
  const kuerzere = (pool, anteil) => pool.slice().sort((a, b) => a.len - b.len || (a.id < b.id ? -1 : 1)).slice(0, Math.ceil(pool.length * anteil));
  const laengere = (pool, anteil) => pool.slice().sort((a, b) => b.len - a.len || (a.id < b.id ? -1 : 1)).slice(0, Math.ceil(pool.length * anteil));
  const marke = (tok, cats) => tok.marks.find((m) => cats.includes(m.c));
  const stellen = (toks, cats) => toks.map((x, i) => (marke(x, cats) ? i : -1)).filter((i) => i >= 0);
  /** Sätze zu einer Wortliste zusammensetzen (Satznummern laufen weiter) */
  const verbinde = (teile) => { let s = 0; return [].concat(...teile.map((toks) => { const o = toks.map((x) => Object.assign({}, x, { s: x.s + s })); s = o[o.length - 1].s + 1; return o; })); };
  const rein = (x) => ({ v: x.v, w: x.r, n: x.n, r: x.r, s: x.s });
  /** Fehler einbauen: fehlerStellen = [[Index, Marke] …] */
  function baue(toks, setz, R) {
    const out = toks.map(rein);
    setz.forEach(([i, m]) => { const x = out[i]; x.w = R.pick(m.f); x.c = m.c; x.b = m.b; });
    return out;
  }
  const regeln = (tokens) => kurz(tokens.filter((x) => x.c).map((x) => regel(x.c, x.r, x.b)), 390);
  const WIEVIELE = ' Wie viele Fehler es sind, verrate ich nicht.';

  /** Text-Aufgabe aus Wortliste und Fehlern */
  function textAufgabe(o) {
    return { type: 'd5-recht-text', k: o.k, id: o.id, modus: o.modus || 'schreiben', titel: o.titel, tokens: o.tokens, ganz: o.ganz, einer: o.einer, q: o.q, say: o.say || o.q, tip: o.tip, sol: o.sol || regeln(o.tokens) };
  }

  /* ======================= Fertigkeiten Dehnung, Schärfung, s-Laute ======================= */
  const THEMA = {
    dehnung: {
      name: 'lange Vokale', tip: 'Sprich das Wort langsam: Ist der Vokal lang? Dann überlege: ie, Dehnungs-h, doppelter Vokal oder gar kein Zeichen? Ein verwandtes Wort hilft oft.',
      koerbe: [['i', 'ie', 'ih'], ['e', 'eh', 'ee'], ['a', 'ah', 'aa'], ['ä', 'äh'], ['ö', 'öh'], ['ü', 'üh'], ['u', 'uh', 'uu']],
    },
    schaerfung: {
      name: 'kurze Vokale', tip: 'Ist der betonte Vokal kurz, folgen mindestens zwei Konsonanten. Hörst du nur einen, wird er verdoppelt; statt kk und zz schreibst du ck und tz.',
      koerbe: [['k', 'ck'], ['z', 'tz']],
    },
    slaute: {
      name: 's-Laute', tip: 'Nach kurzem Vokal steht ss. Nach langem Vokal oder Diphthong steht ß, wenn das s scharf klingt, und s, wenn es im verlängerten Wort summt.',
      koerbe: [['s', 'ss', 'ß']],
    },
  };
  Object.keys(THEMA).forEach((f) => {
    const th = THEMA[f];
    th.woerter = wids(FAM[f]);
    th.koerbe = th.koerbe.map((k) => ({ k, items: th.woerter.filter((e) => k.includes(e.wort.frag) && k.every((x) => x === e.wort.frag || e.wort.alts.includes(x))) }))
      .filter((x) => x.items.length >= 6 && uniq(x.items.map((e) => e.wort.frag)).length >= 2);
    th.saetze = D.saetze[f];
    th.texte = D.texte.filter((t) => stellen(t.toks, FAM[f]).length >= 2);
  });
  D.THEMA = THEMA;

  function rechtLevel(f) {
    const th = THEMA[f], cats = FAM[f];
    return function (lv, R, fix) {
      if (lv === 1) {
        const { got: [e], R: Q, id } = ziehe(R, th.woerter, 1, fix), w = e.wort;
        const falsch = Q.sample(w.wrongWords, 2);
        return { type: 'd5-recht-wahl', k: f + '-wort', id, q: 'Welche Schreibung ist richtig?', options: Q.shuffle([w.w].concat(falsch)), a: w.w, tip: th.tip, sol: regel(w.g, w.w, w.beleg), explain: (g) => D.diagnose(w.w, g).text };
      }
      if (lv === 2) {
        const S = G.rng(R.int(1, 2000000000));
        const korb = th.koerbe.length > 1 ? R.pick(th.koerbe) : (R.next(), th.koerbe[0]);
        const n = 5;
        let got = [];
        const p = korb.items.slice();
        while (got.length < n && p.length) got.push(p.splice(R.int(0, p.length - 1), 1)[0]);
        let k = korb.k;
        if (fix.id) { const l = String(fix.id).split('+').map((x) => BY.get(x)); if (l.length === n && l.every(Boolean)) { const kk = th.koerbe.find((x) => l.every((e) => x.items.includes(e))); if (kk) { got = l; k = kk.k; } } }
        if (uniq(got.map((e) => e.wort.frag)).length < 2) return null;
        const a = {}, why = {};
        got.forEach((e) => { const w = e.wort, l = w.pre + '__' + w.suf; a[l] = w.frag; why[l] = `Schau dir „${l}“ noch einmal an. ` + BLICK[w.g]; });
        if (Object.keys(a).length < n) return null;
        S.next();
        return { type: 'match', k: f + '-korb', id: got.map((e) => e.id).join('+'), q: 'Welche Buchstaben fehlen? Ordne sie jedem Wort zu.', left: Object.keys(a), right: k.slice(), reuse: true, a, why, tip: th.tip, sol: kurz(got.map((e) => regel(e.wort.g, e.wort.w, e.wort.beleg)), 390) };
      }
      if (lv === 3) {
        const { got: [e], R: Q, id } = ziehe(R, kuerzere(th.saetze, 0.75), 1, fix);
        const at = stellen(e.toks, cats);
        let n = 0;
        const gaps = [], sol = [];
        const text = e.toks.map((x, i) => {
          if (!at.includes(i)) return x.v + x.r + x.n;
          const m = marke(x, cats), why = {};
          m.f.forEach((y) => { why[y] = D.diagnose(x.r, y).text; });
          gaps.push({ a: x.r, options: Q.shuffle([x.r].concat(m.f)), why, caseSensitive: true });
          sol.push(regel(m.c, x.r, m.b));
          return x.v + `[[${n++}]]` + x.n;
        }).join(' ');
        return { type: 'cloze', k: f + '-luecke', id, q: 'Welche Schreibung passt in den Satz?', text, gaps, tip: th.tip, sol: kurz(sol, 390) };
      }
      if (lv === 4) {
        const { got: [e], R: Q, id } = ziehe(R, th.saetze, 1, fix);
        const i = Q.pick(stellen(e.toks, cats)), m = marke(e.toks[i], cats), falsch = Q.pick(m.f);
        return { type: 'd5-recht-schreib', k: f + '-schreiben', id, q: 'Das markierte Wort ist falsch geschrieben. Schreibe es richtig.', tokens: e.toks.map(rein), at: i, a: e.toks[i].r, falsch, zeigt: falsch, c: m.c, tip: th.tip, sol: regel(m.c, e.toks[i].r, m.b) };
      }
      if (lv === 5) {
        const { got: [e], R: Q, id } = ziehe(R, laengere(th.saetze, 0.75), 1, fix);
        const i = Q.pick(stellen(e.toks, cats));
        return textAufgabe({ k: f + '-finden', id, einer: true, tokens: baue(e.toks, [[i, marke(e.toks[i], cats)]], Q), q: 'In diesem Satz ist genau ein Wort falsch geschrieben. Tippe es an und schreibe es richtig.', tip: th.tip });
      }
      if (lv === 6) {
        const { got, R: Q, id } = ziehe(R, th.saetze, 3, fix);
        const toks = verbinde(got.map((e) => e.toks)), alle = Q.shuffle(stellen(toks, cats)).slice(0, Q.int(2, 4));
        return textAufgabe({ k: f + '-saetze', id, tokens: baue(toks, alle.map((i) => [i, marke(toks[i], cats)]), Q), q: 'Lies die drei Sätze genau. Tippe jedes falsch geschriebene Wort an und verbessere es.' + WIEVIELE, tip: th.tip });
      }
      const { got: [e], R: Q, id } = ziehe(R, th.texte, 1, fix);
      const own = Q.shuffle(stellen(e.toks, cats));
      const setz = own.slice(0, lv === 7 ? Q.int(2, 3) : Q.int(4, 6)).map((i) => [i, marke(e.toks[i], cats)]);
      if (lv === 8) {
        const fremd = Object.keys(FAM).filter((x) => x !== f && x !== 'klang');
        const wo = stellen(e.toks, [].concat(...fremd.map((x) => FAM[x]))).filter((i) => !setz.some((s) => s[0] === i));
        Q.shuffle(wo).slice(0, 2).forEach((i) => { const ms = e.toks[i].marks.filter((m) => !cats.includes(m.c)); setz.push([i, Q.pick(ms)]); });
      }
      return textAufgabe({ k: f + (lv === 7 ? '-text' : '-text-plus'), id, titel: e.titel, tokens: baue(e.toks, setz, Q),
        q: `Überarbeite den Text: Tippe falsch geschriebene Wörter an und verbessere sie.${lv === 8 ? ' Auch andere Fehlerarten sind dabei.' : ` Es geht um ${th.name}.`}${WIEVIELE}`, tip: th.tip });
    };
  }

  /* ======================= Groß- und Kleinschreibung ======================= */
  const GTIP = 'Nomen schreibst du groß: Passt ein Artikel davor? Auch Verben und Adjektive werden zu Nomen, zum Beispiel nach „beim“, „das“, „etwas“ oder „nichts“.';
  const grossTexte = D.texte.filter((t) => stellen(t.toks, FAM.gross).length >= 8);
  /** Fehler für Groß/klein: gemischt aus „fälschlich klein“ und „fälschlich groß“ */
  function grossSetz(toks, n, Q) {
    const sel = Q.shuffle(stellen(toks, ['nv', 'na'])).slice(0, 1), rest = Q.shuffle(stellen(toks, FAM.gross)).filter((i) => !sel.includes(i));
    const klein = rest.filter((i) => marke(toks[i], ['kl'])), gross = rest.filter((i) => !marke(toks[i], ['kl']));
    const out = sel.slice(0, n);
    while (out.length < n && (klein.length || gross.length)) out.push((out.length % 2 && klein.length) || !gross.length ? klein.pop() : gross.pop());
    return out.map((i) => [i, marke(toks[i], FAM.gross)]);
  }
  function gross(lv, R, fix) {
    if (lv === 1) {
      const { got: [e], R: Q, id } = ziehe(R, D.nomen, 1, fix);
      const fremd = Q.pick(Q.pick(D.nomen.filter((x) => x !== e)).klein.filter((w) => !e.klein.includes(w)));
      return { type: 'd5-recht-wahl', k: 'gross-wort', id, q: 'Hier stehen alle Wörter in Großbuchstaben. Welches ist ein Nomen?', options: Q.shuffle([e.w, fremd].concat(Q.sample(e.klein, 2)).map((w) => w.toUpperCase())), a: e.w.toUpperCase(),
        tip: 'Mache die Artikelprobe: Vor welches Wort kannst du „der“, „die“ oder „das“ setzen? Achte auch auf die Endung.', sol: `${e.w}: Nur zu diesem Wort passt ein Artikel, darum schreibst du es groß. Endungen wie -ung, -heit, -keit, -nis, -schaft und -tum zeigen Nomen an.`,
        explain: (g) => `„${String(g).toLowerCase()}“ ist kein Nomen: Ein Artikel allein passt nicht davor.` };
    }
    if (lv === 2) {
      const { got, R: Q, id } = ziehe(R, D.nomen, 6, fix);
      const a = {}, sol = [], n = Q.int(2, 4);
      got.forEach((e, i) => { const w = i < n ? e.w : Q.pick(e.klein); if (/ß/.test(w)) return; a[w.toUpperCase()] = i < n ? 'groß' : 'klein'; if (i < n) sol.push(e.w); });
      if (Object.keys(a).length < 6) return null;
      const left = Q.shuffle(Object.keys(a)), why = {};
      left.forEach((w) => { why[w] = `Prüfe „${w}“ noch einmal: Kannst du einen Artikel davorsetzen?`; });
      return { type: 'match', k: 'gross-korb', id, q: 'Diese Wörter stehen in Großbuchstaben. Welche schreibt man sonst mit großem Anfangsbuchstaben, welche klein?', left, right: ['groß', 'klein'], reuse: true, a, why, tip: GTIP, sol: `Nomen sind hier: ${list(sol)}. Alle anderen Wörter schreibt man klein.` };
    }
    if (lv === 3) {
      const { got: [e], R: Q, id } = ziehe(R, D.saetze.gross, 1, fix);
      const at = Q.shuffle(stellen(e.toks, FAM.gross)).slice(0, 3).sort((a, b) => a - b);
      let n = 0;
      const gaps = [], sol = [];
      const text = e.toks.map((x, i) => {
        if (!at.includes(i)) return x.v + x.r + x.n;
        const m = marke(x, FAM.gross);
        gaps.push({ a: x.r, options: [up(x.r), low(x.r)], caseSensitive: true, why: BLICK[m.c] });
        sol.push(regel(m.c, x.r));
        return x.v + `[[${n++}]]` + x.n;
      }).join(' ');
      return { type: 'cloze', k: 'gross-luecke', id, q: 'Groß oder klein? Wähle für jede Lücke.', text, gaps, tip: GTIP, sol: kurz(sol, 390) };
    }
    if (lv === 4) {
      const { got: [e], id } = ziehe(R, D.saetze.gross, 1, fix);
      const tokens = e.toks.map(rein);
      let start = true;
      tokens.forEach((x, i) => { if (isUp(x.r)) { x.w = low(x.r); const m = marke(e.toks[i], FAM.gross); x.c = start ? 'anfang' : m ? m.c : FAMILIENWORT.includes(x.r) ? 'g' : 'name'; } start = /[.:!?]/.test(x.n); });
      return textAufgabe({ k: 'gross-satz', id, modus: 'gross', tokens, ganz: true, q: 'In diesem Satz steht alles klein. Tippe jedes Wort an, das du großschreiben musst.', tip: GTIP + ' Und der Satzanfang?',
        sol: kurz(tokens.filter((x) => REGEL[x.c]).map((x) => regel(x.c, x.r)), 390) });
    }
    if (lv === 5 || lv === 6) {
      const n = lv === 5 ? 1 : 3;
      const { got, R: Q, id } = ziehe(R, D.saetze.gross, n, fix);
      const toks = verbinde(got.map((e) => e.toks));
      const setz = lv === 5 ? [Q.pick(stellen(toks, FAM.gross))].map((i) => [i, marke(toks[i], FAM.gross)]) : grossSetz(toks, Q.int(2, 4), Q);
      return textAufgabe({ k: lv === 5 ? 'gross-finden' : 'gross-saetze', id, einer: lv === 5, modus: 'gross', tokens: baue(toks, setz, Q), tip: GTIP,
        q: lv === 5 ? 'Ein Wort hat den falschen Anfangsbuchstaben. Tippe es an, dann wechselt es zwischen groß und klein.' : 'Groß oder klein? Tippe jedes Wort mit falschem Anfangsbuchstaben an, dann wechselt er.' + WIEVIELE });
    }
    const { got: [e], R: Q, id } = ziehe(R, grossTexte, 1, fix);
    const setz = grossSetz(e.toks, lv === 7 ? Q.int(3, 4) : Q.int(5, 6), Q);
    if (lv === 8) {
      const cats = [].concat(FAM.dehnung, FAM.schaerfung, FAM.slaute, FAM.strategie), wo = stellen(e.toks, cats).filter((i) => !setz.some((s) => s[0] === i));
      Q.shuffle(wo).slice(0, 2).forEach((i) => setz.push([i, marke(e.toks[i], cats)]));
    }
    return textAufgabe({ k: lv === 7 ? 'gross-text' : 'gross-text-plus', id, titel: e.titel, modus: lv === 7 ? 'gross' : 'schreiben', tokens: baue(e.toks, setz, Q), tip: GTIP,
      q: (lv === 7 ? 'Tippe im Text jedes Wort mit falschem Anfangsbuchstaben an, dann wechselt er.' : 'Überarbeite den Text: Achte auf groß und klein. Auch andere Fehlerarten sind dabei. Tippe falsche Wörter an und schreibe sie richtig.') + WIEVIELE });
  }
  REGEL.anfang = (w) => `${w}: Satzanfang, darum groß.`;
  REGEL.name = (w) => `${w}: Eigenname, darum groß.`;
  BLICK.anfang = 'Wie beginnt ein Satz?';
  BLICK.name = 'Auch Eigennamen schreibt man groß.';

  /* ======================= Gleich und ähnlich klingende Wörter ======================= */
  const KTIP = 'Lies den ganzen Satz und frage nach der Bedeutung. Das falsche Wort klingt fast gleich, bedeutet aber etwas anderes.';
  const WTIP = 'Bilde mit jedem Wort einen kurzen Satz. Welche Bedeutung hat es darin?'; // hier steht noch kein Satz da
  const seitenIds = [];
  D.paare.forEach((p) => p.seiten.forEach((x, i) => seitenIds.push(merke({ id: 'b' + x.w + '/' + p.seiten[0].w, paar: p, seite: i }))));
  function klang(lv, R, fix) {
    if (lv === 1) {
      const { got: [e], R: Q, id } = ziehe(R, seitenIds, 1, fix), me = e.paar.seiten[e.seite], du = e.paar.seiten[1 - e.seite];
      return { type: 'd5-recht-wahl', k: 'klang-bedeutung', id, q: `Welches Wort ist gemeint?\n${up(me.bed)}`, options: Q.shuffle([me.w, du.w]), a: me.w, tip: WTIP, sol: `${me.w}: ${me.bed}. ${du.w}: ${du.bed}.`, explain: () => `„${du.w}“: ${du.bed}. Das ist hier nicht gemeint.` };
    }
    if (lv === 2) {
      const { got, R: Q, id } = ziehe(R, D.paare, 2, fix);
      const a = {}, why = {};
      got.forEach((p) => p.seiten.forEach((x, i) => { a[x.w] = x.bed; why[x.w] = `„${p.seiten[i].w}“ und „${p.seiten[1 - i].w}“ klingen gleich oder ähnlich. Vergleiche die beiden Bedeutungen.`; }));
      if (Object.keys(a).length < 4 || uniq(Object.values(a)).length < 4) return null;
      return { type: 'match', k: 'klang-paare', id, q: 'Welche Bedeutung gehört zu welchem Wort?', left: Q.shuffle(Object.keys(a)), right: Object.values(a), reuse: false, a, why, tip: WTIP, sol: kurz(Object.keys(a).map((w) => `${w}: ${a[w]}.`), 390) };
    }
    const partner = (e) => { const raus = e.paar.seiten[1 - e.seite].w; return e.at === 0 ? up(raus) : raus; };
    if (lv === 3 || lv === 4) {
      let z = ziehe(R, lv === 3 ? D.klangSaetze : D.paare, lv === 3 ? 1 : 2, fix);
      const Q = z.R;
      let es = z.got;
      if (lv === 4) {
        es = [];
        z.got.forEach((p) => { const own = Q.shuffle(D.klangSaetze.filter((s) => s.paar === p)); es.push(own[0], own[1]); });
        es = Q.shuffle(es);
      }
      const gaps = [], sol = [];
      const text = es.map((e, j) => e.toks.map((x, i) => {
        if (i !== e.at) return x.v + x.r + x.n;
        const me = e.paar.seiten[e.seite], du = e.paar.seiten[1 - e.seite];
        gaps.push({ a: x.r, options: Q.shuffle([x.r, partner(e)]), caseSensitive: true, why: `„${partner(e)}“: ${du.bed}. Das passt nicht in diesen Satz.` });
        sol.push(`${me.w}: ${me.bed}.`);
        return x.v + `[[${j}]]` + x.n;
      }).join(' ')).join('\n');
      return { type: 'cloze', k: lv === 3 ? 'klang-luecke' : 'klang-luecken', id: z.id, q: lv === 3 ? 'Welches Wort passt in den Satz?' : 'Welches Wort passt? Ein Wort kann auch zweimal vorkommen.', text, gaps, tip: KTIP, sol: kurz(uniq(sol), 390) };
    }
    const n = [2, 3, 5, 7][lv - 5];
    const p = ziehe(R, D.paare, n, fix), Q = p.R;
    const es = p.got.map((x) => Q.pick(D.klangSaetze.filter((s) => s.paar === x)));
    const toks = verbinde(es.map((e) => e.toks));
    const at = Q.shuffle(stellen(toks, ['hom'])).slice(0, lv === 5 ? 1 : lv === 6 ? Q.int(1, 2) : lv === 7 ? Q.int(2, 3) : Q.int(3, 4));
    const setz = at.map((i) => [i, marke(toks[i], ['hom'])]);
    if (lv === 8) { const wo = stellen(toks, ['g']).filter((i) => !marke(toks[i], ['hom'])); Q.shuffle(wo).slice(0, 1).forEach((i) => setz.push([i, marke(toks[i], ['g'])])); }
    const tokens = baue(toks, setz, Q);
    return textAufgabe({ k: ['klang-finden', 'klang-saetze', 'klang-zettel', 'klang-zettel-plus'][lv - 5], id: p.id, einer: lv === 5, tokens, tip: KTIP,
      q: lv === 5 ? 'In einem der Sätze steht ein Wort, das gleich oder ähnlich klingt, aber nicht passt. Tippe es an und schreibe das richtige.'
        : 'Manche Wörter klingen richtig, passen aber nicht in den Satz. Tippe sie an und schreibe das richtige Wort.' + (lv === 8 ? ' Auch ein Fehler bei groß und klein ist dabei.' : '') + WIEVIELE });
  }

  /* ======================= Silbentrennung ======================= */
  const STIP = 'Sprich das Wort langsam und klatsche die Silben. Von mehreren Konsonanten kommt nur der letzte in die nächste Silbe. Doch ch, ck, sch und ß bleiben zusammen, und zusammengesetzte Wörter trennst du zwischen den Bausteinen.';
  // Vorsilben nur am Wortanfang, Nachsilben nur am Wortende: „be“ in Schrau-be und „um“ in Mu-se-um sind keine Bausteine
  const VORSILBE = /^(ver|be|ge|er|ent|un|zu|auf|aus|um|ur|vor|über|unter)$/, NACHSILBE = /^(lich|heit|keit|bar)$/;
  const WORTFUGE = { tierpark: 4, löwenzahn: 5, regenbogen: 5, schauspieler: 5, langweilig: 4 }; // zusammengesetzt, aber nicht in der Gruppe d
  /** Begründung der Trennung: je Trennstelle die passende Regel */
  function silbenSol(e) {
    const x = e.w.toLowerCase(), t = e.teile.map((y) => y.toLowerCase()), v = (c) => /[aeiouäöüy]/.test(c || ''), zus = D.silben.d.includes(e), out = [];
    if (zus) out.push('Trenne zuerst zwischen den Bausteinen des Wortes, dann nach Sprechsilben.');
    e.fugen.forEach((f, i) => {
      const nach = x.slice(f), m = /^(sch|ck|ch|th)/.exec(nach);
      const unter = t[0] + t[1] === 'unter'; // un-ter-su-chen: Vorsilbe ist „unter“, nicht „un“
      const b = zus || (m && m[0] === 'ck') ? '' : unter && i < 2 ? (i === 1 ? 'unter' : '') : i === 0 && VORSILBE.test(t[0]) ? t[0] : i + 2 === t.length && NACHSILBE.test(t[i + 1]) ? t[i + 1] : '';
      if (b) { out.push(`„${b}“ ist ein eigener Baustein.`); return; }
      if (WORTFUGE[x] === f) { out.push(`Zwischen „${x.slice(0, f)}“ und „${nach}“ treffen zwei Bausteine aufeinander.`); return; }
      if (m && v(nach.charAt(m[0].length))) { out.push(`${m[0]} bleibt zusammen und kommt in die nächste Silbe.`); return; }
      if (x[f - 1] === 's' && /^t[eu]/.test(nach)) { out.push('Zwischen s und t darf man trennen.'); return; }
      if (zus) return;
      if (v(x[f])) out.push('Zwischen zwei Vokalen darf man trennen, wenn beide getrennt gesprochen werden.');
      else out.push(v(x[f - 1]) ? 'Ein einzelner Konsonant zwischen zwei Vokalen kommt in die nächste Silbe.' : 'Von mehreren Konsonanten kommt nur der letzte in die nächste Silbe.');
    });
    return `${strich(e.w, e.fugen)}: ${uniq(out).slice(0, 3).join(' ')}`;
  }
  const zwei = alleSilben.filter((e) => e.fugen.length === 1 && !D.silben.c.includes(e) && !D.silben.d.includes(e));
  const drei = alleSilben.filter((e) => e.fugen.length >= 2 && !D.silben.d.includes(e));
  const zusammen = D.silben.d, besondere = D.silben.c;
  const lange = alleSilben.filter((e) => e.fugen.length >= 2 && e.w.length >= 8);
  /** eine falsche Trennung: einen Strich um eine Stelle verschieben */
  function falscheTrennung(e, fugen, Q) {
    const opt = [];
    fugen.forEach((f, j) => [-1, 1].forEach((d) => { const p = f + d; if (p < 1 || p >= e.w.length || e.fugen.includes(p)) return; const x = fugen.slice(); x[j] = p; opt.push(x); }));
    return Q.shuffle(opt);
  }
  // Sätze, in denen mindestens drei Wörter aus dem Trennlexikon stehen
  const trennSaetze = [].concat(...['dehnung', 'schaerfung', 'slaute', 'gross', 'strategie'].map((f) => D.saetze[f])).map((e) => ({ id: e.id, toks: e.toks, at: e.toks.map((x, i) => (D.trennung.has(x.r.toLowerCase()) ? i : -1)).filter((i) => i >= 0) })).filter((e) => e.at.length >= 2);
  D.trennSaetze = trennSaetze;
  const trennBy = new Map(trennSaetze.map((e) => [e.id, e]));
  function silben(lv, R, fix) {
    if (lv === 1) {
      const { got: [e], R: Q, id } = ziehe(R, alleSilben.filter((x) => x.fugen.length <= 2 && x.w.length <= 9), 1, fix);
      const right = strich(e.w, e.fugen), falsch = falscheTrennung(e, e.fugen, Q).map((x) => strich(e.w, x)).slice(0, 3);
      if (falsch.length < 2) return null;
      return { type: 'd5-recht-wahl', k: 'silben-wahl', id, q: 'Welche Silbentrennung ist richtig?', options: Q.shuffle([right].concat(falsch)), a: right, tip: STIP, sol: silbenSol(e),
        explain: (g) => { let p = 0; const f = String(g).split('-').slice(0, -1).map((y) => (p += y.length)); return D.trennGrund(e.w, e.fugen, f.find((x) => !e.fugen.includes(x))); } };
    }
    if (lv <= 5) {
      const { got: [e], id } = ziehe(R, [zwei, drei, besondere, zusammen][lv - 2], 1, fix);
      return { type: 'd5-recht-trenn', k: ['silben-zwei', 'silben-drei', 'silben-besonders', 'silben-zusammen'][lv - 2], id, w: e.w, fugen: e.fugen, modus: 'alle', q: `Setze ${lv === 2 ? 'den Trennstrich' : 'alle möglichen Trennstriche'}: Tippe zwischen die Buchstaben.`, tip: STIP, sol: silbenSol(e) };
    }
    if (lv === 6) {
      const { got: [e], R: Q, id } = ziehe(R, lange, 1, fix);
      const j = Q.int(0, e.fugen.length - 1), f = e.fugen[j], bis = j + 1 < e.fugen.length ? e.fugen[j + 1] : e.w.length - 1;
      const platz = Math.min(Q.int(f + 1, Math.max(f + 1, bis)), e.w.length - 1);
      return { type: 'd5-recht-trenn', k: 'silben-zeile', id, w: e.w, fugen: e.fugen, modus: 'zeile', platz, q: `Am Zeilenende sind nur noch ${platz} Plätze frei. Trenne das Wort so, dass möglichst viel in die Zeile passt. Der Trennstrich braucht auch einen Platz.`,
        tip: 'Suche zuerst alle Trennstellen. Zähle dann die Buchstaben davor und den Trennstrich mit.', sol: `${silbenSol(e)} Bei ${platz} Plätzen passt „${strich(e.w, [e.fugen.filter((x) => x + 1 <= platz).pop()]).split('-')[0]}-“ in die Zeile.` };
    }
    const n = lv === 7 ? 1 : 2;
    const { got, R: Q, id } = ziehe(R, trennSaetze, n, fix);
    const es = got.map((e) => trennBy.get(e.id));
    if (es.some((e) => !e)) return null;
    const toks = verbinde(es.map((e) => e.toks)), at = [];
    let off = 0;
    es.forEach((e) => { e.at.forEach((i) => at.push(i + off)); off += e.toks.length; });
    const out = toks.map(rein), sel = Q.shuffle(at).slice(0, lv === 7 ? 4 : 6), nf = Math.max(1, Math.min(sel.length - 1, lv === 7 ? Q.int(1, 2) : Q.int(2, 4)));
    let gesetzt = 0;
    sel.forEach((i) => {
      const x = out[i], fugen = D.trennung.get(x.r.toLowerCase()), f = Q.pick(fugen);
      x.si = fugen;
      const falsch = gesetzt < nf ? falscheTrennung({ w: x.r, fugen }, [f], Q)[0] : null;
      x.w = strich(x.r, falsch || [f]);
      if (falsch) { x.c = 'trenn'; gesetzt++; }
    });
    if (!gesetzt) return null;
    const sol = kurz(out.filter((x) => x.c).map((x) => `${strich(x.r, x.si)}.`), 200);
    return textAufgabe({ k: lv === 7 ? 'silben-satz' : 'silben-saetze', id, modus: lv === 7 ? 'marke' : 'schreiben', tokens: out, tip: STIP, sol: 'So darfst du trennen: ' + sol,
      q: 'Beim Verschieben des Textes sind alte Trennstriche stehen geblieben. ' + (lv === 7 ? 'Tippe jedes Wort an, das falsch getrennt ist.' : 'Tippe falsch getrennte Wörter an und schreibe sie mit einem richtigen Trennstrich.') + WIEVIELE });
  }

  /* ======================= Detektiv: Strategien und Fehlertext ======================= */
  const DTIP = 'Ableiten: Gibt es ein verwandtes Wort mit a oder au? Verlängern: Was hörst du in der längeren Form? Artikelprobe: Passt „der“, „die“ oder „das“ davor?';
  const ALLE = [].concat(FAM.dehnung, FAM.schaerfung, FAM.slaute, FAM.strategie, FAM.gross);
  const strategieWoerter = wids(FAM.strategie).filter((e) => e.wort.beleg && !e.wort.beleg.includes('-'));
  const PROBE = ['ae', 'aeu', 'bdg', 'g', 'nv'];
  const probeSaetze = D.saetze.strategie.concat(D.saetze.gross.filter((e) => stellen(e.toks, ['nv', 'g']).length)); // je zur Hälfte
  /** Unterschied zweier Schreibungen → [Länge des gemeinsamen Anfangs, Länge des gemeinsamen Endes]; auf beiden Seiten bleibt mindestens ein Buchstabe übrig (Wer|t, Wer|dt) */
  const rand = (r, f) => {
    let a = 0, b = 0;
    while (a < r.length && r[a] === f[a]) a++;
    while (b < r.length - a && b < f.length - a && r[r.length - 1 - b] === f[f.length - 1 - b]) b++;
    if (/^(äu|eu)/.test(r.slice(a)) && b > r.length - a - 2) b = r.length - a - 2; // äu und eu ganz zeigen
    if (a + b === r.length || a + b === f.length) { if (b) b--; else a--; }
    return [a, b];
  };
  /** Wortfamilien, die in den Strategiewörtern mehrfach vorkommen (ohne Umlaut geschrieben). Zwei Wörter einer Familie stehen nie in derselben Beweiswort-Aufgabe. */
  const STAMM = ['stand', 'trag', 'schlag', 'hang', 'gang', 'fang', 'lauf', 'kauf', 'traum', 'raum', 'zug', 'zeug', 'flug', 'fahr', 'schrank', 'schwach', 'zahl', 'rat', 'halt', 'wach', 'wasch', 'bau'];
  const familien = (w, beleg) => {
    const x = (w + ' ' + beleg).toLowerCase().replace(/äu/g, 'au').replace(/ä/g, 'a').replace(/ü/g, 'u').replace(/traum/g, 'TRAUM');
    const f = STAMM.filter((s) => x.includes(s === 'traum' ? 'TRAUM' : s));
    return f.length ? f : [beleg.toLowerCase().replace(/ä/g, 'a').replace(/^(ge|be|er|ver|un)/, '').slice(0, 3)];
  };
  const maske = (r, f) => { const [a, b] = rand(r, f); return r.slice(0, a) + '__' + r.slice(r.length - b); };
  D.maske = maske;
  const probe = (e, Q) => { const cats = e.f === 'gross' ? ['nv', 'g'] : FAM.strategie, i = Q.pick(stellen(e.toks, cats)); return { i, m: marke(e.toks[i], cats) }; };
  const oder = (r, f) => { const [a, b] = rand(r, f); return [r, f].map((w) => w.slice(a, w.length - b)).sort(); };
  function detektiv(lv, R, fix) {
    if (lv === 1) {
      const { got: [e], R: Q, id } = ziehe(R, strategieWoerter.concat(D.saetze.gross.filter((e) => stellen(e.toks, ['nv', 'g']).length)), 1, fix);
      let c, q, sol;
      if (e.wort) {
        const w = e.wort, f = w.wrongWords[0], bs = oder(w.w, f);
        c = w.g;
        q = `Im Wort „${maske(w.w, f)}“ ist unklar: ${bs.join(' oder ')}?\nWelche Strategie hilft dir?`;
        sol = regel(c, w.w, w.beleg);
      } else {
        const p = probe(e, Q), x = e.toks[p.i];
        c = p.m.c;
        q = `Groß oder klein? Schau auf die Lücke:\n${e.toks.map((y, i) => (i === p.i ? y.v + '__' + y.r.slice(1) + y.n : y.v + y.r + y.n)).join(' ')}\nWelche Strategie hilft dir?`;
        sol = regel(c, x.r);
      }
      const a = stratOf(c);
      return { type: 'd5-recht-wahl', k: 'detektiv-strategie', id, q, say: 'Schau dir die Lücke an. Welche Strategie hilft dir?', options: STRATEGIEN.map((s) => ({ v: s.v, text: s.text })), shuffle: false, a, tip: 'Überlege, was unklar ist: ä oder e (äu oder eu)? Ein Laut wie b oder p, d oder t, g oder k? Oder groß und klein?',
        sol: `${stratName(a)}. ${sol}`, explain: (g) => STRATEGIEN.find((s) => s.v === g).hilft };
    }
    if (lv === 2) {
      const { got, R: Q, id } = ziehe(R, strategieWoerter, 4, fix);
      const a = {}, why = {};
      got.forEach((e) => { const w = e.wort, l = maske(w.w, w.wrongWords[0]); a[l] = w.beleg; why[l] = `Schau dir „${l}“ noch einmal an: Welches Wort gehört zur selben Wortfamilie?`; });
      const alle = [].concat(...got.map((e) => familien(e.wort.w, e.wort.beleg)));
      if (Object.keys(a).length < 4 || uniq(alle).length < alle.length) return null; // jede Wortfamilie höchstens einmal
      return { type: 'match', k: 'detektiv-beweis', id, q: 'Welches Beweiswort hilft bei welcher Lücke?', left: Q.shuffle(Object.keys(a)), right: Object.values(a), reuse: false, a, why, tip: 'Ein Beweiswort ist verwandt oder eine längere Form desselben Wortes.', sol: kurz(got.map((e) => regel(e.wort.g, e.wort.w, e.wort.beleg)), 390) };
    }
    if (lv <= 5) {
      const { got: [e], R: Q, id } = ziehe(R, lv === 5 ? D.saetze.strategie : probeSaetze, 1, fix);
      const { i, m } = probe(e, Q), r = e.toks[i].r, falsch = Q.pick(m.f);
      const t = { type: 'd5-recht-schreib', k: ['detektiv-wahl', 'detektiv-schreiben', 'detektiv-kette'][lv - 3], id, tokens: e.toks.map(rein), at: i, a: r, falsch, zeigt: lv === 3 ? maske(r, falsch) : falsch, c: m.c, strategie: stratOf(m.c), tip: DTIP, sol: regel(m.c, r, m.b) };
      if (lv === 3) { t.wahl = Q.shuffle([r].concat(m.f)); t.q = 'Welche Strategie hilft bei der Lücke? Wähle sie und danach die richtige Schreibung.'; }
      if (lv === 4) t.q = 'Das markierte Wort ist falsch. Wähle die passende Strategie und schreibe das Wort richtig.';
      if (lv === 5) {
        const eigen = familien(r, m.b), fremd = (x, y) => !familien(x.r, y.b).some((f) => eigen.includes(f));
        const andere = [];
        D.saetze.strategie.forEach((s) => s.toks.forEach((x) => { const y = marke(x, FAM.strategie); if (y && fremd(x, y) && (y.c === 'bdg') === (m.c === 'bdg') && !andere.includes(y.b)) andere.push(y.b); }));
        t.beweis = m.b;
        t.beweise = Q.shuffle([m.b].concat(Q.sample(andere, 2)));
        t.q = 'Das markierte Wort ist falsch. Wähle Strategie und Beweiswort, dann schreibe es richtig.';
      }
      return t;
    }
    if (lv === 6) {
      const { got, R: Q, id } = ziehe(R, probeSaetze, 3, fix);
      const toks = verbinde(got.map((e) => e.toks)), a = Q.shuffle(stellen(toks, FAM.strategie)).slice(0, Q.int(1, 3)), b = Q.shuffle(stellen(toks, ['g', 'nv', 'na']).filter((i) => !a.includes(i))).slice(0, a.length ? Q.int(1, 2) : 2);
      return textAufgabe({ k: 'detektiv-saetze', id, tokens: baue(toks, a.map((i) => [i, marke(toks[i], FAM.strategie)]).concat(b.map((i) => [i, marke(toks[i], ['g', 'nv', 'na'])])), Q), tip: DTIP,
        q: 'Prüfe die drei Sätze mit Ableiten, Verlängern und Artikelprobe. Tippe falsche Wörter an und schreibe sie richtig.' + WIEVIELE });
    }
    const { got: [e], R: Q, id } = ziehe(R, D.texte, 1, fix);
    const setz = [], dabei = new Set(), ziel = lv === 7 ? Q.int(4, 5) : Q.int(7, 9);
    // reihum aus jeder Fehlerart, damit der Text wirklich gemischt ist
    const topf = Q.shuffle(['dehnung', 'schaerfung', 'slaute', 'strategie', 'gross']).map((f) => ({ f, at: Q.shuffle(stellen(e.toks, FAM[f])) }));
    for (let i = 0; setz.length < ziel && i < 60; i++) { const x = topf[i % topf.length], j = x.at.pop(); if (j == null || dabei.has(j)) continue; dabei.add(j); setz.push([j, marke(e.toks[j], FAM[x.f])]); }
    return textAufgabe({ k: lv === 7 ? 'detektiv-text' : 'detektiv-text-plus', id, titel: e.titel, tokens: baue(e.toks, setz, Q), q: `Überarbeite den Text. ${lv === 7 ? 'Mehrere Fehlerarten sind gemischt.' : 'Alle Fehlerarten können vorkommen.'} Tippe falsche Wörter an und schreibe sie richtig.${WIEVIELE}`,
      tip: 'Lies den Text mehrmals: einmal für s-Laute, einmal für lange und kurze Vokale, einmal für groß und klein. Bei Zweifeln: Ableiten, Verlängern, Artikelprobe.' });
  }

  /* ======================= Diktat ======================= */
  // Zahlwörter (auch als Ziffer schreibbar) und Wörter mit zwei erlaubten Schreibungen kommen im Diktat nicht vor
  const OHNE = /^(ein(e|en|er|em)?s|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|hundert|siebzig|zweihundert|dreißig|dreitausend|fotograf.*|clown|cousin|puzzle|medaille|fontäne)$/i;
  const diktierbar = (toks) => toks.every((x) => !OHNE.test(x.r) && !/[!:]/.test(x.n));
  const satzPool = [].concat(...['dehnung', 'schaerfung', 'slaute', 'strategie', 'gross'].map((f) => D.saetze[f])).filter((e) => diktierbar(e.toks));
  const DIKTIERT = [].concat(FAM.dehnung, FAM.schaerfung, FAM.slaute, FAM.strategie, ['g', 'nv', 'na']);
  const HART = [].concat(FAM.dehnung, FAM.schaerfung, FAM.slaute, FAM.strategie);
  // zusammenhängende Satzfolgen aus den Texten
  const folgen = { 2: [], 3: [] };
  D.texte.forEach((t) => {
    const n = t.toks[t.toks.length - 1].s + 1;
    [2, 3].forEach((k) => { for (let a = 0; a + k <= n; a++) { const toks = t.toks.filter((x) => x.s >= a && x.s < a + k); if (diktierbar(toks)) folgen[k].push(merke({ id: `f${k}-${a}-${t.id}`, toks, titel: t.titel, len: toks.length })); } });
  });
  D.folgen = folgen;
  const wz = (a, b) => satzPool.filter((e) => e.toks.length >= a && e.toks.length <= b);
  const pools = [satzPool.filter((e) => stellen(e.toks, HART).length), satzPool.filter((e) => stellen(e.toks, DIKTIERT).length >= 3 && stellen(e.toks, HART).length), wz(3, 6), wz(7, 7), wz(8, 12),
    folgen[2].filter((e) => e.len <= 14), folgen[2].filter((e) => e.len >= 15 && e.len <= 20), folgen[3].filter((e) => e.len >= 20 && e.len <= 28)];
  D.diktatPools = pools;
  function diktat(lv, R, fix) {
    const { got: [e], R: Q, id } = ziehe(R, pools[lv - 1], 1, fix);
    const tokens = e.toks.map(rein), s0 = tokens[0].s, saetze = [];
    tokens.forEach((x) => { x.s -= s0; saetze[x.s] = (saetze[x.s] ? saetze[x.s] + ' ' : '') + x.v + x.r + x.n; });
    const t = { type: 'd5-recht-diktat', id, tokens, saetze, namen: e.toks.filter((x) => x.name).map((x) => x.r) };
    t.tip = 'Schreibe erst Wort für Wort, dann prüfe: Nomen groß? Vokal kurz oder lang? Hilft Ableiten oder Verlängern?';
    const regelnZu = (at) => kurz(at.map((i) => { const m = marke(e.toks[i], DIKTIERT); return regel(m.c, e.toks[i].r, m.b); }), 390);
    if (lv <= 2) {
      const hart = Q.shuffle(stellen(e.toks, HART)), weich = Q.shuffle(stellen(e.toks, DIKTIERT).filter((i) => !hart.includes(i)));
      t.luecken = (lv === 1 ? hart.slice(0, 1) : hart.concat(weich).slice(0, 3)).sort((a, b) => a - b);
      t.k = lv === 1 ? 'diktat-wort' : 'diktat-woerter';
      t.q = lv === 1 ? 'Welches Wort fehlt? Höre den Satz oder merke ihn dir, dann schreibe das Wort.' : 'Welche Wörter fehlen? Höre den Satz oder merke ihn dir, dann schreibe die Wörter.';
      t.sol = regelnZu(t.luecken);
    } else {
      t.k = lv <= 5 ? 'diktat-satz' : 'diktat-saetze';
      t.q = `Schreibe ${lv <= 5 ? 'den ganzen Satz' : 'alle Sätze'} auf: nach Gehör oder aus dem Gedächtnis. Satzzeichen werden nicht gewertet.`;
      const at = stellen(e.toks, HART);
      t.sol = at.length ? regelnZu(at) : 'Vergleiche deinen Satz Wort für Wort mit der Lösung.';
    }
    return t;
  }

  /* ======================= Fertigkeiten ======================= */
  const karte = (title, text, example) => ({ title, text, example });
  D.skills = [
    { id: 'd5-recht-dehnung', title: 'Dehnung', icon: '📏', minVariety: 30, gen: rechtLevel('dehnung'),
      levels: ['richtige Schreibung eines Wortes mit langem Vokal wählen', 'fehlende Buchstaben zuordnen (i, ie oder ih …)', 'im Satz die richtige Schreibung wählen', 'ein markiertes Wort richtig schreiben', 'im Satz den einen Fehler finden und verbessern', 'drei Sätze prüfen, Fehlerzahl unbekannt', 'Text überarbeiten: Fehler bei langen Vokalen', 'Text überarbeiten: mehr Fehler, auch andere Fehlerarten'],
      card: karte('Lange Vokale (Dehnung)', ['Einen langen Vokal zeigt man manchmal an: mit ie, mit Dehnungs-h oder mit doppeltem Vokal. Oft steht aber gar kein Zeichen.', 'Das lange i schreibt man in deutschen Wörtern meist ie. Viele Fremdwörter haben nur i. Bei Dehnungs-h und doppeltem Vokal helfen verwandte Wörter und das Merken.'], ['die Biene, das Spiel, aber: die Maschine', 'fahren, die Fahrt, die Gefahr', 'der See, das Moos, die Waage']) },
    { id: 'd5-recht-schaerfung', title: 'Schärfung', icon: '⚡', minVariety: 30, gen: rechtLevel('schaerfung'),
      levels: ['richtige Schreibung nach kurzem Vokal wählen', 'k oder ck, z oder tz zuordnen', 'im Satz die richtige Schreibung wählen', 'ein markiertes Wort richtig schreiben', 'im Satz den einen Fehler finden und verbessern', 'drei Sätze prüfen, Fehlerzahl unbekannt', 'Text überarbeiten: Fehler nach kurzen Vokalen', 'Text überarbeiten: mehr Fehler, auch andere Fehlerarten'],
      card: karte('Kurze Vokale (Schärfung)', ['Auf einen kurzen betonten Vokal folgen meist zwei oder mehr Konsonanten. Hörst du nur einen, wird er verdoppelt.', 'Statt kk schreibst du ck, statt zz schreibst du tz. Nach einem Konsonanten oder Diphthong (au, ei, eu) stehen nur k und z.'], ['die Kanne, der Himmel, schnell', 'die Decke, die Katze', 'der Balken, die Pflanze, heizen']) },
    { id: 'd5-recht-slaute', title: 's-Laute', icon: '🐍', minVariety: 30, gen: rechtLevel('slaute'),
      levels: ['richtige Schreibung eines Wortes wählen', 's, ss oder ß zuordnen', 'im Satz die richtige Schreibung wählen', 'ein markiertes Wort richtig schreiben', 'im Satz den einen Fehler finden und verbessern', 'drei Sätze prüfen, Fehlerzahl unbekannt', 'Text überarbeiten: Fehler bei s-Lauten', 'Text überarbeiten: mehr Fehler, auch andere Fehlerarten'],
      card: karte('s-Laute: einfaches s, Doppel-s, Eszett', ['Nach kurzem Vokal schreibst du für den scharfen s-Laut ein Doppel-s.', 'Nach langem Vokal oder Diphthong schreibst du ein Eszett, wenn der s-Laut scharf klingt. Hörst du das s im verlängerten Wort summen, schreibst du ein einfaches s.'], ['der Fluss, das Wasser, sie musste', 'die Straße, heiß, er ließ', 'die Wiese, das Haus (die Häuser)']) },
    { id: 'd5-recht-gross', title: 'Groß und klein', icon: '🔠', minVariety: 30, gen: gross,
      levels: ['unter vier Wörtern das Nomen finden', 'Wörter in Großbuchstaben nach groß und klein ordnen', 'im Satz groß oder klein wählen', 'einen ganz kleingeschriebenen Satz berichtigen', 'im Satz den einen Fehler finden', 'drei Sätze prüfen, Fehlerzahl unbekannt', 'Text überarbeiten: Fehler bei groß und klein', 'Text überarbeiten: mehr Fehler, auch andere Fehlerarten'],
      card: karte('Groß oder klein?', ['Nomen schreibst du groß. Die Artikelprobe hilft: Passt „der“, „die“ oder „das“ davor? Auch Endungen wie -ung, -heit, -keit, -nis, -schaft und -tum zeigen Nomen an.', 'Verben und Adjektive werden manchmal selbst zu Nomen. Achte auf Signalwörter wie „beim“, „zum“, „das“, „etwas“, „nichts“ und „viel“.'], ['klettern, aber: beim Klettern', 'schön, aber: etwas Schönes', 'die Freiheit, das Geheimnis']) },
    { id: 'd5-recht-klang', title: 'Gleich klingende Wörter', icon: '👂', minVariety: 30, gen: klang,
      levels: ['zur Bedeutung das richtige Wort wählen', 'vier Wörter ihren Bedeutungen zuordnen', 'im Satz zwischen zwei Wörtern wählen', 'vier Sätze mit zwei Wortpaaren füllen', 'das unpassende Wort finden und ersetzen', 'drei Sätze prüfen, Fehlerzahl unbekannt', 'fünf Sätze prüfen, Fehlerzahl unbekannt', 'sieben Sätze prüfen, auch groß und klein'],
      card: karte('Gleich oder ähnlich klingende Wörter', ['Manche Wörter klingen gleich oder fast gleich, werden aber verschieden geschrieben. Dann entscheidet die Bedeutung.', 'Lies immer den ganzen Satz und frage dich: Was ist gemeint?'], ['Im Meer schwimmen Fische.', 'Ich möchte noch mehr Saft.']) },
    { id: 'd5-recht-silben', title: 'Silbentrennung', icon: '✂️', start: 6, minVariety: 30, gen: silben,
      levels: ['die richtige Trennung wählen', 'zweisilbige Wörter trennen', 'längere Wörter an allen Stellen trennen', 'Wörter mit ck, ch, sch, st, ß oder tz trennen', 'Zusammensetzungen und Wörter mit Vorsilbe trennen', 'am Zeilenende trennen, wenn wenig Platz ist', 'falsche Trennungen im Satz finden', 'falsche Trennungen in zwei Sätzen finden und verbessern'],
      card: karte('Wörter trennen', ['Am Zeilenende trennst du nach Sprechsilben. Stehen mehrere Konsonanten zwischen zwei Vokalen, kommt nur der letzte in die nächste Zeile.', 'Die Verbindungen ch, ck und sch bleiben zusammen, auch das Eszett wird nicht zerlegt. Zusammengesetzte Wörter trennst du zuerst zwischen ihren Bausteinen. Ein einzelner Vokal am Anfang wird nicht abgetrennt.'], ['Gar-ten, Kis-te, Kat-ze', 'Zu-cker, Fla-sche, Stra-ße', 'Fahr-rad, Schul-hof, ver-ges-sen']) },
    { id: 'd5-recht-detektiv', title: 'Strategien und Fehlertext', icon: '🕵️', minVariety: 30, gen: detektiv,
      levels: ['die passende Strategie wählen', 'Beweiswörter zuordnen', 'Strategie und Schreibung wählen', 'Strategie wählen, dann das Wort schreiben', 'Strategie, Beweiswort und Schreibung', 'drei Sätze mit gemischten Fehlern', 'Text mit gemischten Fehlerarten überarbeiten', 'Text mit vielen Fehlern aller Arten überarbeiten'],
      card: karte('Drei Strategien', ['Ableiten: Suche ein verwandtes Wort mit a oder au. Dann schreibst du ä oder äu.', 'Verlängern: Bilde eine längere Form und höre auf den letzten Laut. Artikelprobe: Kannst du einen Artikel davorsetzen, ist das Wort ein Nomen.'], ['häufig, denn: der Haufen', 'der Berg, denn: die Berge', 'die Geduld, darum groß']) },
    { id: 'd5-recht-diktat', title: 'Diktat', icon: '✏️', minVariety: 30, gen: diktat,
      levels: ['ein fehlendes Wort schreiben', 'drei fehlende Wörter schreiben', 'einen kurzen Satz schreiben', 'einen Satz mit sieben Wörtern schreiben', 'einen längeren Satz schreiben', 'zwei kurze Sätze schreiben', 'zwei längere Sätze schreiben', 'drei zusammenhängende Sätze schreiben'],
      card: karte('Diktat', ['Hat dein Gerät eine deutsche Stimme, liest sie dir den Satz vor, so oft du willst. Sonst schaust du den Satz an, verdeckst ihn und schreibst ihn aus dem Gedächtnis.', 'Nimm dir Zeit: Erst schreiben, dann Wort für Wort prüfen. Satzzeichen werden hier nicht gewertet.'], ['anschauen, merken, verdecken, schreiben, prüfen']) },
  ];
})();
