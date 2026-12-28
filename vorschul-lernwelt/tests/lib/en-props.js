/* Eigenschaftsprüfung der Englisch-Aufgaben (js/games/klasse4/en-tasks.js), gemeinsam benutzt von tests/lint-english.js (Kommandozeile, Node)
   und tests/suites/english.js (Browser: Aufgaben werden im Browser erzeugt, die Prüfung läuft in Node).
   collect(E, n, modes)  → läuft dort, wo die Logik geladen ist: je Fertigkeit und Stufe n Aufgaben (in beiden Modi „hören“ und „lesen“), Lint, innere Eindeutigkeit, Wiederaufbau.
   analyse(res, n)       → läuft in Node: UNABHÄNGIGE Prüfung (tests/lib/en-regeln.js) – genau eine gültige Antwort, und zwar die gespeicherte –, Schwierigkeit steigt, genug Verschiedenes. */
const spearman = (xs, ys) => {
  const rank = (a) => a.map((v) => a.filter((w) => w < v).length + (a.filter((w) => w === v).length + 1) / 2);
  const rx = rank(xs), ry = rank(ys), n = xs.length;
  const mx = rx.reduce((a, b) => a + b, 0) / n, my = ry.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { sxy += (rx[i] - mx) * (ry[i] - my); sxx += (rx[i] - mx) ** 2; syy += (ry[i] - my) ** 2; }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0;
};

function collect(E, n, modes) {
  const tasks = [], bad = [];
  (modes || ['hear', 'read']).forEach((mode) => {
    E.voice = mode;
    E.ids.forEach((id) => {
      for (let lv = 1; lv <= 8; lv++) {
        for (let i = 0; i < n; i++) {
          let t;
          try { t = E.gen(id, lv); } catch (e) { bad.push(`${id}${lv}: Erzeugung fehlgeschlagen (${e.message})`); continue; }
          const lint = E.lint(t).concat(E.verify(t));
          if (lint.length) bad.push(`${id}${lv} ${t.k} [${mode}]: ${lint.join('; ')}`);
          try {
            const again = E.build(id, t.k, JSON.parse(JSON.stringify(t.p)));
            if (JSON.stringify(again) !== JSON.stringify(t)) bad.push(`${id}${lv} ${t.k}: Wiederaufbau ergibt eine andere Aufgabe`);
          } catch (e) { bad.push(`${id}${lv} ${t.k}: Wiederaufbau fehlgeschlagen (${e.message})`); }
          if (t.ui === 'build') {
            if (!E.check(t, t.a.slice())) bad.push(`${id}${lv} ${t.k}: richtige Antwort abgelehnt`);
            const rev = t.a.slice().reverse();
            if (rev.join(' ') !== t.a.join(' ') && E.check(t, rev)) bad.push(`${id}${lv} ${t.k}: umgekehrte Reihenfolge angenommen`);
            if (E.check(t, t.a.slice(0, -1))) bad.push(`${id}${lv} ${t.k}: unvollständige Antwort angenommen`);
          } else {
            if (!E.check(t, t.a)) bad.push(`${id}${lv} ${t.k}: richtige Antwort abgelehnt`);
            t.opts.forEach((o) => { if (o !== t.a && E.check(t, o)) bad.push(`${id}${lv} ${t.k}: falsche Antwort ${o} angenommen`); });
          }
          const c = JSON.parse(JSON.stringify(t));
          c.metric = E.metric(t);
          c.mode = mode;
          tasks.push(c);
        }
      }
    });
  });
  E.voice = null;
  return { tasks, bad };
}

