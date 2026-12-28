/* Zweite, unabhängige Formenlehre für die Prüfung der Station „Time Machine 5“ (js/games/gym/e5-time-*.js). Benutzt nichts aus der Station:
   eigene Schreibregeln für -s, -ing und -ed, eine eigene, von Hand getippte Liste der unregelmäßigen Verben, eine eigene Zuordnung
   Person → I/he/they und eine eigene Liste der Signalwörter. Benutzt von tests/lib/e5-time-props.js. */

/* Grundform: simple past (mehrere mit /), past participle */
const UNREG = {};
`be was/were been|become became become|begin began begun|break broke broken|bring brought brought|build built built|burn burned/burnt burned/burnt|buy bought bought|catch caught caught|choose chose chosen
come came come|cost cost cost|cut cut cut|dig dug dug|do did done|draw drew drawn|dream dreamed/dreamt dreamed/dreamt|drink drank drunk|drive drove driven|eat ate eaten|fall fell fallen|feed fed fed|feel felt felt|fight fought fought
find found found|fly flew flown|forget forgot forgotten|freeze froze frozen|get got got|give gave given|go went gone|grow grew grown|have had had|hear heard heard|hide hid hidden|hit hit hit|hold held held|hurt hurt hurt
keep kept kept|know knew known|lay laid laid|learn learned/learnt learned/learnt|leave left left|lie lay lain|lose lost lost|make made made|mean meant meant|meet met met|pay paid paid|put put put|read read read|ride rode ridden
ring rang rung|rise rose risen|run ran run|say said said|see saw seen|sell sold sold|send sent sent|set set set|shine shone shone|sing sang sung|sit sat sat|sleep slept slept|smell smelled/smelt smelled/smelt
speak spoke spoken|spell spelled/spelt spelled/spelt|spend spent spent|stand stood stood|steal stole stolen|swim swam swum|take took taken|teach taught taught|tell told told|think thought thought|throw threw thrown
understand understood understood|wake woke woken|wear wore worn|win won won|write wrote written`.split(/[|\n]/).forEach((x) => { const [v, p, pp] = x.trim().split(' '); UNREG[v] = { past: p.split('/'), pp: pp.split('/') }; });

const V = 'aeiou';
const vok = (c) => V.includes(c);
/** letzte Silbe betont und kurz: einsilbige Verben mit genau einem Vokal vor genau einem Konsonanten, dazu die zweisilbigen mit Betonung am Ende */
const ENDBETONT = ['begin', 'forget', 'prefer'];
const doppelt = (v) => (/[^aeiou]$/.test(v) && !/[wxy]$/.test(v) && /(^|[^aeiou]|qu)[aeiou][^aeiou]$/.test(v) && (v.match(/[aeiou]+/g).length === 1 || ENDBETONT.includes(v)));
const LL = (v) => v === 'travel'; // britisch mit ll, amerikanisch mit l
const s = (v) => (v === 'have' ? 'has' : v === 'be' ? 'is' : /y$/.test(v) && !vok(v[v.length - 2]) ? v.slice(0, -1) + 'ies' : /(ch|sh|ss|x|z|s|o)$/.test(v) ? v + 'es' : v + 's');
const ing = (v) => (LL(v) ? [v + 'ling', v + 'ing'] : /ie$/.test(v) ? [v.slice(0, -2) + 'ying'] : /e$/.test(v) && !/(ee|oe|ye)$/.test(v) ? [v.slice(0, -1) + 'ing'] : doppelt(v) ? [v + v[v.length - 1] + 'ing'] : [v + 'ing']);
const ed = (v) => (LL(v) ? [v + 'led', v + 'ed'] : /e$/.test(v) ? [v + 'd'] : /y$/.test(v) && !vok(v[v.length - 2]) ? [v.slice(0, -1) + 'ied'] : doppelt(v) ? [v + v[v.length - 1] + 'ed'] : [v + 'ed']);
const past = (v) => (UNREG[v] ? UNREG[v].past : ed(v));

