/* ==========================================================================
   Station „Words“ (E5.1, Klasse 5): Eingaben lesen, prüfen und den Fehler benennen (ohne Oberfläche, ohne Zufall).
   Vorher laden: e5-words-daten.js, -daten2.js, -daten3.js.

   FELD einer Eingabe: { sorte, a, … }
     sorte 'wort'   a: richtiges Wort, auch: [weitere richtige], art/verb (für „a/an“ und „to“), davor: Text vor der Lücke (im Satz),
                    gross: true (Großschreibung ist Lernziel), de: [deutsche Bedeutungen], falsch: { eingabe: Erklärung }, vorn/danach: [Wörter,
                    die schon vor oder nach der Lücke stehen], diagnose(eingabe) → Erklärung | null (für ganze Wendungen)
     sorte 'uhr'    a: 'half past six', wert: Minuten seit 0 Uhr (0 … 719)
     sorte 'zahl'   a: 'forty-two', wert: 42                   sorte 'ordnung'  a: 'twenty-first', wert: 21
     sorte 'datum'  a: 'the third of May', wert: [3, 'May']    sorte 'tag'      a: 'Friday' (Wochentag oder Monat, Großschreibung zählt)
   W.pruefe(feld, eingabe) → { ok, code, why }. Die Codes in W.HINWEIS (leer; Ziffern statt Wörtern; richtiges Wort, aber die Nachbarwörter der
   Lücke noch einmal mitgeschrieben) zählen nicht als Fehlversuch: Die Oberfläche gibt nur einen Hinweis.

   Dazu: W.uhr(min), W.uhrDe(min), W.zahl(n), W.ordnung(n), W.kurzOrdnung(n), W.heisst(wort), W.beugen(verb, form).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const W = LT.gym.e5words, D = W.daten;

  /* ======================= Zahlen, Ordnungszahlen, Uhrzeit ======================= */
  const EINS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const ZEHN = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const ORD = ['zeroth', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth'];
  const ORDZ = ['', '', 'twentieth', 'thirtieth', 'fortieth', 'fiftieth', 'sixtieth', 'seventieth', 'eightieth', 'ninetieth'];
  W.EINS = EINS; W.ZEHN = ZEHN; W.ORD = ORD;
  /** 342 → 'three hundred and forty-two' (britisch, bis 9999) */
  W.zahl = function zahl(n) {
    if (n < 20) return EINS[n];
    if (n < 100) return ZEHN[Math.floor(n / 10)] + (n % 10 ? '-' + EINS[n % 10] : '');
    if (n < 1000) return `${EINS[Math.floor(n / 100)]} hundred` + (n % 100 ? ' and ' + zahl(n % 100) : '');
    return `${zahl(Math.floor(n / 1000))} thousand` + (n % 1000 ? (n % 1000 < 100 ? ' and ' : ' ') + zahl(n % 1000) : '');
  };
  W.ordnung = (n) => (n < 20 ? ORD[n] : n % 10 ? `${ZEHN[Math.floor(n / 10)]}-${ORD[n % 10]}` : ORDZ[n / 10]);
  W.kurzOrdnung = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  const std = (h) => EINS[(h + 11) % 12 + 1];
  /** Minuten seit Mitternacht → britische Uhrzeit in Worten (Fünferschritte) */
  W.uhr = function (t) {
    const h = Math.floor(t / 60) % 12, m = t % 60;
    if (m === 0) return std(h) + ' o’clock';
    const teil = (x) => (x === 15 ? 'quarter' : x === 30 ? 'half' : W.zahl(x));
    return m <= 30 ? `${teil(m)} past ${std(h)}` : `${teil(60 - m)} to ${std(h + 1)}`;
  };
  const DEZ = ['zwölf', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf'];
  W.uhrDe = function (t) {
    const h = Math.floor(t / 60) % 12, m = t % 60, n = (x) => DEZ[x % 12];
    if (m === 0) return (h === 1 ? 'ein' : n(h)) + ' Uhr';
    const v = { 5: 'fünf nach', 10: 'zehn nach', 15: 'Viertel nach', 20: 'zwanzig nach' }[m], b = { 25: 'fünf vor halb', 30: 'halb', 35: 'fünf nach halb', 40: 'zwanzig vor', 45: 'Viertel vor', 50: 'zehn vor', 55: 'fünf vor' }[m];
    return v ? `${v} ${n(h)}` : `${b} ${n(h + 1)}`;
  };
  W.digital = (t) => `${Math.floor(t / 60) % 12 || 12}:${String(t % 60).padStart(2, '0')}`;

  /* ======================= Lesen ======================= */
  /** Apostrophe gleich, Bindestrich wie Leerzeichen, keine Satzzeichen am Ende, klein */
  const glatt = (s) => String(s == null ? '' : s).replace(/[’‘´`ʼ′]/g, "'").replace(/[-‐‑–—]/g, ' ').replace(/[.,!?;:…"“”„]+(?=\s|$)/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  W.glatt = glatt;
  const WERT = {};
  EINS.forEach((w, i) => { WERT[w] = i; });
  ZEHN.forEach((w, i) => { if (w) WERT[w] = i * 10; });
  /** Zahlwort → Zahl | null. Auch amerikanisch ohne „and“, „a hundred“. */
  W.liesZahl = function (text) {
    const w = glatt(text).split(' ');
    let sum = 0, cur = 0, last = 1e9, und = false, zahl = false;
    for (let i = 0; i < w.length; i++) {
      const x = w[i];
      if (x === 'and') { if (!zahl || und || i === w.length - 1 || (last !== 100 && last !== 1000)) return null; und = true; continue; }
      if (x === 'a' && i === 0 && (w[1] === 'hundred' || w[1] === 'thousand')) { cur = 1; zahl = true; last = 1; continue; }
      if (x === 'hundred') { if (cur < 1 || cur > 9 || und) return null; cur *= 100; last = 100; continue; }
      if (x === 'thousand') { if (cur < 1 || sum || und) return null; sum = cur * 1000; cur = 0; last = 1000; continue; }
      if (!(x in WERT)) return null;
      const v = WERT[x];
      if (last === 100 || last === 1000 || !zahl) cur += v;
      else if (last >= 20 && last <= 90 && last % 10 === 0 && v > 0 && v < 10 && w[i - 1] !== 'hundred') cur += v;
      else return null;
      zahl = true; last = v; und = false;
    }
    return zahl ? sum + cur : null;
  };
  W.liesOrdnung = function (text) {
    const w = glatt(text).replace(/^the /, '').split(' ');
    const letztes = w[w.length - 1];
    let i = ORD.indexOf(letztes);
    if (i > 0) { if (w.length === 1) return i; if (w.length === 2 && i < 10 && WERT[w[0]] >= 20) return WERT[w[0]] + i; return null; }
    i = ORDZ.indexOf(letztes);
    return i > 0 && w.length === 1 ? i * 10 : null;
  };
  const STD = {};
  EINS.slice(1, 13).forEach((w, i) => { STD[w] = (i + 1) % 12; });
  /** Uhrzeit in Worten → Minuten 0 … 719 | null */
  W.liesUhr = function (text) {
    let s = glatt(text).replace(/^(it's|it is|its) /, '').replace(/^at /, '').replace(/ (in the (morning|afternoon|evening)|at night|am|pm|a\.m|p\.m)$/, '').replace(/ sharp$/, '');
    if (s === 'midnight' || s === 'noon' || s === 'midday') return 0;
    let m = /^(\w+)(?: o'? ?clock)?$/.exec(s);
    if (m && m[1] in STD) return STD[m[1]] * 60;
    s = s.replace(/ o'? ?clock$/, '');
    m = /^half (?:past |after )?(\w+)$/.exec(s); // „half six“ ist im britischen Alltag 6:30
    if (m) return m[1] in STD ? STD[m[1]] * 60 + 30 : null;
    m = /^(.+?)(?: minutes?)? (past|after|to|before|till|of) (\w+)$/.exec(s);
    if (m) {
      const x = m[1].replace(/^a /, '') === 'quarter' ? 15 : W.liesZahl(m[1]);
      if (x === null || x < 1 || x > 30 || !(m[3] in STD)) return null;
      return (STD[m[3]] * 60 + (/past|after/.test(m[2]) ? x : -x) + 720) % 720;
    }
    m = /^(\w+) (.+)$/.exec(s);
    if (m && m[1] in STD) { const o = /^(oh|o) (\w+)$/.exec(m[2]), x = o ? W.liesZahl(o[2]) : W.liesZahl(m[2]); if (x !== null && x < 60 && (o ? x < 10 && x > 0 : x > 9)) return STD[m[1]] * 60 + x; }
    return null;
  };
  const monat = (w) => D.monate.find((x) => x.toLowerCase() === w);
  /** 'the third of May', 'May the third', 'May third' → [3, 'May'] | null */
  W.liesDatum = function (text) {
    const s = glatt(text).replace(/^(it's|it is) /, '').replace(/^on /, '');
    let m = /^(?:the )?(.+?) (?:of )?(\w+)$/.exec(s);
    if (m && monat(m[2])) { const n = W.liesOrdnung(m[1]); if (n) return [n, monat(m[2])]; }
    m = /^(\w+) (?:the )?(.+)$/.exec(s);
    if (m && monat(m[1])) { const n = W.liesOrdnung(m[2]); if (n) return [n, monat(m[1])]; }
    return null;
  };

  /* ======================= Wortschatz nachschlagen ======================= */
  const lex = new Map();
  const merke = (en, de) => { const k = glatt(en); if (!lex.has(k)) lex.set(k, { en, de }); };
  D.woerter.forEach((w) => merke(w.en, w.de));
  Object.keys(D.glossar).forEach((k) => merke(k, D.glossar[k]));
  D.falsche.forEach((f) => merke(f.fr, f.heisst));
  D.falsche.forEach((f) => { if (f.en) merke(f.en, f.de); });
  D.mehrzahl.forEach((m) => merke(m.en, m.de));
  /** Bedeutung eines englischen Worts der Station: „jacket“ → 'Jacke' | null */
  W.heisst = (en) => { const x = lex.get(glatt(en)); return x ? x.de : null; };
  const satzHeisst = (en) => { const x = lex.get(glatt(en)); return x ? `„${x.en}“ heißt „${x.de}“.` : null; };
  W.satzHeisst = satzHeisst;

  /* ======================= Verben beugen (nur für diese Station) ======================= */
  W.beugen = function (verb, form) {
    const t = verb.split(' '), v = t[0], rest = t.slice(1).join(' ');
    let x = v;
    if (form === 's') x = v === 'have' ? 'has' : /(s|x|sh|ch|o)$/.test(v) ? v + 'es' : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + 'ies' : v + 's';
    if (form === 'i') x = /[^e]e$/.test(v) ? v.slice(0, -1) + 'ing' : /^(get|put|hop|set|cut|run|swim)$/.test(v) ? v + v.slice(-1) + 'ing' : v + 'ing';
    return rest ? x + ' ' + rest : x;
  };
  W.verbform = (verb, form) => { const f = glatt(form); return f === verb ? 'b' : f === W.beugen(verb, 's') ? 's' : f === W.beugen(verb, 'i') ? 'i' : null; };

  /* ======================= Schreibfehler benennen ======================= */
  const abstand = (a, b) => { // Damerau-Levenshtein (nur benachbarte Tausche)
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 0; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  };
  W.abstand = abstand;
  /** Was ist an „ist“ gegenüber „soll“ falsch? (Abstand 1 oder 2; beide klein geschrieben, roh = Eingabe) */
  W.schreibfehler = function (ist, soll, roh) {
    const zeig = roh && roh.length === ist.length ? roh : ist; // so, wie es eingetippt ist (Groß- und Kleinbuchstaben)
    if (ist.length === soll.length + 1 && ist.startsWith(soll)) return 'Fast! Ganz am Ende ist ein Buchstabe zu viel.';
    const n = abstand(ist, soll);
    let i = 0;
    while (i < ist.length && ist[i] === soll[i]) i++;
    const bis = i >= 2 && i < ist.length ? ` Bis „${zeig.slice(0, i)}“ stimmt es.` : '';
    if (n !== 1) return 'Das Wort ist fast richtig geschrieben, aber zwei Stellen stimmen noch nicht.' + bis;
    if (ist.length === soll.length) {
      if (ist[i] === soll[i + 1] && ist[i + 1] === soll[i] && ist.slice(i + 2) === soll.slice(i + 2)) return 'Fast! Zwei Buchstaben nebeneinander sind vertauscht.' + bis;
      return 'Fast! Ein Buchstabe stimmt nicht.' + bis;
    }
    if (ist.length < soll.length) return soll[i] === soll[i - 1] || soll[i] === soll[i + 1] ? 'Fast! Ein Buchstabe muss doppelt stehen.' : 'Fast! Ein Buchstabe fehlt.' + (i < ist.length ? bis : '');
    return ist[i] === ist[i - 1] || ist[i] === ist[i + 1] ? 'Fast! Ein Buchstabe steht doppelt, gehört aber nur einmal hin.' : 'Fast! Ein Buchstabe ist zu viel.' + bis;
  };

  /* ======================= Prüfen ======================= */
  const VOKAL = (w) => (/^(hour|honest|heir)/.test(w) ? true : /^(uni|use|euro|one|u[ks]\b)/.test(w) ? false : /^[aeiou]/.test(w));
  W.an = (w) => (VOKAL(glatt(w)) ? 'an' : 'a');
  const mehr = (w) => { const m = D.mehrzahl.find((x) => x.en === w); return m ? m.pl : /(s|x|sh|ch)$/.test(w) ? w + 'es' : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : w + 's'; };
  W.mehrzahlVon = mehr;
  /** Wörter, die es nur in der Mehrzahl gibt */
  const NUR_MEHRZAHL = ['clothes', 'glasses', 'sunglasses', 'trousers', 'tights', 'shorts', 'pyjamas', 'scissors', 'swimming trunks'];
  /** Einzahl zu einer Mehrzahl: „matches“ → 'match', „loaves“ → 'loaf' (die Falschformen „matche“ und „loave“ sind keine Einzahl) */
  W.einzahlVon = (pl) => { const m = D.mehrzahl.find((x) => x.pl === pl); return m ? m.en : /[^aeiou]ies$/.test(pl) ? pl.slice(0, -3) + 'y' : /(s|x|sh|ch)es$/.test(pl) || /(potato|tomato|hero)es$/.test(pl) ? pl.slice(0, -2) : pl.replace(/s$/, ''); };
  const OK = { ok: true, code: 'ok', why: null };
  const nein = (code, why) => ({ ok: false, code, why });

  /** Codes, die nur einen Hinweis geben und keinen Fehlversuch kosten */
  W.HINWEIS = ['leer', 'ziffern', 'zuviel'];
  /** Eingabe ohne die Wörter, die vor oder nach der Lücke schon dastehen („cross the road“ in „___ the road“ → „cross“) | null */
  function ohneNachbarn(f, n) {
    for (const v of (f.vorn || []).map(glatt)) if (n.startsWith(v + ' ')) return n.slice(v.length + 1);
    for (const d of (f.danach || []).map(glatt)) {
      const w = d.split(' ').filter(Boolean);
      for (let k = w.length; k > 0; k--) { const e = ' ' + w.slice(0, k).join(' '); if (n.length > e.length && n.endsWith(e)) return n.slice(0, -e.length); }
    }
    return null;
  }

  function wort(f, eingabe) {
    const roh = String(eingabe == null ? '' : eingabe).trim();
    let n = glatt(roh);
    if (!n) return nein('leer', 'Tippe erst deine Antwort ein.');
    const gut = [f.a].concat(f.auch || []).map(glatt);
    if (gut.includes(n)) {
      if (f.gross && !/^[A-Z]/.test(roh)) return nein('gross', 'Das Wort stimmt. Wochentage und Monate schreibt man im Englischen aber immer groß.');
      return OK;
    }
    if (/\d/.test(n)) return nein('ziffern', 'Schreibe die Zahl bitte als englisches Wort.');
    const allein = ohneNachbarn(f, n);
    if (allein) {
      const r = wort(Object.assign({}, f, { vorn: null, danach: null }), allein);
      return r.ok ? nein('zuviel', `„${allein}“ passt. Schreibe aber nur dieses Wort in die Lücke, der Rest steht schon da.`) : r;
    }
    if (gut.includes('the ' + n)) return nein('artikel', 'Das Wort stimmt. Vor diesem Namen steht im Satz aber noch „the“.');
    const m = /^(a|an|the|some|to|my) (.+)$/.exec(n);
    if (m && gut.includes(m[2])) {
      if (f.davor != null) return nein('artikel', `Das Wort stimmt, aber „${m[1]}“ passt vor der Lücke nicht. Lies den ganzen Satz noch einmal.`);
      if (m[1] === 'the' || m[1] === 'my') return f.verb ? nein('artikel', 'Vor einem Verb steht kein Artikel.') : OK;
      if (m[1] === 'to') return f.verb ? OK : nein('artikel', '„to“ steht nur vor einem Verb. Hier ist kein Verb gesucht.');
      if (f.verb) return nein('artikel', 'Vor einem Verb steht kein Artikel.');
      const art = f.art || 'n';
      if (m[1] === 'some') return /^(p|u|uk)$/.test(art) ? OK : nein('artikel', '„some“ steht vor der Mehrzahl oder vor Dingen, die man nicht zählt. Lass es hier weg.');
      if (art === 'p') return nein('artikel', `Das Wort stimmt, aber es steht in der Mehrzahl. Davor passt kein „${m[1]}“.`);
      if (art === 'u') return nein('artikel', `Das Wort stimmt, aber man kann es im Englischen nicht zählen. Davor passt kein „${m[1]}“.`);
      if (art === 'e' || art === 'x') return nein('artikel', `Das Wort stimmt, aber davor steht kein „${m[1]}“.`);
      if (W.an(m[2]) === m[1]) return OK;
      return nein('artikel', m[1] === 'a' ? 'Das Wort stimmt, aber der Artikel nicht: Vor einem Selbstlaut (a, e, i, o, u) wird aus „a“ ein „an“.' : 'Das Wort stimmt, aber der Artikel nicht: „an“ steht nur vor einem gesprochenen Selbstlaut.');
    }
    if (m && m[1] !== 'to') n = m[2]; // Fehler am Wort selbst erklären
    const eng = (s) => s.replace(/[ ']/g, '');
    const zus = gut.find((g) => eng(g) === eng(n));
    if (zus) return nein('trennung', zus.replace(/[^ ]/g, '').length > n.replace(/[^ ]/g, '').length ? 'Die Buchstaben stimmen. Man schreibt es aber getrennt (oder mit Bindestrich).' : zus.includes("'") !== n.includes("'") ? 'Die Buchstaben stimmen, aber prüfe den Apostroph (’).' : 'Die Buchstaben stimmen. Man schreibt es aber zusammen, ohne Lücke.');
    const eigen = f.falsch && Object.keys(f.falsch).find((k) => glatt(k) === n);
    if (eigen) return nein('falsch', f.falsch[eigen]);
    if ((f.de || []).some((x) => glatt(x) === n)) return nein('deutsch', 'Das ist das deutsche Wort. Gesucht ist das englische.');
    const a = glatt(f.a);
    if ((!f.art || f.art === 'n') && !f.verb && !f.mehrzahl && (n === mehr(a) || (n === a + 's' && !gut.includes(n)))) return nein('mehrzahl', n === mehr(a) ? 'Das ist die Mehrzahl. Gesucht ist hier die Einzahl.' : 'Gesucht ist hier die Einzahl, also ohne s am Ende.');
    if (f.art === 'p' && n + 's' === a && NUR_MEHRZAHL.includes(a)) return nein('einzahl', 'Dieses Wort steht im Englischen immer in der Mehrzahl.');
    if (f.art === 'p' && !NUR_MEHRZAHL.includes(a) && n === W.einzahlVon(a)) return nein('einzahl', 'Das ist die Einzahl. Gesucht ist hier die Mehrzahl.');
    if ((f.art === 'u' || f.art === 'uk') && n === a + 's') return nein('mehrzahl', 'Dieses Wort steht hier ohne s am Ende.');
    const dg = f.diagnose && f.diagnose(n);
    if (dg) return nein('wendung', dg);
    const h = satzHeisst(n);
    if (h) return nein('anderes', h + (f.de && f.de.length ? (glatt(f.de[0]) === a ? ' Gesucht ist etwas anderes.' : ` Gesucht ist „${f.de[0]}“.`) : ' Das passt hier nicht.'));
    const nah = gut.map((g) => [abstand(n, g), g]).sort((x, y) => x[0] - y[0])[0];
    if (nah[0] === 1 && nah[1].length > 2) return nein('schreibung', W.schreibfehler(n, nah[1], m && m[1] !== 'to' ? null : roh));
    if (nah[0] === 2 && nah[1].length > 5) return nein('schreibung', W.schreibfehler(n, nah[1], m && m[1] !== 'to' ? null : roh));
    return nein('anders', f.anders || 'Das ist nicht das gesuchte Wort.');
  }

  /* typische Fehler bei Zahlwörtern: falsche Form → Regel */
  const ZF = [
    [/\bfourty\b/, 'four und fourteen haben ein u, das Wort für 40 hat keines.'], [/\bforteen\b/, 'Bei der 14 bleibt „four“ mit u stehen.'], [/\bfiveteen\b/, 'Bei 15 wird aus „five“ die Silbe „fif“.'], [/\bfivety\b/, 'Bei 50 wird aus „five“ die Silbe „fif“.'],
    [/\bthreeteen\b|\bthreety\b/, 'Bei 13 und 30 wird aus „three“ die Silbe „thir“.'], [/\btwoty\b|\btwenteen\b/, 'Bei 20 heißt die erste Silbe „twen“.'], [/\beightteen\b|\beightty\b/, 'eight endet schon auf t: Bei 18 und 80 kommt kein zweites t dazu.'], [/\beigth?\b(?!h)/, 'Bei „eight“ kommt erst g, dann h, dann t.'],
    [/\bnineth\b/, 'Bei der Ordnungszahl zu 9 fällt das e weg.'], [/\bfiveth\b/, 'Aus „five“ wird bei der Ordnungszahl „fif…“.'], [/\btwelveth\b|\btwelvth\b/, 'Aus „twelve“ wird bei der Ordnungszahl „twelf…“.'], [/\beightth\b/, 'eight endet schon auf t: Es kommt nur noch ein h dazu.'],
    [/\boneth\b|\bthreeth\b|\btwoth\b/, 'Die Ordnungszahlen zu 1, 2 und 3 haben eigene Formen ohne „th“ am Ende.'], [/ty(th|eth)\b/, 'Bei den Zehnern wird aus y die Endung „ieth“.'], [/\bhundert\b/, 'Das ist das deutsche Wort. Im Englischen endet es auf „red“.'], [/\btousand\b|\btausend\b/, 'Mit th am Anfang und d am Ende.'],
  ];
  const zahlwortListe = EINS.concat(ZEHN.filter(Boolean), ['hundred', 'thousand', 'and', 'a']);
  const ordListe = zahlwortListe.concat(ORD.slice(1), ORDZ.filter(Boolean));
  const uhrListe = zahlwortListe.concat(['half', 'past', 'to', 'quarter', "o'clock", 'minutes', 'oh', 'after', 'before', 'at', "it's", 'it', 'is']);
  /** erstes unbekanntes Wort: Regel oder nächstes bekanntes Wort; bei gleichem Abstand gilt das Wort aus der Lösung („fifteent“ → fifteenth, nicht fifteen) */
  function tippfehler(n, liste, soll) {
    const r = ZF.find((x) => x[0].test(n));
    if (r) return r[1];
    const x = n.split(' ').find((w) => !liste.includes(w));
    if (!x) return null;
    const ziel = glatt(soll || '').split(' '), nah = liste.map((w) => [abstand(x, w), w]).sort((p, q) => p[0] - q[0] || ziel.includes(q[1]) - ziel.includes(p[1]))[0];
    return (nah[0] <= 2 && x.length > 2) || (nah[0] === 1 && x.length === 2) ? `„${x}“ ist noch nicht richtig geschrieben. ` + W.schreibfehler(x, nah[1]) : `„${x}“ passt hier nicht.`;
  }
  const nurZiffern = (n) => /\d/.test(n);

  const SORTEN = {
    wort,
    zahl(f, e) {
      const n = glatt(e);
      if (!n) return nein('leer', 'Tippe erst deine Antwort ein.');
      if (f.ziffern) { // Zahl in Ziffern gefragt; das Zahlwort gilt auch
        const v = /^\d+$/.test(n.replace(/[ ,]/g, '')) ? Number(n.replace(/[ ,]/g, '')) : W.liesZahl(n);
        if (v === f.wert) return OK;
        if (v !== null && String(v).split('').sort().join('') === String(f.wert).split('').sort().join('')) return nein('wert', 'Die Ziffern stimmen, aber ihre Reihenfolge nicht. Im Englischen kommt der Zehner immer vor dem Einer.');
        return nein('wert', v === null ? 'Schreibe die Zahl mit Ziffern, zum Beispiel 27.' : f.falschwert || 'Die Zahl stimmt noch nicht. Lies das Zahlwort Stück für Stück.');
      }
      if (nurZiffern(n)) return nein('ziffern', 'Schreibe die Zahl bitte als englisches Wort.');
      const v = W.liesZahl(n);
      if (v === f.wert) return OK;
      if (v !== null) {
        if (v >= 10 && v < 100 && f.wert < 100 && v % 10 && Math.floor(v / 10) === f.wert % 10 && v % 10 === Math.floor(f.wert / 10)) return nein('dreher', `Das ist ${v}. Im Englischen nennt man zuerst den Zehner, dann den Einer.`);
        if (v < 10 && f.wert === v * 10 && !f.falschwert) return nein('zehner', `Das ist nur ${v}. Die Zehner erkennt man an der Endung „-ty“.`);
        if ((f.wert > 12 && v === f.wert * 10 - 100 && v < 100) || (v > 12 && f.wert === v * 10 - 100 && f.wert < 100)) return nein('teenty', `Das ist ${v}. „-teen“ steht für 13 bis 19, „-ty“ für die Zehner.`);
        return nein('wert', `Du hast ${v} geschrieben. ` + (f.falschwert || `Gesucht ist ${f.wert}.`));
      }
      const t = tippfehler(n, zahlwortListe, W.zahl(f.wert));
      if (t) return nein('schreibung', t);
      return nein('anders', W.zahl(f.wert).includes('hundred') ? 'So lässt sich die Zahl nicht lesen. Baue sie so: Hunderter, „and“, Zehner, Einer.' : 'So lässt sich die Zahl nicht lesen. Erst der Zehner, dann der Einer.');
    },
    ordnung(f, e) {
      const n = glatt(e);
      if (!n) return nein('leer', 'Tippe erst deine Antwort ein.');
      if (nurZiffern(n)) return nein('ziffern', 'Schreibe die Ordnungszahl bitte als englisches Wort.');
      const v = W.liesOrdnung(n);
      if (v === f.wert) return OK;
      if (v !== null) return nein('wert', `Das ist ${W.kurzOrdnung(v)}, gesucht ist ${W.kurzOrdnung(f.wert)}.`);
      if (W.liesZahl(n) === f.wert) return nein('grundzahl', 'Das ist die Grundzahl (wie viele?). Gesucht ist die Ordnungszahl (der wievielte?).');
      if (W.liesZahl(n) !== null) return nein('grundzahl', `Das ist die Grundzahl ${W.liesZahl(n)}. Gesucht ist eine Ordnungszahl (der wievielte?).`);
      return nein('schreibung', tippfehler(n.replace(/^the /, ''), ordListe, W.ordnung(f.wert)) || 'Nur der letzte Teil bekommt die Endung der Ordnungszahl, der Zehner davor bleibt unverändert.');
    },
    uhr(f, e) {
      const n = glatt(e);
      if (!n) return nein('leer', 'Tippe erst deine Antwort ein.');
      if (nurZiffern(n)) return nein('ziffern', 'Schreibe die Uhrzeit bitte mit englischen Wörtern.');
      const v = W.liesUhr(n);
      if (v === f.wert) return v % 60 && /o'? ?clock/.test(n) ? nein('oclock', 'Die Uhrzeit stimmt. „o’clock“ steht aber nur bei vollen Stunden. Lass es hier weg.') : OK;
      if (v === null) return nein('schreibung', tippfehler(n, uhrListe, W.uhr(f.wert)) || 'So kann ich die Uhrzeit nicht lesen. Baue sie so: Minuten, dann „past“ oder „to“, dann die Stunde.');
      const m = f.wert % 60, h = Math.floor(f.wert / 60);
      if (m === 30 && v === (f.wert + 60) % 720) return nein('halb', `Das ist ${W.digital(v)} Uhr. „half past“ zählt von der vollen Stunde an, die schon vorbei ist. Im Deutschen nennt man die nächste.`);
      if (v % 60 === (60 - m) % 60 && m && m !== 30) return nein('topast', `Das ist ${W.digital(v)} Uhr. „past“ heißt „nach“, „to“ heißt „vor“.`);
      if (m > 30 && v === (h * 60 + m - 60 + 720) % 720) return nein('stunde', `Das ist ${W.digital(v)} Uhr. Bei „to“ nennt man die nächste volle Stunde.`);
      return nein('wert', `Das ist ${W.digital(v)} Uhr. ` + (f.falschwert || 'Schau noch einmal genau hin.'));
    },
    tag(f, e) {
      const s = String(e == null ? '' : e).trim().replace(/^(on|in) /i, '').replace(/^(it’s|it's|it is) (on |in )?/i, '');
      const r = wort(Object.assign({}, f, { sorte: 'wort', gross: true, art: 'e' }), s);
      if (r.code === 'anderes' && f.falschwert) r.why = `${satzHeisst(s) || ''} ${f.falschwert}`.trim();
      return r;
    },
    datum(f, e) {
      const n = glatt(e);
      if (!n) return nein('leer', 'Tippe erst deine Antwort ein.');
      if (nurZiffern(n)) return nein('ziffern', 'Schreibe das Datum bitte ganz mit Wörtern.');
      const v = W.liesDatum(n), roh = String(e);
      if (v && v[0] === f.wert[0] && v[1] === f.wert[1] && !/ of /.test(n) && n.endsWith(v[1].toLowerCase())) return nein('of', 'Tag und Monat stimmen. Schreibt man den Tag zuerst, fehlt vor dem Monat noch „of“.');
      if (v && v[0] === f.wert[0] && v[1] === f.wert[1]) return roh.includes(v[1]) ? OK : nein('gross', 'Fast! Monatsnamen schreibt man im Englischen immer groß.');
      if (v) return nein('wert', v[1] !== f.wert[1] ? `„${v[1]}“ heißt „${W.heisst(v[1])}“.` : `Das ist der ${v[0]}., gesucht ist der ${f.wert[0]}.`);
      const teile = n.split(' '), mon = teile.find((w) => monat(w));
      if (!mon) return nein('schreibung', 'Den Monatsnamen kann ich nicht lesen. Prüfe seine Schreibung.');
      const rest = teile.filter((w) => w !== mon && !['the', 'of', 'on'].includes(w)).join(' ');
      if (W.liesZahl(rest) === f.wert[0]) return nein('grundzahl', 'Beim Datum steht im Englischen die Ordnungszahl (der dritte, nicht drei).');
      return nein('schreibung', (rest && tippfehler(rest, ordListe, W.ordnung(f.wert[0]))) || 'Baue das Datum so: the + Ordnungszahl + of + Monat.');
    },
  };
  W.pruefe = (feld, eingabe) => SORTEN[feld.sorte || 'wort'](feld, eingabe);
})();