/* ---------------- unabhängige Prüfung einer Aufgabe ---------------- */
function makeChecker(ED, R) {
  const byEn = ED.byEn, V = ED.V;
  const byDe = {}; V.forEach((w) => { byDe[w.de] = w; });
  const homOf = (x) => ED.HOM.findIndex((g) => g.map((y) => y.toLowerCase()).includes(x.toLowerCase()));
  const parseExpr = (q) => {
    const m = q.match(/„([a-z -]+) (plus|minus|times) ([a-z -]+)“/);
    if (!m) return null;
    const a = R.readNum(m[1]), b = R.readNum(m[3]);
    if (a === null || b === null) return null;
    return m[2] === 'plus' ? a + b : m[2] === 'minus' ? a - b : a * b;
  };
  const dateOf = (s) => { // „the third of May“ → [3, 5] ; „3 May“
    let m = s.match(/^the ([a-z-]+) of ([A-Z][a-z]+)$/);
    if (m) { const d = R.readOrd(m[1]), mo = R.MON.indexOf(m[2].toLowerCase()); return d && mo >= 0 ? [d, mo] : null; }
    m = s.match(/^(\d+) ([A-Z][a-z]+)$/);
    if (m) { const mo = R.MON.indexOf(m[2].toLowerCase()); return mo >= 0 ? [+m[1], mo] : null; }
    return null;
  };
  const CL = [ // Hinweissätze → Eigenschaft (eigene Muster; „It …“: gespeicherte ältere Rätsel)
    [/^(?:I have|It has) got no legs\.$/, () => ['legs', 0]], [/^(?:I have|It has) got ([a-z]+) legs\.$/, (m) => ['legs', R.readNum(m[1])]],
    [/^(?:I|It) can fly\.$/, () => ['fly', 1]], [/^(?:I|It) cannot fly\.$/, () => ['fly', 0]], [/^(?:I am|It is) a farm animal\.$/, () => ['farm', 1]], [/^(?:I am|It is) not a farm animal\.$/, () => ['farm', 0]],
    [/^I live in the water\.$/, () => ['water', 1]], [/^I do not live in the water\.$/, () => ['water', 0]], [/^I eat grass\.$/, () => ['grass', 1]], [/^I do not eat grass\.$/, () => ['grass', 0]],
    [/^I am bigger than a dog\.$/, () => ['big', 1]], [/^I am not bigger than a dog\.$/, () => ['big', 0]],
  ];
  // Rätsel über Tiere, Berufe, Orte und Dinge: eigene Lösungstabelle, erkannt am Text (nicht an der Kennung)
  const RAET = [[/sleep in the day.*eat mice/, 'owl'], [/a bird, but I cannot fly/, 'penguin'], [/get milk from me/, 'cow'], [/I make honey/, 'bee'], [/My house is always on my back/, 'snail'], [/can jump and I can swim.*baby, I have got no legs/, 'frog'],
    [/neck is very long/, 'giraffe'], [/not a fish.*bigger than a bus/, 'whale'], [/more legs than a bee/, 'spider'], [/baby sits in a bag/, 'kangaroo'], [/buy bread and cakes in my shop/, 'baker'], [/hospital.*Open your mouth/, 'doctor'],
    [/children go to school with me.*ticket/, 'bus driver'], [/I have got cows and pigs/, 'farmer'], [/write on the board/, 'teacher'], [/dogs, cats and hamsters.*help them/, 'vet'], [/clouds under me/, 'pilot'], [/car is red.*bring a lot of water/, 'firefighter'],
    [/People buy my songs/, 'singer'], [/read.*take things home/, 'library'], [/a lot of trains here/, 'station'], [/Nurses and doctors work here/, 'hospital'], [/no fish.*pay before you swim/, 'swimming pool'], [/Lions and penguins live here/, 'zoo'],
    [/sit in the dark/, 'cinema'], [/Ships go under me/, 'bridge'], [/hair does not get wet/, 'umbrella'], [/small, but I can open a house/, 'key'], [/When you are sad, I am sad/, 'mirror'], [/on a birthday cake.*wind/, 'candle'], [/nose is a carrot/, 'snowman'],
    [/a lot of words.*open and close me/, 'book'], [/two legs.*Paper does not like me/, 'scissors'], [/sit on your nose/, 'glasses'], [/four legs.*close your eyes/, 'bed'], [/run, but.*Fish live in me/, 'river'], [/colours.*sun and rain/, 'rainbow']];
  /** Liste aller gültigen Antworten (bei „pick“ eine Teilmenge der Optionen; bei „build“ alle gültigen Reihenfolgen) */
  return function validOf(t) {
    const p = t.p, f = t.fig || {};
    const read = !!t.reading;
    switch (t.k) {
      case 'bild': { const amb = { '👅': ['tongue', 'mouth'], '👄': ['mouth', 'tongue'] }[f.emoji]; // Zunge im Mund: Bild ist mit beiden Wörtern vertretbar
        return t.opts.filter((o) => byEn[o] && ((byEn[o].pic === f.emoji && V.filter((w) => w.pic === f.emoji).length === 1) || (amb && amb.includes(o)))); }
      case 'en2de': { const g = R.deGroup(byEn[p.w].de); return t.opts.filter((o) => byDe[o] && (byDe[o].en === p.w || g.includes(o))); }
      case 'de2en': { const m = t.q.match(/^Wie heißt „(.+)“ auf Englisch\?$/); const g = m ? R.deGroup(m[1]) : []; return t.opts.filter((o) => byEn[o] && m && g.includes(byEn[o].de)); }
      case 'odd': { // Haus, Schule und Stadt überschneiden sich (Gebäude, Räume, Möbel): Gruppe und Ausreißer nie aus zweien davon → mehrdeutig
        const cnt = {}; t.opts.forEach((o) => { cnt[byEn[o].topic] = (cnt[byEn[o].topic] || 0) + 1; });
        const tp = Object.keys(cnt);
        if (tp.length === 2 && tp.every((x) => ['house', 'school', 'town'].includes(x))) return t.opts.slice();
        return t.opts.filter((o) => cnt[byEn[o].topic] === 1 && tp.length === 2); }
      case 'spell': return t.opts.filter((o) => byEn[o] && byEn[o].en === o);
      case 'letters': { const w = t.a.join(''); const sameLetters = t.opts.slice().sort().join('') === w.split('').sort().join(''); return sameLetters && byEn[w] && !V.some((x) => x.en !== w && x.en.split('').sort().join('') === w.split('').sort().join('')) ? [t.a] : []; }
      case 'hword': {
        if (read && t.optKind === 'text' && !f.audio) return t.opts.filter((o) => byDe[o] && byDe[o].en === p.say);
        if (t.optKind === 'emoji') return t.opts.filter((o) => byEn[p.say] && byEn[p.say].pic === o);
        return t.opts.filter((o) => o === p.say);
      }
      case 'hnum': { const n = R.readNum(p.say); return t.opts.filter((o) => +o === n); }
      case 'htime': { const tm = R.readTime(p.say); return t.opts.filter((o) => R.sameTime(R.readClock(o), tm)); }
      case 'hsent': { const s = ED.SENT.find((x) => x[0] === p.say); return s ? t.opts.filter((o) => o === s[1]) : []; }
      case 'dikt': return [t.a].filter((a) => a.join(' ') + '.' === p.say || a.join(' ') + '?' === p.say);
      case 'z2w': { const n = +t.fig.text; return t.opts.filter((o) => R.readNum(o) === n); }
      case 'w2z': { const n = R.readNum(t.fig.text); return t.opts.filter((o) => +o === n); }
      case 'rechnen': { const r = parseExpr(t.q); return t.opts.filter((o) => +o === r); }
      case 'uhr': { const c = R.readClock(t.fig.clock); return t.opts.filter((o) => R.sameTime(R.readTime(o), c)); }
      case 'uhr2': { const m = t.q.match(/„(.+)“/); const tm = R.readTime(m[1]); return t.opts.filter((o) => R.sameTime(R.readClock(o), tm)); }
      case 'ordnung': { const m = t.q.match(/„(.+)“/); const s = m[1]; const isDig = /^\d/.test(s);
        if (isDig) { const n = R.readOrdDigits(s); return t.opts.filter((o) => R.readOrd(o) === n); }
        const n = R.readOrd(s); return t.opts.filter((o) => R.readOrdDigits(o) === n); }
      case 'folge': {
        const m = t.q.match(/^Welcher (Tag|Monat) (kommt nach|kommt vor|steht zwischen) „([A-Za-z]+)“( und „([A-Za-z]+)“)?\?$/);
        const arr = m[1] === 'Tag' ? R.DAY : R.MON;
        const x = m[3].toLowerCase();
        let want;
        if (m[2] === 'kommt nach') want = R.cyc(arr, x, 1); else if (m[2] === 'kommt vor') want = R.cyc(arr, x, -1); else want = R.cyc(arr, x, 1);
        if (m[2] === 'steht zwischen' && R.cyc(arr, x, 2) !== m[5].toLowerCase()) return [];
        return t.opts.filter((o) => o.toLowerCase() === want);
      }
      case 'datum': {
        const m = t.q.match(/„(.+)“/); const d = dateOf(m[1]);
        return t.opts.filter((o) => { const e = dateOf(o); return e && d && e[0] === d[0] && e[1] === d[1]; });
      }
      case 'ordnen': { const v = R.validOrders(t.a, t.full.slice(-1)); const ok = v && v.length === 1 && v[0].join(' ') === t.a.join(' '); return ok ? [t.a] : []; }
      case 'be': case 'hg': case 's3': case 'can': case 'neg': case 'quest': case 'there': case 'art': case 'plural': case 'quant': case 'prep': case 'poss': case 'cont': case 'pron': {
        const g = f.gap;
        if (t.k === 'poss' && !/ Gemeint (ist|sind) /.test(t.q)) return []; // der Bezug des Possessivs muss in der Frage stehen, sonst gibt es mehrere Lesarten
        const ab = R.absurd(g.replace('__', t.a)); if (ab) return []; // Unsinnssatz
        if (t.k === 'pron' && /^The (dog|cat|rabbit|horse|pig)\b/.test(g)) return t.opts.filter((o) => ['He', 'She', 'It'].includes(o)); // Haustier: he/she vertretbar
        return t.opts.filter((o) => R.judge(g.replace('__', o), false).ok);
      }
      case 'richtig': if (R.absurd(t.a)) return []; return t.opts.filter((o) => R.judge(o, false).ok);
      case 'antwort': {
        const qt = R.qType(f.bubble);
        return t.opts.filter((o) => R.fits(qt, R.aType(o)));
      }
      case 'sit': { const a = R.actOf(t.a); return t.opts.filter((o) => R.actOf(o) !== null && R.sameAct(R.actOf(o), a)); }
      case 'mc': { const tx = ED.TEXTS.find((x) => x.id === p.tid); const qq = tx.qs[p.qi]; return tx.text.includes(qq.ev) && (!qq.ev2 || (tx.text.includes(qq.ev2) && t.rule.includes(qq.ev2))) ? t.opts.filter((o) => o === qq.a) : []; }
      case 'tf': { const tx = ED.TEXTS.find((x) => x.id === p.tid); const qq = tx.qs[p.qi]; return tx.text.includes(qq.ev) && (!qq.ev2 || (tx.text.includes(qq.ev2) && t.rule.includes(qq.ev2))) ? t.opts.filter((o) => o === (qq.ok ? 'Richtig' : 'Falsch')) : []; }
      case 'rid': {
        const clues = t.fig.text.split('\n').slice(1).map((s) => { for (const [re, fn] of CL) { const m = s.match(re); if (m) return fn(m); } return null; });
        if (clues.some((c) => !c)) return [];
        // eigene Tabelle der unklaren Fälle (je nach Sicht verschieden): etwa Affe (Beine), Pferd, Hund, Katze (Bauernhof), Ente (Wasser) – ein solches Tier passt zu jedem Hinweis dieser Eigenschaft
        const UNCLEAR = { monkey: ['legs', 'grass', 'big'], horse: ['farm'], dog: ['farm', 'grass'], cat: ['farm', 'grass'], pig: ['grass', 'big'], duck: ['water', 'grass'], bird: ['grass', 'big'], fish: ['grass', 'big'],
          snake: ['water', 'big'], giraffe: ['grass'], penguin: ['water', 'big'], frog: ['water'] };
        return t.opts.filter((o) => clues.every(([ft, v]) => ED.RID[o] && (ED.RID[o][ft] === v || (UNCLEAR[o] || []).includes(ft))));
      }
      case 'raet': { const hit = RAET.filter(([re]) => re.test(f.text.replace(/\n/g, ' '))); return hit.length === 1 ? t.opts.filter((o) => o === hit[0][1]) : []; }
      default: return null;
    }
  };
}