/** Person eines Subjekts, nur aus dem Text: 1 bis 6 */
const EINZAHL = /^(he|she|it|emma|ben|leo|olivia|harry|ruby|jack|priya|amir|zoe|mr \w+|mrs \w+|everybody|someone|biscuit|rocky)$/;
const MEHRZAHL = /^(they|zoe and ben|the twins|harry and leo|ben and leo|zoe and ruby|the (two )?(boys|girls|children|teams|cats|lions|thieves|pirates|police|fans|lessons|others|roads|shops|strawberries|sandwiches|tickets|windows|penguins|players|monkeys|pancakes|stairs|streets|biscuits|shoes))$/;
function person(sub) {
  const x = sub.trim().toLocaleLowerCase('en');
  if (/^(bees|penguins|ants|bats|camels|elephants|baby kangaroos|many birds|(many )?children in \w+)$/.test(x)) return 6;
  if (/^(water|the river thames|(the word “)?poison)$/.test(x.replace(/”$/, ''))) return 3;
  if (x === 'i') return 1;
  if (x === 'you') return 2;
  if (x === 'we' || / and i$/.test(x)) return 4;
  if (EINZAHL.test(x)) return 3;
  if (MEHRZAHL.test(x) || / and /.test(x)) return 6;
  const m = /^(my|your|our|the|a|an|this|these|their|his|her|\w+'s) (.*)$/.exec(x);
  if (!m) return null;
  if (m[1] === 'these') return 6;
  const kern = m[2].split(' of ')[0].split(' in ')[0].split(' ').pop();
  if (m[1] === 'a' || m[1] === 'an' || m[1] === 'this') return 3;
  if (/^(children|people|police|mice|feet|twins)$/.test(kern)) return 6;
  if (/s$/.test(kern) && !/(ss|us|class|bus)$/.test(kern)) return 6;
  return 3;
}

/** Signalwörter → 'pres' | 'prog' | 'past' | null (null auch bei Widerspruch) */
const SIGNAL = [['past', /\b(yesterday|ago|last (week|weekend|month|year|night|summer|winter|spring|autumn|christmas|\w+day)|when (i|he|she) was|in 19\d\d)\b/i], ['prog', /\b(now|at the moment|at this moment)\b|\b(look|listen)!/i],
  ['pres', /\b(every (day|morning|evening|summer|winter|year|weekend|month|week|night|\w+day)|always|usually|often|sometimes|never|on \w+days|(once|twice|(three|four|five) times) a (day|week|month|year))\b/i]];
function zeit(text) { const l = SIGNAL.filter((x) => x[1].test(text)).map((x) => x[0]); return l.length === 1 ? l[0] : null; }

const kurz = { am: 'am not', is: "isn't", are: "aren't", was: "wasn't", were: "weren't", do: "don't", does: "doesn't", did: "didn't" };
const beP = (p) => (p === 1 ? 'am' : p === 3 ? 'is' : 'are'), beV = (p) => (p === 1 || p === 3 ? 'was' : 'were'), tun = (z, p) => (z === 'past' ? 'did' : p === 3 ? 'does' : 'do');
/** alle üblichen richtigen Schreibungen (ohne die an die Person gehängten Kurzformen) */
function formen({ v, z, p, neg, teil }) {
  const nicht = (a) => (a === 'am' ? ['am not'] : [kurz[a], a + ' not']);
  teil = teil || 'voll';
  if (v === 'be') return neg ? nicht(beV(p)) : [beV(p)];
  const aux = z === 'prog' ? beP(p) : tun(z, p);
  if (teil === 'aux') return [aux];
  if (teil === 'neg' || teil === 'kurz') return nicht(aux);
  if (teil === 'haupt') return z === 'prog' ? ing(v) : [v];
  if (z === 'prog') return [].concat(...(neg ? nicht(aux) : [aux]).map((a) => ing(v).map((i) => `${a} ${i}`)));
  if (neg) return nicht(aux).map((a) => `${a} ${v}`);
  return z === 'past' ? past(v) : [p === 3 ? s(v) : v];
}
/** Verben, die hier nie in der Verlaufsform stehen dürfen */
const ZUSTAND = ['know', 'like', 'love', 'hate', 'want', 'need', 'believe', 'belong', 'cost', 'mean', 'prefer', 'remember', 'understand', 'own', 'seem'];
module.exports = { UNREG, s, ing, ed, past, person, zeit, formen, ZUSTAND, doppelt };
