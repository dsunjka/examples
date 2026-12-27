/* UNABHÄNGIGER Prüfer für die „Lese-Expedition“ (js/games/klasse4/lese-expedition-daten.js, lese-expedition-tasks.js). Eigene Zerlegung und Schlüsselwort-Tests
   aus lese-regeln.js, kein Code des Spiels.
     checkTexte(LD, known)   die neuen Texte: dieselben Regeln wie im Lese-Labor (Belegstellen, falsche Antworten, Rechtschreibung, Länge, Faktenblatt-Kennung)
     checkLinks(LD, known)   Verbindungsfragen: Belegstück je Text genau einmal, die richtige Antwort ist in BEIDEN Texten gedeckt, jede falsche in höchstens einem
     checkThemen(LD, known)  Themen: Texte vorhanden, genug je Thema, jeder neue Text in einem Thema
     checkRunde(e, s, LD)    eine zusammengestellte Expedition: Zahl der Texte und Fragen, Dauer, keine Frage doppelt, Verbindungsfragen passen zu den Texten */
const P = require('./lese-regeln');
const { tokens, hit, flat, fold } = P;
const spell = (LD, strs, known) => { // Rechtschreibprüfung von checkData über einen Hilfstext mitbenutzen
  const abs = [strs.map((s, i) => `${s}${/[.?!]$/.test(s) ? '' : '.'}`)];
  const bad = P.checkData({ SORTEN: LD.SORTEN, TEXTS: [{ id: 'probe-text', sorte: 'erz', ts: 1, titel: 'Probe', abs, q: [] }] }, { known });
  return bad.filter((b) => /unbekanntes Wort|Umlaut|Rechtschreibung|statt|Leerzeichen|Anführung|Apostroph|Punkte|Schreib/.test(b)).map((b) => b.replace('probe-text: ', ''));
};

function checkTexte(LD, known) {
  const bad = P.checkData({ TEXTS: LD.EXP, SORTEN: LD.SORTEN }, { known });
  const alt = new Set(LD.TEXTS.map((t) => t.id)), fakt = new Set(LD.TEXTS.map((t) => t.fakt).filter(Boolean));
  LD.EXP.forEach((t) => {
    if (alt.has(t.id)) bad.push(`${t.id}: Kennung gibt es schon im Lese-Labor`);
    if (t.fakt && fakt.has(t.fakt)) bad.push(`${t.id}: Faktenblatt-Kennung ${t.fakt} gibt es schon`);
    if (t.ts < 6) bad.push(`${t.id}: Textstufe ${t.ts} (neue Texte: 6 bis 8)`);
    if (t.q.filter((q) => ['info', 'schluss', 'wort', 'folge', 'haupt'].includes(q.s)).length < 4) bad.push(`${t.id}: weniger als vier Fragen ohne Text daneben`);
  });
  return bad;
}

const readOpt = (s) => {
  const m = /^([+-])([^|]+)\|(.+)$/.exec(s);
  if (!m) return null;
  const o = { right: m[1] === '+', text: m[2].trim(), spec: m[3].trim() };
  if (o.right) { o.teile = o.spec.split('&').map((x) => x.trim().split(/\s+/).filter(Boolean)); return o.teile.length === 2 && o.teile.every((t) => t.length) ? o : null; }
  const n = /^([ab]): (.+)$/.exec(o.spec);
  if (n) { o.nur = n[1]; o.keys = n[2].split(/[\s,]+/).filter(Boolean); return o; }
  if (o.spec[0] !== '!') return null;
  o.fehlt = o.spec.slice(1).split(',').map((x) => x.trim()).filter(Boolean);
  return o.fehlt.length ? o : null;
};

function checkLinks(LD, known) {
  const bad = [];
  const all = LD.TEXTS.concat(LD.EXP);
  const ids = new Set(), fragen = new Set();
  let laengste = 0;
  LD.LINKS.forEach((l) => {
    const W = (m) => bad.push(`${l.id}: ${m}`);
    if (ids.has(l.id)) W('Kennung doppelt'); ids.add(l.id);
    if (fragen.has(l.f)) W('Frage doppelt'); fragen.add(l.f);
    if (!/\?$/.test(l.f) || l.f.length < 20 || l.f.length > 170) W('Fragetext (Länge ' + l.f.length + ')');
    const ta = all.find((t) => t.id === l.a), tb = all.find((t) => t.id === l.b);
    if (!ta || !tb || l.a === l.b) { W('Texte ' + l.a + ', ' + l.b); return; }
    if (!LD.THEMEN.some((t) => t.texte.includes(l.a) && t.texte.includes(l.b))) W('kein Thema enthält beide Texte');
    const beleg = (t, bs) => bs.map((b) => {
      const u = flat(t.abs).filter((x) => x.indexOf(b) >= 0);
      if (u.length !== 1) W(`Belegstück „${b}“ trifft in ${t.id} ${u.length} Einheiten`);
      return u[0] || '';
    }).join(' ');
    const ea = tokens(beleg(ta, l.ba)), eb = tokens(beleg(tb, l.bb));
    const wa = tokens(flat(ta.abs).join(' ')), wb = tokens(flat(tb.abs).join(' '));
    const o = l.o.map(readOpt);
    if (o.some((x) => !x)) { W('Antwort nicht lesbar: ' + l.o[o.findIndex((x) => !x)]); return; }
    if (o.length !== 4 || o.filter((x) => x.right).length !== 1) W('vier Antworten, genau eine richtig');
    if (new Set(o.map((x) => fold(x.text))).size !== o.length) W('Antworten doppelt');
    const r = o.find((x) => x.right);
    r.teile[0].forEach((k) => { if (!hit(ea, k)) W(`Schlüssel „${k}“ steht nicht in der Belegstelle von ${l.a}`); });
    r.teile[1].forEach((k) => { if (!hit(eb, k)) W(`Schlüssel „${k}“ steht nicht in der Belegstelle von ${l.b}`); });
    o.filter((x) => !x.right).forEach((x) => {
      if (x.nur) {
        const [hier, dort] = x.nur === 'a' ? [wa, wb] : [wb, wa];
        x.keys.forEach((k) => { if (!hit(hier, k)) W(`„${x.text}“: „${k}“ steht gar nicht im Text ${x.nur}`); if (hit(dort, k)) W(`„${x.text}“: „${k}“ steht auch im anderen Text`); });
      } else x.fehlt.forEach((k) => {
        if (hit(wa, k) || hit(wb, k)) W(`„${x.text}“: Prüfwort „${k}“ steht im Text`);
        if (!tokens(k).some((w) => tokens(x.text).some((y) => y.startsWith(w)))) W(`„${x.text}“: Prüfwort „${k}“ steht nicht in der Antwort`);
      });
    });
    const len = o.filter((x) => !x.right).map((x) => x.text.length);
    if (r.text.length > Math.max(...len)) laengste++;
    spell(LD, [l.f].concat(o.map((x) => x.text)), known).forEach((m) => W(m));
  });
  if (LD.LINKS.length < 25) bad.push('nur ' + LD.LINKS.length + ' Verbindungsfragen');
  if (laengste / LD.LINKS.length > 0.45) bad.push(`die richtige Antwort ist in ${laengste} von ${LD.LINKS.length} Verbindungsfragen die längste`);
  return bad;
}

