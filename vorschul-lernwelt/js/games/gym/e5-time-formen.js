/* ==========================================================================
   Station „Time Machine 5“ (E5.3, Klasse 5): gültige Formen, typische Falschformen und die Erklärung zu einer falschen Form (ohne Oberfläche).
   Vorher laden: e5-time-daten.js.

   Gesuchte Form (Ziel) z = { v: 'feed', z: 'pres' | 'prog' | 'past', p: 1..6, neg, teil, s: { t: 'Emma', pr: 'she' }, grund }
     teil  'voll' ganze Verbform (feeds, is feeding, didn't feed)      'aux' nur das Hilfsverb vor der Person (does, is, did, was)
           'haupt' nur das Verb danach (feed, feeding)                 'kurz' Kurzantwort (No, she ___.)    'neg' nur das verneinte Hilfsverb (doesn't)
     grund deutscher Satz: woran man die Zeit erkennt („every day“ sagt …)
   LT.gym.e5time.form = { formen(z), gilt(z, eingabe), diagnose(z, eingabe) → { code, text }, falschS, falschIng, falschPast, norm, name, … }
   Angenommen werden Lang- und Kurzform (is not, isn't, 's not), jeder Apostroph (' ’ ‘ ´ `), groß und klein, britische und amerikanische
   Schreibung (travelling, traveling) und beide Formen bei learned/learnt, dreamed/dreamt … Wer die Person mitschreibt (she plays), wird verstanden.
   ========================================================================== */