let CHK = null;
function loadED() {
  const fs = require('fs'), path = require('path'), vm = require('vm');
  const root = process.env.EN_ROOT || path.resolve(__dirname, '..', '..');
  const win = { LT: { util: {}, k4: {} } };
  const ctx = vm.createContext({ window: win, console });
  vm.runInContext(fs.readFileSync(path.join(root, process.env.EN_DATA || 'js/games/klasse4/en-daten.js'), 'utf8'), ctx);
  return win.LT.k4.ed;
}
function analyse(res, n, opts) {
  const R = require(process.env.EN_RULES || './en-regeln');
  const ED = loadED();
  const validOf = makeChecker(ED, R);
  const bad = res.bad.slice();
  const rows = [], mono = [], total = {}, kinds = {};
  const by = {};
  res.tasks.forEach((t) => {
    const key = t.skill + '|' + t.lv;
    (by[key] = by[key] || []).push(t);
    total[t.skill] = (total[t.skill] || 0) + 1;
    kinds[t.skill + ':' + t.k] = (kinds[t.skill + ':' + t.k] || 0) + 1;
    let v;
    try { v = validOf(t); } catch (e) { v = null; if (bad.length < 200) bad.push(`Prüfer-Fehler ${t.skill}${t.lv} ${t.k}: ${e.message}`); }
    if (v === null) { if (bad.length < 200) bad.push(`Prüfer kennt Art ${t.k} nicht`); return; }
    const exp = t.ui === 'build' ? [t.a] : [t.a];
    const same = v.length === 1 && JSON.stringify(v[0]) === JSON.stringify(t.a);
    if (!same && bad.length < 200) bad.push(`Prüfer ${t.skill}${t.lv} ${t.k} [${t.mode}]: gültig ${JSON.stringify(v)} ≠ ${JSON.stringify(t.a)} (${t.q} ${t.fig && (t.fig.gap || t.fig.text || t.fig.bubble) || ''} ${JSON.stringify(t.opts)})`);
  });
  const ids = Array.from(new Set(res.tasks.map((t) => t.skill)));
  const o = Object.assign({ rho: 0.75, drop: 1, span: 2.5 }, opts || {});
  ids.forEach((id) => {
    const ms = [];
    for (let lv = 1; lv <= 8; lv++) {
      const ts = (by[id + '|' + lv] || []).filter((t) => t.mode === 'hear' || !res.tasks.some((x) => x.mode === 'hear'));
      const distinct = new Set(ts.map((t) => JSON.stringify(t.p))).size;
      const m = ts.reduce((a, t) => a + t.metric, 0) / (ts.length || 1);
      const ks = Array.from(new Set(ts.map((t) => t.k))).join(',');
      rows.push([id, lv, distinct, Number(m.toFixed(2)), ks]);
      ms.push(m);
      if (ts.length >= 100 && distinct < 15) bad.push(`${id}${lv}: nur ${distinct} verschiedene Aufgaben`);
    }
    let drop = 0;
    for (let i = 1; i < ms.length; i++) drop = Math.max(drop, ms[i - 1] - ms[i]);
    const rho = spearman([1, 2, 3, 4, 5, 6, 7, 8], ms);
    mono.push({ id, rho: Number(rho.toFixed(2)), drop: Number(drop.toFixed(2)), span: Number((ms[7] - ms[0]).toFixed(2)) });
    if (rho < o.rho || drop > o.drop || ms[7] - ms[0] < o.span) bad.push(`${id}: Schwierigkeit steigt nicht ausreichend (Spearman ${rho.toFixed(2)}, Rückgang ${drop.toFixed(2)}, Spanne ${(ms[7] - ms[0]).toFixed(2)})`);
  });
  return { rows, mono, bad, total, kinds };
}
module.exports = { collect, analyse, spearman, makeChecker };