function checkThemen(LD, known) {
  const bad = [];
  const all = new Set(LD.TEXTS.concat(LD.EXP).map((t) => t.id));
  LD.THEMEN.forEach((t) => {
    t.texte.forEach((id) => { if (!all.has(id)) bad.push(`Thema ${t.id}: Text ${id} fehlt`); });
    if (new Set(t.texte).size !== t.texte.length) bad.push(`Thema ${t.id}: Text doppelt`);
    if (t.texte.length < 6) bad.push(`Thema ${t.id}: nur ${t.texte.length} Texte`);
    spell(LD, [t.titel, t.satz], known).forEach((m) => bad.push(`Thema ${t.id}: ${m}`));
  });
  if (new Set(LD.THEMEN.map((t) => t.id)).size !== LD.THEMEN.length) bad.push('Themen-Kennung doppelt');
  LD.EXP.forEach((t) => { if (!LD.THEMEN.some((x) => x.texte.includes(t.id))) bad.push(`${t.id}: in keinem Thema`); });
  LD.PLAENE.forEach((p) => { if (!/^Wenn .*,$/.test(p.wenn) || !/\.$/.test(p.dann)) bad.push('Plan ' + p.id + ' ist kein Wenn-dann-Satz'); spell(LD, [p.wenn + ' ' + p.dann, p.kurz], known).forEach((m) => bad.push(`Plan ${p.id}: ${m}`)); });
  return bad;
}

/** Minuten einer Expedition: 110 Wörter je Minute, 17,5 Sekunden je Frage (eigene Rechnung). */
const minuten = (ids, fragen, LD) => ids.reduce((s, id) => s + P.wordsOfText(LD.TEXTS.concat(LD.EXP).find((t) => t.id === id).abs), 0) / 110 + (fragen * 17.5) / 60;
function checkRunde(e, s, LD) {
  const bad = [];
  const all = LD.TEXTS.concat(LD.EXP), th = LD.THEMEN.find((t) => t.id === e.thema);
  const fragen = e.ids.reduce((n, id) => n + e.q[id].length, 0);
  if (e.ids.length !== s.n || new Set(e.ids).size !== s.n) bad.push('Zahl der Texte ' + e.ids.length);
  if (e.ids.some((id) => !th.texte.includes(id))) bad.push('Text gehört nicht zum Thema');
  if (fragen !== s.fragen) bad.push(`${fragen} statt ${s.fragen} Fragen`);
  if (e.links.length !== s.links) bad.push(`${e.links.length} statt ${s.links} Verbindungsfragen`);
  e.ids.forEach((id) => {
    const t = all.find((x) => x.id === id), qs = e.q[id].map((x) => Number(x[0]));
    if (qs.length < 2) bad.push(id + ': weniger als zwei Fragen');
    if (new Set(qs).size !== qs.length) bad.push(id + ': Frage doppelt');
    qs.forEach((q) => { const k = t.q[q] && t.q[q].s; if (!['info', 'schluss', 'wort', 'folge', 'haupt'].concat(s.beleg ? ['beleg'] : []).includes(k)) bad.push(`${id}#${q}: Frageart ${k}`); });
  });
  e.links.forEach((l) => { const v = LD.LINKS.find((x) => x.id === l[0]); if (!v || !e.ids.includes(v.a) || !e.ids.includes(v.b)) bad.push('Verbindungsfrage ' + l[0] + ' passt nicht'); });
  if (new Set(e.links.map((l) => l[0])).size !== e.links.length) bad.push('Verbindungsfrage doppelt');
  const min = minuten(e.ids, fragen + e.links.length, LD);
  if (min < 6 || min > 18) bad.push(`Dauer ${min.toFixed(1)} Minuten`);
  return { bad, min };
}
module.exports = { checkTexte, checkLinks, checkThemen, checkRunde, minuten, readOpt };
