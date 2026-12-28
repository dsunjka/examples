/* Eigenschaftsprüfung der „Schreib-Schmiede“ (js/games/klasse4/schreib-tasks.js), benutzt von tests/lint-schreiben.js (Node) und später von der
   Browser-Suite: collect(S, o) läuft dort, wo die Logik geladen ist, und benutzt nichts von außen; analyse(res) und faelle(S, F) laufen in Node.
   collect(S, { ids, stufen, a, f }) → alle Aufgaben aller Stufen: Wiederaufbau, Lösung, Fehler ∩ Richtig, Zeichenzahl, Normalisierung, Tippfehler,
                    Bausteinform, dazu je Satz bis zu a richtige und je Regel bis zu f falsche Fassungen für den unabhängigen Prüfer.
   analyse(res)   → unabhängiger Prüfer (schreib-regeln.js), Texte, Steigerung, Zahl der Aufgaben.
   faelle(S, F)   → von Hand geschriebene Kinderantworten (schreib-faelle.json). */
const spearman = (xs, ys) => {
  const rank = (a) => a.map((v) => a.filter((w) => w < v).length + (a.filter((w) => w === v).length + 1) / 2);
  const rx = rank(xs), ry = rank(ys), n = xs.length;
  const mx = rx.reduce((a, b) => a + b, 0) / n, my = ry.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { sxy += (rx[i] - mx) * (ry[i] - my); sxx += (rx[i] - mx) ** 2; syy += (ry[i] - my) ** 2; }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0;
};