(function () {
  'use strict';
  const T = window.LT.gym.e5time;
  const D = T.daten;
  const F = (T.form = {});

  const NAME = (F.name = { pres: 'simple present', prog: 'present progressive', past: 'simple past' });
  const uniq = (l) => Array.from(new Set(l));
  F.verb = (v) => D.verben[v];
  F.norm = (s) => String(s == null ? '' : s).replace(/[’‘´`′ʼ＇]/g, "'").replace(/\s+/g, ' ').replace(/ ?' ?(?=(s|re|m|t)\b)/g, "'").trim().toLocaleLowerCase('en').replace(/[\s.,;:!?]+$/, '').replace(/\bpractic(?=(e|es|ed|ing)\b)/g, 'practis').replace(/\bneighbor(?=(s|'s|s')?\b)/g, 'neighbour').replace(/\bmom(?=('s)?\b)/g, 'mum');
  const BE = { pres: (p) => (p === 1 ? 'am' : p === 3 ? 'is' : 'are'), past: (p) => (p === 1 || p === 3 ? 'was' : 'were') };
  const KURZ = { am: "'m", is: "'s", are: "'re" };
  F.be = (zeit, p) => BE[zeit](p);
  F.doForm = (zeit, p) => (zeit === 'past' ? 'did' : p === 3 ? 'does' : 'do');

  /* ---------------- gültige Formen, die erste wird gezeigt ---------------- */
  const nicht = (aux) => (aux === 'am' ? ['am not'] : [aux + "n't", aux + ' not']);
  F.formen = function (z) {
    const teil = z.teil || 'voll';
    if (z.v === 'be') { // was, were (Vollverb)
      const b = BE.past(z.p);
      return z.neg ? nicht(b) : [b];
    }
    const V = F.verb(z.v);
    if (z.z === 'prog') {
      const b = BE.pres(z.p);
      if (teil === 'aux') return [b];
      if (teil === 'haupt') return V.ing.slice();
      const hilfe = z.neg || teil === 'kurz' || teil === 'neg' ? nicht(b).concat(z.s ? [KURZ[b] + ' not'] : []) : [b].concat(z.s ? [KURZ[b]] : []);
      return teil === 'kurz' || teil === 'neg' ? hilfe : [].concat(...hilfe.map((h) => V.ing.map((i) => h + ' ' + i)));
    }
    const d = F.doForm(z.z, z.p);
    if (teil === 'aux') return [d];
    if (teil === 'haupt') return [z.v];
    if (teil === 'kurz' || teil === 'neg') return nicht(d);
    if (z.neg) return nicht(d).map((h) => h + ' ' + z.v);
    return z.z === 'past' ? V.past.slice() : [z.p === 3 ? V.s : z.v];
  };
  /** Eingabe säubern: Wer die Person noch einmal schreibt, meint dasselbe (she plays, she's playing). */
  const PERSON = { 1: ['i'], 2: ['you'], 3: ['he', 'she', 'it'], 4: ['we'], 5: ['you'], 6: ['they'] };
  function kern(z, g) {
    let x = F.norm(g);
    if (z.s) uniq([z.s.t, z.s.pr].concat(PERSON[z.p]).filter(Boolean).map((s) => s.toLocaleLowerCase('en'))).forEach((s) => { if (x.startsWith(s + ' ') || x.startsWith(s + "'")) x = x.slice(s.length).trim(); });
    return x;
  }
  F.kern = kern;
  F.lang = (g) => lang(F.norm(g));
  F.gilt = (z, g) => F.formen(z).includes(kern(z, g));

  /* ---------------- Schreibregeln und typische Falschformen ---------------- */
  const VOK = /[aeiou]/;
  F.artS = (v) => (v === 'have' ? 'have' : /[^aeiou]y$/.test(v) ? 'ies' : /(s|x|ch|sh|o)$/.test(v) ? 'es' : /[aeiou]y$/.test(v) ? 'vokal-y' : 's');
  F.artIng = (v) => { const i = F.verb(v).ing[0]; return i === v + 'ing' ? 'nur' : /ie$/.test(v) ? 'ie' : i === v.slice(0, -1) + 'ing' ? 'e' : 'doppelt'; };
  F.artEd = (v) => { const p = F.verb(v).past[0]; return /[^aeiou]y$/.test(v) ? 'ied' : p === v + 'd' ? 'd' : p === v + 'ed' ? (/y$/.test(v) ? 'vokal-y' : 'nur') : 'doppelt'; };
  const REGEL = {
    s: { have: 'Das Verb „have“ ist bei he, she, it unregelmäßig und wird kürzer.', ies: 'Vor dem y steht ein Konsonant: Aus y wird ie, dann kommt das -s.', es: 'Nach s, x, ch, sh und o kommt -es.', 'vokal-y': 'Vor dem y steht ein Vokal: Das y bleibt, es kommt nur ein -s dazu, ohne Apostroph.', s: 'Hier kommt nur ein -s ans Verb, sonst ändert sich nichts. Ein Apostroph gehört nicht hin.' },
    ing: { nur: 'Hier ändert sich am Verb nichts: einfach -ing anhängen.', e: 'Das stumme -e am Ende fällt vor -ing weg.', ie: 'Aus -ie wird vor -ing ein y.', doppelt: 'Kurzer, betonter Vokal und nur ein Konsonant am Ende: Der Konsonant wird verdoppelt.' },
    ed: { nur: 'Hier ändert sich am Verb nichts: einfach -ed anhängen.', d: 'Endet das Verb auf -e, kommt nur ein -d dazu.', 'vokal-y': 'Vor dem y steht ein Vokal: Das y bleibt, einfach -ed anhängen.', ied: 'Vor dem y steht ein Konsonant: Aus y wird -ied.', doppelt: 'Kurzer, betonter Vokal und nur ein Konsonant am Ende: Der Konsonant wird verdoppelt.' },
  };
  F.regelS = (v) => REGEL.s[F.artS(v)];
  const BRITISCH = 'Britisch wird das l verdoppelt, amerikanisch nicht: Beides ist richtig.'; // travelling, traveling
  F.regelIng = (v) => (F.verb(v).ing.length > 1 && F.artIng(v) === 'doppelt' ? BRITISCH : REGEL.ing[F.artIng(v)]);
  F.regelEd = (v) => (F.verb(v).reg && F.verb(v).past.length > 1 && F.artEd(v) === 'doppelt' ? BRITISCH : REGEL.ed[F.artEd(v)]);
  const letzter = (v) => v[v.length - 1];
  const ohne = (liste, gut) => uniq(liste).filter((x) => x && !gut.includes(x));
  F.falschS = function (v) {
    const a = F.artS(v), l = a === 'have' ? ['haves', "have's"] : a === 'ies' ? [v + 's', v + 'es', v + "'s"] : a === 'es' ? [v + 's', v + "'s", v + 'ies']
      : a === 'vokal-y' ? [v.slice(0, -1) + 'ies', v + 'es', v + "'s"] : /e$/.test(v) ? [v + "'s", v.slice(0, -1) + 's', v + 'es'] : [v + 'es', v + "'s", v + 'ies'];
    return ohne(l, [F.verb(v).s, v]);
  };
  F.falschIng = function (v) {
    const a = F.artIng(v), c = letzter(v), st = v.slice(0, -1);
    const l = a === 'e' ? [v + 'ing', st + letzter(st) + 'ing'] : a === 'ie' ? [v + 'ing', v.slice(0, -1) + 'ing'] : a === 'doppelt' ? [v + 'ing', v + 'eing', v + c + 'eing']
      : c === 'y' ? [st + 'ing', st + 'iing', v + 'eing'] : VOK.test(c) ? [v + 'eing', st + 'ing'] : [v + c + 'ing', v + 'eing'];
    return ohne(l, F.verb(v).ing);
  };
  /** falsch geschriebenes simple past eines regelmäßigen Verbs */
  F.falschEd = function (v) {
    const V = F.verb(v), a = F.artEd(v), c = letzter(v), st = v.slice(0, -1);
    if (!V.reg) return [];
    const l = a === 'd' ? [v + 'ed', st + letzter(st) + 'ed'] : a === 'ied' ? [v + 'ed', st + 'yd', v + 'd'] : a === 'doppelt' ? [v + 'ed', v + 't', v + c + 'd']
      : a === 'vokal-y' ? [st + 'ied', v + 'd'] : VOK.test(c) ? [v + 'd', v + 'ied'] : [v + c + 'ed', v + 'd'];
    return ohne(l, V.past);
  };
  /** unregelmäßiges Verb mit -ed gebildet: goed, runned, maked, broked (nie mit doppeltem e) */
  F.mitEd = function (v) {
    const V = F.verb(v);
    if (V.reg) return [];
    const c = letzter(v), l = [/e$/.test(v) ? v + 'd' : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + 'ied' : V.ing[0] === v + c + 'ing' ? v + c + 'ed' : v + 'ed', /e$/.test(v) ? null : v + 'ed'];
    V.past.forEach((p) => { if (p !== v) l.push(p + (/e$/.test(p) ? 'd' : 'ed')); });
    return ohne(l, V.past.concat(v, V.pp || []));
  };
  const abstand = (a, b) => { // Tippfehler: Zahl der geänderten Buchstaben
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 0; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  };
  F.abstand = abstand;

  /* ---------------- eine Eingabe zerlegen ---------------- */
  const HILFE = ['do', 'does', 'did', 'am', 'is', 'are', 'was', 'were', 'be', 'have', 'has', 'had', 'will', 'can'];
  const lang = (g) => g.replace(/\bcan't\b/g, 'can not').replace(/n't\b/g, ' not').replace(/'s\b/g, ' is').replace(/'re\b/g, ' are').replace(/'m\b/g, ' am').replace(/\s+/g, ' ').trim();
  /** Welche Form des Verbs ist das Wort? → Liste aus base, s, ing, past, pp, fs, fing, fed, mited, pasts */
  function arten(v, w) {
    const V = F.verb(v), a = [];
    if (w === v) a.push('base');
    if (w === V.s) a.push('s');
    if (V.ing.includes(w)) a.push('ing');
    if (V.past.includes(w)) a.push('past');
    if (V.pp === w) a.push('pp');
    if (V.past.some((p) => p !== v && p + 's' === w)) a.push('pasts');
    if (!a.length) {
      if (F.falschS(v).includes(w)) a.push('fs');
      else if (F.falschIng(v).includes(w)) a.push('fing');
      else if (F.falschEd(v).includes(w)) a.push('fed');
      else if (F.mitEd(v).includes(w) || (!V.reg && w === v + 'ed')) a.push('mited');
    }
    return a;
  }
  function zerlege(v, g) {
    const roh = F.falschS(v).includes(g) ? [g] : lang(g).split(' ').filter(Boolean); // play's ist ein Schreibfehler, kein „play is“
    const neg = roh.some((w) => w === 'not' || w === 'no' || w === 'never'), w = roh.filter((x) => !['not', 'no', 'never'].includes(x));
    const last = w[w.length - 1];
    let haupt = null, hilfe = w;
    if (last && (!HILFE.includes(last) || (arten(v, last).length && !(v === 'do' && neg && w.length === 1 && roh[0] !== 'not')))) { /* nur „doesn't“ bei do: das Verb fehlt noch */ haupt = last; hilfe = w.slice(0, -1); }
    return { neg, haupt, hilfe, a: haupt ? arten(v, haupt) : [] };
  }

  /* ---------------- Erklärung zur falschen Form ---------------- */
  const wer = (z) => { const s = z.s; if (!s) return ''; if (!s.pr) return 'Nach „There“ zählt, was dahinter steht, hier ' + (z.p === 6 ? 'mehrere' : 'eins'); return s.t.toLocaleLowerCase('en') === s.pr.toLocaleLowerCase('en') ? `„${s.t}“` : `„${s.t}“ = ${s.pr}`; };
  F.wer = wer;
  const ZEITSATZ = { pres: 'Das simple present nimmst du, wenn etwas immer wieder oder immer so ist.', prog: 'Das present progressive nimmst du für das, was gerade jetzt passiert.', past: 'Das simple past nimmst du für das, was vorbei ist.' };
  F.zeitsatz = ZEITSATZ;
  const BILDUNG = {
    pres: 'So geht das simple present: Grundform, bei he, she, it mit -s. Bei der Verneinung don’t oder doesn’t und dann die Grundform.',
    prog: 'So geht das present progressive: am, is oder are, danach das Verb mit -ing.',
    past: 'So geht das simple past: -ed oder die gelernte Form, für alle Personen gleich. Bei der Verneinung didn’t und dann die Grundform.',
  };
  F.bildung = BILDUNG;
  const grund = (z) => z.grund || `Gefragt ist das ${NAME[z.z]}. ${ZEITSATZ[z.z]}`;
  const zeit = (z, name) => ({ code: 'zeit', text: `Das ist ${name}. ${grund(z)}` });
  const F_ = (code, text) => ({ code, text });

  F.diagnose = function (z, eingabe) {
    const teil = z.teil || 'voll', gut = F.formen(z), g = kern(z, eingabe);
    if (!g) return F_('leer', 'Hier fehlt noch die Verbform.');
    // Apostroph vergessen oder verrutscht (dont, does'nt, im playing, shes playing)
    const mitPerson = z.s && z.s.pr && teil === 'voll' ? gut.filter((x) => x[0] === "'").map((x) => z.s.pr.toLocaleLowerCase('en') + x) : [];
    if (gut.concat(mitPerson).some((x) => x.includes("'") && x.replace(/'/g, '') === g.replace(/'/g, '').replace(/ (?=nt\b)/g, ''))) return F_('apostroph', 'Fast! Achte auf den Apostroph: Er steht genau dort, wo in der Kurzform ein Buchstabe fehlt (not wird zu n’t, is wird zu ’s).');
    if (z.v === 'be') return diagBe(z, g);
    const V = F.verb(z.v), x = zerlege(z.v, g), hat = (...l) => l.some((k) => x.a.includes(k)), h = x.hilfe[0] || null;
    const istBe = (w) => ['am', 'is', 'are'].includes(w), warBe = (w) => w === 'was' || w === 'were', istDo = (w) => w === 'do' || w === 'does';

    /* nur das Hilfsverb vor der Person */
    if (teil === 'aux') {
      const w = lang(g).split(' ')[0], neg = / not\b/.test(' ' + lang(g));
      const art = istBe(w) ? 'be' : istDo(w) ? 'do' : w === 'did' ? 'did' : warBe(w) ? 'war' : null;
      if (!art) return F_('hilfsverb', z.z === 'prog' ? 'In dieser Frage steht vor der Person am, is oder are.' : `In dieser Frage steht vor der Person ein Hilfsverb: ${z.z === 'past' ? 'did' : 'do oder does'}.`);
      if (z.z === 'prog') {
        if (art === 'be' && !neg) return F_('be-person', `Die Form von be passt nicht zur Person: ${wer(z)}. I am, he/she/it is, we/you/they are.`);
        if (art === 'war') return zeit(z, 'Vergangenheit');
        if (art !== 'be') return F_('aux-art', 'Das Verb steht mit -ing da. Dazu gehört eine Form von be, nicht do, does oder did.');
      } else {
        if (art === 'be' || art === 'war') return F_('aux-art', `Das Verb steht in der Grundform da. Dazu gehört ${z.z === 'past' ? 'did' : 'do oder does'}, keine Form von be.`);
        if (z.z === 'pres' && art === 'did') return zeit(z, 'die Vergangenheit');
        if (z.z === 'past' && art === 'do') return zeit(z, 'Gegenwart');
        if (z.z === 'pres' && art === 'do' && !neg) return F_('do-person', `${wer(z)}: Bei he, she, it heißt es does, sonst do.`);
      }
      return F_('neg-zuviel', 'Die Frage ist nicht verneint.');
    }
    /* Kurzantwort: No, she doesn't. */
    if (teil === 'kurz') {
      const w = lang(g).split(' ')[0], neg = /\bnot\b/.test(lang(g)), soll = z.z === 'prog' ? F.be('pres', z.p) : F.doForm(z.z, z.p);
      if (!neg) return F_('neg-fehlt', 'Die Antwort beginnt mit No. Dann gehört not (n’t) in die Kurzantwort.');
      if (w === soll) return F_('kurz', 'Eine Kurzantwort hat kein Verb am Ende: nur das Hilfsverb aus der Frage mit not (n’t).');
      if (z.z === 'prog' ? istBe(w) : z.z === 'pres' && istDo(w)) return F_('kurz-person', `Das Hilfsverb passt nicht zur Person: ${wer(z)}.`);
      return F_('kurz-aux', 'Nimm in der Kurzantwort dasselbe Hilfsverb wie in der Frage.');
    }
    /* Verneinung in zwei Teilen: Emma ___ feed … */
    if (teil === 'neg') {
      const l = lang(g), w = l.split(' ')[0], art = istBe(w) || warBe(w) ? 'be' : istDo(w) || w === 'did' ? 'do' : null, soll = z.z === 'prog' ? F.be('pres', z.p) : F.doForm(z.z, z.p);
      if (!/\bnot\b/.test(l)) return F_('neg-fehlt', 'Der Satz ist verneint: Es fehlt not (n’t).');
      if (!art) return F_('hilfsverb', 'Vor dem Verb steht hier ein Hilfsverb mit not (n’t).');
      if (z.z === 'prog' ? art !== 'be' : art === 'be') return F_('aux-art', z.z === 'prog' ? 'Vor der -ing-Form steht eine Form von be mit not (n’t).' : `Vor der Grundform steht ${z.z === 'past' ? 'didn’t' : 'don’t oder doesn’t'}, keine Form von be.`);
      if (w === soll) return F_('zuviel', 'Hier gehört nur das Hilfsverb mit not (n’t) hin.');
      if (z.z === 'past') return zeit(z, 'die Gegenwart');
      if (w === 'did' || warBe(w)) return zeit(z, 'die Vergangenheit');
      return z.z === 'prog' ? F_('be-person', `Die Form von be passt nicht zur Person: ${wer(z)}. I am, he/she/it is, we/you/they are.`) : F_('do-person', `${wer(z)}: Bei he, she, it heißt es doesn’t, sonst don’t.`);
    }
    /* nur das Verb nach dem Hilfsverb */
    if (teil === 'haupt') {
      if (h || x.neg) return F_('doppelt', 'Das Hilfsverb steht schon im Satz. In die Lücke gehört nur das Verb.');
      if (z.z === 'prog') {
        if (hat('fing')) return F_('schreib-ing', 'Achte auf die Schreibung. ' + F.regelIng(z.v));
        if (hat('base', 's', 'past', 'pp', 'fs', 'fed', 'mited', 'pasts')) return F_('ing-fehlt', 'Nach am, is, are braucht das Verb die Endung -ing.');
      } else {
        const d = F.doForm(z.z, z.p);
        if (hat('s', 'fs')) return F_('doppel-s', z.z === 'past' ? `Die Vergangenheit steckt schon in „did“. Danach kommt die Grundform, ohne -s.` : `${d === 'does' ? 'Das -s steckt schon in „does“. ' : ''}Danach kommt die Grundform, ohne -s.`);
        if (hat('past', 'pp', 'fed', 'mited', 'pasts')) return F_('doppel-past', z.z === 'past' ? 'Die Vergangenheit steckt schon in „did“. Danach kommt die Grundform.' : `Nach „${d}“ kommt die Grundform, nicht die Vergangenheit.`);
        if (hat('ing', 'fing')) return F_('nach-do', `Nach „${d}“ kommt die Grundform, nicht die -ing-Form.`);
      }
      return wort(z, g, x);
    }

    /* ganze Verbform */
    if (!x.haupt) return x.hilfe.length ? F_('verb-fehlt', `Das Hilfsverb allein reicht nicht. Es fehlt noch eine Form von „${z.v}“.`) : F_('verb-fehlt', `Es fehlt eine Form von „${z.v}“.`);
    if (!x.a.length) return wort(z, g, x);
    if (x.hilfe.some((w) => !HILFE.includes(w)) || x.hilfe.length > 1) return F_('zuviel', 'In die Lücke gehört nur die Verbform, kein weiteres Wort.');
    if (z.neg && !x.neg) return F_('neg-fehlt', 'Der Satz soll verneint sein. Es fehlt not (n’t).');
    if (!z.neg && x.neg) return F_('neg-zuviel', 'Der Satz ist nicht verneint. Not gehört hier nicht hinein.');
    if (h === 'have' || h === 'has' || h === 'had' || h === 'will' || h === 'can') return zeit(z, 'eine andere Form');

    if (z.z === 'prog') {
      if (istBe(h)) {
        const pr = h === F.be('pres', z.p) ? '' : `Die Form von be passt nicht zur Person: ${wer(z)}. `;
        if (hat('ing')) return F_('be-person', pr + 'I am, he/she/it is, we/you/they are.');
        if (hat('fing')) return F_('schreib-ing', pr + 'Achte auf die Schreibung. ' + F.regelIng(z.v));
        return F_('ing-fehlt', pr + 'Nach am, is, are braucht das Verb die Endung -ing.');
      }
      if (warBe(h)) return zeit(z, 'Vergangenheit');
      if (!h && hat('ing', 'fing')) return F_('be-fehlt', `Vor der -ing-Form fehlt eine Form von be (am, is, are).${hat('fing') ? ' Prüfe auch die Schreibung. ' + F.regelIng(z.v) : ''}`);
      if ((h === 'do' || h === 'does' || h === 'did') && hat('ing', 'fing')) return F_('aux-art', 'Zur -ing-Form gehört eine Form von be, nicht do, does oder did.');
      if (h === 'did' || (!h && hat('past', 'pp', 'fed', 'mited', 'pasts') && !hat('base', 's'))) return zeit(z, 'die Vergangenheit');
      return zeit(z, 'das simple present');
    }

    if (z.z === 'pres') {
      if ((istBe(h) || warBe(h)) && hat('ing', 'fing')) {
        if (z.statisch) return F_('statisch', `„${z.v}“ hat hier keine Verlaufsform: Es ist ein Zustand, keine Tätigkeit. Darum simple present, auch wenn es gerade jetzt so ist.`);
        return zeit(z, istBe(h) ? 'das present progressive' : 'Vergangenheit');
      }
      if (istBe(h) || warBe(h)) return F_('be-zuviel', z.neg ? 'Verneint wird hier mit don’t oder doesn’t, nicht mit einer Form von be.' : 'Hier steht nur das Verb, ohne am, is, are davor.');
      if (h === 'did') return zeit(z, 'die Vergangenheit');
      if (z.neg) {
        if (!h) return F_('do-fehlt', 'Zum Verneinen brauchst du ein Hilfsverb: don’t oder doesn’t vor der Grundform.');
        if (h !== F.doForm('pres', z.p)) return F_('do-person', `${wer(z)}: Bei he, she, it heißt es doesn’t, sonst don’t.` + (hat('base') ? '' : ' Danach kommt die Grundform.'));
        if (hat('s', 'fs')) return F_('doppel-s', `${z.p === 3 ? 'Das -s steckt schon in „doesn’t“. ' : ''}Danach kommt die Grundform, ohne -s.`);
        return F_('nach-do', `Nach don’t oder doesn’t kommt die Grundform${hat('ing', 'fing') ? ', nicht die -ing-Form' : ''}.`);
      }
      if (h) return F_('do-zuviel', 'Ein zusätzliches Hilfsverb brauchst du nur für Fragen und Verneinungen. Hier steht nur das Verb.');
      if (hat('ing', 'fing')) return F_('ing-falsch', z.statisch ? `„${z.v}“ ist ein Zustand, keine Tätigkeit: keine -ing-Form.` : `Eine -ing-Form ohne am, is, are gibt es nicht als Verb im Satz. ${grund(z)}`);
      if (z.p === 3) {
        if (hat('base')) return F_('s-fehlt', `${wer(z)}: Bei he, she, it braucht das Verb im simple present ein -s.`);
        if (hat('fs')) return F_('schreib-s', 'Achte auf die Schreibung. ' + F.regelS(z.v));
      } else if (hat('s', 'fs')) return F_('s-zuviel', `${wer(z)}: Ein -s bekommt das Verb nur bei he, she, it.`);
      return zeit(z, 'die Vergangenheit');
    }

    /* simple past */
    if ((istBe(h) || warBe(h)) && hat('ing', 'fing')) return istBe(h) ? zeit(z, 'das present progressive') : F_('war-ing', `Das ist eine andere Form der Vergangenheit. Gesucht ist das simple past${z.neg ? ': didn’t und die Grundform' : ', ohne was oder were'}.`);
    if (istBe(h) || warBe(h)) return F_('be-zuviel', z.neg ? 'Verneint wird das simple past mit didn’t, nicht mit einer Form von be.' : 'Vor dem Verb steht im simple past keine Form von be.');
    if (z.neg) {
      if (!h) return F_('do-fehlt', 'Zum Verneinen brauchst du im simple past das Hilfsverb: didn’t vor der Grundform.');
      if (h !== 'did') return zeit(z, 'Gegenwart (don’t, doesn’t)');
      if (hat('past', 'fed', 'mited', 'pp', 'pasts')) return F_('doppel-past', 'Die Vergangenheit steckt schon in „didn’t“. Danach kommt die Grundform.');
      return F_('nach-do', 'Nach didn’t kommt die Grundform.');
    }
    if (h) return F_('do-zuviel', 'Ein zusätzliches Hilfsverb brauchst du nur für Fragen und Verneinungen. Hier steht nur das Verb in der Vergangenheit.');
    if (hat('pasts')) return F_('past-s', 'Im simple past gibt es kein -s bei he, she, it: Die Form ist für alle Personen gleich.');
    if (hat('mited')) return F_('unregel', `„${z.v}“ ist unregelmäßig: kein -ed. Diese Form musst du auswendig lernen.`);
    if (hat('fed')) return F_('schreib-ed', 'Achte auf die Schreibung. ' + F.regelEd(z.v));
    if (hat('pp') && !hat('base')) return F_('partizip', `Das ist die dritte Form von „${z.v}“ (für später). Gesucht ist die zweite Form, das simple past.`);
    if (hat('ing', 'fing')) return F_('ing-falsch', `Die -ing-Form allein ist keine Vergangenheit. ${grund(z)}`);
    return zeit(z, 'die Gegenwart');
  };

  function wort(z, g, x) {
    const w = x.haupt || g, V = F.verb(z.v), alle = [z.v, V.s].concat(V.ing, V.past);
    const nah = alle.map((f) => abstand(w, f)).reduce((a, b) => Math.min(a, b), 99);
    // erst nachsehen, ob es die richtige Form eines anderen Verbs ist (brought bei buy, fell bei feel): Das ist kein Schreibfehler
    const anders = Object.keys(D.verben).find((k) => k !== z.v && arten(k, w).some((a) => ['base', 's', 'ing', 'past', 'pp'].includes(a)));
    if (anders) return F_('anderes-verb', `„${w}“ gehört zu einem anderen Verb (${anders}). Hier brauchst du „${z.v}“.`);
    if (nah <= Math.max(1, Math.floor(w.length / 4))) return F_('tippfehler', `Schau genau auf die Buchstaben: „${w}“ ist nicht richtig geschrieben.`);
    return F_('unbekannt', `„${w}“ ist keine Form von „${z.v}“. ${BILDUNG[z.z]}`);
  }
  function diagBe(z, g) {
    const w = lang(g).split(' '), neg = w.includes('not'), f = w[0];
    if (['am', 'is', 'are', 'be'].includes(f)) return zeit(z, f === 'be' ? 'die Grundform' : 'die Gegenwart');
    if (f === 'did' || f === 'do' || f === 'does') return F_('be-did', 'Bei be brauchst du kein do, does oder did: Nimm was oder were.');
    if (f === 'was' || f === 'were') {
      if (f !== F.be('past', z.p)) return F_('was-were', `${wer(z)}. I, he, she, it: was. We, you, they: were.`);
      if (z.neg && !neg) return F_('neg-fehlt', 'Der Satz soll verneint sein. Es fehlt not (n’t).');
      if (!z.neg && neg) return F_('neg-zuviel', 'Der Satz ist nicht verneint.');
      return F_('zuviel', 'In die Lücke gehört nur was oder were.');
    }
    return F_('unbekannt', 'Gesucht ist eine Form von be in der Vergangenheit: was oder were.');
  }
})();
