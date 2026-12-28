/* Zweite, unabhängige Grammatik für die Prüfung der Station „Grammar Workshop“ (js/games/gym/e5-grammar-*.js). Benutzt nichts aus der
   Station: eigene Schreibregeln für Plural, he/she/it-Form und Genitiv, eigene, von Hand getippte Listen (unregelmäßige Plurale, Verben,
   nicht zählbare Nomen, stumme und gesprochene Anfangslaute), eigene Bestimmung der Person aus dem Text des Subjekts und eine eigene
   Wortstellungslehre für Sätze aus Bausteinen. Benutzt von tests/lib/e5-grammar-props.js. */

const wort = (s) => String(s).toLowerCase().replace(/[’‘´`]/g, "'").trim();
const V = 'aeiou';

/* ---------- Nomen ---------- */
const UNREG = { child: 'children', man: 'men', woman: 'women', policeman: 'policemen', snowman: 'snowmen', foot: 'feet', tooth: 'teeth', mouse: 'mice', goose: 'geese', sheep: 'sheep', fish: 'fish', person: 'people' };
const VES = ['knife', 'wife', 'life', 'half', 'wolf', 'leaf', 'loaf', 'shelf', 'thief', 'calf', 'scarf'];
const OES = ['tomato', 'potato', 'hero', 'echo'];
/** Wörter, bei denen es zwei übliche Plurale gibt: dürfen nie als Aufgabe vorkommen */
const DOPPELT = ['mango', 'volcano', 'tornado', 'mosquito', 'scarf', 'hoof', 'dwarf', 'roof', 'cargo', 'zero', 'fish', 'penny', 'person', 'flamingo'];
function plural(sg) {
  const w = sg.split(' '), x = w.pop();
  const p = UNREG[x] || (VES.includes(x) ? x.replace(/fe?$/, 'ves') : OES.includes(x) ? x + 'es' : /y$/.test(x) && !V.includes(x[x.length - 2]) ? x.slice(0, -1) + 'ies' : /(s|x|z|ch|sh)$/.test(x) ? x + 'es' : x + 's');
  return w.concat(p).join(' ');
}
const PLURALE = new Set(Object.values(UNREG).concat(['trousers', 'jeans', 'scissors', 'glasses', 'police', 'clothes']));
const EINZAHL_S = /^(bus|class|glass|dress|boss|address|princess|tennis|maths|news|chris|james|lucas|jones|this|gas|circus|grass|us|its|his|octopus|walrus)$/;
/** a oder an nach dem Klang des nächsten Wortes */
function artikel(w) {
  const x = wort(w).replace(/["“”(]/g, '');
  if (/^(hour|honest|honour)/.test(x)) return 'an';
  if (/^(uni(?!nt|nv)|use|usu|ufo|euro|one|once|ukulele)/.test(x)) return 'a';
  return V.includes(x[0]) ? 'an' : 'a';
}
const UNZAEHLBAR = 'milk water bread cheese butter money time homework sugar juice rice music information luggage honey salt snow traffic flour furniture air rain advice coffee tea space meat news help soup lemonade chocolate work food fun sport weather paper glue hair sand fruit jam ketchup petrol'.split(' ');
/** Genitiv: Namen auf -s dürfen beides */
function genitiv(besitzer, mehrere) {
  const last = besitzer.split(' ').pop();
  if (!/s$/.test(last)) return [besitzer + "'s"];
  return mehrere ? [besitzer + "'"] : [besitzer + "'s", besitzer + "'"];
}

/* ---------- Person ---------- */
const MAENNER = /^(ben|leo|tom|harry|jack|max|adam|finn|oliver|noah|tim|sam|chris|james|lucas|joe|mr .*|grandpa|dad|uncle .*|.*\b(brother|dad|father|uncle|grandpa|boy|man|king|postman|policeman|cousin (tim|finn)|husband))$/;
const FRAUEN = /^(emma|lily|zoe|mia|ruby|ella|lucy|grace|charlotte|olivia|kate|jane|mrs .*|ms .*|grandma|mum|aunt .*|.*\b(sister|mum|mother|aunt|grandma|girl|woman|queen|witch|cousin (jane|lucy|kate)|wife))$/;
/** I | he | she | it | we | you | they nach dem Text des Subjekts (mehrere möglich, wenn der Text es offen lässt) */
function person(s) {
  const x = wort(s);
  if (/^(i|he|she|it|we|you|they)$/.test(x)) return [x === 'i' ? 'I' : x];
  if (/^you and /.test(x)) return ['you'];
  if (/ and (i|me)$/.test(x)) return ['we'];
  if (/ and /.test(x)) return ['they'];
  const k = x.replace(/ (on|in|of|with|from|under|behind|over|next) .*$/, '');
  if (MAENNER.test(k)) return ['he'];
  if (FRAUEN.test(k)) return ['she'];
  const n = k.split(' ').pop();
  if (/^(everybody|everyone|somebody|someone|nobody|anybody|who)$/.test(n)) return ['he', 'she'];
  if (UNZAEHLBAR.includes(n)) return ['it'];
  if (PLURALE.has(n) || (/s$/.test(n) && !/(ss|us)$/.test(n) && !EINZAHL_S.test(n) && !/'s$/.test(n))) return ['they'];
  return ['it', 'he', 'she'];
}
const dritte = (s) => /^(he|she|it)$/.test(person(s)[0]);

/* ---------- Verben ---------- */
const VERBEN = ('bake bring brush build buy carry catch chase clean climb close collect come cook copy count cry dance do draw drink drive eat feed find fix fly forget get give go grow hate have hear help hide hold hunt hurry juggle jump keep '
  + 'know laugh learn leave like listen live look lose love make meet need open phone play practise put rain read repair ride ring run say score see sell send shout show sing sit skate sleep smell smile speak stand stay stop study swim take teach tell think '
  + 'follow hurt tidy tie touch turn use visit wait wake walk wash watch wear whistle win work worry write believe hope park pay bring cross brush take score').split(' ');
const s3 = (v) => { const [x, ...r] = v.split(' '); return [{ have: 'has', be: 'is' }[x] || (/y$/.test(x) && !V.includes(x[x.length - 2]) ? x.slice(0, -1) + 'ies' : /(o|s|x|z|ch|sh)$/.test(x) ? x + 'es' : x + 's'), ...r].join(' '); };
const S3 = new Map(VERBEN.map((v) => [s3(v), v]));
/** → { v: Grundform, s: true bei -s } oder null; „get up“ zählt als Ganzes */
function verb(ch) {
  const [x, ...r] = wort(ch).split(' ');
  if (r.length && !/^(up|on|off|out|down)$/.test(r.join(' '))) return null;
  if (VERBEN.includes(x)) return { v: x, s: false };
  if (S3.has(x)) return { v: S3.get(x), s: true };
  return null;
}
const beForm = (s) => (person(s)[0] === 'I' ? 'am' : dritte(s) ? 'is' : 'are');
const haveForm = (s) => (dritte(s) ? 'has' : 'have');
const doForm = (s) => (dritte(s) ? 'does' : 'do');

/* ---------- Bausteine einordnen ---------- */
const TAG = '(mon|tues|wednes|thurs|fri|satur|sun)day';
const ZEIT = new RegExp(`^(on ${TAG}|every |at (night|midnight|lunchtime|breakfast|the weekend|the end|half |ten$|[a-z]+ o'clock)|in the (morning|afternoon|evening|holidays|summer holidays)|in (spring|summer|autumn|winter|january|february|march|april|may|june|july|august|september|october|november|december)$|after |before |during |today|tomorrow|this (morning|afternoon|evening|week|year)|now$)`);
const ORT = /^(in|at|on|to|under|near|behind|outside|in front of|down|from|for|next to|upstairs|inside|home|here)( |$)/;
const HAEUFIG = /^(always|usually|often|sometimes|never)$/;
const art = (ch) => { const x = wort(ch); return ZEIT.test(x) ? 'Z' : ORT.test(x) ? 'P' : HAEUFIG.test(x) ? 'H' : 'X'; };

/**
 * Ist die Folge der Bausteine ein richtiger englischer Satz? S: das Subjekt; form: 'aussage' | 'nein' | 'frage' | 'wer'; o.streng: am Satzende
 * nur Ort vor Zeit; o.tun: „do“ ist hier das Vollverb; o.be: Ergänzungen in dieser Reihenfolge (Sätze mit be). Regeln: Subjekt – (Häufigkeit) – Verb – Objekt – Ort und Zeit;
 * die Zeit darf vorn stehen, der Ort nur, wenn der Satz ein Objekt hat und er keine Richtung nennt.
 */
function satzOk(teile, S, form, o = {}) {
  let t = teile.map(wort);
  const istBe = t.some((x) => /^(am|is|are|isn't|aren't|am not)$/.test(x));
  const s = wort(S), mitObjekt = t.some((x, i) => i && art(x) === 'X' && x !== s && !verb(x) && !/^(not|got|can|can't|am|is|are|isn't|aren't|am not|has|have|hasn't|haven't|do|does|don't|doesn't|who|what|where|when|how often|what time)$/.test(x));
  let hinten = false, davor = '';
  if (form === 'aussage' || form === 'nein') {
    const v = [];
    while (t.length && /[ZP]/.test(art(t[0]))) v.push(t.shift());
    const vs = v.map(art).join(''); davor = vs;
    if (istBe && /P/.test(vs)) return null; // „In the circus my grandpa is a clown“: offen gelassen
    if (!/^(|Z|P|ZP)$/.test(vs)) return false;
    if (v.some((x) => art(x) === 'P' && (!mitObjekt || /^(to|for|down|from)\b/.test(x)))) return false;
    if (/^(sometimes|usually|often)$/.test(t[0])) { t.shift(); hinten = true; if (vs) return null; }
    if (t.shift() !== s) return false;
  } else if (form === 'wer') { if (t.shift() !== 'who') return false; }
  const drei = form === 'wer' ? true : dritte(s);
  if (form === 'aussage' || form === 'wer') {
    if (HAEUFIG.test(t[0])) { if (hinten) return false; hinten = true; t.shift(); }
    const x = t.shift();
    if (x === 'can') { const v = verb(t.shift() || ''); if (!v || v.s) return false; } else if (/^(am|is|are)$/.test(x)) { if (x !== (form === 'wer' ? 'is' : beForm(s))) return false; return beRest(t, o); } else if (/^(has|have)$/.test(x) && t[0] === 'got') { if (x !== (drei ? 'has' : 'have')) return false; t.shift(); } else { const v = verb(x || ''); if (!v || v.s !== drei || (v.v === 'do' && !o.tun)) return false; }
  } else if (form === 'nein') {
    const x = t.shift();
    if (/^(isn't|aren't|am not)$/.test(x)) { if (x !== { is: "isn't", are: "aren't", am: 'am not' }[beForm(s)]) return false; return beRest(t, o); }
    if (/^(hasn't|haven't)$/.test(x)) { if (x !== haveForm(s) + "n't" || t.shift() !== 'got') return false; } else { if (x !== "can't" && x !== doForm(s) + "n't") return false; const v = verb(t.shift() || ''); if (!v || v.s) return false; }
  } else {
    const x = t.shift();
    if (t.shift() !== s) return false;
    if (/^(is|are|am)$/.test(x)) return !!o.be && !t.some((y, i) => !i && verb(y) && !verb(y).s) && x === beForm(s) && beRest(t, o);
    if (/^(has|have)$/.test(x)) { if (x !== haveForm(s) || t.shift() !== 'got') return false; } else { if (x !== 'can' && x !== doForm(s)) return false; const v = verb(t.shift() || ''); if (!v || v.s || (v.v === 'do' && !o.tun)) return false; }
  }
  // Rest: Objekt direkt nach dem Verb, dann Ort und Zeit
  if (mitObjekt && t.some((x) => art(x) === 'X')) { if (art(t[0]) !== 'X') return false; t.shift(); }
  if (/^(sometimes|often)$/.test(t[t.length - 1])) { if (hinten) return false; if (/P/.test(davor)) return null; t.pop(); }
  const r = t.map(art).join('');
  return /^P*Z*$/.test(r) || (!o.streng && /^Z*P*$/.test(r));
}
/** nach be: die Ergänzungen in ihrer Reihenfolge */
const beRest = (t, o) => { const soll = (o.be || []).map(wort).filter((x) => t.includes(x)); return JSON.stringify(t) === JSON.stringify(soll) && t.length >= 1; };

/* ---------- Pronomen ---------- */
const PRON = { I: ['I', 'me', 'my'], you: ['you', 'you', 'your'], he: ['he', 'him', 'his'], she: ['she', 'her', 'her'], it: ['it', 'it', 'its'], we: ['we', 'us', 'our'], they: ['they', 'them', 'their'] };

module.exports = { wort, plural, DOPPELT, artikel, UNZAEHLBAR, genitiv, person, dritte, s3, verb, beForm, haveForm, doForm, art, satzOk, PRON, ZEIT, ORT };
