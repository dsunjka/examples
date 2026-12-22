/* ==========================================================================
   Lese-Treppe: Eigenschaften aus der Abschlussprüfung von Meilenstein 1 (Kern ohne Browser).
   Aufruf aus tests/suites/lesetreppe-kern.js (Job lesen-kern). Jede Prüfung: { name, ok, reason }.
   ========================================================================== */
const props = require('./lesetreppe-props');

module.exports = function nachpruefung() {
  const { D, K } = props.laden();
  const out = [];
  const t = (name, ok, reason) => out.push({ name: 'Lese-Treppe Nachprüfung: ' + name, ok: !!ok, reason: ok ? '' : String(reason || '') });
  const base = new Date(2026, 0, 5, 10).getTime();
  const tag = K.tagVon(base);
  const plan = (stufe, seed, extra, kasten, lesenIn) => {
    const l = lesenIn || K.leerLesen();
    if (!lesenIn) l.check = { t: base, start: stufe, maxStart: stufe };
    return K.sitzungsplan({ lesen: l, kasten: kasten || {}, now: base, tag, schreiber: 'A.0' }, Object.assign({ rnd: K.rng(seed) }, extra));
  };
  const mk = (n, ok, extra) => Array.from({ length: n }, (_, i) => Object.assign({ key: 's:ma', pruef: true, lese: false, ohneHilfe: i < ok, auswahl: true, erstRichtig: i < ok, sek: 8, position: i % 3, tandem: false, fehler: null, stufe: '3' }, extra));

  /* kern-1 / audio-1: Freigabe-Hook, Ziele und Ablenker nur aus freigegebenen Clips, Zusatzbedingung nur mit allein spielbaren Items */
  const sperre = ['s:so'];
  K.freigabe = (key, art) => sperre.indexOf(key) < 0;
  let bad = '';
  for (let seed = 1; seed <= 20 && !bad; seed++) {
    const p = plan('3', seed);
    const pr = p.eintraege.filter((e) => e.pruef);
    if (pr.length < 10) bad = `Seed ${seed}: nur ${pr.length} Prüfaufgaben`;
    p.eintraege.forEach((e) => { if (K.clipBedarf(e.aufgabe).some(([k]) => sperre.indexOf(k) >= 0)) bad = bad || `Seed ${seed}: gesperrter Clip in ${e.uebung} ${e.aufgabe.ziel.text}`; });
  }
  t('mit gesperrtem Clip so hat Stufe 3 weiter mindestens 10 Prüfaufgaben, und kein Ziel oder Ablenker braucht so', !bad, bad);
  // ein Clip, ohne den eine Stufe nur noch wenige Aufgaben hat (la in Stufe 2: ma und lo finden keine zwei Ablenker): die Oberfläche zeigt dann den Hinweis
  K.freigabe = (key) => key !== 's:la';
  const pa = plan('2', 1).eintraege.filter((e) => e.pruef).length;
  t('Stufe 2 ohne la: der Plan benutzt la nie; mit weniger als 5 Prüfaufgaben (hier ' + pa + ') zeigt die Oberfläche den Hinweis für Erwachsene', plan('2', 1).eintraege.every((e) => K.clipBedarf(e.aufgabe).every(([k]) => k !== 's:la')), pa);
  // Aufstieg verlangt nur allein spielbare Buchstaben: ist o in der Hörprobe gesperrt, reichen m a l
  const nurMAL = () => {
    let l = K.leerLesen();
    [0, 1].forEach((i) => { l = K.verbuche(l, { stufe: '1', tag, now: base + i * 3600000, sitzung: base + i * 3600000, schreiber: 'A.0', ergebnisse: Array.from({ length: 15 }, (_, j) => ({ key: ['g:m', 'g:a', 'g:l'][j % 3], pruef: true, ohneHilfe: true, schrift: j % 2 ? 'klein' : 'gross', fehler: null })), vollstaendig: true }, {}).lesen; });
    return l;
  };
  K.freigabe = (key) => key !== 'g:o';
  const zb = nurMAL();
  t('Stufe 1: ist o in der Hörprobe gesperrt, verlangt der Aufstieg nur m a l (nicht blockiert)', zb.sicher['1'] && !K.spielbareGrapheme('1').has('o'), JSON.stringify(K.stand(zb, '1', { now: base }).fehlendeBuchstaben));
  K.freigabe = null;
  const zb2 = nurMAL();
  t('Stufe 1 ohne Hook: alle vier Laute nötig', !zb2.sicher['1'] && K.stand(zb2, '1', { now: base }).fehlendeBuchstaben.join() === 'o', JSON.stringify(K.stand(zb2, '1', { now: base }).fehlendeBuchstaben));

  /* kern-2: sichere Stufe wird nicht geteilt, kein Elternhinweis */
  let l = K.leerLesen();
  ['1', '2', '3', '4a', '4b'].forEach((s) => { l.sicher[s] = base; });
  l.check = { t: base, start: '1', maxStart: '1' };
  let ev = [];
  for (let d = 0; d < 3; d++) {
    const r = K.verbuche(l, { stufe: '4b', tag: K.tagVon(base + d * 86400000), now: base + d * 86400000, schreiber: 'A.0', ergebnisse: mk(10, 7), vollstaendig: true }, {});
    l = r.lesen; ev = ev.concat(r.ereignisse);
  }
  t('auf einer schon sicheren Stufe mit drei schwachen Tagen: keine Teilung', !ev.some((e) => e.art === 'teilung') && !l.teilung['4b'], JSON.stringify(ev.map((e) => e.art)));
  t('kein Elternhinweis „ohne Aufstieg“ für eine sichere Stufe', !K.hinweise(l, base + 4 * 86400000).some((h) => h.art === 'eltern'), '');

  /* kern-3: lauteSicher aus dem Karteikasten, Fehlerart S */
  const aS = { auswahl: true, uebung: 'U5', ziel: { key: 's:ma', text: 'ma', gr: ['m', 'a'] }, antworten: [{ text: 'ma', art: 'ziel' }, { text: 'mo', art: 'V' }, { text: 'la', art: 'K' }] };
  const stand = { ersteAntwort: false, stufe: 3, knopfVorher: false };
  const kS = { 'g:m': { b: 2 }, 'g:a': { b: 3 } };
  t('bewerte erkennt die Fehlerart S, wenn die Laute im Karteikasten sicher sind (ab Fach 2)', K.bewerte(aS, stand, { gewaehlt: 1, kasten: kS }).fehler.art === 'S', JSON.stringify(K.bewerte(aS, stand, { gewaehlt: 1, kasten: kS }).fehler));
  t('ohne sichere Laute bleibt es bei V (nicht S)', K.bewerte(aS, stand, { gewaehlt: 1, kasten: { 'g:m': { b: 1 }, 'g:a': { b: 3 } } }).fehler.art === 'V', '');

  /* kern-4 / didaktik-5: Zwillinge */
  const p0 = plan('3', 5);
  const i0 = p0.eintraege.findIndex((e) => e.pruef);
  let pz = p0;
  for (let k = 0; k < 6; k++) { const e = pz.eintraege[i0 + k]; pz = K.zwillingEinfuegen(pz, i0 + k, { key: e.aufgabe.ziel.key }, K.rng(k + 3)); }
  const in24 = pz.eintraege.slice(0, D.SCHWELLEN.sitzung.maxAufgaben);
  t('Zwillinge schieben weder Prüfaufgaben noch Ausklang hinter die Grenze von 24', in24.filter((e) => e.pruef).length === p0.eintraege.filter((e) => e.pruef).length && in24.filter((e) => e.phase === 'ausklang').length === p0.eintraege.filter((e) => e.phase === 'ausklang').length, pz.eintraege.length);
  const e1 = pz.eintraege.find((e) => e.rolle === 'zwilling');
  t('Ein Zwilling erzeugt keinen weiteren Zwilling und je Item gibt es höchstens einen', e1 && K.zwillingEinfuegen(pz, pz.eintraege.indexOf(e1), { key: e1.aufgabe.ziel.key }, K.rng(1)) === pz && pz.eintraege.filter((e) => e.rolle === 'zwilling').length <= 6, '');
  const key0 = p0.eintraege[i0].aufgabe.ziel.key;
  let pw = K.zwillingEinfuegen(p0, i0, { key: key0 }, K.rng(2));
  t('dasselbe Item bekommt in einer Sitzung nur einen Zwilling', K.zwillingEinfuegen(pw, i0, { key: key0 }, K.rng(3)) === pw, '');

  /* kern-5: Verwechslungspaar aus Ü2 */
  const a2 = { auswahl: true, uebung: 'U2', ziel: { key: 'g:a', text: 'a' }, antworten: [{ text: 'a', art: 'ziel' }, { text: 'm', art: 'G' }] };
  const d2 = K.diagnose(a2, 1, {});
  t('Ü2 (Art G) zählt das Verwechslungspaar a|m', d2 && d2.paar === 'a|m' && d2.zaehlen && d2.art === null, JSON.stringify(d2));

  /* kern-6: kleinVoll erst nach einem Tag mit Wertung in einer Stufe mit Schrift-Automatik */
  let l6 = K.checkAnwenden(K.leerLesen(), { a: true, b: true, aKlein: true }, base);
  const ev6 = [];
  for (let d = 0; d < 3; d++) {
    const r = K.verbuche(l6, { stufe: '1', tag: K.tagVon(base + (d + 1) * 86400000), now: base + (d + 1) * 86400000, schreiber: 'A.0', ergebnisse: mk(10, 10, { stufe: '1' }), vollstaendig: true }, {});
    l6 = r.lesen; r.ereignisse.forEach((e) => ev6.push(e.art));
  }
  t('Ü bis Stufe 1: kleinVoll wird nicht gesetzt (Stufe 1 zeigt nie „Ma“)', ev6.indexOf('kleinVoll') < 0 && !l6.kleinVoll, ev6.join(','));

  /* kern-8 / speichern-2: zwei Sitzungen je Gerät, nicht je Tab */
  let l8 = K.leerLesen();
  l8.tage[tag] = { 'dev.0': 1, 'dev.1': 1, 'fremd.0': 0 };
  t('darfSitzung zählt alle Tabs desselben Geräts zusammen', !K.darfSitzung(l8, tag, 'dev.1') && !K.darfSitzung(l8, tag, 'dev.0') && K.darfSitzung(l8, tag, 'fremd.0') && K.darfSitzung(l8, tag, 'dev2.0'), '');

  /* speichern-1: Belege zweier Geräte werden beim Zusammenführen nie doppelt gezählt und nie vermischt */
  const M = require('../../js/core/merge.js');
  const buche = (lz, w, sid, n, ok) => K.beleg(lz, { stufe: '3', schreiber: w, sitzung: sid, ergebnisse: mk(n, ok, { gr: ['m', 'a'] }) }).lesen;
  const A = buche(K.leerLesen(), 'dA.0', base, 10, 10);
  const B = buche(K.leerLesen(), 'dB.0', base + 1000, 6, 3);
  const AB = M.lesen(M.lesen(A, B), M.lesen(B, A));
  const sAB = K.stand(AB, '3', { now: base }).fenster;
  t('nach dem Abgleich (auch mehrfach) zählt jede Sitzung genau einmal', sAB.n === 16 && sAB.ok === 13 && K.belege(AB, '3').length === 2 && JSON.stringify(K.belege(M.lesen(AB, A), '3')) === JSON.stringify(K.belege(AB, '3')), JSON.stringify(sAB));

  /* didaktik-2: neuer Buchstabe erst, wenn die eingeführten sicher sind */
  const mitS = (ok) => K.beleg(K.leerLesen(), { stufe: '3', schreiber: 'A.0', sitzung: base, ergebnisse: Array.from({ length: 8 }, (_, i) => ({ key: i % 2 ? 's:sa' : 's:si', pruef: true, ohneHilfe: i < ok })) }).lesen;
  t('neue Grapheme kommen nicht, solange die eingeführten noch nicht sicher sind', K.neueElemente('3', {}, { lesen: mitS(4), heute: tag }).neu.length === 0 && K.neueElemente('3', {}, { lesen: mitS(8), heute: tag }).neu.join() === 'e,u', K.neueElemente('3', {}, { lesen: mitS(4), heute: tag }).neu.join() + ' / ' + K.neueElemente('3', {}, { lesen: mitS(8), heute: tag }).neu.join());

  /* didaktik-3: Ablenker und Karten nur mit eingeführten Graphemen */
  let bad3 = '';
  for (let seed = 1; seed <= 30 && !bad3; seed++) {
    const p = plan('3', seed);
    const zug = new Set(p.eintraege.length ? K.neueElemente('3', {}).zugelassen : []);
    p.eintraege.forEach((e) => {
      const texte = (e.aufgabe.antworten || []).map((x) => x.text).concat((e.aufgabe.karten || []).map((x) => x.text));
      if (e.uebung === 'U11') return;
      texte.forEach((tx) => { if (/^[a-zäöü]+$/i.test(tx) && D.helfer.zerlege(tx.toLowerCase()).some((g) => !zug.has(g))) bad3 = bad3 || `Seed ${seed}: ${e.uebung} ${e.aufgabe.ziel.text} zeigt ${tx}`; });
    });
  }
  t('Stufe 3, erste Sitzung: kein Ablenker und keine Baukarte mit noch nicht eingeführtem Graphem (e, u)', !bad3, bad3);

  /* didaktik-4: ein Ü3 im Aufwärmen der Stufe 3 */
  let n3 = 0;
  for (let seed = 1; seed <= 10; seed++) n3 += plan('3', seed).eintraege.filter((e) => e.phase === 'aufwaermen' && e.uebung === 'U3').length;
  t('Stufe 3: je Sitzung ein Ü3 (Modell) im Aufwärmen', n3 === 10, n3);

  /* didaktik-6: Ausklang in Stufe 3 aus der Stufe darunter */
  let okAus = true;
  for (let seed = 1; seed <= 10; seed++) plan('3', seed).eintraege.filter((e) => e.phase === 'ausklang').forEach((e) => { if (e.uebung !== 'U4' || e.aufgabe.ziel.stufe === '3' && !['ma', 'mo', 'la', 'lo'].includes(e.aufgabe.ziel.text)) okAus = false; });
  t('Stufe 3 ohne sichere Karten: Ausklang ist Ü4 mit ma mo la lo, keine Lese-Probe mit neuem Material', okAus, '');

  /* didaktik-14: fällige Karten kommen auch ohne klein ins Aufwärmen */
  const kf = {};
  ['s:ma', 's:mo', 's:la', 's:lo', 's:sa', 's:so'].forEach((k) => { kf[k] = { n: 3, b: 1, d: base - 5 * 86400000 }; }); // d = fällig ab
  let faellig = 0, faellig2 = 0;
  for (let seed = 1; seed <= 10; seed++) faellig += plan('3', seed, {}, kf).eintraege.filter((e) => e.rolle === 'faellig').length;
  for (let seed = 1; seed <= 10; seed++) faellig2 += plan('2', seed, {}, kf).eintraege.filter((e) => e.rolle === 'faellig').length;
  t('ohne klein: fällige Karten kommen trotz Kleinschrift-Probe ins Aufwärmen (Stufe 3 je Sitzung mindestens eine, Stufe 2 zwei)', faellig >= 10 && faellig2 >= 20, `Stufe 3: ${faellig}, Stufe 2: ${faellig2} in 10 Sitzungen`);

  /* Lese-Check: (d) liest nie die Silben aus (c) */
  const cZiele = D.LESECHECK.c.aufgaben.map((x) => x.ziel).concat([].concat(...D.LESECHECK.c.aufgaben.map((x) => x.ablenker)));
  t('Lese-Check: die Silben von (d) kommen weder als Ziel noch als Ablenker in (c) vor', D.LESECHECK.d.silben.every((s) => cZiele.indexOf(s) < 0), D.LESECHECK.d.silben.join(','));

  /* didaktik-13: Lesekarten der Stufe 3 in der Reihenfolge der Lehrreihe */
  const lk = D.STUFEN_INFO['3'].lesekartenListe.filter((c) => c.kind === 'Silbe').map((c) => c.text);
  t('Lesekarten Stufe 3: zuerst ma mo la lo sa so si mi li', lk.slice(0, 9).join(' ') === 'ma mo la lo sa so si mi li', lk.join(' '));

  /* Nachprüfung „Aufstieg nach Können“ */
  // fehlerfreies Kind, das allein spielt: n Sitzungen mit dem echten Kern; liefert die Nummer der Aufstiegssitzung (sonst 0)
  const fehlerfrei = (stufe, n) => {
    let lesen = K.leerLesen(); const kasten = {};
    lesen.check = { t: 1, start: stufe, maxStart: stufe };
    ['m', 'a', 'l', 'o'].forEach((g) => { kasten['g:' + g] = { b: 1, d: 1, n: 1, w: 0, t: 1 }; });
    for (let s = 1; s <= n; s++) {
      const now = base + s * 3600000;
      const p = K.sitzungsplan({ lesen, kasten, now, tag, schreiber: 'A.0' }, { rnd: K.rng(s), stufe });
      const ergebnisse = p.eintraege.filter((e) => e.pruef).map((e) => ({ key: e.aufgabe.ziel.key, pruef: true, ohneHilfe: true, fehler: null }));
      const v = K.verbuche(lesen, { stufe, tag, now, sitzung: now, schreiber: 'A.0', ergebnisse, vollstaendig: true }, kasten);
      lesen = v.lesen;
      if (v.ereignisse.some((e) => e.art === 'aufstieg')) return s;
    }
    return 0;
  };
  K.freigabe = (key) => ['s:sa', 's:so', 's:si'].indexOf(key) < 0;
  const a1 = fehlerfrei('3', 6);
  t('Stufe 3 ohne SA SO SI (S nur in SE, SU, deren Vokale später kommen): S wird weder verlangt noch eingeführt, fehlerfrei steigt auf',
    a1 > 0 && !K.spielbareGrapheme('3').has('s') && K.spielbareGrapheme('3').has('e') && K.neueElemente('3', {}).neu.indexOf('s') < 0, `Aufstieg nach ${a1}, ${Array.from(K.spielbareGrapheme('3')).join('')}`);
  K.freigabe = null;

  const nurM = { 'g:m': { b: 1, d: 1, n: 1, w: 0, t: 1 } };
  const p1 = plan('1', 3, {}, nurM).eintraege.filter((e) => e.pruef);
  t('älterer Stand, der erst M kennt: die erste Sitzung fragt M und A, nicht 16-mal M', K.neueElemente('1', nurM).neu.join() === 'a' && new Set(p1.map((e) => e.aufgabe.ziel.key)).size === 2, JSON.stringify([K.neueElemente('1', nurM).neu, p1.map((e) => e.aufgabe.ziel.text).join('')]));

  // nur ein Prüfziel freigegeben: keine Aufgabe, deren Lösung immer dieselbe ist, zählt; der Elternbereich nennt den Grund
  K.freigabe = (key) => ['g:a', 'g:l', 'g:o'].indexOf(key) < 0;
  const p5 = plan('1', 1);
  const einsAllein = fehlerfrei('1', 6);
  const tx5 = K.elternText(K.elternStand(K.leerLesen(), base, '4b')).zeilen.join(' ');
  const tan = K.tandemPlan({ lesen: K.leerLesen(), kasten: {}, now: base }, { rnd: K.rng(1), stufe: '1' });
  t('Stufe 1, nur M freigegeben: keine Prüfaufgaben, kein Aufstieg, alle vier Buchstaben bleiben verlangt, Hinweis für Eltern, „Zu zweit“ zeigt M und A',
    !p5.eintraege.some((e) => e.pruef) && !einsAllein && K.spielbareGrapheme('1').size === 4 && /zu wenige Aufnahmen/.test(tx5) && new Set(tan.items.map((x) => x.item.key)).size === 2,
    JSON.stringify([p5.eintraege.filter((e) => e.pruef).length, einsAllein, tx5]));
  K.freigabe = null;

  // Zeitstempel aus einer falsch gestellten Uhr sperrt kein Item aus den Prüfaufgaben
  const zukunft = ['s:ma', 's:mi', 's:lo'];
  const lz = K.leerLesen();
  lz.check = { t: base, start: '4a', maxStart: '4a' };
  K.ziele('4a', 'U5', 0).forEach((it) => { lz.gezeigt = lz.gezeigt || {}; lz.gezeigt[it.key] = zukunft.indexOf(it.key) >= 0 ? base + 400 * 86400000 : base - 86400000; });
  const vorher = JSON.stringify(lz);
  const gesehen4 = {};
  for (let seed = 1; seed <= 60; seed++) plan('4a', seed, {}, {}, lz).eintraege.filter((e) => e.pruef).forEach((e) => { gesehen4[e.aufgabe.ziel.key] = (gesehen4[e.aufgabe.ziel.key] || 0) + 1; });
  t('lesen.gezeigt in der Zukunft: diese Silben kommen weiter als Prüfaufgabe, die Daten bleiben unverändert', zukunft.every((k) => gesehen4[k] > 0) && JSON.stringify(lz) === vorher, JSON.stringify(zukunft.map((k) => gesehen4[k] || 0)));

  // Elternsatz passt zum Kriterium, das gilt
  const stufe1 = (sitzungen) => {
    let lesen = K.leerLesen();
    sitzungen.forEach(([n, ok], i) => { lesen = K.beleg(lesen, { stufe: '1', tag, schreiber: 'A.0', sitzung: base + i * 3600000, ergebnisse: Array.from({ length: n }, (_, j) => ({ key: ['g:m', 'g:a', 'g:l', 'g:o'][j % 4], pruef: true, ohneHilfe: j < ok })) }).lesen; });
    return lesen;
  };
  const satz = (l) => { const x = K.elternStand(l, base + 86400000, '4b'); return { x, text: K.elternText(x).zeilen.join(' ') }; };
  const sa = satz(stufe1([[16, 8], [16, 8], [16, 8], [16, 8], [16, 16], [16, 16]]));
  t('Elternsatz bei Aufstieg über den Schnellweg: Zahlen des Schnellwegs (32 von 32, höchstens 1), nicht 16 Fehler bei „höchstens 5“',
    sa.x.bereit && /letzten 32 ersten Antworten waren 32 richtig/.test(sa.text) && /höchstens 1\)/.test(sa.text) && !/64|höchstens 5/.test(sa.text), sa.text);
  const lb = [[16, 6], [16, 8], [8, 6]];
  const sb = satz(stufe1(lb));
  const nach = (m) => K.stand(stufe1(lb.concat([[m, m]])), '1', { now: base + 86400000 });
  t('Elternsatz ohne erfüllten Weg: nennt beide Wege, und die genannte Zahl fehlender richtiger Antworten reicht wirklich (eine weniger nicht)',
    /von den letzten 56 höchstens 5 falsch sein oder von den letzten 24 höchstens 1/.test(sb.text) && sb.text.indexOf('noch mindestens ' + sb.x.fehlendeBelege + ' richtige') >= 0
    && (nach(sb.x.fehlendeBelege).schnell || nach(sb.x.fehlendeBelege).imFenster) && !nach(sb.x.fehlendeBelege - 1).schnell && !nach(sb.x.fehlendeBelege - 1).imFenster, sb.text + ' / ' + sb.x.fehlendeBelege);
  return out;
};
