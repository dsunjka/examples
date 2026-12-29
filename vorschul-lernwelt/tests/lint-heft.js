/* Prüfung von „Mein Schreibheft“ ohne Browser:  node tests/lint-heft.js [Zahl der Zufallsabläufe] | --gegenprobe [Wort aus dem Namen]
   1. Daten      Listenlängen, doppelte Einträge, Beispiele, sichere Falschschreibungen (gegen das Wörterbuch von hunspell, wenn es da ist)
   2. Hinweise   von Hand geschriebene Kindertexte mit erwarteten Hinweisen und je Regel Treffer und Nicht-Treffer (tests/lib/heft-texte.js)
   3. Speicher   6000 Zufallsabläufe mit mehreren Geräten und Tabs, Rechenregeln des Zusammenführens (tests/lib/heft-props.js), gezielte Fälle
   4. Größe      24 volle Texte, Wachstum über viele Sitzungen
   --gegenprobe  baut Fehler in Zusammenführen, Kern und Daten ein; jeder muss auffallen. Rückgang 0 bei Erfolg, 1 bei Fehlern. */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const props = require('./lib/heft-props');
const TEXTE = require('./lib/heft-texte');
const ROOT = path.resolve(__dirname, '..');
const J = JSON.stringify;

function lintQuelle() {
  const bad = [];
  ['js/games/klasse4/heft-daten.js', 'js/games/klasse4/heft-kern.js'].forEach((f) => {
    const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
    [[/\(\?<[=!]/, 'Lookbehind (Safari)'], [/\b(fetch|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|indexedDB)\b/, 'Netz oder Speicher am LT.store vorbei'], [/console\./, 'console'],
      [/\b(report|beobachte|itemResult|LT\.fokus|LT\.cloud)\b/, 'Texte dürfen nur in texte und texteEntwurf stehen'], [/\b(TODO|FIXME)\b/, 'offene Stelle'], [/\.(at|replaceAll|structuredClone|findLast|toSorted)\(/, 'zu neu für iOS 15']].forEach(([re, was]) => { if (re.test(s)) bad.push(f + ': ' + was); });
  });
  if (!/EXCLUDE\s*=\s*\[[^\]]*'texteEntwurf'/.test(fs.readFileSync(path.join(ROOT, 'js/core/cloud.js'), 'utf8'))) bad.push('texteEntwurf fehlt in EXCLUDE von cloud.js');
  const merge = fs.readFileSync(path.join(ROOT, 'js/core/merge.js'), 'utf8'), stueck = merge.slice(merge.indexOf('Mein Schreibheft (Schlüssel'), merge.indexOf('/** Ein Speicher-Schlüssel (profile'));
  if (/\(\?<[=!]|console\./.test(stueck)) bad.push('merge.js: Lookbehind oder console');
  return bad;
}
function lintDaten(H) {
  const D = H.D, bad = [], G = H.GRENZEN, doppelt = (a) => a.filter((x, i) => a.indexOf(x) !== i);
  let woerter = 0;
  if (D.FARBEN.length !== 8 || D.ZEICHEN.length !== 24 || doppelt(D.ZEICHEN).length) bad.push('Umschlag: 8 Farben und 24 verschiedene Zeichen');
  Object.keys(D.SORTEN).forEach((s) => {
    const S = D.SORTEN[s], f = (t) => bad.push(s + ': ' + t);
    if (S.themen.length !== 12 || doppelt(S.themen.map((t) => t[0])).length) f('12 verschiedene Themen');
    S.themen.forEach((t) => { if (!/[.!?]$/.test(t[1]) || !/\?$/.test(t[2]) || t[0].length > G.titel) f('Thema ' + t[0]); if ((s === 'bes') !== (t[3] === 'anl' || t[3] === 'bes')) f('Art fehlt: ' + t[0]); });
    [S.plan].concat(S.planBes ? [S.planBes] : []).forEach((p) => { if (p.length < 5 || p.length > 8) f('Plan hat ' + p.length + ' Felder'); });
    [S.teile].concat(S.teileBes ? [S.teileBes] : []).forEach((p) => { if (p.length !== 3 || p.some((x) => !/\?|\.$/.test(x[1]))) f('Abschnitte'); });
    if (S.ziele.length < 4 || S.rueck.length !== 3 || S.rueck.some((r) => !(r[1] >= 0 && r[1] <= 2))) f('Ziele oder Rückblick');
    if (S.woerter.length !== 4) f('vier Klappen im Wortspeicher');
    S.woerter.forEach((k) => { woerter += k[1].length; if (k[1].length < 10 || k[1].length > 14 || doppelt(k[1]).length || k[1].some((w) => w.length > G.wort || /\|/.test(w))) f('Klappe ' + k[0]); });
    const b = S.beispiel;
    if (b.teile.length !== 3 || b.plan.length !== S.plan.length || b.plan.some((p) => p.length > G.plan) || b.teile.some((t) => t.length > G.teil)) f('Beispiel unvollständig oder zu lang');
    if (S.themen.some((t) => t[0] === b.titel)) f('Das Beispiel verrät ein angebotenes Thema');
    H.hinweise(b.teile, s).forEach((h) => f('Hinweis im eigenen Beispiel: ' + h.nr + ' ' + h.text));
  });
  const F = D.FALSCH, k = Object.keys(F);
  if (k.length < 60 || k.some((x) => x !== x.toLowerCase() || !F[x] || x === F[x].toLowerCase())) bad.push('Falschschreibungen: ' + k.length);
  let buch = 'ohne Wörterbuch';
  try {
    const gross = (x) => x[0].toUpperCase() + x.slice(1);
    const fremd = (l) => new Set(execFileSync('hunspell', ['-d', 'de_DE', '-l', '-i', 'utf-8'], { input: l.join('\n') + '\n', encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'], env: Object.assign({}, process.env, { LC_ALL: 'C.UTF-8' }) }).split('\n').filter(Boolean));
    const falsch = fremd(k.concat(k.map(gross))), richtig = fremd(Object.values(F));
    k.forEach((x) => { if (!falsch.has(x) || !falsch.has(gross(x))) bad.push('gibt es doch als Wort: ' + x); });
    richtig.forEach((x) => bad.push('Lösung unbekannt: ' + x));
    buch = 'mit Wörterbuch';
  } catch (e) { /* kein hunspell: nur die Form geprüft */ }
  return { bad, text: `48 Themen, ${woerter} Wörter im Speicher, ${k.length} Falschschreibungen (${buch})` };
}
function lintHinweise(H) {
  const bad = [], z = { gut: 0, schwach: 0, ja: 0, nein: 0 };
  [['gut', TEXTE.GUT], ['schwach', TEXTE.SCHWACH]].forEach(([art, L]) => L.forEach(([s, t, soll]) => {
    const teile = t.split('|'), h = H.hinweise(teile, s), ist = h.map((x) => x.nr).join(' ');
    z[art]++;
    if (ist !== soll) bad.push(`Text „${t.slice(0, 40)}…“: erwartet ${soll || 'nichts'}, gemeldet ${ist || 'nichts'}`);
    h.forEach((x) => { if (!(x.bis > x.von) || x.bis > teile[x.teil].length || !/[?.]$/.test(x.text) || /falsch|Fehler/.test(x.text)) bad.push('Stelle oder Wortlaut: ' + J(x)); if (x.nr === 'H9' && !x.richtig) bad.push('H9 ohne richtige Form'); });
    if (new Set(h.map((x) => x.k)).size !== h.length) bad.push('Kennung doppelt: ' + t.slice(0, 30));
    teile.forEach((a) => { const S = H.saetze(a); if (S.map((x) => a.slice(x.von, x.bis)).join('').replace(/\s/g, '') !== a.replace(/\s/g, '')) bad.push('Satzzerlegung verliert Zeichen: ' + a.slice(0, 30)); });
  }));
  Object.keys(TEXTE.REGELN).forEach((nr) => { const R = TEXTE.REGELN[nr]; if (R.ja.length < 5 || R.nein.length < 5) bad.push(nr + ': je fünf Treffer und Nicht-Treffer'); ['ja', 'nein'].forEach((w) => R[w].forEach(([s, t]) => { z[w]++; if (H.hinweise(['', t, ''], s).some((x) => x.nr === nr) !== (w === 'ja')) bad.push(`${nr} ${w === 'ja' ? 'nicht erkannt' : 'Fehlalarm'}: ${t}`); })); });
  [['Um 14.30 Uhr kam Dr. Berg, z. B. mit Kuchen, ca. 3 Stück. Lecker!', 2], ['„Halt!“, rief er. Wir hielten an.', 2], ['„Komm!“ Sie lief los.', 2], ['Es war am 3. Mai. Da regnete es ... lange. Schade!', 3], ['Ohne Ende\nZweite Zeile.', 2], ['Schau auf www.tiere.de nach.', 1], ['Was?! Wirklich?', 2], ['', 0]].forEach(([t, n]) => { const S = H.saetze(t); if (S.length !== n) bad.push(`${S.length} statt ${n} Sätze: ${t}`); });
  const L = H.hinweisListe(['', '', ''], 'erz');
  if (L.text !== H.D.TEXT.nichts || /richtig\b.*alles|alles richtig/i.test(L.text)) bad.push('Satz bei leerer Liste');
  const viel = H.hinweisListe(['Vieleicht endlig. vieleicht jezt garnicht. trozdem kaput.', '', ''], 'erz');
  if (viel.zeigen.length !== 5 || viel.rest < 1 || H.hinweisListe(['Er kam vieleicht.', '', ''], 'erz', [H.hinweise(['Er kam vieleicht.'], 'erz')[0].k]).zeigen.length) bad.push('höchstens fünf auf einmal / „So lassen“');
  return { bad, text: `${z.gut} gute und ${z.schwach} schwache Kindertexte, ${z.ja} Treffer und ${z.nein} Nicht-Treffer` };
}

/** Gezielte Fälle, die im Zufall selten genau so vorkommen */
function lintFaelle(X) {
  const { M } = X, bad = [], ok = (n, w) => { if (!w) bad.push(n); };
  let zeit = 1.8e12; const uhr = () => zeit, neu = (ls, n) => X.tab(ls, n || 'ger.0', uhr);
  const text = (ls) => ls.get('texte') || '';
  { const ls = new Map(), t = neu(ls), H = t.H;
    H.mappe(); const b = H.blatt({ sorte: 'erz', thema: 'erz.5' });
    b.weiter(true); t.ticke(20000); b.ende();
    ok('Ohne eigenen Text entsteht kein Schlüssel', !ls.has('texte') && !ls.has('texteEntwurf')); }
  { const ls = new Map(), t = neu(ls), b = t.H.blatt({ sorte: 'erz', thema: 'erz.5' });
    b.tippe('p.0', 'Ben und ich'); t.ticke(400);
    const s = t.H.mappe().texte[0];
    ok('Der erste Text bringt Sorte, Thema und Schritt mit', s && s.sorte === 'erz' && s.thema === 'erz.5' && s.schritt === 1 && s.anzeige === 'Der verschwundene Hund' && s.plan[0] === 'Ben und ich');
    ok('Leeres Feld fragt einmal nach', b.weiter().schritt === 2 && b.weiter().schritt === 3 && b.weiter().frage === t.H.D.TEXT.leer && b.weiter(true).schritt === 4);
    b.tippe('t.1', 'Es knackte.'); t.ticke(400); zeit += 9; b.tippe('t.1', 'Es knackte. Dann nichts.'); t.ticke(400);
    ok('Der Entwurf steht nur in texteEntwurf', /Dann nichts/.test(ls.get('texteEntwurf')) && !/Dann nichts/.test(text(ls)));
    const u = neu(ls, 'ger.1'); ok('Nach hartem Schließen ist der Entwurf im Heft, ohne Rückfrage', u.H.mappe().texte[0].teile[1] === 'Es knackte. Dann nichts.' && !u.H.mappe().texte[0].konflikte.length && !ls.has('texteEntwurf'));
    zeit += 9; b.tippe('t.1', 'Es knackte. Dann nichts. Doch!'); b.sichere(); ok('Weiter im ersten Tab: kein falscher Konflikt', !b.konflikte().length && b.stand().teile[1].endsWith('Doch!'));
    { let n = 0; for (let i = 0; i < 9 && !/ohne Pause/.test(ls.get('texteEntwurf') || ''); i++) { zeit += 300; b.tippe('t.0', 'Ein Kind tippt ohne Pause' + '!'.repeat(i + 1)); t.ticke(0); n = i; } b.sichere();
      ok('Tippen ohne Pause: spätestens nach 2 s ein Entwurf (' + n + ')', n >= 5 && n <= 7); }
    ok('Textdatei: unfertig mit Stichpunkten, sonst nur der Text', /^Ein Kind tippt.*\n\nEs knackte\. Dann nichts\. Doch!\n\nStichpunkte\n- Wer: Ben und ich\n$/.test(t.H.alsDatei(b.stand())) && !/Stichpunkte/.test(t.H.alsDatei(Object.assign(b.stand(), { fertig: 1 }))));
    for (let i = 0; i < 9; i++) b.weiter(true);
    ok('Fertig nach neun Schritten, wieder öffnen geht', b.stand().fertig > 0 && u.H.mappe().fertig.length === 1 && b.geheZu(6) && !b.stand().fertig && b.stand().schritt === 6);
    const lang = 'Ein langer Satz, den man nicht noch einmal schreiben will.';
    b.tippe('t.2', lang); b.sichere(); const r = b.tippe('t.2', ''); b.sichere();
    ok('Zurückholen nach dem Leeren', r.zurueck && b.wert('t.2') === '' && b.zurueckholen('t.2') === lang && b.wert('t.2') === lang);
    { const viel = 'Der erste Satz bleibt stehen. ' + lang + ' Der letzte auch.', neuer = 'Der erste Satz bleibt stehen. H Der letzte auch.';
      b.tippe('t.2', viel); b.tippe('t.2', viel + '!'); b.tippe('t.2', viel); const x = b.tippe('t.2', neuer), y = b.tippe('t.2', neuer + ' So.');
      ok('Überschriebenes Stück zurückholen, noch einmal tauscht zurück', x.zurueck && y.zurueck && b.zurueckholen('t.2') === viel && b.zurueck('t.2') && b.zurueckholen('t.2') === neuer + ' So.');
      b.zurueckholen('t.2'); let z = { zurueck: false }; for (let i = viel.length - 1; i > 0; i--) z = b.tippe('t.2', viel.slice(0, i)); // Löschtaste gehalten
      ok('Zeichen für Zeichen gelöscht: der ganze Text lässt sich zurückholen', z.zurueck && b.zurueckholen('t.2').indexOf(viel) === 0);
      b.tippe('t.2', viel); b.tippe('t.2', viel.slice(0, -5)); ok('Ein Wort gelöscht: kein Knopf', !(b.zurueck('t.2') && b.zurueckholen('t.2') !== viel)); b.tippe('t.2', lang); b.sichere(); }
    ok('Umschlag, Wörter, Ziel, Rückblick und Reihenfolge', b.setze({ umschlag: [3, 20], woerter: ['Plötzlich', 'rief'], ziel: 2, rueck: ['j', 'z', 'n'], folge: [2, 0, 1] }) && J([b.stand().umschlag, b.stand().woerter, b.stand().ziel, b.stand().rueck, b.stand().folge]) === J([[3, 20], ['Plötzlich', 'rief'], 2, ['j', 'z', 'n'], [2, 0, 1, 3, 4, 5]]));
    ok('Löschen lässt nur die Marke übrig', b.loesche() && !/knackte|Ben|Hund|Satz/.test(text(ls)) && t.H.mappe().zahl === 0 && u.H.mappe().zahl === 0); }
  { // Ganz ohne Inhalt entsteht nichts und wird nichts fertig; gemerkte Wörter sind Inhalt
    const ls = new Map(), t = neu(ls), b = t.H.blatt({ sorte: 'erz', thema: 'erz.3' });
    let r = null; for (let i = 0; i < 12; i++) r = b.weiter(true);
    ok('Ohne Text wird nichts fertig', r.leer === true && r.frage === t.H.D.TEXT.ohneText && !b.stand().fertig && b.stand().schritt === 8 && !ls.has('texte'), J(r));
    b.setze({ woerter: ['Plötzlich'] }); ok('Gemerkte Wörter werden gespeichert, mit dem Schritt', neu(ls, 'ger.7').H.mappe().texte.map((x) => x.woerter.join() + x.schritt).join() === 'Plötzlich8');
    ok('Auch dann nicht ins Regal', b.weiter(true).leer === true && !t.H.mappe().fertig.length);
    b.tippe('t.1', 'Nur ein Satz.'); ok('Mit einem Satz schon', b.weiter(true).schritt === 9 && t.H.mappe().fertig.length === 1);
    ok('Anzeige kürzt keine Emojis kaputt', t.H.kurz('🏕️🐻'.repeat(20), 9).indexOf('\ufffd') < 0 && encodeURIComponent(t.H.kurz('🐻'.repeat(20), 9)).length > 0 && t.H.kurz('Eine lange Nacht im Zelt', 12) === 'Eine lange …'); }
  { // Speicher voll: Text bleibt im Spiel und geht nach dem Freiwerden ins Heft
    const ls = new Map(), t = neu(ls), b = t.H.blatt({ sorte: 'ber', thema: 'e' });
    b.tippe('t.0', 'Erster Stand.'); b.sichere(); t.voll = true; b.tippe('t.0', 'Zweiter Stand.');
    ok('Speicher voll: ehrlich gemeldet, nichts verloren', b.sichere() === false && !b.gespeichert() && b.wert('t.0') === 'Zweiter Stand.' && b.ende() === false && /Erster/.test(text(ls)));
    t.voll = false; ok('Speicher wieder frei: gesichert ohne Rückfrage', b.ende() && t.H.mappe().texte[0].teile[0] === 'Zweiter Stand.' && !t.H.mappe().texte[0].konflikte.length); }
  { // Kindwechsel: Was noch offen war, geht zum richtigen Kind
    const ls = new Map(), t = neu(ls), b = t.H.blatt({ sorte: 'bri', thema: 'e' });
    b.tippe('t.1', 'Nur für Kind eins.'); t.wechsle('k2'); t.ticke(20000); b.ende();
    ok('Kindwechsel: Text landet beim Kind, das ihn geschrieben hat', /Kind eins/.test(text(ls)) && !Array.from(ls.keys()).some((k) => k.indexOf('p:k2') === 0) && t.H.mappe().zahl === 0 && t.H.mappe('p1').zahl === 1); }
  { // zwei Geräte schreiben am selben Abschnitt
    const a = new Map(), t = neu(a, 'gera.0'), b = t.H.blatt({ sorte: 'erz', thema: 'e' }); b.tippe('t.0', 'Anfang.'); b.sichere();
    const c = new Map(a), u = X.tab(c, 'gerb.0', () => zeit - 3600e3), d = u.H.blatt({ id: b.id });
    b.tippe('t.0', 'Von A.'); b.ende(); d.tippe('t.0', 'Von B.'); d.ende();
    const beide = M.texte(JSON.parse(a.get('texte')), JSON.parse(c.get('texte'))); a.set('texte', J(beide));
    const e = t.H.blatt({ id: b.id }), F = e.fassungen('t.0');
    ok('Zwei Geräte: beide Fassungen da, auch bei nachgehender Uhr', J(e.konflikte()) === '["t.0"]' && F.length === 2);
    const alles = e.waehle('t.0', F, 'beide'); ok('Beide untereinander', /Von A\./.test(alles) && /Von B\./.test(alles) && /\n\n/.test(alles) && !e.konflikte().length && !M.texteVarianten(M.texte(JSON.parse(a.get('texte')), JSON.parse(c.get('texte'))).d[b.id].f['t.0'])[1]);
    ok('Gleiche Texte: keine Frage', (() => { const p = (w, z) => ({ v: 1, d: { t123456: { a: zeit, s: 'erz', f: { 't.0': { d: { [z + '|' + w]: 'Gleich.' } } } } } }); return M.texteVarianten(M.texte(p('x.0', zeit), p('y.0', zeit + 5)).d.t123456.f['t.0']).length === 1; })()); }
  { // Zwei Fassungen, und das Kind tippt weiter, ohne zu wählen; die nicht gezeigte stammt einmal vom fremden, einmal vom eigenen Schreiber
    ['ger.0', 'ger.9'].forEach((alt) => {
      const F = (w, z, t) => ({ v: 1, d: { t123456: { a: 1.7e12, s: 'erz', f: { 't.0': { d: { [z + '|' + w]: t } } } } } });
      const ls = new Map([['texte', J(M.texte(F(alt, 1.7e12, 'Ältere Fassung.'), F('dort.1', 1.7e12 + 5, 'Jüngere Fassung.')))]]), t = neu(ls), b = t.H.blatt({ id: 't123456' });
      const sah = b.wert('t.0'); ['Jünger, dann mehr.', 'Jünger, dann noch mehr.', 'Ganz neu.'].forEach((x) => { zeit += 9; b.tippe('t.0', x); t.ticke(400); b.sichere(); });
      const da = b.fassungen('t.0').map((x) => x.text).join('|');
      ok('Weitertippen ohne Wahl: die nicht gezeigte Fassung bleibt (' + alt + '): ' + da, sah === 'Jüngere Fassung.' && da === 'Ganz neu.|Ältere Fassung.'); });
  }
  { // Ein anderer Tab hat einen Entwurf offen, während hier gespeichert wird
    const ls = new Map(), t = neu(ls), b = t.H.blatt({ sorte: 'erz', thema: 'e' }); b.tippe('t.0', 'Anfang.'); b.sichere(); b.tippe('t.1', 'Nur ein Entwurf.'); t.ticke(400);
    const u = neu(ls, 'ger.0'); // hart geschlossen, neuer Tab auf demselben Platz; beim Öffnen ist der Speicher gerade voll
    u.voll = true; const c = u.H.blatt({ sorte: 'ber', thema: 'e' }); u.voll = false; c.tippe('t.0', 'Etwas anderes.'); c.ende();
    ok('Liegen gebliebener Entwurf überlebt das Schreiben an einem anderen Text', u.H.mappe().texte.some((x) => x.teile[1] === 'Nur ein Entwurf.')); }
  { // Zwei Tabs sehen Änderungen nicht im selben Augenblick: A überschreibt mit einem Stand, in dem Bs letztes Schreiben noch fehlt
    const ls = new Map(), a = neu(ls), b = a.H.blatt({ sorte: 'erz', thema: 'e' }); b.tippe('t.0', 'Von A.'); b.sichere(); const veraltet = text(ls);
    const u = neu(ls, 'ger.1'), c = u.H.blatt({ id: b.id }); c.tippe('t.1', 'Von B.'); c.ende(); ls.set('texte', veraltet); u.extern('texte');
    const nach = text(ls); a.extern('texte'); u.extern('texte');
    ok('Überschriebenes Schreiben eines zweiten Tabs kommt wieder, ohne Hin und Her', /Von A/.test(nach) && /Von B/.test(nach) && text(ls) === nach);
    u.LT.store.remove('texte'); b.tippe('t.0', 'x'); u.extern('texte'); ok('Nach dem Zurücksetzen kommt nichts aus dem Arbeitsspeicher zurück', !ls.has('texte') && !u.H.offen().length); }
  { // Rückfrage beantwortet, danach gelöscht: Was inzwischen in einem ANDEREN Abschnitt ankam und nicht zu sehen war, bleibt
    const ls = new Map(), t = neu(ls), b = t.H.blatt({ sorte: 'erz', thema: 'e' }); b.tippe('t.0', 'Hier.'); b.sichere();
    const S0 = JSON.parse(text(ls)), F = (f, z, x) => ({ v: 1, d: { [b.id]: { a: 1.7e12, s: 'erz', f: { [f]: { d: { [z + '|dort.1']: x } } } } } });
    ls.set('texte', J(M.texte(M.texte(S0, F('t.0', zeit + 50, 'Dort.')), F('t.2', zeit + 20, 'Ungesehen.')))); zeit += 99;
    b.waehle('t.0', b.fassungen('t.0'), 'beide');
    ok('Löschen nimmt Ungesehenes in anderen Abschnitten nicht mit', b.loesche() === false && t.H.mappe().texte[0].teile.join('|') === '||Ungesehen.'); }
  { // Sicherung laden, gleiches Kind
    const ls = new Map(), t = neu(ls), b = t.H.blatt({ sorte: 'erz', thema: 'e' }); b.tippe('t.0', 'Alter Text.'); b.sichere();
    const datei = JSON.parse(text(ls)), o = { w: 'ger.0', jetzt: zeit }; b.loesche();
    const st = JSON.parse(text(ls)), k = t.H.blatt({ sorte: 'ber', thema: 'e' }); k.tippe('t.0', 'Neuer Text.'); k.ende();
    const nach = M.texteLaden(JSON.parse(text(ls)), datei, o);
    ok('Sicherung laden: Gelöschtes kommt zurück, Neues bleibt', M.texteZahl(st) === 0 && M.texteZahl(nach) === 2 && /Alter Text/.test(J(nach)) && /Neuer Text/.test(J(nach)));
    ok('Sicherung laden: hält auch nach dem Abgleich mit der alten Löschmarke', M.texteZahl(M.texte(nach, st)) === 2);
    ok('Sicherung laden: zweimal ist wie einmal', J(M.texteLaden(nach, datei, o)) === J(nach));
    ok('Sicherung laden: ein geleerter Abschnitt kommt zurück, ein geänderter bleibt', (() => { const l2 = new Map([['texte', J(datei)]]), t2 = neu(l2, 'ger.2'), x = t2.H.blatt({ id: b.id }); x.tippe('t.1', 'Neu.'); x.sichere(); const d2 = JSON.parse(text(l2)); x.tippe('t.0', ''); x.tippe('t.1', 'Neuer.'); x.ende(); const T = M.texteLaden(JSON.parse(text(l2)), d2, o); l2.set('texte', J(T)); return t2.H.lies(b.id).teile.join('|') === 'Alter Text.|Neuer.|'; })());
    ok('Sicherung laden: gelöscht in der Datei, da auf dem Gerät: bleibt', M.texteZahl(M.texteLaden(datei, st, o)) === 1); }
  { const ls = new Map(), t = neu(ls); for (let i = 0; i < 24; i++) { zeit += 5; const b = t.H.blatt({ sorte: 'erz', thema: 'erz.' + (i % 12) }); b.tippe('t.0', 'Text ' + i); b.ende(); }
    ok('Volles Heft: kein neuer Text, die alten bleiben offen', t.H.mappe().zahl === 24 && /Lösche einen/.test(t.H.mappe().voll) && t.H.blatt({ sorte: 'erz', thema: 'e' }) === null && t.H.blatt({ id: t.H.mappe().texte[5].id }) !== null); }
  { const H = neu(new Map()).H; ok('Drei Themen, beim Weiterblättern andere', H.themen('bes', 0).length === 3 && !H.themen('bes', 1).some((x) => x.titel === H.themen('bes', 0)[0].titel));
    ok('Satz am Rundenende', H.lob([3, 4], 'erz', 'e') === 'Du hast heute den Anfang und die Mitte geschrieben.' && H.lob([2, 3, 6], 'ber', 'e') === 'Du hast heute deinen Text geplant, die Einleitung geschrieben und deinen Text überarbeitet.'); }
  return { bad };
}
function lintGroesse(X) {
  const bad = [], ls = new Map(); let zeit = 1.8e12;
  const satz = TEXTE.GUT.map((t) => t[1].replace(/\|/g, ' ')).join(' '); // Umlaute und Redezeichen so häufig wie in echten Kindertexten
  let ab = 0; const fuell = (n) => { ab = (ab + 997) % 5000; return (satz + satz).slice(ab, ab + n); };
  const ids = []; let max = 0;
  for (let s = 0; s < 3; s++) for (let i = 0; i < 24; i++) { // drei Sitzungen je Text, jede in einem neuen Tab
    zeit += 60000; const t = X.tab(ls, 'dabcdefgh.' + ((i + s * 5) % 16).toString(16), () => zeit), G = t.H.GRENZEN;
    const b = ids[i] ? t.H.blatt({ id: ids[i] }) : t.H.blatt({ sorte: ['erz', 'ber', 'bes', 'bri'][i % 4], thema: 'e' });
    if (!b) { bad.push('Text ' + i + ' lässt sich nicht öffnen'); continue; }
    ids[i] = b.id;
    if (s === 0) for (let p = 0; p < 7; p++) b.tippe('p.' + p, fuell(G.plan));
    b.tippe('titel', fuell(G.titel)); for (let k = 0; k < 3; k++) for (let m = 0; m < 4; m++) { b.tippe('t.' + k, fuell(G.teil - 9 + m * 3)); t.ticke(400); }
    b.tippe('gelungen', fuell(G.gelungen)); b.setze({ woerter: ['Plötzlich', 'Auf einmal', 'mir stockte der Atem'], umschlag: [1, 2], ziel: 1, rueck: ['j', 'j', 'n'] }); b.ende();
    max = Math.max(max, X.H.groesse(JSON.parse(ls.get('texte'))));
  }

  if (Buffer.byteLength(ls.get('texte')) !== X.H.groesse(JSON.parse(ls.get('texte')))) bad.push('H.groesse zählt falsch');
  if (max >= X.H.GRENZEN.byte) bad.push('24 volle Texte: ' + max + ' Byte');
  // ein Text, 200 Sitzungen, jede ein neuer Schreiber
  const e = new Map(); let id = null; const verlauf = [];
  for (let i = 0; i < 200; i++) { zeit += 60000; const t = X.tab(e, 'dabcdefgh.r' + (i + 1e6).toString(36), () => zeit), b = id ? t.H.blatt({ id }) : t.H.blatt({ sorte: 'erz', thema: 'e' }); id = b.id; ['t.0', 't.1', 't.2', 'p.1', 'titel'].forEach((k) => b.tippe(k, 'Text ' + (i % 7))); b.setze({ ziel: i % 4 }); b.ende(); if (i === 19 || i === 199) verlauf.push(e.get('texte').length); }
  if (verlauf[1] > 12000) bad.push('200 Schreiber: ' + verlauf[1] + ' Byte');
  return { bad, text: `24 volle Texte nach je 3 Sitzungen ${max} Byte (Grenze ${X.H.GRENZEN.byte}); ein kurzer Text nach 20 / 200 Sitzungen in immer neuen Tabs ${verlauf.join(' / ')} Byte` };
}

function alles(X, n) {
  const res = [['Quelltext', { bad: lintQuelle() }], ['Daten', lintDaten(X.H)], ['Hinweise', lintHinweise(X.H)], ['Gezielte Fälle', lintFaelle(X)], ['Größe', lintGroesse(X)]];
  const r = props.pruefe(X, n, 1), z = r.z, l = props.pruefe(X, Math.ceil(n / 10), 900001, { schritte: 160, selten: 1 });
  res.push(['Zufallsabläufe', { bad: r.bad.concat(l.bad), text: `${z.ablaeufe} kurze und ${l.z.ablaeufe} lange, ${z.marken + l.z.marken} getippte Texte (davon ${z.ersetzt + l.z.ersetzt} gesehen und ersetzt oder gelöscht), ${z.konflikte + l.z.konflikte} am Ende offene Doppelfassungen, ${z.gesetze + l.z.gesetze} × Rechenregeln` }]);
  return res;
}

const GEGEN = [
  ['merge', 'if (!e || e.t <= (mal(g, e.w) || 0) || e.t <= (mal(x, e.w) || 0)) return;', 'if (!e || e.t <= Math.max(0, ...Object.values(g)) || e.t <= (mal(x, e.w) || 0)) return;', 'eine einzige Zeit für „gesehen“'],
  ['merge', 'if (g[w] < (mal(erste, w) || Infinity)) put(x', 'if (true) put(x', 'x fasst zu viel zusammen'],
  ['merge', '|| e.t <= (mal(x, e.w) || 0)) return;', ') return;', 'Löschmarke ohne Wirkung'],
  ['merge', "t = Math.max(t, e.g[w]); }));", "t = t; }));", 'Zeit nicht über gescheitertem Schreiben'],
  ['merge', 'hol(M.texte(geraet, null), true);', '', 'Sicherung laden löscht Texte des Geräts'],
  ['merge', 'if (!v.length && !lebt) v.push', 'if (lebt) return; if (!v.length && !lebt) v.push', 'geleerter Abschnitt kommt nicht zurück'],
  ['merge', 'return alle.filter((e, i) => !alle.some(', 'return alle.slice(0, 1).filter((e, i) => !alle.some(', 'zweite Fassung wird verschwiegen'],
  ['kern', 'if (!fremd) return w;', 'return w;', 'neuer Text löscht eigene ungesehene Fassung'],
  ['kern', 'if (ok) { entwurfWeg(kind, E.w);', 'entwurfWeg(kind, E.w); if (true) {', 'gescheitertes Schreiben gilt als gespeichert'],
  ['kern', "V.slice(1).map((e) => e.k) : []", "[] : []", 'nicht gezeigte Fassung gilt als gesehen'],
  ['kern', "mitEntwurf(kind, LT.progress.tabId());", "{ st: M().texte(lies(kind, 'texte'), null), w: Object.keys(lies(kind, 'texteEntwurf') || {}) };", 'fremder Entwurf wird verworfen statt übernommen'],
  ['kern', 'if (!geschrieben || ', 'if (true || ', 'überschriebenes Schreiben eines zweiten Tabs bleibt verloren'],
  ['kern', "const lies = (kind, k) => (eigenes(kind) ? S().get(k, null) : S().getFor(kind, k, null));", 'const lies = (kind, k) => S().get(k, null);', 'Kindwechsel: falsches Kind'],
  ['kern', 'if (neu && !echt())', 'if (false)', 'leerer Rahmen beim Öffnen'],
  ['kern', "if (n === k && !zu) continue;", '', 'Satzende ohne Abstand'],
  ['kern', "if (punkt && istAbk(vor)) continue;", '', 'Abkürzung beendet den Satz'],
  ['kern', "z.length % 2 && !zoll ? allein : -1", 'allein', 'Zollzeichen als Redezeichen'],
  ['kern', 'Math.min(RUHE_ENTWURF, seit + OHNE_PAUSE - jetzt())', 'RUHE_ENTWURF', 'ohne Pause kein Entwurf'],
  ['kern', "frei(x.i) && DOPPELT_OK.indexOf(x.l) < 0", 'true', '„die die“ gemeldet'],
  ['daten', "vieleicht: 'vielleicht',", "seit: 'seid',", 'Falschschreibung, die ein Wort ist'],
  ['daten', "'Bis bald', 'Dein', 'Deine'", "'Bis bald', 'Dein', 'Dein'", 'doppeltes Wort im Speicher'],
];

if (require.main === module) {
  const gegen = process.argv.includes('--gegenprobe'), n = Number(process.argv[2]) || 6000, nur = process.argv[3];
  if (gegen) {
    let stumm = 0, zahl = 0;
    GEGEN.filter((g) => !nur || g[3].includes(nur)).forEach(([d, a, b, was]) => { let bad; zahl++; try { bad = alles(props.lade([d, a, b]), 800).reduce((l, [, r]) => l.concat(r.bad), []); } catch (e) { if (/findet die Stelle nicht/.test(e.message)) throw e; bad = ['Absturz: ' + e.message]; } if (!bad.length) stumm++; console.log((bad.length ? '✓ ' : '✗ NICHT bemerkt: ') + was + (bad.length ? ' → ' + String(bad[0]).slice(0, 110) : '')); });
    console.log(stumm ? stumm + ' Fehler nicht bemerkt.' : `Alle ${zahl} eingebauten Fehler bemerkt.`);
    process.exit(stumm ? 1 : 0);
  }
  const res = alles(props.lade(), n); let fehler = 0;
  res.forEach(([name, r]) => { console.log((r.bad.length ? '✗ ' : '✓ ') + name + (r.text ? ': ' + r.text : '')); r.bad.slice(0, 12).forEach((b) => console.log('    Fehler: ' + b)); fehler += r.bad.length; });
  console.log(fehler ? fehler + ' Fehler.' : 'In Ordnung.');
  process.exit(fehler ? 1 : 0);
}
module.exports = { alles };
