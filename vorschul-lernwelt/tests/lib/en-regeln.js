/* Unabhängige Prüfung der englischen Aufgaben („English Corner“), ohne den Erzeuger zu benutzen:
   - eigenes Wörterbuch der Satzteile (von Hand getippt, NICHT aus LT.k4.ed.LEX)
   - eigene Regeln: Übereinstimmung von Subjekt und Verb (be, have got, do, can, Präsens -s, -ing), a/an, Mehrzahl nach Zahlwörtern, some/any, much/many,
     there is/are, in/on/at bei Zeitangaben, Pronomen und Possessiv zum Bezugswort, Satzbau (für „Wörter ordnen“: Nominalgruppen, Verbrahmen mit Sinnklassen)
   - eigener Zahlwort-Leser (Wort → Zahl), eigener Uhrzeit-Leser, eigene Datums-, Ordnungszahl-, Reihen-Regeln
   - eigene Klassifizierer für Fragen, Antworten und Sprechhandlungen (reguläre Ausdrücke)
   - Löser für Rätsel (Tabelle filtern)
   solveAll(t) liefert die Liste ALLER gültigen Antworten einer Aufgabe; die Prüfung verlangt genau eine, und sie muss t.a sein. */
'use strict';

/* ---------------- Wörterbuch (eigene Tippung) ---------------- */
const PRONS = { i: '1s', you: '2', he: '3s', she: '3s', it: '3s', we: 'pl', they: 'pl' };
const NAMES_M = ['Tom', 'Ben', 'Max', 'Jack', 'Leo', 'Paul'];
const NAMES_F = ['Anna', 'Lucy', 'Emma', 'Mia', 'Kate', 'Lily'];
const BASES = ['fly', 'get', 'start', 'take', 'bring', 'pay', 'ask', 'play', 'like', 'eat', 'drink', 'read', 'watch', 'draw', 'sing', 'go', 'help', 'wash', 'listen', 'run', 'sleep', 'swim', 'dance', 'live', 'have', 'cook', 'make', 'see', 'want', 'work', 'speak', 'say'];
const vowelEnd = (w) => /e$/.test(w);
function third(b) {
  if (b === 'have') return 'has'; if (b === 'go') return 'goes'; if (b === 'do') return 'does';
  if (/(s|sh|ch|x|z)$/.test(b)) return b + 'es';
  if (/[^aeiou]y$/.test(b)) return b.slice(0, -1) + 'ies';
  return b + 's';
}
function ing(b) {
  if (b === 'run' || b === 'swim') return b + b.slice(-1) + 'ing';
  if (/[^e]e$/.test(b) && b !== 'see') return b.slice(0, -1) + 'ing';
  return b + 'ing';
}
const FORM = {}; // Form → [Grundform, Art]
BASES.forEach((b) => { FORM[b] = [b, 'base']; FORM[third(b)] = [b, 'third']; FORM[ing(b)] = [b, 'ing']; });
const IRR_PL = { man: 'men', woman: 'women', child: 'children', foot: 'feet', tooth: 'teeth', mouse: 'mice', sheep: 'sheep', fish: 'fish', knife: 'knives', shelf: 'shelves', leaf: 'leaves', scarf: 'scarves', half: 'halves', person: 'people' };
const ES_O = ['tomato', 'potato'];
function plural(n) {
  if (IRR_PL[n]) return IRR_PL[n];
  if (/(s|x|z|ch|sh)$/.test(n)) return n + 'es';
  if (/[^aeiou]y$/.test(n)) return n.slice(0, -1) + 'ies';
  if (ES_O.includes(n)) return n + 'es';
  return n + 's';
}
/* Hauptwörter: Klasse (h Mensch, a Tier, f Essen, d Getränk, t Ding, p Ort, s Sport/Spiel, i Instrument, b Buch/Text, w Wetter/Natur) und zählbar (c) oder nicht (m) */
const N = {};
const addN = (cls, count, words) => words.split(' ').forEach((w) => { const k = w.replace(/_/g, ' ').toLowerCase(); if (!N[k]) N[k] = { cls, count }; });
addN('h', 1, 'brother sister mum dad grandma grandpa boy girl teacher friend pupil child man woman baby uncle aunt mother father person parent');
addN('a', 1, 'dog cat rabbit horse bird pig cow duck fish mouse sheep frog elephant monkey lion owl ant');
addN('f', 1, 'apple banana egg sandwich tomato potato carrot hamburger pear strawberry cake');
addN('f', 0, 'pizza bread cheese rice soup jam butter chocolate meat ice_cream salad');
addN('d', 0, 'milk water juice lemonade');
addN('t', 1, 'bag pen pencil ruler chair table bed lamp window door bike car bus train hat dress umbrella box key computer T-shirt film ball house garden park kitchen school zoo shop');
addN('s', 0, 'football tennis basketball');
addN('i', 1, 'guitar piano');
addN('b', 1, 'book story song picture');
addN('m', 0, 'music Maths English paper money snow rain');
addN('p', 1, 'garden park kitchen school zoo shop house lake town street room');
addN('t', 1, 'leaf knife shelf church butterfly family library party key toy day class watch fox sandwich dress strawberry tooth foot hat ear arm eye lamp window');
addN('w', 1, 'sun moon star tree flower cloud rainbow mountain sea river');
addN('x', 1, 'birthday party lesson class weekend colour name day week lunch dinner breakfast');
const PLN = new Set(); // Mehrzahlformen
Object.keys(N).filter((w) => N[w].count).forEach((w) => PLN.add(plural(w)));

const NOUN_OF = {}; // Form → [Grundform, Zahl]
Object.keys(N).forEach((w) => { NOUN_OF[w] = [w, 's']; if (N[w].count) NOUN_OF[plural(w)] = [w, 'p']; });

const ADJ = new Set('happy sad tired hungry thirsty big small new old hot cold nice angry ill young long short fast slow funny easy beautiful difficult strong clean dirty cheap expensive brown black white red blue green yellow pink purple grey sunny rainy cloudy windy warm late good bad fine'.split(' '));
const DET = new Set('a an the my your his her its our their this that some any'.split(' '));
const NUMW = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const PREP = new Set(['in', 'on', 'at', 'under', 'behind', 'between', 'near', 'to', 'from', 'by', 'with', 'next', 'for']);
const VOWEL_AN = ['hour', 'honest', 'honour'];
const VOWEL_A = ['university', 'uniform', 'one', 'european', 'euro', 'useful', 'unicorn'];
function needsAn(w) {
  const l = w.toLowerCase();
  if (VOWEL_AN.includes(l)) return true;
  if (VOWEL_A.includes(l)) return false;
  return /^[aeiou]/.test(l);
}
/* Verben: welche Sinnklassen sind als Objekt möglich? (für „Wörter ordnen“) */
const FRAME = {
  play: { subj: 'ha', obj: ['s', 'i', 't2'] }, like: { subj: 'ha', obj: ['f', 'd', 'm', 's', 'a', 'h', 't'] }, eat: { subj: 'ha', obj: ['f'] }, drink: { subj: 'ha', obj: ['d'] },
  read: { subj: 'h', obj: ['b'] }, watch: { subj: 'h', obj: ['tv'] }, draw: { subj: 'h', obj: ['b', 'a', 't'] }, sing: { subj: 'h', obj: ['b'] }, go: { subj: 'ha', obj: [] }, help: { subj: 'h', obj: ['h'] },
  wash: { subj: 'h', obj: ['t', 'h'] }, listen: { subj: 'h', obj: [] }, run: { subj: 'ha', obj: [] }, sleep: { subj: 'ha', obj: [] }, swim: { subj: 'ha', obj: [] }, dance: { subj: 'h', obj: [] },
  live: { subj: 'ha', obj: [] }, have: { subj: 'h', obj: ['f', 'd', 'm'] }, cook: { subj: 'h', obj: ['f'] }, make: { subj: 'h', obj: ['f', 't'] }, see: { subj: 'ha', obj: ['h', 'a', 't', 'f'] },
  want: { subj: 'ha', obj: ['f', 'd', 't', 'a'] }, work: { subj: 'h', obj: [] }, speak: { subj: 'h', obj: ['m'] }, say: { subj: 'h', obj: [] },
};
/* Wörter, bei denen „a“ eine zweite Lesart (Portion, Sorte, Zeitung) hat: „a milk“ = eine Portion Milch */
const PORTION = ['milk', 'water', 'juice', 'soup', 'cheese', 'paper', 'bread', 'rice', 'jam', 'butter'];
/* Zustandsverben: kein Verlaufsform („is liking“) */
const STAT_ING = new Set(['liking', 'loving', 'wanting', 'knowing', 'needing', 'hating', 'understanding', 'believing']);
const TIMEW = new Set(['today', 'tomorrow', 'yesterday', 'now', 'always', 'often', 'sometimes', 'never', 'outside', 'home']);
const UNK = Symbol('unbekannt');