function collect(S, o) {
  o = Object.assign({ ids: S.ids, stufen: [1, 2, 3, 4, 5, 6, 7, 8], a: 40, f: 5, jede: 4 }, o); // jede: teure Prüfungen nur bei jeder n-ten Aufgabe (--ganz: bei allen)
  const PAARE = ['den dem', 'dem den', 'im in', 'in im', 'das dass', 'dass das', 'wenn wen', 'denn den', 'einen einem', 'einem einen', 'ein eine', 'eine ein', 'ihn in', 'ihn ihm', 'seinen seinem', 'ihren ihrem', 'ist isst', 'war wahr', 'man mann', 'am an', 'zum zur', 'hat hast', 'kein keine', 'seine sein', 'ihre ihr'].map((x) => x.split(' '));
  const tasks = [], bad = [], zahl = { A: 0, F: 0, U: 0, tipp: 0, tippHilfe: 0, tippForm: 0, paare: 0, wackel: 0 };
  let keim = 7;
  const zufall = (n) => { keim = (keim * 48271) % 2147483647; return keim % n; };
  /** ein Dreher oder ein ausgelassener Buchstabe in einem langen Wort */
  const dreher = (text) => {
    const w = []; const re = /[A-Za-zÄÖÜäöüß]{5,}/g; let m;
    while ((m = re.exec(text))) w.push([m.index, m[0]]);
    if (!w.length) return '';
    const [i, x] = w[zufall(w.length)], k = 1 + zufall(x.length - 3), neu = zufall(3) ? x.slice(0, k) + x[k + 1] + x[k] + x.slice(k + 2) : x.slice(0, k) + x.slice(k + 1);
    return neu === x ? '' : text.slice(0, i) + neu + text.slice(i + x.length);
  };
  /* harmlose Änderungen: Begleiter getauscht, „im“ aufgelöst, ein Füllwort dazu, Punkt weg. Ein Satz mit einem Fehler darf dadurch nie richtig werden. */
  const WACKEL = [
    (n) => n.replace(/ (den|die|das) (?=[A-ZÄÖÜ])/, (m, a) => ` ${{ den: 'einen', die: 'eine', das: 'ein' }[a]} `),
    (n) => n.replace(/ (einen|eine|ein) (?=[A-ZÄÖÜ])/, (m, a) => ` ${{ einen: 'den', eine: 'die', ein: 'das' }[a]} `),
    (n) => n.replace(/ (im|ins|am|zum|zur|vom) (?=[A-ZÄÖÜa-z])/, (m, a) => ` ${{ im: 'in dem', ins: 'in das', am: 'an dem', zum: 'zu dem', zur: 'zu der', vom: 'von dem' }[a]} `),
    (n) => { const w = n.split(' '); w.splice(1 + zufall(w.length - 1), 0, ['gerade', 'dann', 'auch', 'sehr', 'noch', 'schnell'][zufall(6)]); return w.join(' '); },
    (n) => n.replace(/[.]$/, ''),
  ];
  let nummer = 0;
  o.ids.forEach((id) => o.stufen.forEach((lv) => {
    const melde = (t, s) => { if (bad.length < 400) bad.push(`${id}${lv} ${t ? t.k + ' ' + JSON.stringify(t.p) : ''}: ${s}`); };
    for (let i = 0; i < 40; i++) { const g = S.gen(id, lv); if (!g || g.skill !== id || g.lv !== lv || g.laenge > S.grenze(id, lv)) melde(g, 'gen liefert keine passende Aufgabe'); }
    S.liste(id, lv).forEach((x) => {
      let t, sp;
      try { t = S.build(id, x.k, x.p); sp = S.spec(t); } catch (e) { melde(x, 'Aufbau fehlgeschlagen: ' + e.stack.split('\n').slice(0, 3).join(' | ')); return; }
      if (JSON.stringify(S.build(id, t.k, JSON.parse(JSON.stringify(t.p)))) !== JSON.stringify(t)) melde(t, 'Wiederaufbau ergibt eine andere Aufgabe');
      const fall = (s, soll, was) => { const r = S.check(t, s); if (!soll.includes(r.r)) melde(t, `${was}: „${s}“ gilt als ${r.r} (${r.regel || r.art || ''})`); return r; };
      fall(t.voll, ['ok'], 'Lösung');
      // Schreibweisen, die nur vom Gerät kommen
      if (t.art === 'satz') {
        [['NFD', t.voll.normalize('NFD')], ['geschützte Leerzeichen', t.voll.replace(/ /g, '\u00a0')], ['gerade Anführungszeichen', t.voll.replace(/[„“]/g, '"')], ['englische Anführungszeichen', t.voll.replace(/„/g, '\u201c').replace(/“/g, '\u201d')],
          ['Guillemets', t.voll.replace(/„/g, '»').replace(/“/g, '«')], ['doppelte Leerzeichen', ' ' + t.voll.replace(/ /g, '  ') + ' '], ['Zeilenumbruch', t.voll.replace(/([.!?“]) (?=[A-ZÄÖÜ„])/g, '$1\n')]].forEach(([was, s]) => fall(s, ['ok'], was));
      }
      const d = dreher(t.voll);
      if (d) { // „seht“ statt „sieht“ ist ein Dreher und zugleich eine falsche Form: Das darf „falsch“ heißen, aber nur mit der Regel „form“
        zahl.tipp++; const r = S.check(t, d);
        if (r.r === 'versehen') zahl.tippHilfe++; else if (r.r === 'falsch' && r.regel === 'form') zahl.tippForm++; else if (r.r === 'falsch') melde(t, `Tippfehler „${d}“ gilt als falsch (${r.regel})`);
      }
      const genau = nummer++ % o.jede === 0;
      if (genau && t.art === 'satz') {
        const vor = sp.teile.map((T) => Array.from(T.A.keys())[0]);
        sp.teile.forEach((T, i) => {
          const je = {};
          T.F.forEach((v, n) => { // je Regel eine Fassung; „Lea aß Eis“ bleibt draußen: mit „noch“ davor ist es richtig
            if (v.regel === 'artikel' || je[v.regel] || zufall(3)) return;
            je[v.regel] = 1;
            const falsch = vor.map((x, j) => (j === i ? n : x)).join(' '), s = WACKEL[zufall(WACKEL.length)](falsch);
            if (s === falsch) return;
            zahl.wackel++; const r = S.check(t, s);
            if (r.r === 'ok' || (r.r === 'versehen' && r.art === 'punkt' && !(v.regel === 'schluss'))) melde(t, `falsche Fassung (${v.regel}) wird durch eine Kleinigkeit richtig: „${s}“`);
          });
        });
      }
      // Verwechslungspaare sind nie bloße Tippfehler: „in“ statt „im“, „das“ statt „dass“, „einem“ statt „einen“
      if (genau && t.art === 'satz') {
        PAARE.forEach(([v, n]) => {
          const alt = new RegExp(`(^|[ „])${v}(?=[ ,.!?])`), s = t.voll.replace(alt, `$1${n}`);
          if (s === t.voll) return;
          zahl.paare++; if (S.check(t, s).r === 'versehen') melde(t, `Verwechslung „${v}“/„${n}“ gilt als Tippfehler: „${s}“`);
        });
      }
      fall('', ['leer'], 'leere Antwort');
      const u = S.check(t, 'Der Drache kocht heute Marmelade im Leuchtturm.');
      if (u.r !== 'unklar' && u.r !== 'auftrag') melde(t, 'fremder Satz gilt als ' + u.r);
      // Bausteinform: entscheidbar, Lösung geht auf
      const b = S.bau(t), bk = S.bekannt(t);
      if (bk[0] !== t.voll || bk.some((s) => S.check(t, s).r !== 'ok')) melde(t, 'bekannte Fassung gilt nicht');
      if (b.art === 'wahl') {
        if (new Set(b.stuecke).size !== b.stuecke.length || b.stuecke.length < 3) melde(t, 'Auswahl zu klein oder doppelt: ' + b.stuecke);
        const r = b.stuecke.map((w) => S.bauCheck(t, w).r);
        if (!r.includes('ok') || r.includes('unklar')) melde(t, 'Auswahl nicht entscheidbar: ' + b.stuecke + ' ' + r);
      } else {
        const l = S.bauLoesung(t).map((e, i) => (b.gruppen[i].length === (e.stuecke || []).length ? e.stuecke : null));
        if (l.every(Boolean) && S.bauCheck(t, l).r !== 'ok') melde(t, 'Bausteine ergeben die Lösung nicht');
        if (genau && S.bauCheck(t, b.gruppen).r === 'unklar') melde(t, 'Bausteine: „unklar“');
      }
      // Fassungen
      const c = { skill: id, lv, k: t.k, q: t.q, key: t.key, art: t.art, auftrag: t.auftrag, vorlage: t.vorlage, wahl: t.wahl, start: t.feld.start, tip: t.tip, rule: t.rule, voll: t.voll, laenge: t.laenge, grenze: S.grenze(id, lv), m: t.m, A: [], F: [], meldung: [], wege: 0 };
      [sp].concat(sp.auch || []).forEach((q) => q.teile.forEach((T) => {
        if (T.streit.length) melde(t, 'richtig und falsch zugleich: ' + T.streit.slice(0, 3).join(' / '));
        zahl.A += T.A.size; zahl.F += T.F.size; zahl.U += T.U.size; c.wege += Math.log2(1 + T.A.size);
        const schritt = Math.max(1, Math.ceil(T.A.size / o.a)); let i = 0;
        T.A.forEach((v, n) => { if (T.F.has(n)) melde(t, 'richtig und falsch zugleich: ' + n); if (i++ % schritt === 0) c.A.push(v.t); });
        const je = {}; let nr = 0;
        T.F.forEach((v, n) => {
          je[v.regel] = (je[v.regel] || 0) + 1; nr++;
          if (je[v.regel] <= o.f || nr % 97 === 0) c.F.push([n, v.regel]);
          if (typeof S.REGELN[v.regel] !== 'function') { melde(t, 'Regel ohne Meldung: ' + v.regel); return; }
          const s = S.REGELN[v.regel](v.info);
          if (!c.meldung.includes(s)) c.meldung.push(s);
        });
        T.U.forEach((v) => { if (!c.meldung.includes(v.text)) c.meldung.push(v.text); });
      }));
      tasks.push(c);
    });
  }));
  return { tasks, bad, zahl };
}

