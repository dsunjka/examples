/* Eigenschaftsprüfung des Größen-Markts (js/games/klasse4/groessen-tasks.js). Die Funktion läuft IM BROWSER (page.evaluate) und wird von
   tests/lint-groessen.js (Kommandozeile) und tests/suites/groessen.js (Suite klasse4, Job „groessen-logik“) gemeinsam benutzt.
   Prüft je Fertigkeit und Stufe n Aufgaben: Schema/Lint, Verifikation (genau eine richtige Antwort), UNABHÄNGIGER Löser (rechnet nur aus dem
   sichtbaren Text mit BigInt in den kleinsten Einheiten) = Lösung, Wiederaufbau aus Art + Parametern, richtige Antwort wird angenommen,
   abgewandelte nicht, Vielfalt, Schwierigkeitsmaß steigt (Spearman, größter Rückgang, Spanne), Lücken (jede Art in jeder Stufe liefert),
   Zeit ohne Dezimalzahlen, Uhrzeiten gültig, von Hand gerechnete Umwandlungen, Schreibweise ⇔ Lesen (Rundreise), Einheiten-Schätzliste. */
module.exports = function groessenProps(n) {
  const K = window.LT.k4, G = K.gr, bad = [], rows = [], mono = [], total = {}, extra = {};
  const rank = (a) => a.map((v) => a.filter((x) => x < v).length + (a.filter((x) => x === v).length - 1) / 2);
  const spear = (a) => { const r = rank(a), l = a.map((_, i) => i), mr = (a.length - 1) / 2; let nn = 0, d1 = 0, d2 = 0; r.forEach((x, i) => { nn += (x - mr) * (l[i] - mr); d1 += (x - mr) ** 2; d2 += (l[i] - mr) ** 2; }); return nn / Math.sqrt(d1 * d2); };
  const UNITS = ['€', 'ct', 'km', 'm', 'dm', 'cm', 'mm', 't', 'kg', 'g', 'l', 'ml', 'h', 'min', 's', 'Tage', 'Tag', 'Wochen', 'Woche'];
  /** falsche Antworten, die nie angenommen werden dürfen */
  const wrongOf = (t) => {
    if (t.ui === 'choice') return t.opts.filter((o) => o !== t.a);
    if (t.ui === 'cmp') return ['<', '=', '>'].filter((s) => s !== t.a);
    if (t.ui === 'sort') { const r = t.a.slice().reverse(); const sw = t.a.slice(); [sw[0], sw[1]] = [sw[1], sw[0]]; return [r, sw].filter((x) => JSON.stringify(x) !== JSON.stringify(t.a)); }
    const out = [];
    const num = (x) => Number(x.replace(',', '.'));
    t.a.forEach((x, i) => {
      const dp = (x.split(',')[1] || '').length, step = dp ? Math.pow(10, -dp) : 1;
      const up = t.a.slice(), dn = t.a.slice(), ten = t.a.slice();
      up[i] = (num(x) + step).toFixed(dp).replace('.', ','); if (dp) up[i] = up[i].replace(/,?0+$/, '');
      out.push(up);
      if (num(x) - step >= 0) { dn[i] = (num(x) - step).toFixed(dp).replace('.', ','); if (dp) dn[i] = dn[i].replace(/,?0+$/, ''); out.push(dn); }
      ten[i] = String(num(x) * 10).replace('.', ','); out.push(ten);
    });
    if (t.a.length === 2) out.push([t.a[1], t.a[0]]);
    if (t.a.length === 1 && /,/.test(t.a[0])) out.push([t.a[0].replace(',', '')]); // Komma vergessen
    return out.filter((w) => w.join('|') !== t.a.join('|') && w.every((x) => /^\d+(,\d+)?$/.test(x)));
  };
  const wrongOK = (t, w) => t.ui === 'pad' && w.length === t.a.length && w.join('|') !== t.a.join('|');
  for (const s of G.SKILLS) {
    const means = []; total[s.id] = 0;
    if (!s.title || !s.icon || s.levels.length !== 8 || s.levels.some((x) => x.length < 15)) bad.push(s.id + ': Titel/Symbol/8 Stufenbeschreibungen fehlen');
    for (let lv = 1; lv <= 8; lv++) {
      let sum = 0; const seen = new Set(), kinds = {};
      for (let i = 0; i < n; i++) {
        let t;
        try { t = G.gen(s.id, lv); } catch (e) { bad.push(`${s.id}${lv} gen ${e.message}`); continue; }
        total[s.id]++;
        seen.add(t.q + JSON.stringify(t.opts || t.items || ''));
        kinds[t.k] = (kinds[t.k] || 0) + 1;
        if (t.skill !== s.id || t.lv !== lv || t.key !== s.id) bad.push(`${s.id}${lv} Kopf`);
        const l = G.lint(t); if (l.length) { bad.push(`${s.id}${lv} lint ${l.join()} ${t.q}`); continue; }
        const v = G.verify(t); if (v.length) bad.push(`${s.id}${lv} verify ${v.join()} ${t.q}`);
        let sol; try { sol = G.solve(t); } catch (e) { sol = 'FEHLER ' + e.message; }
        if (JSON.stringify(sol) !== JSON.stringify(t.a)) bad.push(`${s.id}${lv} Lösung ${t.q} → ${JSON.stringify(t.a)} ≠ ${JSON.stringify(sol)}`);
        const b = G.build(s.id, t.k, t.p);
        if (b.q !== t.q || JSON.stringify(b.a) !== JSON.stringify(t.a) || JSON.stringify(b.opts) !== JSON.stringify(t.opts) || JSON.stringify(b.table) !== JSON.stringify(t.table) || b.ui !== t.ui) bad.push(`${s.id}${lv} Wiederaufbau weicht ab ${t.q}`);
        if (JSON.stringify(JSON.parse(JSON.stringify(t.p))) !== JSON.stringify(t.p)) bad.push(`${s.id}${lv} p nicht als JSON speicherbar`);
        if (!G.check(t, t.a)) bad.push(`${s.id}${lv} richtige Antwort nicht angenommen ${t.q}`);
        for (const w of wrongOf(t)) if (G.check(t, w)) bad.push(`${s.id}${lv} falsche Antwort angenommen ${t.q} ${JSON.stringify(w)}`);
        // Schreibweise: bei Kommazahlen zählt der Wert (2,5 = 2,50), nie eine andere Zahl
        if (t.ui === 'pad' && t.comma) {
          const a0 = t.a[0], withZero = /,/.test(a0) ? a0 + '0' : a0 + ',0';
          if (!G.check(t, [withZero])) bad.push(`${s.id}${lv} ${a0} und ${withZero} müssten gleich gelten: ${t.q}`);
          if (!G.check(t, [/,/.test(a0) ? a0 + '00' : a0 + ',00'])) bad.push(`${s.id}${lv} Nullen am Ende müssen gelten: ${t.q}`);
        }
        // Zwei Felder: Die Normalform ist vorgeschrieben (zweites Feld unter dem Umrechnungsfaktor) und steht als Hinweis da
        if (t.ui === 'pad' && t.a.length === 2 && t.fields[0] !== 'Stunde') {
          const f = G.FAC[t.fields[0]] / G.FAC[t.fields[1]];
          if (!new RegExp('weniger als ' + G.nf(f) + ' stehen').test(t.note || '')) bad.push(`${s.id}${lv} Hinweis zur Normalform fehlt: ${t.q} / ${t.note}`);
          if (Number(t.a[0]) > 0 && G.check(t, [String(Number(t.a[0]) - 1), String(Number(t.a[1]) + f)])) bad.push(`${s.id}${lv} nicht normierte Eingabe gilt: ${t.q}`);
        }
        if (t.ui === 'pad' && t.fields.length === 2 && t.fields[0] === 'Stunde' && (Number(t.a[0]) > 23 || Number(t.a[1]) > 59)) bad.push(`${s.id}${lv} Uhrzeit ungültig ${JSON.stringify(t.a)}`);
        if (t.ui === 'choice' && (t.opts.length < 3 || new Set(t.opts).size !== t.opts.length || t.opts.filter((o) => o === t.a).length !== 1)) bad.push(`${s.id}${lv} Auswahl nicht eindeutig ${JSON.stringify(t.opts)}`);
        // Zeit: keine Dezimalzahlen, keine Februar-/Schaltjahr-Fallen, über Mitternacht nur eindeutig
        const alltext = t.q + ' ' + JSON.stringify([t.opts, t.items, t.table, t.show]);
        if (['zsp', 'zen', 'zbe', 'zmo', 'zfp1', 'zfp2', 'zfp3', 'z24', 'z12', 'zfk', 'zwo'].includes(t.k) && /\d,\d/.test(alltext)) bad.push(`${s.id}${lv} Dezimalzahl in Zeitaufgabe ${t.q}`);
        if (/Februar|Schaltjahr|Sommerzeit|Winterzeit|\b12:\d\d Uhr (morgens|nachmittags|abends|vormittags)|\b6:\d\d Uhr (abends|nachmittags)/i.test(alltext)) bad.push(`${s.id}${lv} unklare Zeitangabe ${t.q}`);
        if (t.k === 'zsp') { const c = t.q.match(/(\d{1,2}):(\d{2}) Uhr/g); if (c && c.length === 2) { const m = (x) => { const [h, mi] = x.replace(' Uhr', '').split(':'); return h * 60 + Number(mi); }; if (m(c[1]) < m(c[0]) && !/am nächsten Tag/.test(t.q)) bad.push(`${s.id}${lv} Mitternacht ohne Hinweis ${t.q}`); if (m(c[1]) >= m(c[0]) && /am nächsten Tag/.test(t.q)) bad.push(`${s.id}${lv} nächster Tag ohne Mitternacht ${t.q}`); } }
        // Korrektur M2: nie „1 Wochen“ / „1 Tage“ (Einzahl bei 1)
        if (/(^|[^\d,\u202F])1 (Wochen|Tage)\b/.test(t.q + ' ' + t.tip + ' ' + JSON.stringify([t.opts, t.items, t.show]))) bad.push(`${s.id}${lv} [Einzahl] „1 Wochen/Tage“ in ${t.q} / ${t.tip}`);
        // Korrektur M3: Kommazahlen nur bei Euro/Cent und Meter/Zentimeter – nie bei km, t, kg, g, l, ml, mm, dm, min, h, s
        const commaAll = t.q + ' ' + JSON.stringify([t.opts, t.items, t.cmp, t.show, t.rng]);
        if (/\d,\d+ (km|t|kg|g|l|ml|mm|dm|min|h|s)(?![A-Za-zÄÖÜäöüß])/.test(commaAll)) bad.push(`${s.id}${lv} [Komma] Kommazahl bei Größe ohne Komma-Lehrplan: ${t.q} ${commaAll.slice(0, 60)}`);
        if (t.ui === 'pad' && t.comma && !['€', 'm'].includes(t.fields[0])) bad.push(`${s.id}${lv} [Komma] Komma-Taste bei ${t.fields[0]}: ${t.q}`);
        if (/\d,\d{3}/.test(commaAll.replace(/\d+,\d{3,}\d* (?!€|m\b)/g, 'X'))) bad.push(`${s.id}${lv} [Komma] drei Nachkommastellen: ${t.q}`);
        // Korrektur M4: nie ein Tausenderpunkt (Verwechslung mit dem Dezimalkomma); ab 10 000 schmales geschütztes Leerzeichen, darunter kein Trenner
        const allTxt = t.q + ' ' + t.tip + ' ' + JSON.stringify([t.opts, t.items, t.cmp, t.show, t.table, t.note]);
        if (/\d\.\d{3}(?!\d)/.test(allTxt)) bad.push(`${s.id}${lv} [Tausenderpunkt] ${t.q}`);
        (allTxt.match(/\d{1,3}(?:\u202F\d{3})+/g) || []).forEach((g) => { if (g.replace(/\u202F/g, '').length < 5) bad.push(`${s.id}${lv} [Tausendertrenner] unter 10000 mit Trenner „${g}“ in ${t.q}`); });
        // Korrektur N2/N4: unrealistischer Lieferwagen mit Kilogramm, holprige Fahrplan-Frage
        if (/Lieferwagen/.test(t.q)) bad.push(`${s.id}${lv} [Kontext] Lieferwagen: ${t.q}`);
        if (/Haltestelle an\./.test(t.q) || /an der Haltestelle an\b/.test(t.q)) bad.push(`${s.id}${lv} [Fahrplan] holprige Frage: ${t.q}`);
        // Korrektur N3: Fragt die Aufgabe nur nach „Münzen“, kommt in keiner Möglichkeit ein Schein vor
        if (t.k === 'coins' && /^Welche Münzen ergeben/.test(t.q) && t.opts.some((o) => /(^|\+ )(5|10|20|50|100) €/.test(o))) bad.push(`${s.id}${lv} [Münzen] Schein bei „Münzen“: ${t.q} ${JSON.stringify(t.opts)}`);
        // nur bekannte Einheiten im Text
        const unitWords = (t.q.match(/\d\s?([A-Za-z€]+)/g) || []).map((x) => x.replace(/^\d\s?/, '')).filter((w) => /^(km|mm|ml|cm|dm|kg|ct|min|m|g|t|l|h|s|€|Wochen|Woche|Tage|Tag)$/.test(w) === false && w.length <= 3);
        unitWords.forEach((w) => { if (/^[a-z]{1,3}$/.test(w) && !/^(an|in|um|zu|je|da|er|es|ob|so|im|am|ab|zum)$/.test(w)) bad.push(`${s.id}${lv} fremde Einheit „${w}“ in ${t.q}`); });
        // Dezimalzahlen nur bei Größen: im Text steht ein Komma nur direkt vor einer Einheit (3,25 m), nie als nackte Zahl
        (t.q.match(/\d+,\d+(?!\d)(?!\s?(km|mm|ml|cm|dm|kg|ct|min|m|g|t|l|h|s|€))/g) || []).forEach((x) => bad.push(`${s.id}${lv} Dezimalzahl ohne Einheit „${x}“ in ${t.q}`));
        // Altersgemäß: geteilt wird nur durch 2 bis 10; ab Stufe 7 Hinweis auf Papier und Stift bei Rechnungen
        const by = / : (\d+) =/.exec(t.q); if (by && (Number(by[1]) < 2 || Number(by[1]) > 10)) bad.push(`${s.id}${lv} [Teiler] geteilt durch ${by[1]}: ${t.q}`);
        if (t.k === 'rx' && / [·:+−] /.test(t.q) && /Papier und Stift/.test(t.note || '') !== (lv >= 7)) bad.push(`${s.id}${lv} [Papier] Hinweis fehlt oder steht zu früh: ${t.q}`);
        // Wochentage: weiter als eine Woche, damit man ganze Wochen abziehen muss
        if (t.k === 'zwd' && Number(/(\d+) Tagen/.exec(t.q)[1]) <= 7) bad.push(`${s.id}${lv} [Wochentag] zu leicht: ${t.q}`);
        // Lastwagen ab Stufe 7: keine glatten Tonnen
        if (t.k === 's:laster' && lv >= 7 && !/schon \d+ t \d+ kg/.test(t.q)) bad.push(`${s.id}${lv} [Lastwagen] glatte Tonnen: ${t.q}`);
        if (t.k === 's:vergleich') {
          // [Flaschen] die größere kostet mehr, die Literpreise liegen höchstens ein Viertel auseinander und zwischen 1 € und 5 €
          const ml = (x) => { const m = /^(?:(\d+) l)? ?(?:(\d+) ml)?$/.exec(x); return Number(m[1] || 0) * 1000 + Number(m[2] || 0); };
          const b2 = [...t.q.matchAll(/Flasche mit (.+?) kostet (\d+),(\d\d) €/g)].map((m) => ({ w: ml(m[1]), c: Number(m[2]) * 100 + Number(m[3]) }));
          const lit = b2.map((x) => (x.c * 1000) / x.w);
          if (b2.length !== 2 || (b2[0].w - b2[1].w) * (b2[0].c - b2[1].c) <= 0) bad.push(`${s.id}${lv} [Flaschen] größere Flasche kostet nicht mehr: ${t.q}`);
          if (Math.max(...lit) > 1.251 * Math.min(...lit) || Math.min(...lit) < 100 || Math.max(...lit) > 500) bad.push(`${s.id}${lv} [Flaschen] Literpreise ${lit.join(' / ')}: ${t.q}`);
        }
        sum += G.metric(t);
      }
      means.push(sum / n);
      rows.push([s.id, lv, seen.size, Math.round(sum / n * 10) / 10, JSON.stringify(kinds)]);
      if (seen.size < 15) bad.push(`${s.id}${lv} nur ${seen.size} verschiedene Aufgaben`);
      // Lücken: jede Art dieser Stufe liefert in 80 Versuchen mindestens 15 brauchbare Aufgaben
      for (const [f, spec] of G.LV[s.id][lv - 1]) {
        let ok = 0;
        for (let i = 0; i < 80; i++) { let pl = null; try { pl = G.GEN[f](G.SKDIM[s.id], lv, spec); } catch (e) { bad.push(`${s.id}${lv} ${f} wirft ${e.message}`); break; } if (pl) ok++; }
        if (ok < 15) bad.push(`${s.id}${lv} Lücke: ${f} ${JSON.stringify(spec)} liefert nur ${ok}/80`);
      }
    }
    mono.push({ id: s.id, rho: Math.round(spear(means) * 100) / 100, drop: Math.round(Math.max(...means.slice(1).map((v, i) => means[i] - v)) * 10) / 10, span: Math.round((means[7] - means[0]) * 10) / 10 });
  }
  /* ---- von Hand gerechnete Aufgaben: der unabhängige Löser muss genau diese Antwort liefern ---- */
  const H = [
    ['rx', 'Wandle um: 3 m 25 cm = ? cm', ['325']], ['rx', 'Wandle um: 325 cm = ? m ? cm', ['3', '25']], ['rx', 'Schreibe mit Komma: 3 m 25 cm = ? m', ['3,25']], ['rx', 'Schreibe mit Komma: 3 m 5 cm = ? m', ['3,05']],
    ['rx', 'Schreibe mit Komma: 3 m 50 cm = ? m', ['3,5']], ['rx', 'Wandle um: 1,25 m = ? cm', ['125']], ['rx', 'Wandle um: 1,05 m = ? m ? cm', ['1', '5']], ['rx', 'Wandle um: 2 km 50 m = ? m', ['2050']],
    ['rx', 'Schreibe mit Komma: 2050 m = ? km', ['2,05']], ['rx', 'Schreibe mit Komma: 2 km 50 m = ? km', ['2,05']], ['rx', 'Wandle um: 4 cm 7 mm = ? mm', ['47']], ['rx', 'Wandle um: 83 mm = ? cm ? mm', ['8', '3']],
    ['rx', 'Wandle um: 5 € 30 ct = ? ct', ['530']], ['rx', 'Wandle um: 4,05 € = ? ct', ['405']], ['rx', 'Wandle um: 1250 ct = ? € ? ct', ['12', '50']], ['rx', 'Schreibe mit Komma: 7 € 8 ct = ? €', ['7,08']],
    ['rx', 'Schreibe mit Komma: 799 ct = ? €', ['7,99']], ['rx', 'Wandle um: 2 kg 40 g = ? g', ['2040']], ['rx', 'Schreibe mit Komma: 2 kg 40 g = ? kg', ['2,04']], ['rx', 'Wandle um: 3,5 kg = ? g', ['3500']],
    ['rx', 'Wandle um: 4 t = ? kg', ['4000']], ['rx', 'Schreibe mit Komma: 2 t 500 kg = ? t', ['2,5']], ['rx', 'Wandle um: 1 l 50 ml = ? ml', ['1050']], ['rx', 'Schreibe mit Komma: 1500 ml = ? l', ['1,5']],
    ['rx', 'Wandle um: ¾ l = ? ml', ['750']], ['rx', 'Wandle um: ½ € = ? ct', ['50']], ['rx', 'Wandle um: ¼ h = ? min', ['15']], ['rx', 'Wandle um: ¾ kg = ? g', ['750']], ['rx', 'Wandle um: ¼ km = ? m', ['250']],
    ['rx', 'Wandle um: 2 h 15 min = ? min', ['135']], ['rx', 'Wandle um: 135 min = ? h ? min', ['2', '15']], ['rx', 'Wandle um: 3 Tage = ? h', ['72']], ['rx', 'Wandle um: 2 Wochen 3 Tage = ? Tage', ['17']], ['rx', 'Wandle um: 4 min 20 s = ? s', ['260']],
    ['rx', 'Rechne: 4 m 70 cm + 2 m 55 cm = ? m ? cm', ['7', '25']], ['rx', 'Rechne mit Komma: 4 m 70 cm + 2 m 55 cm = ? m', ['7,25']], ['rx', 'Rechne: 5 m 20 cm − 2 m 45 cm = ? m ? cm', ['2', '75']],
    ['rx', 'Rechne mit Komma: 12,50 € − 4,75 € = ? €', ['7,75']], ['rx', 'Rechne mit Komma: 3 · 2,40 € = ? €', ['7,2']], ['rx', 'Rechne: 3 · 1 m 50 cm = ? m ? cm', ['4', '50']], ['rx', 'Rechne: 7 m 20 cm : 4 = ? m ? cm', ['1', '80']],
    ['rx', 'Rechne mit Komma: 2 · 3,50 € + 1,20 € = ? €', ['8,2']], ['rx', 'Rechne mit Komma: 20 € − 3 · 4,50 € = ? €', ['6,5']], ['rx', 'Rechne: 1 h 50 min + 45 min = ? h ? min', ['2', '35']], ['rx', 'Rechne: 2 kg 300 g + 1 kg 900 g = ? kg ? g', ['4', '200']],
    ['rx', 'Rechne: 3 l 250 ml − 1 l 750 ml = ? l ? ml', ['1', '500']], ['rx', 'Rechne: 12 t 400 kg + 3 t 700 kg = ? t ? kg', ['16', '100']], ['rx', 'Rechne mit Komma: 0,75 l + 1,5 l = ? l', ['2,25']],
    ['rx', 'Wandle um: 12\u202F345 m = ? km ? m', ['12', '345']], ['rx', 'Rechne: 12\u202F500 g + 7500 g = ? kg', ['20']],
    ['z24', 'Schreibe mit 24-Stunden-Zählung: 5:30 Uhr nachmittags = ? : ? Uhr', ['17', '30']], ['z24', 'Schreibe mit 24-Stunden-Zählung: 9:05 Uhr abends = ? : ? Uhr', ['21', '5']], ['z24', 'Schreibe mit 24-Stunden-Zählung: 10:15 Uhr vormittags = ? : ? Uhr', ['10', '15']],
    ['zsp', 'Der Film beginnt um 14:45 Uhr und endet um 16:20 Uhr. Wie lange dauert er? Antwort: ? h ? min', ['1', '35']], ['zsp', 'Der Film beginnt um 22:30 Uhr und endet um 0:15 Uhr am nächsten Tag. Wie lange dauert er? Antwort: ? h ? min', ['1', '45']],
    ['zsp', 'Die Wanderung beginnt um 9:20 Uhr und endet um 10:05 Uhr. Wie lange dauert sie? Antwort: ? min', ['45']],
    ['zen', 'Der Zug fährt um 13:45 Uhr ab und braucht 1 h 30 min. Wann kommt er an? Antwort: ? : ? Uhr', ['15', '15']], ['zbe', 'Der Bus kommt um 8:10 Uhr an. Die Fahrt hat 1 h 25 min gedauert. Wann ist er abgefahren? Antwort: ? : ? Uhr', ['6', '45']],
    ['zmo', 'Wie viele Tage haben Oktober und November zusammen? Antwort: ?', ['61']], ['zmo', 'Wie viele Tage hat der Monat April? Antwort: ?', ['30']], ['zmo', 'Wie viele Tage haben Juli und August zusammen? Antwort: ?', ['62']],
    ['s:markt0', 'Ben kauft auf dem Wochenmarkt 5 Brezeln zu je 1,10 €. Er zahlt mit 20 €. Wie viel Rückgeld bekommt er? Antwort mit Komma: ? €', ['14,5']],
    ['s:markt2', 'Auf dem Markt kostet 1 kg Äpfel 3,40 €. Mia kauft 2 kg 500 g. Wie viel muss sie bezahlen? Antwort mit Komma: ? €', ['8,5']],
    ['s:weg', 'Der Schulweg von Finn ist 600 m lang. Er geht ihn an 6 Schultagen jeweils hin und zurück. Wie weit geht er insgesamt? Antwort mit Komma: ? km', ['7,2']],
    ['s:laster', 'Ein Lastwagen darf höchstens 12 t laden. Er hat schon 10 t 500 kg geladen. Wie viel darf noch dazukommen? Antwort: ? t ? kg', ['1', '500']],
    ['s:training', 'Finn übt jeden Tag 15 min Klavier. Wie lange übt er an 7 Tagen? Antwort: ? h ? min', ['1', '45']],
    ['s:zaun', 'Ein rechteckiger Garten ist 22 m lang und 15 m breit. Der Zaun verläuft einmal rund um den ganzen Garten. Wie lang ist der Zaun? Antwort: ? m', ['74']],
    ['s:rezept', 'Für einen Kuchenteig braucht man 250 g Zucker. Finn macht 4 solche Teige. Wie viel Zucker braucht er insgesamt? Antwort mit Komma: ? kg', ['1']],
    ['s:gefaess', 'In einem Kanister sind 1,25 l Saft. Finn füllt Gläser mit je 125 ml und lässt 250 ml im Kanister. Wie viele Gläser füllt er? Antwort: ?', ['8']],
    ['s:laster', 'Ein Lastwagen darf höchstens 8 t laden. Er hat schon 6 t 120 kg geladen. Wie viel darf noch dazukommen? Antwort: ? t ? kg', ['1', '880']],
    ['cnt', 'Ein Brötchen kostet 0,60 €. Paul hat 3,50 €. Wie viele Brötchen kann er höchstens kaufen? Antwort: ?', ['5']],
  ];
  const hand = [];
  // Auswahlaufgaben von Hand: Flaschen (Kreuzprobe je Liter), Wochentage (auch der alte Wortlaut „ist vor“ aus gespeicherten Wiederholungen)
  const FL = ['Die erste Flasche', 'Die zweite Flasche', 'Beide kosten für dieselbe Menge gleich viel'], TAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  const bottle = (a, pa, b2, pb) => `Saft: Eine Flasche mit ${a} kostet ${pa} €. Eine andere Flasche mit ${b2} kostet ${pb} €. Welche Flasche ist für dieselbe Menge Saft günstiger?`;
  [['s:vergleich', bottle('500 ml', '0,90', '750 ml', '1,50'), FL, FL[0]], ['s:vergleich', bottle('2 l', '4,80', '500 ml', '1,00'), FL, FL[1]], ['s:vergleich', bottle('1 l', '1,60', '750 ml', '1,20'), FL, FL[2]],
    ['zwd', 'Heute ist Mittwoch. Welcher Wochentag ist in 17 Tagen?', TAGE, 'Samstag'], ['zwd', 'Heute ist Sonntag. Welcher Wochentag war vor 19 Tagen?', TAGE, 'Dienstag'], ['zwd', 'Heute ist Samstag. Welcher Wochentag ist vor 3 Tagen?', TAGE, 'Mittwoch'],
  ].forEach(([k, q, opts, a]) => { let sol; try { sol = G.solve({ k, q, opts }); } catch (e) { sol = 'FEHLER ' + e.message; } if (sol !== a) hand.push(`${q} → ${sol} ≠ ${a}`); });
  H.forEach(([k, q, a]) => { let sol; try { sol = G.solve({ k, q }); } catch (e) { sol = 'FEHLER ' + e.message; } if (JSON.stringify(sol) !== JSON.stringify(a)) hand.push(`${q} → ${JSON.stringify(sol)} ≠ ${JSON.stringify(a)}`); });
  /* ---- Gegenprobe: unsinnige Texte müssen der Löser ablehnen (nie raten) ---- */
  const REJ = [['rx', 'Wandle um: 3 m 25 cm = ? kg'], ['rx', 'Wandle um: 325 cm = ? m'], ['rx', 'Wandle um: 3,5 = ? cm'], ['rx', 'Rechne: 3 m + 2 kg = ? m'], ['rx', 'Rechne: 5 m − 7 m = ? m'], ['rx', 'Rechne: 7 m : 2 = ? m'],
    ['rx', 'Rechne: 3 m 25 cm = ? cm ? m'], ['rx', 'Wandle um: 1,5 ml = ? ml'], ['zsp', 'Der Film beginnt um 22:30 Uhr und endet um 0:15 Uhr. Wie lange dauert er? Antwort: ? h ? min'], ['z24', 'Schreibe mit 24-Stunden-Zählung: 13:00 Uhr nachmittags = ? : ? Uhr'],
    ['z12', 'Welche Angabe passt zu 13:00 Uhr?']];
  const rejected = [];
  REJ.forEach(([k, q]) => { let r = 'KEIN FEHLER'; try { r = JSON.stringify(G.solve({ k, q, opts: [], items: [], cmp: [] })); } catch (e) { r = null; } if (r !== null) rejected.push(`${q} wurde nicht abgelehnt: ${r}`); });
  /* ---- Schreibweise ⇔ Lesen: Rundreise (zufällig) über alle benachbarten Einheitenpaare ---- */
  let trips = 0; const trip = [];
  const BV = (x) => BigInt(x);
  for (const dim of Object.keys(G.PAIRS)) {
    for (const [hi, lo] of G.PAIRS[dim]) {
      const f = G.FAC[hi] / G.FAC[lo];
      for (let i = 0; i < 300; i++) {
        const a = 1 + Math.floor(Math.random() * 999), b = Math.floor(Math.random() * f), v = a * G.FAC[hi] + b * G.FAC[lo];
        const c = G.fmt.qc(v, hi, lo), pc = G.parse.quants(c);
        trips++;
        if (pc.length !== 1 || pc[0].v !== BV(v)) trip.push(`qc ${c} → ${pc.map((x) => x.v)} ≠ ${v}`);
        const i2 = G.fmt.qi(v, lo), pi = G.parse.quants(i2);
        if (pi.length !== 1 || pi[0].v !== BV(v)) trip.push(`qi ${i2} → ${pi.map((x) => x.v)} ≠ ${v}`);
        if (dim !== 'zeit') {
          const d = G.fmt.qd(v, hi, hi === '€'), pd = G.parse.quants(d);
          if (pd.length !== 1 || pd[0].v !== BV(v)) trip.push(`qd ${d} → ${pd.map((x) => x.v)} ≠ ${v}`);
          const cd = G.fmt.canonDecNum(v, hi), back = G.parse.quants(cd.replace(',', ',') + ' ' + hi);
          if (back.length !== 1 || back[0].v !== BV(v)) trip.push(`canon ${cd} ${hi} → ${back.map((x) => x.v)} ≠ ${v}`);
        }
      }
    }
  }
  /* ---- Einheiten-Schätzliste: genau eine Angabe im Bereich, Bereich nicht zu breit, Wortlaut ---- */
  const estBad = []; const phrases = new Set();
  G.EST.forEach(([dim, phrase, ans, lo, hi, tier]) => {
    const a = G.parse.evalOne(ans), L = G.parse.evalOne(lo), H = G.parse.evalOne(hi);
    if (a === null || L === null || H === null) { estBad.push('Angabe nicht lesbar: ' + phrase); return; }
    if (a < L || a > H) estBad.push('Antwort außerhalb des Bereichs: ' + phrase);
    if (H > L * BV(6)) estBad.push('Bereich zu breit (' + lo + ' bis ' + hi + '): ' + phrase);
    if (phrase.split('…').length !== 2 || !/\.$/.test(phrase)) estBad.push('Lücke „…“ nicht genau einmal oder kein Punkt am Ende: ' + phrase);
    if (phrases.has(phrase)) estBad.push('doppelter Satz: ' + phrase); phrases.add(phrase);
    if (![1, 2, 3].includes(tier)) estBad.push('Stufe: ' + phrase);
    if (!['laenge', 'gewicht', 'hohl', 'zeit'].includes(dim)) estBad.push('Größe: ' + phrase);
  });
  if (G.nf(12345) !== '12\u202F345' || G.nf(9999) !== '9999' || G.nf(1234567) !== '1\u202F234\u202F567' || G.nf(10000) !== '10\u202F000' || G.nf(0) !== '0' || G.nf(-4500) !== '−4500') bad.push('[Tausendertrenner] G.nf: ' + [12345, 9999, 1234567, 10000, 0, -4500].map(G.nf).join(' | '));
  // Korrektur M1/N5: jeder Schätzsatz ist spielbar, und kein Tipp verrät die Angabe (weder als Zahl mit Einheit noch als Wort wie „eine Sekunde“)
  const unitWord = { s: /Sekunde/, min: /Minute|Viertelstunde/, h: /Stunde/, Tage: /Tag/, Wochen: /Woche/ };
  G.EST.forEach((e) => {
    let t = null; for (let i = 0; i < 5 && !t; i++) t = G.estBuild(e);
    if (!t) { estBad.push('[Schätzsatz nie erzeugbar] ' + e[1]); return; }
    const tip = String(t.tip), ans = e[2], [num, un] = ans.split(' ');
    if (tip.indexOf(ans) >= 0 || new RegExp('(^|[^\\d,])' + num.replace(/[.,\u202F]/g, '\\$&') + ' ' + un.replace('€', '\\€') + '(?![A-Za-zÄÖÜäöüß])').test(tip)) estBad.push('[Tipp verrät Angabe] ' + e[1] + ' / ' + tip);
    if (unitWord[un] && unitWord[un].test(tip)) estBad.push('[Tipp nennt die Einheit als Wort] ' + e[1] + ' / ' + tip);
    if (/\d,\d/.test(ans)) estBad.push('[Kommaangabe] ' + e[1]);
  });
  extra.estCount = G.EST.length;
  const estPerDim = {}; G.EST.forEach((e) => { estPerDim[e[0]] = (estPerDim[e[0]] || 0) + 1; }); extra.estPerDim = estPerDim;
  Object.keys(estPerDim).forEach((d) => { if (estPerDim[d] < 10) estBad.push(`zu wenige Schätzaufgaben für ${d}: ${estPerDim[d]}`); });
  return { rows, bad, mono, total, hand, rejected, trips, trip, estBad, extra };
};