/* ---------------- Hilfen ---------------- */
const norm = (s) => s.replace(/[’‘]/g, "'");
const toks = (s) => norm(s).replace(/([.?!,])/g, ' $1').split(/\s+/).filter(Boolean);
const lc = (w) => w.toLowerCase();
const isName = (w) => NAMES_M.includes(w) || NAMES_F.includes(w);
const genderOfName = (w) => (NAMES_M.includes(w) ? 'm' : 'f');
function perOf(subjToks) {
  if (PRONS[lc(subjToks[subjToks.length - 1])]) return PRONS[lc(subjToks[subjToks.length - 1])];
  if (subjToks.length === 1) {
    const w = lc(subjToks[0]);
    if (PRONS[w]) return PRONS[w];
    if (isName(subjToks[0])) return '3s';
  }
  if (subjToks.some((x) => x === 'and')) return 'pl';
  const head = lc(subjToks[subjToks.length - 1]);
  if (NOUN_OF[head] && NOUN_OF[head][1] === 'p') return 'pl';
  if (NOUN_OF[head] && NOUN_OF[head][1] === 's') return '3s';
  return /[^s]s$/.test(head) ? 'pl' : '3s';
}
const BEF = { am: ['1s'], is: ['3s'], are: ['2', 'pl'] };
const beOk = (be, per) => BEF[be] && BEF[be].includes(per);
/* Gruppen: Art, Zahl, mengenwörter innerhalb des Satzes prüfen. Liefert Liste der Probleme. */
function localChecks(ts, neg, quest) {
  const bad = [];
  for (let i = 0; i < ts.length; i++) {
    const w = lc(ts[i]);
    if (w === 'born' && i > 0 && ['am', 'is', 'are'].includes(lc(ts[i - 1]))) bad.push('be born steht in der Vergangenheit (was/were born)');
    if (STAT_ING.has(w) && i > 0 && ['am', 'is', 'are'].includes(lc(ts[i - 1]))) bad.push('Zustandsverb ohne -ing-Form: ' + w);
    let nx = ts[i + 1] ? lc(ts[i + 1]) : null;
    const nxAdj = nx; // nächstes Wort (für a/an: zählt der Laut dieses Wortes)
    let hj = i + 1;
    while (ts[hj] && ADJ.has(lc(ts[hj])) && !NOUN_OF[lc(ts[hj])]) hj++;
    const headW = ts[hj] ? lc(ts[hj]) : null; // Kernwort der Nominalgruppe
    if ((w === 'a' || w === 'an') && nx) {
      // Artikel vor Eigenschaftswort + Nomen: zählt das nächste Wort
      if ((w === 'an') !== needsAn(nxAdj)) bad.push(`Artikel ${w} vor ${nxAdj}`);
      const nn = NOUN_OF[headW];
      if (nn && nn[1] === 'p') bad.push('a vor Mehrzahl');
      if (nn && !N[nn[0]].count && nn[1] === 's' && !PORTION.includes(nn[0])) bad.push('a vor nicht zählbarem Wort');
    }
    if (NUMW[w] > 1 && nx && ts[i + 1] !== undefined) {
      // nach einer Zahl ab zwei: Mehrzahl (evtl. nach Eigenschaftswort)
      let j = i + 1;
      while (ts[j] && ADJ.has(lc(ts[j]))) j++;
      const f = lc(ts[j] || '');
      if (/^[a-z-]+$/.test(f) && !PREP.has(f) && !['years', 'euros', 'and', 'o'].includes(f)) {
        if (!PLN.has(f) && !(NOUN_OF[f] && NOUN_OF[f][1] === 'p')) bad.push(`nach ${w} keine gültige Mehrzahl: ${f}`);
      }
    }
    if (w === 'many' && nx) { const nn = NOUN_OF[headW]; if (nn && nn[1] !== 'p') bad.push('many ohne Mehrzahl'); }
    if (w === 'much' && nx) { const nn = NOUN_OF[headW]; if (nn && (N[nn[0]].count || nn[1] !== 's')) bad.push('much ohne nicht zählbares Wort'); }
    if (w === 'some' && nx) {
      const nn = NOUN_OF[headW];
      if (neg) bad.push('some im verneinten Satz');
      if (nn && nn[1] === 's' && N[nn[0]].count) bad.push('some vor Einzahl');
    }
    if (w === 'any' && !neg && !quest) bad.push('any im Aussagesatz');
    if (/^(in|on|at)$/.test(w) && nx !== undefined) {
      const rest = ts.slice(i + 1).join(' ').replace(/[.?!]$/, '').trim();
      let need = null;
      if (/^(january|february|march|april|may|june|july|august|september|october|november|december|spring|summer|autumn|winter)\b/i.test(rest)) need = 'in';
      else if (/^the (morning|afternoon|evening)\b/.test(rest)) need = 'in';
      else if (/^(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i.test(rest)) need = 'on';
      else if (/^(\d+|the [a-z-]+ of)/.test(rest) && /(may|june|july)/i.test(rest)) need = 'on';
      else if (/\b(o'clock)\b|^(half|quarter) (past|to)|^[a-z-]+ (past|to) /.test(rest)) need = 'at';
      else if (/^(night|the weekend|christmas|easter)$/i.test(rest)) need = 'at';
      if (need && need !== w) bad.push(`${w} vor „${rest}“ (richtig: ${need})`);
    }
  }
  return bad;
}

/* ---------------- Urteil über einen Satz ----------------
   judge(satz, strict, ctx) → { ok: bool, why: [..] } ; strict: Satzbau und Sinnklassen werden geprüft (Wörter ordnen). ctx: Bezugswort für Pronomen im zweiten Satz. */
function judge(sentence, strict, ctx) {
  const why = [];
  const s = norm(sentence).trim();
  // zwei Sätze: erster Satz liefert Bezugswort
  const parts = s.match(/[^.?!]+[.?!]/g);
  if (!parts) return { ok: false, why: ['kein Satzzeichen'] };
  if (parts.length > 1) {
    let ref = null;
    for (const p of parts) {
      const r = judge(p.trim(), strict, ref);
      if (!r.ok) return { ok: false, why: r.why };
      ref = r.info && r.info.ref ? r.info.ref : ref;
    }
    return { ok: true, why: [], info: {} };
  }
  const ts = toks(s);
  const end = ts[ts.length - 1];
  if (!/^[.?!]$/.test(end)) return { ok: false, why: ['Ende'] };
  const body = ts.slice(0, -1);
  if (!/^[A-Z]/.test(body[0]) || (strict && body.slice(1).some((w) => /^[A-Z]/.test(w) && !isName(w) && !/^(I|Maths|English|London|Germany|England|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|March|April|May|June|July|August|September|October|November|December|Christmas|Easter|T-shirt|TV)$/.test(w)))) return { ok: false, why: ['Großschreibung'] };
  const neg = body.some((w) => /n't$|^not$|^cannot$|^no$|^never$/i.test(w));
  const quest = end === '?';
  const first = lc(body[0]);
  let res;
  if (quest) res = judgeQuestion(body, strict);
  else if (first === 'there') res = judgeThere(body);
  else res = judgeStatement(body, strict, ctx);
  if (res === UNK) return { ok: false, why: ['unbekannter Satzbau'], unknown: true };
  const lcl = localChecks(body, neg, quest);
  const all = res.why.concat(lcl);
  return { ok: all.length === 0, why: all, info: res.info || {} };
}
const AUXQ = ['do', 'does', 'is', 'are', 'am', 'can', 'have', 'has'];
/* Nominalgruppe ab Position i: gibt {end, head, per, cls, ref} oder null */
function parseNP(b, i, strict) {
  const w = b[i];
  if (w === undefined) return null;
  const l = lc(w);
  if (PRONS[l] && (l !== 'i' || w === 'I' || w === 'i')) return { end: i + 1, head: l, per: PRONS[l], cls: l === 'it' ? 'a' : 'h', ref: { g: l === 'he' ? 'm' : l === 'she' ? 'f' : l === 'it' ? 'n' : 'p' } };
  if (isName(w)) { let end = i + 1; if (b[end] === 'and') { const r = parseNP(b, end + 1, strict); if (r) return { end: r.end, head: w, per: 'pl', cls: 'h', ref: { g: 'p' } }; } return { end, head: w, per: '3s', cls: 'h', ref: { g: genderOfName(w) } }; }
  let j = i;
  let det = null;
  if (DET.has(l)) { det = l; j++; } else if (NUMW[l]) { det = l; j++; }
  else if (l === 'many' || l === 'much') { det = l; j++; }
  while (b[j] && ADJ.has(lc(b[j])) && !(NOUN_OF[lc(b[j])])) j++;
  const nw = b[j] ? lc(b[j]) : null;
  if (!nw) return null;
  let key = nw;
  if (b[j + 1] && NOUN_OF[nw + ' ' + lc(b[j + 1])]) { key = nw + ' ' + lc(b[j + 1]); j++; }
  const nn = NOUN_OF[key];
  if (!nn) return null;
  let end = j + 1;
  let per = nn[1] === 'p' ? 'pl' : '3s';
  let ref = { g: N[nn[0]].cls === 'h' ? (['brother', 'dad', 'grandpa', 'boy', 'father', 'man', 'uncle'].includes(nn[0]) ? 'm' : ['sister', 'mum', 'grandma', 'girl', 'mother', 'woman', 'aunt'].includes(nn[0]) ? 'f' : 'x') : 'n' };
  if (nn[1] === 'p') ref = { g: 'p' };
  if (b[end] === 'and') { const r = parseNP(b, end + 1, strict); if (r) { end = r.end; per = 'pl'; ref = { g: 'p' }; } }
  return { end, head: nn[0], per, cls: N[nn[0]].cls, cnt: N[nn[0]].count, plural: nn[1] === 'p', det, ref };
}
function judgeStatement(b, strict, ctx) {
  const why = [];
  const l0 = lc(b[0]);
  // zweiter Satz mit Bezugswort: His/Her/Its/Their + Nomen oder He/She/It/They
  let subj = null, i = 0;
  if (['his', 'her', 'its', 'their'].includes(l0) && ctx && !(PRONS[l0])) {
    const poss = { his: 'm', her: 'f', its: 'n', their: 'p' }[l0];
    if (ctx.g !== poss) why.push(`Possessiv ${l0} passt nicht zu ${ctx.g}`);
    const np = parseNP(b, 0, strict) || parseNP(b, 1, strict);
    const n2 = parseNP(b, 1, strict);
    if (!n2) return UNK;
    subj = Object.assign({}, n2, { start: 1 }); i = n2.end;
  } else {
    if (PRONS[l0] && ctx && l0 !== 'i' && l0 !== 'you' && l0 !== 'we') {
      const g = { he: 'm', she: 'f', it: 'n', they: 'p' }[l0];
      if (ctx.g !== g && !(ctx.g === 'x')) why.push(`Pronomen ${l0} passt nicht zu ${ctx.g}`);
    }
    const np = parseNP(b, 0, strict);
    if (np) { subj = np; i = np.end; }
    else if (!strict) {
      // Wortgruppe bis zum ersten Verb
      let k = 0; while (k < b.length && !isVerbish(b[k])) k++;
      if (k === 0 || k >= b.length) return UNK;
      const per = perOf(b.slice(0, k)); if (per === UNK) return UNK;
      subj = { end: k, per, head: b[k - 1], cls: 'h', ref: { g: 'x' } }; i = k;
    } else return { why: ['kein Subjekt'] };
  }
  const per = subj.per;
  const v = lc(b[i] || '');
  const rest = b.slice(i + 1);
  const info = { ref: subj.ref };
  if (strict && ['f', 'd', 't', 'b', 's', 'i', 'p', 'm'].includes(subj.cls) && !subj.cls.includes('h') && v !== 'is' && v !== 'are') { /* Sachen als Subjekt: nur mit be */ }
  if (BEF[v]) {
    if (!beOk(v, per)) why.push(`be ${v} zu ${per}`);
    if (!rest.length) return { why: ['Prädikat fehlt'] };
    const w1 = lc(rest[0]);
    if (w1 === 'got') why.push('be + got');
    if (FORM[w1]) { if (FORM[w1][1] !== 'ing') why.push(`nach ${v} keine -ing-Form: ${w1}`); }
    else if (/ing$/.test(w1) && !['morning', 'evening', 'king', 'ring', 'spring', 'thing', 'swimming', 'dancing', 'reading', 'drawing', 'shopping'].includes(w1)) why.push('unbekannte -ing-Form ' + w1);
    if (strict) { const r = judgePred(rest, subj); if (r === UNK) return { why: ['Prädikat unbekannt'] }; why.push(...r); }
    return { why, info };
  }
  if (v === 'have' || v === 'has') {
    const ok = v === 'has' ? per === '3s' : per !== '3s';
    if (!ok) why.push(`${v} zu ${per}`);
    if (lc(rest[0] || '') === 'got') { if (strict) { const r = judgeObj(rest.slice(1), 'have'); if (r === UNK) return { why: ['Objekt unbekannt'] }; why.push(...r); } return { why, info }; }
    return judgeLex(v === 'has' ? 'have' : 'have', rest, per, subj, strict, why, info, true, v);
  }
  if (['do', 'does', "don't", "doesn't"].includes(v)) {
    const ok = /^does/.test(v) ? per === '3s' : per !== '3s';
    if (!ok) why.push(`${v} zu ${per}`);
    let r = rest; if (lc(r[0]) === 'not') r = r.slice(1);
    const vb = lc(r[0] || '');
    if (!FORM[vb] || FORM[vb][1] !== 'base') { why.push('nach ' + v + ' keine Grundform: ' + vb); return { why, info }; }
    return judgeLex(FORM[vb][0], r.slice(1), '1s', subj, strict, why, info, false);
  }
  if (['can', 'cannot', "can't"].includes(v)) {
    const vb = lc(rest[0] || '');
    if (!FORM[vb] || FORM[vb][1] !== 'base') { why.push('nach can keine Grundform: ' + vb); return { why, info }; }
    return judgeLex(FORM[vb][0], rest.slice(1), '1s', subj, strict, why, info, false);
  }
  if (v === "haven't" || v === "hasn't") {
    if ((v === "hasn't") !== (per === '3s')) why.push(`${v} zu ${per}`);
    if (lc(rest[0] || '') !== 'got') why.push('haven\'t ohne got');
    return { why, info };
  }
  if (["isn't", "aren't", 'not'].includes(v)) {
    why.push('Verneinung ohne passendes Hilfsverb: ' + v);
    return { why, info };
  }
  if (FORM[v]) {
    const [bse, kind] = FORM[v];
    if (kind === 'ing') { why.push('-ing ohne be'); return { why, info }; }
    const want = per === '3s' ? 'third' : 'base';
    if (kind !== want) why.push(`${v} (${kind}) zu ${per}`);
    return judgeLex(bse, rest, per, subj, strict, why, info, false);
  }
  return UNK;
}
function isVerbish(w) { const l = lc(w); return !!(BEF[l] || FORM[l] || ['have', 'has', 'do', 'does', "don't", "doesn't", 'can', 'cannot', "can't", "isn't", "aren't", 'not'].includes(l)); }
function judgeLex(bse, rest, per, subj, strict, why, info, haveVerb, formUsed) {
  if (strict) {
    const fr = FRAME[bse];
    if (!fr) return { why: ['Verb ohne Rahmen'], info };
    if (!fr.subj.includes(subj.cls === 'h' ? 'h' : subj.cls === 'a' ? 'a' : 'x')) why.push('Subjekt passt nicht zu ' + bse);
    const r = judgeObj(rest, bse);
    if (r === UNK) return { why: ['Objekt unbekannt'], info };
    why.push(...r);
  }
  return { why, info };
}
/* Rest nach dem Verb: [NP] [Adverb | PP]* – Sinnklassen */
function judgeObj(rest, bse) {
  const why = [];
  let i = 0;
  const fr = FRAME[bse];
  if (!rest.length) return fr && fr.obj.length && bse !== 'have' && bse !== 'like' && bse !== 'want' && bse !== 'see' ? ['Objekt fehlt'] : [];
  const np = parseNP(rest, 0, true);
  if (np && !(PREP.has(lc(rest[0])))) {
    if (fr && fr.obj.length) {
      const c = np.cls;
      const okc = fr.obj.includes(c) || (bse === 'play' && ['s', 'i'].includes(c)) || (bse === 'watch' && ['TV', 'film'].includes(np.head)) || (bse === 'like');
      if (!okc && bse !== 'have') why.push(`Objekt ${np.head} (${c}) passt nicht zu ${bse}`);
      if (bse === 'play' && !['s', 'i'].includes(c)) why.push('play: Objekt keine Sportart/Instrument');
      if (bse === 'watch' && !['TV', 'film'].includes(np.head)) why.push('watch: Objekt nicht TV/film');
    } else if (fr && !fr.obj.length) why.push(`${bse} ohne Objekt`);
    i = np.end;
  } else if (fr && fr.obj.length && !['have', 'like', 'want', 'see'].includes(bse) && !PREP.has(lc(rest[0]))) why.push('Objekt fehlt');
  while (i < rest.length) {
    const w = lc(rest[i]);
    if (TIMEW.has(w)) { i++; continue; }
    if (PREP.has(w)) { const n2 = parseNP(rest, i + 1, true); if (n2) { i = n2.end; continue; } if (rest[i + 1] && /^(school|home|bed|work)$/.test(lc(rest[i + 1]))) { i += 2; continue; } return UNK; }
    return UNK;
  }
  return why;
}
function judgePred(rest, subj) {
  const w = lc(rest[0]);
  if (ADJ.has(w) && rest.length === 1) return [];
  if (NUMW[w] && lc(rest[1] || '') === 'years' && lc(rest[2] || '') === 'old' && rest.length === 3) return [];
  if (FORM[w] && FORM[w][1] === 'ing') return judgeObj(rest.slice(1), FORM[w][0]);
  if (PREP.has(w)) { const n2 = parseNP(rest, 1, true); if (n2 && n2.end === rest.length) return []; return UNK; }
  const np = parseNP(rest, 0, true);
  if (np && np.end === rest.length) return [];
  if (np && PREP.has(lc(rest[np.end] || ''))) { const n2 = parseNP(rest, np.end + 1, true); if (n2 && n2.end === rest.length) return []; }
  if (ADJ.has(w) && PREP.has(lc(rest[1] || ''))) return [];
  return UNK;
}
function judgeThere(b) {
  const why = [];
  let be = lc(b[1] || '');
  if (be === "isn't") be = 'is'; else if (be === "aren't") be = 'are';
  if (be !== 'is' && be !== 'are') return UNK;
  const np = parseNP(b, 2, false);
  if (!np) return UNK;
  const w = lc(b[2]);
  let plural = np.plural;
  if (NUMW[w] > 1 || w === 'many' || w === 'any' && np.plural) plural = true;
  const mass = np.cnt === 0;
  if (plural && be === 'is') why.push('There is vor Mehrzahl');
  if (!plural && be === 'are') why.push('There are vor Einzahl/nicht zählbar');
  if (mass && be === 'are') why.push('There are vor nicht zählbarem Wort');
  return { why };
}
function judgeQuestion(b, strict) {
  const why = [];
  const a = lc(b[0]);
  if (!AUXQ.includes(a)) {
    // Fragewort
    if (['how', 'what', 'where', 'who', 'when'].includes(a)) return judgeWh(b);
    return UNK;
  }
  const sub = parseNP(b, 1, strict);
  if (!sub) return UNK;
  const per = sub.per;
  let i = sub.end;
  const rest = b.slice(i);
  if (a === 'do' || a === 'does') {
    if ((a === 'does') !== (per === '3s')) why.push(`${a} zu ${per}`);
    const vb = lc(rest[0] || '');
    if (!FORM[vb] || FORM[vb][1] !== 'base') { why.push('nach ' + a + ' keine Grundform'); return { why }; }
    return judgeLex(FORM[vb][0], rest.slice(1), '1s', sub, strict, why, {}, false);
  }
  if (a === 'can') {
    const vb = lc(rest[0] || '');
    if (!FORM[vb] || FORM[vb][1] !== 'base') { why.push('nach can keine Grundform'); return { why }; }
    return judgeLex(FORM[vb][0], rest.slice(1), '1s', sub, strict, why, {}, false);
  }
  if (a === 'is' || a === 'are' || a === 'am') {
    if (!beOk(a, per)) why.push(`${a} zu ${per}`);
    const w1 = lc(rest[0] || '');
    if (FORM[w1] && FORM[w1][1] !== 'ing') why.push('nach ' + a + ' keine -ing-Form');
    if (strict) { const r = judgePred(rest, sub); if (r === UNK) return UNK; why.push(...r); }
    return { why };
  }
  if (a === 'have' || a === 'has') {
    if ((a === 'has') !== (per === '3s')) why.push(`${a} zu ${per}`);
    if (lc(rest[0] || '') !== 'got') why.push('Frage mit have/has ohne got');
    if (strict && !['h', 'a'].includes(sub.cls)) why.push('Subjekt der Frage mit have got ist keine Person und kein Tier');
    if (strict && lc(rest[0] || '') === 'got') { const r = judgeObj(rest.slice(1), 'have'); if (r === UNK) return { why: ['Objekt unbekannt'] }; why.push(...r); }
    return { why };
  }
  return UNK;
}
function judgeWh(b) { return { why: [] }; }
/* Wörter ordnen: alle Anordnungen zählen, die gültig sind */
function permutations(arr) {
  const out = [];
  const used = new Array(arr.length).fill(false);
  const cur = [];
  const seen = new Set();
  (function rec() {
    if (cur.length === arr.length) { const k = cur.join('\u0001'); if (!seen.has(k)) { seen.add(k); out.push(cur.slice()); } return; }
    for (let i = 0; i < arr.length; i++) { if (used[i]) continue; used[i] = true; cur.push(arr[i]); rec(); cur.pop(); used[i] = false; }
  })();
  return out;
}
const joinSentence = (tk, punct) => tk.join(' ') + punct;
const ORDERS = new Map(); // Satz → gültige Reihenfolgen (dieselben Sätze kommen in den Eigenschaftstests oft vor)
function validOrders(tk, punct) {
  const key = tk.join(' ') + punct;
  if (!ORDERS.has(key)) ORDERS.set(key, tk.length > 6 ? longOrders(tk, punct) : permutations(tk).filter((p) => judge(joinSentence(p, punct), true).ok));
  return ORDERS.get(key);
}

/* ---------------- Lange Sätze (ab sieben Wörtern): eigene kleine Grammatik ----------------
   Statt alle Anordnungen zu bilden, erzeugt die Grammatik jeden Satz, den sie aus GENAU diesen Wörtern bauen kann (jedes Wort einmal). Sie ist absichtlich großzügig:
   Orts- und Zeitangaben dürfen stehen, wo sie im Englischen stehen können („How many days in a week are there?“, „The children in front of the school are playing.“),
   ein Eigenschaftswort darf zu jedem Nomen, ein for/with darf am Ende einer Frage stehen („What do you want to eat breakfast for?“). Ein Satz gilt nur dann als
   eindeutig ordenbar, wenn trotzdem genau eine Reihenfolge herauskommt. Regelteil: (Restwörter) → Liste { o: Wörter, b: Rest, … }. */
// Nomen: Klasse (h Mensch, a Tier, t Ding, o Ort, e Feier, m Mahlzeit, f Essen, d Getränk, i Instrument, l Fach, w Hausaufgabe, z Zeit, x Name), Zahl (s, p, m), Größe
const LN = {
  sister: ['h', 's', 2], brother: ['h', 's', 2], mum: ['h', 's', 2], dad: ['h', 's', 2], friend: ['h', 's', 2], friends: ['h', 'p', 2], parents: ['h', 'p', 2], children: ['h', 'p', 2], pupils: ['h', 'p', 2], teacher: ['h', 's', 2],
  pet: ['a', 's', 1], dog: ['a', 's', 1], cat: ['a', 's', 1], computer: ['t', 's', 1], bike: ['t', 's', 2], mirror: ['t', 's', 1], present: ['t', 's', 1], book: ['t', 's', 1], books: ['t', 'p', 1], table: ['t', 's', 2], bed: ['t', 's', 2],
  trees: ['t', 'p', 4], tree: ['t', 's', 4], stop: ['t', 's', 4], stops: ['t', 'p', 4], bus: ['t', 's', 3], bottle: ['t', 's', 1], bottles: ['t', 'p', 1], kilo: ['t', 's', 1], kilos: ['t', 'p', 1],
  shop: ['o', 's', 5], school: ['o', 's', 5], house: ['o', 's', 5], church: ['o', 's', 5], cinema: ['o', 's', 5], library: ['o', 's', 5], pool: ['o', 's', 5], park: ['o', 's', 5], class: ['o', 's', 4], street: ['o', 's', 6], village: ['o', 's', 7],
  party: ['e', 's', 2], breakfast: ['m', 'm', 1], lunch: ['m', 'm', 1], dinner: ['m', 'm', 1], potatoes: ['f', 'p', 1], milk: ['d', 'm', 1], lemonade: ['d', 'm', 1], piano: ['i', 's', 2], guitar: ['i', 's', 1], english: ['l', 'm', 0], maths: ['l', 'm', 0],
  homework: ['w', 'm', 0], morning: ['z', 's', 0], afternoon: ['z', 's', 0], evening: ['z', 's', 0], week: ['z', 's', 0], year: ['z', 's', 0], days: ['z', 'p', -1], months: ['z', 'p', -1], name: ['x', 's', 0], time: ['z', 's', 0],
};
const LMOD = { swimming: ['pool'], birthday: ['present', 'party'], bus: ['stop', 'stops'], english: ['homework', 'book'], kitchen: ['table'], school: ['bus'] };
const LADJ = ['new', 'old', 'big', 'small', 'nice', 'tired', 'good', 'happy', 'early'];
const LDET = ['a', 'an', 'the', 'my', 'your', 'his', 'her', 'our', 'their', 'this', 'no', 'one'];
const DEFIN = ['the', 'my', 'your', 'his', 'her', 'our', 'their', 'this']; // nach there is/are steht etwas Unbestimmtes
const LVERB = { want: ['want', 'wants', 'wanting'], like: ['like', 'likes', 'liking'], have: ['have', 'has', 'having'], go: ['go', 'goes', 'going'], come: ['come', 'comes', 'coming'], buy: ['buy', 'buys', 'buying'], learn: ['learn', 'learns', 'learning'],
  help: ['help', 'helps', 'helping'], turn: ['turn', 'turns', 'turning'], play: ['play', 'plays', 'playing'], sit: ['sit', 'sits', 'sitting'], do: ['do', 'does', 'doing'], read: ['read', 'reads', 'reading'], eat: ['eat', 'eats', 'eating'] };
const LOBJ = { want: 'hatoefdiw', like: 'hatoefdilwmz', have: 'hatoefdlwm', buy: 'atofdi', learn: 'l', help: 'h', play: 'i', do: 'w', read: 't', eat: 'fm' };
function longOrders(tk, punct) {
  const take = (b, ...ws) => { // Wörter in dieser Folge entnehmen
    let r = b;
    for (const w of ws) { const i = r.indexOf(w); if (i < 0) return []; r = r.slice(0, i).concat(r.slice(i + 1)); }
    return [{ o: ws, b: r }];
  };
  const then = (list, next) => list.flatMap((x) => next(x.b, x).map((y) => Object.assign({}, y, { o: x.o.concat(y.o) })));
  const any = (b, ws) => ws.flatMap((w) => take(b, w));
  const nil = (b) => [{ o: [], b }];
  const NUMS = Object.keys(NUM).filter((w) => NUM[w] > 1);
  /* Nomengruppe; subj: als Subjekt (Fürwörter) */
  function np(b, subj) {
    const out = [];
    const PR = subj ? { i: '1s', you: '2', he: '3s', she: '3s', it: '3s', we: 'pl', they: 'pl' } : { me: '3s', you: '2', him: '3s', her: '3s', it: '3s', us: 'pl', them: 'pl' };
    Object.keys(PR).forEach((w) => take(b, w).forEach((x) => out.push(Object.assign(x, { per: PR[w], c: w === 'it' ? 'a' : 'h', s: 2, pr: 1 }))));
    NAMES_M.concat(NAMES_F).forEach((n) => take(b, n.toLowerCase()).forEach((x) => out.push(Object.assign(x, { per: '3s', c: 'h', s: 2, pr: 1 }))));
    const nouns = (b1, det) => {
      const adj = nil(b1).concat(any(b1, LADJ));
      const mod = then(adj, (b2) => nil(b2).concat(Object.keys(LMOD).flatMap((m) => take(b2, m).map((x) => Object.assign(x, { m })))));
      return then(mod, (b2, y) => Object.keys(LN).filter((n) => !y.m || LMOD[y.m].includes(n)).flatMap((n) => take(b2, n).map((x) => Object.assign(x, { n, m: y.m }))))
        .filter((x) => { const nr = LN[x.n][1]; return det === 'a' || det === 'an' || det === 'this' || det === 'one' ? nr === 's' : det === null ? nr !== 's' : det === '#' ? nr === 'p' : true; })
        .filter((x) => !(det === 'a' && needsAn(x.o[0])) && !(det === 'an' && !needsAn(x.o[0])))
        .filter((x) => (x.n === 'pool' ? x.m === 'swimming' : x.n === 'stop' || x.n === 'stops' ? x.m === 'bus' : true))
        .flatMap((x) => {
          const [c, nr, s] = LN[x.n];
          const base = Object.assign(x, { c, s, per: nr === 'p' ? 'pl' : '3s', nr });
          const more = /^(bottles?|kilos?)$/.test(x.n) ? then(take(x.b, 'of'), (b3) => nouns(b3, null).filter((y) => 'fd'.includes(y.c))).map((y) => Object.assign({}, base, { o: x.o.concat(y.o), b: y.b, c: y.c }))
            : x.n === 'name' && det === 'the' ? then(take(x.b, 'of'), (b3) => np(b3, false)).map((y) => Object.assign({}, base, { o: x.o.concat(y.o), b: y.b })) : [];
          return (/^kilos?$/.test(x.n) ? [] : [base]).concat(more);
        });
    };
    any(b, LDET).forEach((d) => nouns(d.b, d.o[0]).forEach((x) => out.push(Object.assign(x, { o: d.o.concat(x.o) }))));
    any(b, NUMS).forEach((d) => nouns(d.b, '#').forEach((x) => out.push(Object.assign(x, { o: d.o.concat(x.o) }))));
    any(b, ['many', 'much']).forEach((d) => nouns(d.b, null).filter((x) => x.nr === (d.o[0] === 'many' ? 'p' : 'm')).forEach((x) => out.push(Object.assign(x, { o: d.o.concat(x.o) }))));
    take(b, 'a', 'lot', 'of').forEach((d) => nouns(d.b, null).forEach((x) => out.push(Object.assign(x, { o: d.o.concat(x.o) }))));
    return out.concat(nouns(b, null));
  }
  /* Orts-, Zeit- und sonstige Angaben; s: Größe dessen, was dort ist */
  function pp(b, s) {
    return then(take(b, 'in', 'front', 'of'), (r) => np(r, false).filter((x) => 'htoa'.includes(x.c)))
      .concat(then(take(b, 'in'), (r) => np(r, false).filter((x) => (x.c === 'o' && (s === undefined || s < x.s)) || (x.c === 'z' && x.o[0] !== 'my' && (s === undefined || s < 0)))))
      .concat(then(take(b, 'on'), (r) => np(r, false).filter((x) => ['table', 'bed'].includes(x.n))))
      .concat(then(take(b, 'at'), (r) => np(r, false).filter((x) => 'oe'.includes(x.c)).concat(any(r, ['home', 'school']))))
      .concat(then(take(b, 'for'), (r) => np(r, false).filter((x) => 'hme'.includes(x.c))))
      .concat(then(take(b, 'with'), (r) => np(r, false).filter((x) => 'htafw'.includes(x.c))));
  }
  const adv = (b) => pp(b).concat(any(b, ['today', 'tomorrow'])).concat(take(b, 'every', 'week')).concat(take(b, 'every', 'day'));
  const tail = (b) => { const one = nil(b).concat(adv(b)); return one.concat(then(adv(b), adv)); };
  /* Verbgruppe; gap: ein Satzglied fehlt, weil es vorne als Fragewort steht (g: verbraucht) */
  function vp(b, form, gap) {
    const out = [];
    const toVp = (r, g) => then(take(r, 'to'), (r2) => vp(r2, 0, g));
    Object.keys(LVERB).forEach((v) => take(b, LVERB[v][form]).forEach((h) => {
      const r = h.b;
      const objs = np(r, false).filter((x) => (LOBJ[v] || '').includes(x.c)).map((x) => ({ o: x.o, b: x.b, c: x.c }));
      const miss = gap && LOBJ[v] ? [{ o: [], b: r, g: 1 }] : [];
      let core = objs.concat(miss);
      if (v === 'want' || v === 'like') core = core.concat(toVp(r, gap), then(np(r, false).filter((x) => x.c === 'h'), (r2) => toVp(r2, gap)));
      if (v === 'have') core = core.concat(toVp(r, gap));
      if (v === 'buy') core = core.concat(then(np(r, false).filter((x) => x.c === 'h'), (r2) => np(r2, false).filter((x) => 'tfd'.includes(x.c)).map((x) => ({ o: x.o, b: x.b }))));
      if (v === 'go' || v === 'come') core = core.concat(nil(r), any(r, ['home', 'swimming']), then(take(r, 'to'), (r2) => np(r2, false).filter((x) => 'oe'.includes(x.c)).map((x) => ({ o: x.o, b: x.b })).concat(any(r2, ['bed', 'school']), gap ? [{ o: [], b: r2, g: 1 }] : [])));
      if (v === 'turn') core = core.concat(any(r, ['left', 'right']));
      if (['play', 'sit', 'read', 'eat', 'help', 'learn'].includes(v)) core = core.concat(nil(r));
      core.forEach((c) => tail(c.b).forEach((t) => {
        const o = h.o.concat(c.o, t.o);
        out.push({ o, b: t.b, g: c.g });
        if (gap && !c.g) any(t.b, ['for', 'with']).forEach((p) => out.push({ o: o.concat(p.o), b: p.b, g: 1 }));
      }));
    }));
    return out;
  }
  const adjP = (b) => then(nil(b).concat(take(b, 'so')), (r) => any(r, LADJ).concat(then(take(r, 'good', 'at'), (r2) => vp(r2, 2, false).concat(np(r2, false).filter((x) => 'li'.includes(x.c))))));
  const beRest = (b, S, gap) => (gap ? vp(b, 2, true) : vp(b, 2, false).concat(then(adjP(b), tail), pp(b), np(b, false).filter((x) => x.c === S.c)));
  const agree = (per, w) => ({ am: ['1s'], is: ['3s'], are: ['2', 'pl'], do: ['1s', '2', 'pl'], "don't": ['1s', '2', 'pl'], does: ['3s'], "doesn't": ['3s'], have: ['1s', '2', 'pl'], has: ['3s'] }[w] || [per]).includes(per);
  const subj = (b) => np(b, true).flatMap((x) => [x].concat(x.pr ? [] : pp(x.b, x.s).map((y) => Object.assign({}, x, { o: x.o.concat(y.o), b: y.b }))));
  /* Hilfsverb + Subjekt + Rest */
  function auxQ(b, gap) {
    const out = [];
    any(b, ['do', 'does', "don't", "doesn't", 'can', 'would', 'have', 'has', 'is', 'are', 'am']).forEach((a) => subj(a.b).filter((S) => agree(S.per, a.o[0])).forEach((S) => {
      const w = a.o[0];
      if (!/^(is|are|am)$/.test(w) && !'ha'.includes(S.c)) return; // nur Menschen und Tiere tun etwas
      let r;
      if (/^(do|does)/.test(w) || w === 'can') r = vp(S.b, 0, gap);
      else if (w === 'would') r = vp(S.b, 0, gap).filter((x) => x.o[0] === 'like');
      else if (w === 'have' || w === 'has') r = then(take(S.b, 'got'), (r2) => then(gap ? [{ o: [], b: r2, g: 1 }] : np(r2, false).map((x) => ({ o: x.o, b: x.b })), (r3, x) => tail(r3).map((t) => Object.assign(t, { g: x.g }))));
      else r = beRest(S.b, S, gap);
      r.filter((x) => !gap || x.g).forEach((x) => out.push({ o: a.o.concat(S.o, x.o), b: x.b }));
    }));
    return out;
  }
  const there = (b, be) => then(any(b, be ? ['is', 'are'] : []), (r, a) => then(take(r, 'there'), (r2) => np(r2, false).filter((x) => !x.pr && !DEFIN.includes(x.o[0]) && agree(x.per, a.o[0])).flatMap((x) => [x].concat(pp(x.b, x.s).map((y) => ({ o: x.o.concat(y.o), b: y.b }))))));
  function statement(b) {
    const th = then(take(b, 'there'), (r) => then(any(r, ['is', 'are']), (r2, a) => np(r2, false).filter((x) => !x.pr && !DEFIN.includes(x.o[0]) && agree(x.per, a.o[0])).flatMap((x) => [x].concat(pp(x.b, x.s).map((y) => ({ o: x.o.concat(y.o), b: y.b }))))));
    return th.concat(then(subj(b), (r, S) => (!'ha'.includes(S.c) ? [] : vp(r, S.per === '3s' ? 1 : 0, false)
      .concat(then(any(r, ["don't", "doesn't"]).filter((x) => agree(S.per, x.o[0])), (r2) => vp(r2, 0, false)))
      .concat(then(take(r, 'can'), (r2) => vp(r2, 0, false)))
      .concat(then(take(r, 'would'), (r2) => vp(r2, 0, false).filter((x) => x.o[0] === 'like')))
      .concat(then(any(r, ['have', 'has']).filter((x) => agree(S.per, x.o[0])), (r2) => then(take(r2, 'got'), (r3) => then(np(r3, false), tail)))))
      .concat(then(any(r, ['am', 'is', 'are']).filter((x) => agree(S.per, x.o[0])), (r2) => beRest(r2, S, false)))));
  }
  function question(b) {
    const whN = (r, w) => np(r, false).filter((x) => !x.pr && x.o.length <= 2 && !LDET.includes(x.o[0]) && (w || true));
    return auxQ(b, false).concat(there(b, true))
      .concat(then(take(b, 'who'), (r) => vp(r, 1, false).concat(auxQ(r, true))))
      .concat(then(any(b, ['why', 'where', 'when', 'how']), (r) => auxQ(r, false)))
      .concat(then(take(b, 'how', 'often'), (r) => auxQ(r, false)))
      .concat(then(take(b, 'what'), (r) => auxQ(r, true)
        .concat(then(any(r, ['is', 'are']), (r2, a) => np(r2, true).filter((x) => agree(x.per, a.o[0]) && !x.pr)))
        .concat(then(take(r, 'time'), (r2) => auxQ(r2, false)))
        .concat(then(Object.keys(LN).filter((n) => LN[n][1] !== 'm').flatMap((n) => take(r, n)), (r2) => auxQ(r2, true)))))
      .concat(then(take(b, 'how'), (r) => then(any(r, ['many', 'much']), (r2, q) => then(whN(r2).filter((x) => x.nr === (q.o[0] === 'many' ? 'p' : 'm')), (r3, x) => {
        const mid = nil(r3).concat(pp(r3, x.s));
        return then(mid, (r4) => auxQ(r4, true).concat(then(take(r4, 'are', 'there'), (r5) => nil(r5).concat(pp(r5, x.s)))));
      }).concat(q.o[0] === 'much' ? then(any(r2, ['is', 'are']), (r3, a) => np(r3, false).filter((x) => !x.pr && 'tfd'.includes(x.c) && agree(x.per, a.o[0]))) : []))));
  }
  const words = tk.map((w) => lc(norm(w)));
  const res = (punct === '?' ? question(words) : statement(words)).filter((x) => !x.b.length && x.o[0] === words[0]); // das groß geschriebene Wort steht vorne
  return Array.from(new Set(res.map((x) => x.o.join(' ')))).map((s) => { // Schreibweise der Bausteine zurückholen
    const rest = tk.slice();
    return s.split(' ').map((w) => { const i = rest.findIndex((t) => lc(norm(t)) === w); return rest.splice(i, 1)[0]; });
  });
}

/* ---------------- Zahlen: eigener Leser ---------------- */
const NUM = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
const TEN = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
function readNum(s) {
  const t = s.toLowerCase().trim();
  if (t === 'one hundred' || t === 'a hundred' || t === 'hundred') return 100;
  if (NUM[t] !== undefined) return NUM[t];
  const m = t.match(/^([a-z]+)-([a-z]+)$/);
  if (m && TEN[m[1]] && NUM[m[2]] >= 1 && NUM[m[2]] <= 9) return TEN[m[1]] + NUM[m[2]];
  if (TEN[t]) return TEN[t];
  return null;
}
const ORDN = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10, eleventh: 11, twelfth: 12, thirteenth: 13, fourteenth: 14, fifteenth: 15, sixteenth: 16, seventeenth: 17, eighteenth: 18, nineteenth: 19, twentieth: 20, thirtieth: 30 };
function readOrd(s) {
  const t = s.toLowerCase().trim();
  if (ORDN[t]) return ORDN[t];
  const m = t.match(/^(twenty|thirty)-([a-z]+)$/);
  if (m && ORDN[m[2]] && ORDN[m[2]] <= 9) return TEN[m[1]] + ORDN[m[2]];
  return null;
}
const readOrdDigits = (s) => { const m = s.match(/^(\d+)(st|nd|rd|th)$/); if (!m) return null; const n = +m[1]; const suf = (n % 100 >= 11 && n % 100 <= 13) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'); return suf === m[2] ? n : null; };
const MON = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const DAY = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const SEAS = ['spring', 'summer', 'autumn', 'winter'];
/* Uhrzeit lesen: „half past two“ → Minuten seit 12:00 (1 bis 12 Uhr) */
function readTime(s) {
  const t = s.toLowerCase().replace(/’/g, "'").trim();
  let m;
  const hr = (w) => { const n = readNum(w); return n >= 1 && n <= 12 ? n : null; };
  if ((m = t.match(/^([a-z-]+) o'clock$/))) { const h = hr(m[1]); return h === null ? null : [h, 0]; }
  if ((m = t.match(/^half past ([a-z-]+)$/))) { const h = hr(m[1]); return h === null ? null : [h, 30]; }
  if ((m = t.match(/^quarter past ([a-z-]+)$/))) { const h = hr(m[1]); return h === null ? null : [h, 15]; }
  if ((m = t.match(/^quarter to ([a-z-]+)$/))) { const h = hr(m[1]); return h === null ? null : [h === 1 ? 12 : h - 1, 45]; }
  if ((m = t.match(/^([a-z-]+) past ([a-z-]+)$/))) { const mi = readNum(m[1]), h = hr(m[2]); return h === null || !mi ? null : [h, mi]; }
  if ((m = t.match(/^([a-z-]+) to ([a-z-]+)$/))) { const mi = readNum(m[1]), h = hr(m[2]); return h === null || !mi ? null : [h === 1 ? 12 : h - 1, 60 - mi]; }
  return null;
}
const readClock = (s) => { const m = s.match(/^(\d{1,2}):(\d\d)$/); return m ? [+m[1], +m[2]] : null; };
const sameTime = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];
const cyc = (arr, w, d) => arr[(arr.indexOf(w.toLowerCase()) + d + arr.length) % arr.length];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------------- Fragen, Antworten, Sprechhandlungen: eigene Klassifizierer ---------------- */
function qType(q) {
  const s = norm(q).trim();
  const R = [
    [/^how are you\?$/i, 'how'], [/^what is your name\?$/i, 'name'], [/^how old are you\?$/i, 'age'], [/^where are you from\?$/i, 'from'], [/^where do you live\?$/i, 'live'],
    [/^how many children are in your class\?$/i, 'inclass'], [/^how do you go to school\?$/i, 'goschool'], [/^when do you get up\?$/i, 'getup'], [/^where is my /i, 'whereis'],
    [/^what do you have for breakfast\?$/i, 'breakfast'], [/^what do you do at the weekend\?$/i, 'weekend'],
    [/^what time is it\?$/i, 'time'], [/^what colour is /i, 'colour'], [/^what is the weather like\?$/i, 'weather'], [/^what day is it/i, 'day'], [/^how much is /i, 'price'],
    [/^how many /i, 'many'], [/^when is your birthday\?$/i, 'birthday'], [/^who is /i, 'who'], [/^what are you doing\?$/i, 'doing'], [/^what is your favourite /i, 'fav'],
    [/^can i have /i, 'request'], [/^thank you!?$/i, 'thanks'], [/^sorry, i am late\.$/i, 'sorry'], [/^happy birthday!?$/i, 'bday'],
    [/^do you /i, 'yn:do:i'], [/^can you /i, 'yn:can:i'], [/^is it /i, 'yn:is:it'], [/^is he /i, 'yn:is:he'], [/^is she /i, 'yn:is:she'], [/^are you /i, 'yn:are:i'],
    [/^have you got /i, 'yn:have:i'], [/^does he /i, 'yn:does:he'], [/^does she /i, 'yn:does:she'], [/^are they /i, 'yn:are:they'], [/^do they /i, 'yn:do:they'], [/^has he got /i, 'yn:has:he'],
  ];
  for (const [re, t] of R) if (re.test(s)) return t;
  return null;
}
const COLS = ['red', 'blue', 'green', 'yellow', 'black', 'white', 'brown', 'pink', 'purple', 'grey'];
const WEATHERS = ['sunny', 'rainy', 'cloudy', 'windy', 'snowy', 'cold', 'hot', 'warm'];
const FEEL = ['fine', 'happy', 'sad', 'tired', 'hungry', 'thirsty', 'angry', 'ill', 'well'];
function aType(a) {
  const s = norm(a).trim();
  let m;
  if ((m = s.match(/^(yes|no), (i|he|she|it|they) (am not|am|is not|is|are not|are|do not|do|does not|does|can not|cannot|can|have not|have|has not|has|don't|doesn't|can't|isn't|aren't|haven't|hasn't)\.$/i))) {
    const who = m[2].toLowerCase();
    const aux = m[3].toLowerCase().replace(/n't$/, '').replace(/ not$/, '').replace(/^cannot$/, 'can').replace(/^can not$/, 'can').replace(/^ca$/, 'can');
    const kind = { am: 'are', is: 'is', are: 'are', do: 'do', does: 'does', can: 'can', have: 'have', has: 'has' }[aux];
    return kind ? `yn:${kind}:${who}` : null;
  }
  if (/^no, i'm not\.$/i.test(s)) return 'yn:are:i';
  if (/^yes, i am\.$/i.test(s)) return 'yn:are:i';
  if (/^(i am|i'm) .+\.$/i.test(s)) {
    const w = s.match(/^(?:i am|i'm) (.*)\.$/i)[1].toLowerCase();
    if (/^(fine, thank you|very well, thanks)$/.test(w) || FEEL.includes(w)) return 'how';
    const nm = readNum(w.replace(/ years old$/, ''));
    if (nm !== null) return 'age';
    if (/^from /.test(w)) return 'from';
    if (/^(reading|playing|drawing|listening)/.test(w)) return 'doing';
    if (/^in (the [a-z]+|class [a-z]+)$/.test(w)) return 'ort:i';
    return null;
  }
  if (/^i am (reading|playing|drawing|listening)/i.test(s)) return 'doing';
  if (/^My name is [A-Z][a-z]+\.$/.test(s)) return 'name';
  if (/^i am from /i.test(s)) return 'from';
  if (/^i live in /i.test(s)) return 'live';
  if (/^it is (half past|quarter past|quarter to) [a-z]+\.$/i.test(s) || /^it is [a-z]+ o'clock\.$/i.test(s)) return 'time';
  if ((m = s.match(/^it is ([a-z]+)\.$/i))) {
    const w = m[1].toLowerCase();
    if (COLS.includes(w)) return 'colour';
    if (WEATHERS.includes(w)) return 'weather';
    if (DAY.includes(w)) return 'day';
  }
  if (/^it is [a-z]+ euros?\.$/i.test(s)) return 'price';
  if (/^i have got (no|one|two|three|four|five) dogs?\.$/i.test(s)) return 'many';
  if (/^it is (on the [a-z-]+ of [A-Z][a-z]+|in [A-Z][a-z]+)\.$/i.test(s)) return 'birthday';
  if (/^she is my (sister|friend [A-Z][a-z]+|cousin)\.$/i.test(s)) return 'who';
  if (/^he is my /i.test(s)) return 'who:he';
  if (/^my favourite animal is the [a-z]+\.$/i.test(s)) return 'fav';
  if (/^here you are\.$/i.test(s)) return 'request';
  if (/^you are welcome\.$/i.test(s)) return 'thanks';
  if (/^that is all right\.$/i.test(s)) return 'sorry';
  if (/^thank you!$/i.test(s)) return 'bday';
  // Antworten auf die Alltagsfragen (ab Stufe 5)
  if (/^i (go by (bus|bike|train)|walk to school)\.$/i.test(s)) return 'goschool';
  if (/^i get up at (half past [a-z]+|[a-z]+ o'clock)\.$/i.test(s)) return 'getup';
  if (/^it is (under|behind|on|in|next to) the [a-z]+\.$/i.test(s)) return 'whereis';
  if (/^i have (bread|an egg|some|milk)\b/i.test(s)) return 'breakfast';
  if (/^i (play football with my friends|read books and sleep a lot)\.$/i.test(s)) return 'weekend';
  if (/^there are [a-z-]+ (children|boys and [a-z-]+ girls)\.$/i.test(s)) return 'inclass';
  // ähnlich klingende Sätze, die auf KEINE der Fragen antworten (Ablenker): eigene Namen, damit die Prüfung jeden davon bewusst einordnet
  const NO = [[/^i go (to london by train|at half past seven|to bed at eight o'clock)\.$/i, 'reise'], [/^i like /i, 'moegen'], [/^yes, (i (like|go)\b.*|please)\.$/i, 'ja'], [/^i have got (five euros|a dog|two children)\.$/i, 'besitz'],
    [/^there are five books\.$/i, 'anzahl'], [/^(they are|she is) [a-z]+ years old\.$/i, 'alter:andere'], [/^she is in the garden\.$/i, 'ort:sie'], [/^it is (a big party|your schoolbag)\.$/i, 'was'],
    [/^i (do my homework every day|get up and wash my face)\.$/i, 'gewohnheit'], [/^i can play football\.$/i, 'koennen'], [/^(the horse is brown|it is not very big|my class is very nice)\.$/i, 'aussehen'],
    [/^thank you very much!$/i, 'danke'], [/^i have breakfast (at seven|in the kitchen)\.$/i, 'fruehstueck:wann-wo'], [/^it is on saturday\.$/i, 'termin']];
  for (const [re, t] of NO) if (re.test(s)) return t;
  return null;
}
/* gleiche Ja/Nein-Signatur? Frage „yn:do:i“ erwartet Antwort mit demselben Hilfsverb und derselben Person */
/* zweite vertretbare Antworten (Prüfbericht): Dank → „That is all right.“ (informell britisch); Geburtstag → auch ein Wochentag („It is Monday.“ ist keine Antwort, aber ein Datum);
   Herkunft ↔ Wohnort; „Is it a dog?“ → bei Haustieren auch „Yes, he/she is.“ */
const ALSO = { thanks: ['sorry'], birthday: ['day'], from: ['live'], live: ['from'], 'yn:is:it': ['yn:is:he', 'yn:is:she'] };
function fits(qt, at) {
  if (!qt || !at) return false;
  return qt === at || (ALSO[qt] || []).includes(at);
}
/* Sprechhandlungen, die sich überschneiden (grüßen, vorstellen, willkommen heißen, nach dem Befinden fragen) */
const ACT_SAME = [['greet', 'welcome', 'intro', 'askhow'], ['askname', 'askwho'], ['bye', 'byesoon'], ['give', 'givethis'], ['request', 'requestit']];
const sameAct = (a, b) => !!a && !!b && (a === b || ACT_SAME.some((g) => g.includes(a) && g.includes(b)));
/* gleichbedeutende deutsche Wörter (Übersetzung): gehen = zu Fuß gehen */
const DE_SAME = [['gehen', 'zu Fuß gehen']];
const deGroup = (de) => { const g = DE_SAME.find((x) => x.includes(de)); return g || [de]; };
/* Unsinnige Beispielsätze (Prüfbericht): Alter bei Erwachsenen, große Dinge in der Tasche oder auf dem Tisch */
const WO = { // eigene Tabelle: wo ein Ding sein kann (Grundform). „Körperteil“, Mensch, Gebäude und Anlass stehen nicht darin.
  apple: 'tk', banana: 'tk', egg: 'tk', sandwich: 'tk', tomato: 'tk', hamburger: 'tk', potato: 'tk', strawberry: 'tkg', milk: 'tk', water: 'tkb', bread: 'tk', cheese: 'tk', juice: 'tk', butter: 'tk', rice: 'tk', soup: 'tk', jam: 'tk', knife: 'tk',
  umbrella: 'tbks', book: 'tbks', pen: 'tbk', pencil: 'tbk', ruler: 'tb', hat: 'tbks', 'T-shirt': 'tbs', key: 'tbk', toy: 'tbkg', watch: 'tb', money: 'tb', paper: 'tbk', box: 'tkg',
  dog: 'gpufksz', cat: 'gpufks', bike: 'gpur', butterfly: 'gpuz', fox: 'gpuzf', leaf: 'gpu', horse: 'fg', pig: 'fg', elephant: 'z', owl: 'zpu', table: 'kg', chair: 'kg', lamp: 'kt', window: 'k', door: 'k', shelf: 'k', car: 'r', bus: 'r', snow: 'gpr',
};
const ORT = { 'on the table': 't', 'in the kitchen': 'k', 'in my bag': 'b', 'on the sofa': 's', 'in the garden': 'g', 'in the park': 'p', 'under the tree': 'u', 'on the farm': 'f', 'in the zoo': 'z', 'in the street': 'r' };
const NICHT_MEINS = /\b(?:have|has) got (?:a|an) (?:[a-z]+ )?(eye|ear|arm|zoo|park|train|bus|window|door|elephant|ant)\.$/;
const BIGTHINGS = ['elephant', 'horse', 'pig', 'house', 'car', 'bus', 'train', 'zoo', 'park', 'bed', 'church', 'library', 'family', 'party', 'class', 'baby'];
function absurd(sentence) {
  const s = norm(sentence);
  if (/\b(my (mum|dad|grandma|grandpa|parents)|the teacher|my parents) (is|are) [a-z]+ years old\b/i.test(s)) return 'Alter bei Erwachsenen: ' + s;
  const m = s.match(/^There (is|are) (?:a|an|some|two|three|four|five) ([a-z ]+?) (in my bag|on the table|on the sofa|in the kitchen)\.$/);
  if (m) { const noun = m[2]; const base = Object.keys(IRR_PL).find((k) => IRR_PL[k] === noun) || noun; if (BIGTHINGS.some((b) => base === b || base === plural(b))) return 'großes Ding am kleinen Ort: ' + s; }
  const m4 = s.match(/^There (?:is|are) (?:a|an|some|two|three|four|five) ([A-Za-z-]+) ((?:in|on|under) .+)\.$/);
  if (m4 && m4[2] !== 'in the picture') { const g = Object.keys(WO).find((k) => k === m4[1] || plural(k) === m4[1]); if (!g || !ORT[m4[2]] || !WO[g].includes(ORT[m4[2]])) return 'unsinniger Ort: ' + s; }
  if (NICHT_MEINS.test(s)) return 'besitzt niemand: ' + s;
  const m2 = s.match(/^There (is|are) (?:a|an|two|three|four|five) (park|parks) in the park\.$/); // park im park
  if (m2) return 'Ort im Ort: ' + s;
  if (/\bcan (like|likes|liking)\b/i.test(s)) return 'can + like: ' + s;
  // „wash my hands“, „help my mum“: my/your/his … gehört zu dem, der es tut (eigene Tabelle der Subjekte)
  const m3 = s.match(/^(?:(?:do|does|is|are|can) )?(.+?) (?:(?:can|is|are|am|don't|doesn't) )?(?:help|helps|helping|wash|washes|washing) ([a-z{}]+) (?:mum|hands)\b/i);
  if (m3) {
    const who = m3[1].toLowerCase(), one = m3[1].trim();
    const want = { i: 'my', you: 'your', we: 'our', they: 'their', he: 'his', she: 'her' }[who] || (isName(one) ? { m: 'his', f: 'her' }[genderOfName(one)] : null)
      || (/^(my (brother|dad|grandpa)|the boy)$/.test(who) ? 'his' : /^(my (sister|mum|grandma)|the girl)$/.test(who) ? 'her' : /^(my (friends|parents)|the (children|boys|girls|pupils))$/.test(who) ? 'their' : null);
    if (want !== m3[2].toLowerCase()) return `Possessiv ${m3[2]} passt nicht zu ${one}: ` + s;
  }
  return null;
}
function actOf(u) {
  const s = norm(u).trim();
  const R = [
    [/^good (morning|afternoon|evening)!$/i, 'greet'], [/^good night, mum\.$/i, 'night'], [/^thank you very much!$/i, 'thanks'], [/^sorry, i am late\.$/i, 'sorry'],
    [/^happy birthday!$/i, 'bday'], [/^bye, see you tomorrow!$/i, 'bye'], [/^what time is it\?$/i, 'asktime'], [/^how much is it\?$/i, 'askprice'],
    [/^can i have a [a-z]+, please\?$/i, 'request'], [/^can you help me, please\?$/i, 'askhelp'], [/^what is your name\?$/i, 'askname'], [/^Hello, I am [A-Z][a-z]+\.$/, 'intro'],
    [/^welcome to /i, 'welcome'], [/^come to my party, please!$/i, 'invite'], [/^how are you\?$/i, 'askhow'], [/^where are you from\?$/i, 'askfrom'], [/^how old are you\?$/i, 'askage'],
    [/^here you are\.$/i, 'give'], [/^you are welcome\.$/i, 'welcomeback'], [/^when is your birthday\?$/i, 'askbday'],
    [/^can you say that again, please\?$/i, 'askagain'], [/^where is the [a-z]+, please\?$/i, 'askway'], [/^i would like a .+, please\.$/i, 'buy'], [/^get well soon!$/i, 'getwell'], [/^well done!/i, 'praise'],
    [/^no, thank you\.$/i, 'refuse'], [/^can i come in, please\?$/i, 'askin'], [/^what is your favourite food\?$/i, 'askfood'], [/^close the door, please\.$/i, 'askclose'],
    // ähnlich klingende Sätze, die etwas anderes bedeuten (Ablenker ab Stufe 5)
    [/^what day is it\?$/i, 'askday'], [/^(what do you do at this time|when do you get up)\?$/i, 'askroutine'], [/^how many are there\?$/i, 'askmany'], [/^how (big|old) is it\?$/i, 'askthing'], [/^here is a [a-z]+ for you\.$/i, 'givethis'],
    [/^can i help you\?$/i, 'offerhelp'], [/^thank you for /i, 'thanksfor'], [/^what is his name\?$/i, 'askhisname'], [/^what is that\?$/i, 'askwhat'], [/^who are you\?$/i, 'askwho'], [/^where (is tom|is it|are you)\?$/i, 'askwhere'],
    [/^(hello, are you tom|do you like (parties|my pencil)|is this your (pencil|train)|is there water in the bottle|is that (my picture|your door)|do you want some food|is the food good)\?$/i, 'askyesno'],
    [/^(you can help your mum|this is not tom|our school is big|i am late for school|here i am|i can say that, too|the station is old|i like water very much|i drink a lot of water|you are ill|i don't like to paint|you can come in now|the door is open)\.$/i, 'tell'],
    [/^(can i have it, please\?|give it to me, please\.)$/i, 'requestit'], [/^yes, please\.$/i, 'accept'], [/^say thank you, please\.$/i, 'tellthanks'], [/^can you hear me\?$/i, 'askhear'], [/^when does the train start\?$/i, 'asktrain'],
    [/^see you soon!$/i, 'byesoon'], [/^can you go out, please\?$/i, 'askout'], [/^come in, please\.$/i, 'letin'], [/^what is for lunch\?$/i, 'asklunch'], [/^open the door, please\.$/i, 'askopen'],
  ];
  for (const [re, a] of R) if (re.test(s)) return a;
  return null;
}

module.exports = { DE_SAME, sameAct, deGroup, absurd, PORTION, judge, validOrders, permutations, readNum, readOrd, readOrdDigits, readTime, readClock, sameTime, cyc, MON, DAY, SEAS, qType, aType, actOf, fits, third, ing, plural, needsAn, cap, N, NUMW, norm, toks };