/* Regeln, die der unabhängige Prüfer am Satz erkennen kann. Die übrigen (sinn, passtnicht, wahl, redeperson, fuerwort, artikel, fall, anfang …) betreffen Inhalt oder Beugung. */
const BAU = ['verbende', 'verbnormal', 'verbzwei', 'verbkomma', 'komma', 'kommazuviel', 'kommaliste', 'trennbar', 'zeichenfehlt', 'zeichenzu', 'zeichenumfang', 'zeichenende', 'doppelpunkt', 'redeende', 'redekomma', 'redekommainnen', 'redepunkt', 'redezeichenweg', 'redeverb', 'redefrage'];
/* „den Elefant“ statt „den Elefanten“: Nomen, die außer im ersten Fall ein -en brauchen */
const SCHWACH = /(^| )(den|dem|einen|einem|seinen|seinem|ihren|ihrem) ([a-zäöüß]+en )?(Elefant|Bär|Löwe|Affe|Hase|Junge|Bote|Riese|Kunde|Zeuge|Held|Prinz|Mensch|Herr|Pilot|Artist|Polizist|Matrose|Dirigent|Präsident|Student|Tourist|Falke|Rabe|Ochse)(?![A-Za-zÄÖÜäöüß])/;
/* Verben, die auch ohne „wen oder was?“ ein vollständiger Satz sind: Beim Kürzen darf kein Satzteil bleiben müssen */
const AUCHOHNE = /^\S+ \S+ (mäht|gräbt|lobt|fotografiert|probiert|isst|trinkt|liest|malt|kocht|backt|bäckt|singt|schreibt|übt|spielt|putzt|fegt|gewinnt|näht|strickt|zeichnet|rechnet|lernt|raucht|bügelt|hört|sieht)n? /;
const BABY = /(^| )(Hurra|Bravo|Super gemacht|Prima|Juhu|Tolltoll|Hoppla|Ups|Zauber\w*wort|Wauwau|Häschen|Bärchen|Teddy|Schnuller)(?=[ .!?,]|$)/i;

function analyse(res, o) {
  o = Object.assign({ rho: 0.75, drop: 2, span: 6, distinct: 40, ganz: true }, o);
  const P = require('./schreib-regeln');
  const bad = res.bad.slice(), rows = [], mono = [], by = {}, regel = {}, cache = new Map();
  const pruef = (s, skill) => {
    const k = skill + s;
    if (!cache.has(k)) cache.set(k, [].concat(...(skill === 'swrede' ? [s] : P.saetze(s)).map((x) => P.check(x, { rede: skill === 'swrede', befehl: skill === 'swstich' }))));
    return cache.get(k);
  };
  let gut = 0, form = 0, formFehlt = 0;
  const texte = new Map();
  res.tasks.forEach((t) => {
    const wo = `${t.skill}${t.lv} ${t.k}`;
    (by[t.skill + '|' + t.lv] = by[t.skill + '|' + t.lv] || []).push(t);
    /* Zeichenzahl selbst gezählt; bei Aufgaben mit fertigem Text im Feld zählt nur, was sich ändert */
    if (!t.start && t.voll.length > t.grenze) bad.push(`${wo}: Lösung mit ${t.voll.length} Zeichen, erlaubt ${t.grenze}`);
    if (t.laenge > t.grenze || t.voll.length > 170) bad.push(`${wo}: zu lang (${t.laenge}/${t.voll.length})`);
    /* Texte der Aufgabe */
    [['Auftrag', t.auftrag], ['Tipp', t.tip], ['Regel', t.rule]].concat(t.vorlage.map((v) => ['Vorlage', v.t]), t.meldung.map((m) => ['Meldung', m])).forEach(([was, s]) => {
      if (texte.has(was[0] + s)) return;
      texte.set(was[0] + s, 1);
      if (typeof s !== 'string' || !s.trim() || /undefined|null|NaN|\[object|~|\|/.test(s)) { bad.push(`${wo}: ${was} kaputt „${s}“`); return; }
      if (/ {2}| [,.!?](?!\.)|\.\.(?!\.)|,,|^ | $/.test(s)) bad.push(`${wo}: ${was} mit Zeichenfehler „${s}“`);
      if ((s.match(/„/g) || []).length !== (s.match(/“/g) || []).length || /["”»«]/.test(s)) bad.push(`${wo}: ${was} mit falschen Anführungszeichen „${s}“`);
      if (was !== 'Vorlage' && !/[.!?“…]$/.test(s)) bad.push(`${wo}: ${was} ohne Schlusszeichen „${s}“`);
      if (was !== 'Vorlage' && s.length > 230) bad.push(`${wo}: ${was} zu lang (${s.length}) „${s}“`);
      if (SCHWACH.test(s)) bad.push(`${wo}: ${was} mit falschem Fall „${s}“`);
      if (BABY.test(s)) bad.push(`${wo}: ${was} klingt nach Kindergarten „${s}“`);
    });
    if (SCHWACH.test(t.voll)) bad.push(`${wo}: Lösung mit falschem Fall „${t.voll}“`);
    if (t.k === 'kuerzen' && AUCHOHNE.test(t.voll)) bad.push(`${wo}: „${t.voll}“ geht noch kürzer`);
    /* Der Tipp verrät nichts */
    const voll = t.voll.replace(/[.!?]$/, '');
    if (t.art === 'satz' ? t.tip.includes(voll) : new RegExp(`(^|[^A-Za-zÄÖÜäöüß])${voll}(?![A-Za-zÄÖÜäöüß])`, 'i').test(t.tip)) bad.push(`${wo}: Tipp verrät die Lösung „${t.tip}“ (${t.voll})`);
    if (t.wahl && (t.wahl.length < 3 || new Set(t.wahl).size !== t.wahl.length)) bad.push(`${wo}: Auswahl ${t.wahl}`);
    /* unabhängiger Prüfer */
    t.A.forEach((s) => { if (!/ .*[.!?“]$/.test(s)) return; gut++; const f = pruef(s, t.skill); if (f.length) bad.push(`${wo}: Prüfer lehnt „${s}“ ab: ${f.join('; ')}`); });
    t.F.forEach(([s, r]) => {
      if (!/ /.test(s)) return;
      const f = pruef(s, t.skill).length > 0;
      if (r === 'form') { if (!/(^| )[Ss]ie /.test(s)) { form++; if (!f) formFehlt++; } return; }
      if (!BAU.includes(r)) return;
      // „und lachten alle“ mit unklarem Bezug: nicht jede verdrehte Stellung ist am Satz allein zu sehen
      if (r === 'verbnormal' && / (und|aber) [a-zäöü]+ (sie|es|die|das) /.test(s)) return;
      const z = (regel[r] = regel[r] || [0, 0, []]); z[0]++;
      if (!f) { z[1]++; if (z[2].length < 5) z[2].push(s); }
    });
  });
  if (o.ganz) BAU.forEach((r) => { if (!regel[r]) bad.push(`Regel „${r}“ kommt in keiner Aufgabe vor`); });
  Object.keys(regel).forEach((r) => { const [n, d, b] = regel[r]; if (d > Math.max(0, n * 0.01)) bad.push(`Prüfer findet „${r}“ in ${d} von ${n} Fassungen nicht: ${b.join(' / ')}`); });
  if (o.ganz && form && formFehlt / form > 0.1) bad.push(`Prüfer findet falsche Verbformen in ${formFehlt} von ${form} Fassungen nicht`);
  /* Steigerung: Maß des Spiels (Zeichen, Regeln, Wege) ab 0,75; dazu eine eigene Skala nur aus der Schreibmenge, die wenigstens grob mitsteigen muss */
  const metrik = (t) => Math.min(t.laenge, t.voll.length) / 10 + (t.voll.match(/[,:„]/g) || []).length + (t.voll.match(/[.!?](?= )/g) || []).length * 2;
  Array.from(new Set(res.tasks.map((t) => t.skill))).forEach((id) => {
    const reihe = (f) => [1, 2, 3, 4, 5, 6, 7, 8].map((lv) => { const l = by[id + '|' + lv] || []; return l.reduce((a, t) => a + f(t), 0) / (l.length || 1); });
    const eigen = reihe(metrik), m = reihe((t) => t.m);
    for (let lv = 1; lv <= 8; lv++) {
      const l = by[id + '|' + lv] || []; if (!l.length && !o.ganz) continue;
      const n = new Set(l.map((t) => t.q)).size, keys = new Set(l.map((t) => t.key)).size;
      rows.push([id, lv, n, Number(m[lv - 1].toFixed(1)), Number(eigen[lv - 1].toFixed(1)), Math.round(l.reduce((a, t) => a + t.voll.length, 0) / (l.length || 1)), Array.from(new Set(l.map((t) => t.k))).join(',')]);
      if (n < o.distinct || keys !== l.length) bad.push(`${id}${lv}: nur ${n} verschiedene Aufgaben (${l.length} Einträge, ${keys} Schlüssel)`);
    }
    if (!o.ganz) return;
    const r1 = spearman([1, 2, 3, 4, 5, 6, 7, 8], m), r2 = spearman([1, 2, 3, 4, 5, 6, 7, 8], eigen);
    let drop = 0; for (let i = 1; i < 8; i++) drop = Math.max(drop, m[i - 1] - m[i]);
    mono.push({ id, rho: Number(r1.toFixed(2)), eigen: Number(r2.toFixed(2)), drop: Number(drop.toFixed(2)), span: Number((m[7] - m[0]).toFixed(2)) });
    if (r1 < o.rho || r2 < 0.5 || drop > o.drop || m[7] - m[0] < o.span) bad.push(`${id}: Schwierigkeit steigt nicht ausreichend (Spearman ${r1.toFixed(2)}, eigene Skala ${r2.toFixed(2)}, Rückgang ${drop.toFixed(2)}, Spanne ${(m[7] - m[0]).toFixed(2)})`);
  });
  return { bad, rows, mono, geprueft: gut, regel, form: [form, formFehlt] };
}

/** Kinderantworten: soll ok | tipp | falsch | fehler (nicht richtig, egal warum) | auftrag. Hart: Keine richtige Antwort gilt als falsch. */
function faelle(S, F) {
  const bad = [], zahl = {}, unklar = [];
  Object.keys(F).forEach((sk) => {
    const z = (zahl[sk] = { alle: 0, richtig: 0, unklar: 0 });
    Object.keys(F[sk]).forEach((lv) => {
      const alle = S.liste(sk, Number(lv)).map((x) => S.build(sk, x.k, x.p));
      F[sk][lv].forEach(([w, antwort, soll]) => {
        const l = alle.filter((t) => w.split(' & ').every((q) => t.q.includes(q)));
        if (l.length !== 1) { bad.push(`${sk}${lv}: „${w}“ trifft ${l.length} Aufgaben`); if (!l.length) return; }
        const r = S.check(l[0], antwort); z.alle++;
        const satz = `${sk}${lv}: „${antwort}“ gilt als ${r.r}${r.regel ? ' (' + r.regel + ')' : ''}, erwartet ${soll}`;
        if (soll === 'ok') { z.richtig++; if (r.r === 'unklar') { z.unklar++; unklar.push(`${sk}${lv} ${antwort}`); } else if (r.r !== 'ok') bad.push(satz); } else if (soll === 'tipp' ? r.r !== 'versehen' : soll === 'fehler' ? r.r === 'ok' || r.r === 'versehen' : r.r !== soll) bad.push(satz);
      });
      if (F[sk][lv].length < 5) bad.push(`${sk}${lv}: nur ${F[sk][lv].length} Kinderantworten`);
    });
    if (z.richtig >= 60 && z.unklar / z.richtig > 0.15) bad.push(`${sk}: ${Math.round((100 * z.unklar) / z.richtig)} % der richtigen Antworten sind „unklar“ (höchstens 15 %)`);
  });
  return { bad, zahl, unklar };
}
module.exports = { collect, analyse, faelle, spearman, BAU };
