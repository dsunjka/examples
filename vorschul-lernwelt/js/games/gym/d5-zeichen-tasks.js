/* ==========================================================================
   Station „Zeichen-Setzer“ (D5.4, Klasse 5): Erzeuger, Prüfung der Antworten und Erklärungen. Daten: d5-zeichen-daten.js (vorher laden),
   Oberfläche und Anmeldung: d5-zeichen.js.

   Eigener Aufgabentyp „d5-zeichen-setzen“ (Zeichen in die Lücken zwischen den Wörtern setzen):
     words   Wörter ohne Zeichen, in richtiger Schreibung      klein   [Wort-Nr.] erscheint klein, solange davor kein . ? ! steht
     fest    { Lücke: Zeichen } sichtbar, nicht zu ändern       offen   [Lücke] antippbar (Lücke i steht VOR Wort i, Lücke n am Ende)
     a       { Lücke: Zeichen } Lösung (leer = kein Zeichen)    start   { Lücke: Zeichen } Vorgabe beim Verbessern
     marks   [Zeichen] der Palette                              max     so viele Zeichen passen höchstens in eine Lücke (1 oder 3)
     alle    true: jede offene Lücke braucht ein Zeichen        nix     true: „kein Zeichen“ kann richtig sein
     zeilen  [Wort-Nr.] hier beginnt eine neue Zeile            grund   { Lücke: a|n|g|r|s } Grund eines Kommas (s Anrede/Sinn)
     sinn    { Kommastellen: Bedeutung } beim Sinnunterschied
   given: { Lücke: Zeichen } (leere Lücken fehlen).

   Jede Aufgabe entsteht aus einem kurzen Bauplan-Text (t.id, z. B. „g:3:1:v:o“); beim Wiederholen am Folgetag wird genau er wieder gebaut.
   Zufall steckt nur im Bauplan.
   ========================================================================== */
(function () {
  'use strict';
  const G = window.LT.gym;
  const D = G.zeichenDaten;
  const API = (G.zeichen = {});
  const ID = 'd5-zeichen';
  const TYP = 'd5-zeichen-setzen';

  /* ======================= Text und Zeichen ======================= */
  const parts = (s) => String(s).split('|');
  const low = (s) => s.toLocaleLowerCase('de');
  const low1 = (s) => s.charAt(0).toLocaleLowerCase('de') + s.slice(1);
  const cap1 = (s) => s.charAt(0).toLocaleUpperCase('de') + s.slice(1);
  const ENDE = /[.?!]/;
  const has = (s, c) => String(s || '').indexOf(c) >= 0;

  /** Richtigen Text zerlegen → { words, gaps (n + 1 Zeichenketten), tags: { Lücke: Grund }, eigen: [Wort-Nr. mit ^] } */
  function parse(text) {
    const words = [], gaps = [''], tags = {}, eigen = [];
    String(text).trim().split(/\s+/).forEach((tok) => {
      const m = /^(„?)(\^?)([^.,?!:„“^]+)((?:,[ang](?![a-zäöüß])|[.,?!:“])*)$/.exec(tok);
      if (!m) throw new Error('Text nicht lesbar: ' + tok);
      const i = words.length;
      gaps[i] += m[1];
      if (m[2]) eigen.push(i);
      words.push(m[3]);
      const tag = /,([ang])/.exec(m[4]);
      if (tag) tags[i + 1] = tag[1];
      gaps[i + 1] = m[4].replace(/,[ang]/g, ',');
    });
    return { words, gaps, tags, eigen };
  }
  /** Wörter und Zeichen zum lesbaren Satz zusammensetzen */
  function compose(words, gaps, zeilen) {
    let s = '';
    for (let i = 0; i <= words.length; i++) {
      const g = String(gaps[i] || '');
      const open = /„$/.test(g) && i < words.length ? '„' : '';
      s += open ? g.slice(0, -1) : g;
      if (i < words.length) s += (i ? (zeilen && zeilen.indexOf(i) >= 0 ? '\n' : ' ') : '') + open + words[i];
    }
    return s;
  }
  /** alle Lücken der Lösung (feste und zu setzende Zeichen) */
  const voll = (t) => { const out = []; for (let i = 0; i <= t.words.length; i++) out.push((t.fest[i] || '') + (t.a[i] || '')); return out; };
  const join = (list) => parse(list.join(' '));

  /* ======================= Prüfung der Antwort ======================= */
  const clean = (given) => { const o = {}; Object.keys(given || {}).forEach((k) => { if (given[k]) o[k] = String(given[k]); }); return o; };
  const keys = (o) => Object.keys(o).map(Number).sort((x, y) => x - y);
  function check(t, given) {
    const g = clean(given), a = t.a;
    if (!keys(g).length && !t.nix && !t.start) return { ok: false, code: 'leer', wrong: [], missing: keys(a).length, why: null };
    if (t.alle && t.offen.some((i) => !g[i])) return { ok: false, code: 'unvollstaendig', wrong: [], missing: 1, why: null };
    const wrong = keys(g).filter((i) => g[i] !== a[i]);
    const missing = keys(a).filter((i) => !g[i]).length;
    const ok = !wrong.length && !missing;
    return { ok, code: ok ? 'ok' : 'wert', wrong, missing, why: null };
  }

  /* ======================= Erklärungen je Fehlerart ======================= */
  const SUBJ = ['weil', 'da', 'obwohl', 'wenn', 'als', 'während', 'nachdem', 'bevor', 'bis', 'sobald', 'solange', 'damit', 'falls', 'seit', 'dass', 'ob'];
  const UND = ['und', 'oder', 'sowie', 'noch', 'bzw'];
  const GEGEN = ['aber', 'sondern', 'doch', 'jedoch'];
  const W_WORT = ['wer', 'wen', 'wem', 'was', 'wann', 'wo', 'wohin', 'woher', 'warum', 'weshalb', 'wie', 'welche', 'welcher', 'welches', 'welchen', 'welch', 'wofür', 'woran'];
  const NAME = { '.': 'Punkt', '?': 'Fragezeichen', '!': 'Ausrufezeichen', ',': 'Komma', ':': 'Doppelpunkt', '„': 'Anführungszeichen unten', '“': 'Anführungszeichen oben' };
  API.NAME = NAME;

  /** Satz, der an Lücke i endet: [erstes Wort, letztes Wort + 1] */
  function satzVor(t, i) {
    const v = voll(t);
    let from = i - 1;
    while (from > 0 && !ENDE.test(v[from]) && !has(v[from], '„')) from--;
    return [Math.max(0, from), i];
  }
  /** Folgt nach Lücke i ein eingeschobener Begleitsatz, nach dem derselbe Satz der Rede weitergeht („Weißt du“, fragt Lea, „wo …“)? */
  const einschubNach = (t, i) => { const v = voll(t); for (let j = i + 1; j < v.length; j++) if (v[j]) return v[j] === ',„'; return false; };
  /** wie satzVor, aber über einen eingeschobenen Begleitsatz hinweg bis zum Anfang der ganzen Rede → erstes Wort */
  function redeVon(t, i) {
    const v = voll(t);
    let [from] = satzVor(t, i);
    if (v[from] === ',„') { from--; while (from > 0 && !has(v[from], '„')) from--; }
    return from;
  }
  /** Satzart eines richtigen Satzes, der an Lücke i endet → Schlüssel für Erklärung und Lösung */
  function satzart(t, i) {
    const from = redeVon(t, i), to = i, v = voll(t);
    const z = (ENDE.exec(v[i]) || ['.'])[0];
    const first = low(t.words[from]);
    if (z === '?') return W_WORT.indexOf(first) >= 0 || W_WORT.indexOf(low(t.words[from + 1] || '')) >= 0 ? 'w' : 'e'; // auch „Seit wann“
    if (z === '!') return ['was', 'wie', 'welch'].indexOf(first) >= 0 ? 'r' : 'i';
    for (let j = from + 1; j < to; j++) if (has(v[j], ',') && (W_WORT.indexOf(low(t.words[j])) >= 0 || low(t.words[j]) === 'ob')) return 'ind';
    return 'a';
  }
  const ART = { a: 'Aussage: Punkt', ind: 'Aussage mit indirekter Frage: Punkt', w: 'Frage mit Fragewort: Fragezeichen', e: 'Frage ohne Fragewort: Fragezeichen', r: 'Ausruf: Ausrufezeichen', i: 'nachdrückliche Aufforderung: Ausrufezeichen' };
  const nachBegleitsatz = (t, i) => { const v = voll(t); for (let j = i - 1; j >= satzVor(t, i)[0]; j--) if (has(v[j], '“,')) return true; return false; };
  function artText(t, i, g) {
    const w = t.words[redeVon(t, i)], art = satzart(t, i);
    if (nachBegleitsatz(t, i)) return ['begleitsatz-ende', 'Der Begleitsatz nennt nur, wer spricht. Am Ende des ganzen Satzes steht deshalb ein Punkt, auch wenn die Rede eine Frage oder ein Ausruf ist.'];
    switch (art) {
      case 'w': return ['frage-w', `Der Satz mit „${cap1(w)}“ am Anfang fragt nach etwas, und das konjugierte Verb des Hauptsatzes steht nicht am Ende: Das ist ein Fragesatz.`];
      case 'e': return ['frage-v', `Im Satz mit „${cap1(w)}“ am Anfang steht das konjugierte Verb ganz vorn, und er will eine Antwort: Das ist ein Fragesatz, auch ohne Fragewort.`];
      case 'r': return ['ausruf', `Der Satz mit „${cap1(w)}“ am Anfang fragt nicht: Das Verb steht erst am Ende oder fehlt ganz, und niemand erwartet eine Antwort. Das ist ein Ausruf.`];
      case 'i': return ['aufforderung', `Im Satz mit „${cap1(w)}“ am Anfang wird jemand nachdrücklich aufgefordert oder gewarnt. Dafür gibt es ein eigenes Zeichen.`];
      case 'ind': return ['indirekt', `Im Satz mit „${cap1(w)}“ am Anfang steckt die Frage nur im Nebensatz. Der Hauptsatz teilt etwas mit, deshalb steht kein ${NAME[g] || 'Fragezeichen'}.`];
      default: return ['aussage', `Der Satz mit „${cap1(w)}“ am Anfang teilt einfach etwas mit: Das ist ein Aussagesatz.` + (g === '!' ? ' Ein Ausrufezeichen steht nur, wenn jemand ruft, staunt oder nachdrücklich auffordert.' : '')];
    }
  }
  const around = (t, i) => (i <= 0 ? 'Vor dem ersten Wort' : i >= t.words.length ? `Nach „${t.words[i - 1]}“` : `Zwischen „${t.words[i - 1]}“ und „${t.words[i]}“`);
  const gruende = (t) => Object.keys(t.grund || {}).map((k) => t.grund[k]);

  /** Der Satz um Lücke i herum: [erstes Wort, letztes Wort + 1] */
  function satzUm(t, i) {
    const v = voll(t), [von] = satzVor(t, i);
    let bis = i;
    while (bis < t.words.length && !ENDE.test(v[bis]) && !has(v[bis], '“')) bis++;
    return [von, bis];
  }
  /** Steht vor Lücke i eine Subjunktion, die in ihrem Satz wirklich einen Nebensatz einleitet (nicht „Da rückte Mia näher“)? */
  function nachSubjunktion(t, i) {
    const gr = t.grund || {}, [von, bis] = satzUm(t, i);
    if (SUBJ.indexOf(low(t.words[i - 1] || '')) < 0) return false;
    if (i - 1 !== von && gr[i - 1] !== 'n' && UND.indexOf(low(t.words[i - 2] || '')) < 0) return false;
    return keys(gr).some((k) => gr[k] === 'n' && k > von && k < bis);
  }
  /** Bindewörter eines Satzes ohne Komma, zweiteilige ganz: „sowohl – als auch“ */
  function bindung(all) {
    const l = [];
    if (all.indexOf('sowohl') >= 0) l.push('sowohl – als auch');
    if (all.indexOf('weder') >= 0) l.push('weder – noch');
    if (all.indexOf('entweder') >= 0) l.push('entweder – oder');
    ['und', 'oder', 'sowie'].forEach((w) => { if (all.indexOf(w) >= 0 && !l.some((x) => x.indexOf('– ' + w) >= 0)) l.push(w); });
    const z = l.map((x) => `„${x}“`);
    return z.length > 1 ? `verbinden ${z.slice(0, -1).join(', ')} und ${z[z.length - 1]}` : `verbindet ${z[0] || '„und“'}`;
  }
  function kommaZuviel(t, i) {
    const prev = low(t.words[i - 1] || ''), next = low(t.words[i] || '');
    const [von, bis] = satzUm(t, i), all = t.words.map(low); // „noch“ verbindet nur nach „weder“
    const g = keys(t.grund || {}).filter((k) => k > von && k < bis).map((k) => t.grund[k]); // nur Gründe aus diesem Satz, nicht aus dem ganzen Text
    if ((UND.indexOf(next) >= 0 && (next !== 'noch' || all.indexOf('weder') >= 0)) || (next === 'als' && low(t.words[i + 1] || '') === 'auch')) return ['vor-und', `Vor „${t.words[i]}“ steht hier kein Komma: Das Wort verbindet die gleichrangigen Teile schon selbst.`];
    if (GEGEN.indexOf(prev) >= 0) return ['nach-aber', `Das Komma steht nicht hinter „${t.words[i - 1]}“, sondern vor dem Teil mit dem Gegensatz.`];
    if (nachSubjunktion(t, i)) return ['nach-subjunktion', `Das Komma steht nicht hinter der Subjunktion „${t.words[i - 1]}“: Sie gehört schon zum Nebensatz.`];
    if (t.art === 'vorfeld') return ['vorfeld', 'Dieser Satz hat nur ein konjugiertes Verb, also gibt es keinen Nebensatz. Auch nach einem langen Satzanfang und vor einem Vergleich mit „wie“ oder „als“ steht dann kein Komma.'];
    if (t.art === 'ohne') return ['ohne', `Hier ${bindung(all)} alle Teile. Bei und, oder, sowie, sowohl – als auch, weder – noch und entweder – oder steht kein Komma.`];
    // Komma nach dem letzten Glied („Mia, Ben und Elif | bringen“) oder nach dem Teil mit dem Gegensatz („nicht Tom, sondern Elif | hat“)
    let k = i - 1;
    while (k > von && !((t.grund || {})[k] && has(t.a[k], ','))) k--;
    const letzter = k > von ? t.grund[k] : '';
    // „bleibt | aber kalt“: Das Komma steht vor dem Verb, der Teil mit dem Gegensatz läuft schon
    if (letzter === 'g' && !all.slice(k, i).some((w) => GEGEN.indexOf(w) >= 0)) { const wort = all.slice(i).find((w) => GEGEN.indexOf(w) >= 0); if (wort) return ['gegensatz-laeuft', `${around(t, i)} steht kein Komma: Der Teil mit „${wort}“ beginnt schon beim Verb davor.`]; }
    if (letzter === 'g') { const wort = all.slice(k, i).find((w) => GEGEN.indexOf(w) >= 0); if (wort) return ['nach-gegensatz', `${around(t, i)} steht kein Komma: Es steht nur vor dem Teil mit „${wort}“, danach geht der Satz ohne Komma weiter.`]; }
    if (letzter === 'a') { const und = all.slice(k, i).find((w) => UND.indexOf(w) >= 0); if (und) return ['nach-aufzaehlung', `${around(t, i)} steht kein Komma: Nach „${und}“ kommt das letzte Glied der Aufzählung, und danach geht der Satz ohne Komma weiter.`]; }
    if (!g.some((x) => 'ang'.indexOf(x) >= 0)) return ['ohne-grund', `${around(t, i)} steht kein Komma: Hier beginnt oder endet kein Nebensatz, und auch eine Aufzählung oder ein Gegensatz braucht hier keins.`];
    if (g.indexOf('n') >= 0 && g.indexOf('a') < 0) return ['satz-offen', `${around(t, i)} ist weder der Hauptsatz noch der Nebensatz zu Ende. Der Nebensatz reicht bis zu seinem konjugierten Verb.`];
    const gegen = all.slice(von, bis).find((w) => GEGEN.indexOf(w) >= 0);
    if (g.indexOf('n') < 0 && g.indexOf('a') < 0 && gegen) return ['glied-offen', `${around(t, i)} steht kein Komma: Der Teil mit „${gegen}“ beginnt erst später.`];
    if (g.indexOf('n') < 0) return ['glied-offen', `${around(t, i)} ist kein Glied der Aufzählung zu Ende: Ein Komma steht nur zwischen zwei Gliedern.`];
    return ['mitten', `${around(t, i)} ist weder ein Satz noch ein Glied der Aufzählung zu Ende.`];
  }
  function kommaFehlt(t, i, g) {
    switch ((t.grund || {})[i]) {
      case 'a': return ['aufzaehlung-fehlt', 'Es fehlt noch ein Komma in der Aufzählung: Zwischen zwei Gliedern steht eins, wenn dort nicht „und“ oder „oder“ steht.'];
      case 'g': return ['gegensatz-fehlt', 'Es fehlt noch ein Komma: Vor dem Teil mit aber, sondern, doch oder jedoch steht immer eins.'];
      case 'n': {
        const n = keys(t.grund).filter((k) => t.grund[k] === 'n');
        if (t.art === 'mitte' && n.some((k) => has(g[k], ','))) return ['nur-eins', 'Der Nebensatz steht mitten im Hauptsatz. Dann braucht er zwei Kommas: eins davor und eins dahinter.'];
        return ['nebensatz-fehlt', 'Es fehlt noch ein Komma zwischen Haupt- und Nebensatz. Suche das Wort, das den Nebensatz einleitet, und das konjugierte Verb am Ende des Nebensatzes.'];
      }
      default: return ['komma-fehlt', 'Es fehlt noch ein Komma.'];
    }
  }
  /** Eine Lücke vergleichen → [Code, Text] */
  function lueckenfehler(t, i, g, w, given) {
    const rede = has(t.marks.join(''), '„');
    if (!w) {
      if (g === ',') return kommaZuviel(t, i);
      if (/[„“:]/.test(g)) return ['rede-stelle', `${around(t, i)} beginnt und endet keine Rede. Frage dich: Welche Wörter spricht die Person wirklich?`];
      if (ENDE.test(g)) return ['grenze-zuviel', `${around(t, i)} ist kein Satz zu Ende. Jeder Satz braucht sein eigenes Subjekt und sein eigenes konjugiertes Verb.`];
      return ['zuviel', `${around(t, i)} steht kein Zeichen.`];
    }
    if (!g) {
      if (w === ',') return kommaFehlt(t, i, given);
      if (/^[.?!]$/.test(w) && i === t.words.length) return ['schluss-am-ende', 'Es fehlt noch das Schlusszeichen ganz am Ende.' + (nachBegleitsatz(t, i) ? ' Auch nach dem Begleitsatz am Schluss steht ein Punkt.' : '')];
      if (/^[.?!]$/.test(w)) return ['grenze-fehlt', 'Es fehlt noch ein Schlusszeichen: Suche die Stelle, an der ein neuer Satz mit eigenem Subjekt und eigenem Verb beginnt.'];
      if (w === '„' || w[w.length - 1] === '„') return ['rede-anfang-fehlt', 'Vor einer wörtlichen Rede fehlen noch Zeichen. Suche die Stelle, an der jemand zu sprechen beginnt.'];
      return ['rede-ende-fehlt', 'Nach einer wörtlichen Rede fehlen noch Zeichen. Suche die Stelle, an der die Rede aufhört.'];
    }
    const wz = (ENDE.exec(w) || [''])[0], gz = (ENDE.exec(g) || [''])[0];
    const vor = i ? `Nach „${t.words[i - 1]}“: ` : 'Vor dem ersten Wort: ';
    if (rede && ((has(w, '„') && !has(w, '“') && has(g, '“')) || (has(w, '“') && !has(w, '„') && has(g, '„')))) return ['gaense-richtung', 'Die Anführungszeichen sind vertauscht: Am Anfang der Rede stehen sie unten („), am Ende oben (“).'];
    if (w === '„') {
      if (!has(g, '„')) return ['gaense-fehlt', vor + 'Hier beginnt die Rede, also fehlen die Anführungszeichen unten.'];
      return ['nur-gaense', vor + 'Hier beginnt die Rede. Dort fehlen nur die Anführungszeichen unten, sonst kein Zeichen.'];
    }
    if (w[0] === ':') {
      if (!has(g, ':')) return ['doppelpunkt', has(g, ',') ? 'Nach dem vorangestellten Begleitsatz steht ein Doppelpunkt, kein Komma.' : 'Nach dem vorangestellten Begleitsatz fehlt der Doppelpunkt.'];
      if (!has(g, '„')) return ['gaense-fehlt', vor + 'Der Doppelpunkt ist da, aber die Anführungszeichen am Anfang der Rede fehlen.'];
      return ['reihenfolge', vor + 'Zuerst kommt der Doppelpunkt, dann beginnen die Anführungszeichen unten.'];
    }
    if (has(w, '“,')) { // Rede zu Ende, danach der Begleitsatz
      if (!has(g, '“')) return ['gaense-fehlt', vor + 'Hier endet die Rede, also fehlen die Anführungszeichen oben.'];
      if (gz && g.indexOf('“') < g.indexOf(gz) && gz === wz) return ['zeichen-aussen', `Das ${NAME[gz]} gehört zur Rede: Es steht vor den Anführungszeichen oben.`];
      if (has(g, ',') && g.indexOf(',') < g.indexOf('“')) return ['komma-innen', 'Das Komma gehört nicht zur Rede: Es steht hinter den Anführungszeichen oben.'];
      if (gz && !wz && einschubNach(t, i)) return ['rede-geht-weiter', 'Der Satz der Rede ist hier noch nicht zu Ende, er geht nach dem Begleitsatz weiter. Sein Schlusszeichen steht erst ganz am Ende.'];
      if (gz === '.' && !wz) return ['punkt-zuviel', 'Folgt der Begleitsatz nach der Rede, fällt der Punkt der Rede weg. Frage- und Ausrufezeichen bleiben stehen.'];
      if (!has(g, ',')) return ['komma-vor-begleitsatz', 'Zwischen der Rede und dem folgenden Begleitsatz steht immer ein Komma, auch nach Fragezeichen und Ausrufezeichen.'];
      if (gz !== wz) return wz ? ['redezeichen', 'Prüfe das Schlusszeichen in der Rede: ' + artText(t, i, gz)[1]] : ['redezeichen-zuviel', `Die Rede teilt hier etwas mit. Vor dem Begleitsatz fällt der Punkt weg. ${gz === '!' ? 'Ein Ausrufezeichen steht nur, wenn jemand ruft, staunt oder nachdrücklich auffordert.' : 'Ein Fragezeichen steht nur nach einer Frage.'}`];
      return ['reihenfolge', vor + 'Die Reihenfolge ist: Schlusszeichen der Rede (nur ? oder !), Anführungszeichen oben, Komma.'];
    }
    if (w === ',„') {
      if (gz) return ['satz-geht-weiter', 'Nach dem eingeschobenen Begleitsatz geht derselbe Satz der Rede weiter. Darum steht dort ein Komma und kein Schlusszeichen.'];
      if (!has(g, ',')) return ['komma-nach-begleitsatz', 'Auch nach dem eingeschobenen Begleitsatz steht ein Komma, bevor die Rede weitergeht.'];
      if (!has(g, '„')) return ['gaense-fehlt', vor + 'Hier geht die Rede weiter, also fehlen die Anführungszeichen unten.'];
      return ['reihenfolge', vor + 'Zuerst kommt das Komma, dann beginnen die Anführungszeichen unten.'];
    }
    if (w === '.„') {
      if (has(g, ',')) return ['neuer-satz', `Das Wort „${t.words[i]}“ beginnt einen neuen Satz. Darum endet der Begleitsatz davor mit einem Punkt.`];
      if (!gz) return ['punkt-nach-begleitsatz', 'Der Begleitsatz ist hier zu Ende und die Rede beginnt mit einem neuen Satz. Dazwischen fehlt der Punkt.'];
      if (!has(g, '„')) return ['gaense-fehlt', vor + 'Hier beginnt eine Rede, also fehlen die Anführungszeichen unten.'];
      if (gz === '.') return ['reihenfolge', vor + 'Zuerst kommt der Punkt, dann beginnen die Anführungszeichen unten.'];
    }
    if (has(w, '“')) { // Rede zu Ende, Satz auch
      if (!has(g, '“')) return ['gaense-fehlt', vor + 'Hier endet die Rede, also fehlen die Anführungszeichen oben.'];
      if (!wz) return ['komma-nach-rede', 'Das Schlusszeichen steht hier schon, und nach der Rede folgt kein Begleitsatz mehr. Darum steht dort kein Komma.']; // Schlusszeichen ist vorgegeben
      if (!gz) return ['schluss-fehlt', vor + 'Die Rede ist ein ganzer Satz. Vor den Anführungszeichen oben fehlt ihr Schlusszeichen.'];
      if (g.indexOf('“') < g.indexOf(gz)) return ['zeichen-aussen', `Das ${NAME[gz]} gehört zur Rede: Es steht vor den Anführungszeichen oben.`];
      if (gz !== wz) return ['redezeichen', 'Prüfe das Schlusszeichen in der Rede: ' + (redeVon(t, i) !== satzVor(t, i)[0] ? 'Die ganze Rede ist ein Satz, er beginnt schon vor dem Begleitsatz. ' : '') + artText(t, i, gz)[1]];
      if (has(w, '„') && !has(g, '„')) return ['gaense-fehlt', vor + 'Hier endet eine Rede und die nächste beginnt. Beide brauchen Anführungszeichen.'];
      return ['reihenfolge', vor + 'Prüfe die Reihenfolge und ob ein Zeichen zu viel ist.'];
    }
    if (w === ',' && gz) return ['satz-geht-weiter-komma', `${around(t, i)} ist der Satz noch nicht zu Ende: Es geht mit einem Nebensatz, einem Gegensatz oder dem nächsten Glied weiter. Dort steht ein Komma.`];
    if (/^[.?!]$/.test(w)) {
      if (gz && g.length === 1) return artText(t, i, gz);
      if (/[„“:]/.test(g)) return ['rede-stelle', `${around(t, i)} beginnt und endet keine Rede. Frage dich: Welche Wörter spricht die Person wirklich?`];
      return ['grenze-statt-komma', `${vor}Hier ist der Satz zu Ende, ein Komma reicht nicht.`];
    }
    if (rede && /[„“:]/.test(g)) return ['rede-stelle', `${around(t, i)} beginnt und endet keine Rede. Frage dich: Welche Wörter spricht die Person wirklich?`];
    return ['reihenfolge', vor + 'Prüfe, welche Zeichen hier stehen und in welcher Reihenfolge.'];
  }
  /** Erklärung zu genau dieser Antwort → { code, text }; zuerst falsch gesetzte, dann fehlende Zeichen */
  function diagnose(t, given) {
    const g = clean(given);
    if (t.sinn) {
      const s = t.sinn[keys(g).join(',')];
      if (!s && !keys(g).length) return { code: 'sinn-leer', text: 'Hier fehlt noch ein Komma. Sprich den Satz und achte darauf, wo du eine Pause machst.' };
      return s ? { code: 'sinn', text: 'So gesetzt bedeutet der Satz: ' + s } : { code: 'sinn-stelle', text: 'So ergibt der Satz keinen klaren Sinn. Sprich ihn mit einer kurzen Pause an der Stelle des Kommas.' };
    }
    const wrong = keys(g).filter((i) => g[i] !== t.a[i]);
    const missing = keys(t.a).filter((i) => !g[i]);
    const i = wrong.length ? wrong[0] : missing[0];
    if (i === undefined) return null;
    const r = lueckenfehler(t, i, g[i] || '', t.a[i] || '', g);
    return { code: r[0], text: r[1] };
  }
  API.diagnose = diagnose;

  /* ======================= Aufgabentyp ======================= */
  const MARKS = ['.', '?', '!', ',', ':', '„', '“'];
  const typ = {
    lint(t) {
      const bad = [], n = (t.words || []).length;
      if (n < 2 || t.words.some((w) => !w || /[\s.,?!:„“^]/.test(w))) bad.push('words');
      if (!Array.isArray(t.offen) || !t.offen.length || t.offen.some((x, i) => !Number.isInteger(x) || x < 0 || x > n || (i && x <= t.offen[i - 1]))) bad.push('offen');
      if (!Array.isArray(t.marks) || !t.marks.length || t.marks.some((m) => MARKS.indexOf(m) < 0)) bad.push('marks');
      if (t.max !== 1 && t.max !== 3) bad.push('max');
      const zeichen = (o, name) => keys(o || {}).forEach((i) => { if (t.offen.indexOf(i) < 0 || !o[i] || o[i].length > t.max || o[i].split('').some((c) => t.marks.indexOf(c) < 0)) bad.push(name + ' in Lücke ' + i); });
      zeichen(t.a, 'a');
      zeichen(t.start, 'start');
      if (!t.nix && !keys(t.a).length) bad.push('a leer ohne nix');
      if (t.alle && t.offen.some((i) => !t.a[i])) bad.push('alle, aber Lücke ohne Zeichen');
      if (t.start && check(t, t.start).ok) bad.push('start ist schon richtig');
      return bad;
    },
    check,
    solution: (t) => Object.assign({}, t.a),
    /** eine falsche Antwort (Testmodus); beim Verbessern nie die Vorgabe selbst, denn die nimmt „Fertig“ nicht an */
    wrong(t) {
      const ks = keys(t.a), free = t.offen.filter((i) => !t.a[i]), liste = [];
      const mit = (weg, i, z) => { const g = Object.assign({}, t.a); if (weg !== null) delete g[weg]; if (z) g[i] = z; liste.push(g); };
      if (!ks.length) mit(null, free[Math.floor(free.length / 2)], t.marks[0]);
      else if (t.alle || !free.length || t.max > 1) { const k = ks[ks.length - 1]; t.marks.forEach((m) => mit(null, k, m)); }
      else mit(ks[0], free.find((x) => x > ks[0]) || free[0], t.a[ks[0]]);
      free.forEach((i) => mit(null, i, t.marks[0]));
      const anders = (g, h) => t.offen.some((i) => (g[i] || '') !== (h[i] || ''));
      return liste.find((g) => anders(g, t.a) && (!t.start || anders(g, t.start)));
    },
    solutionText: (t) => compose(t.words, voll(t), t.zeilen),
    say: () => 'Die Zeichen stimmen noch nicht.',
  };
  API.types = {};
  API.types[TYP] = typ;
  API.parse = parse;
  API.compose = compose;
  API.voll = voll;
  API.satzart = satzart;

  /* ======================= Aufgaben bauen ======================= */
  const PAL = { komma: [','], schluss: ['.', '?', '!'], satz: ['.', '?', '!', ','], gaense: ['„', '“'], begleit: [',', ':', '„', '“'], alles: ['.', '?', '!', ',', ':', '„', '“'] };

  /** Gründe der Kommas ergänzen, wo die Daten keinen nennen */
  function gruendeVon(p, standard) {
    const out = {};
    p.gaps.forEach((g, i) => {
      if (!has(g, ',')) return;
      if (/“/.test(g) || /„/.test(g)) out[i] = 'r';
      else if (p.tags[i]) out[i] = p.tags[i];
      else if (standard === 'a' && [p.words[i], p.words[i + 1]].some((w) => w && GEGEN.indexOf(low(w)) >= 0)) out[i] = 'g';
      else out[i] = standard || 'a';
    });
    return out;
  }
  /** p: zerlegter Text; o: { nimm (Zeichen, die das Kind setzt), pal, offen: 'innen' | 'ende' | 'alle' | 'ab1', … } */
  function setzen(p, o) {
    const n = p.words.length, fest = {}, a = {}, offen = [];
    for (let i = 0; i <= n; i++) {
      const g = p.gaps[i] || '';
      const w = g.split('').filter((c) => o.nimm.indexOf(c) >= 0).join('');
      const f = g.split('').filter((c) => o.nimm.indexOf(c) < 0).join('');
      if (f + w !== g) throw new Error('festes Zeichen hinter einem gesuchten: ' + g);
      if (f) fest[i] = f;
      if (w) a[i] = w;
      const frei = o.offen === 'innen' ? i > 0 && i < n && !f : o.offen === 'ab1' ? i > 0 && !f : o.offen === 'alle' ? !f : false;
      if (w || frei) offen.push(i);
    }
    const t = { type: TYP, k: o.k, q: o.q, tip: o.tip, sol: o.sol, words: p.words, fest, a, offen, marks: o.pal.slice(), max: o.max || 1 };
    ['alle', 'nix', 'zeilen', 'klein', 'art', 'sinn'].forEach((k) => { if (o[k]) t[k] = o[k]; });
    const gr = gruendeVon(p, o.grund);
    if (keys(gr).length) t.grund = gr;
    if (typeof t.sol === 'function') t.sol = t.sol(t);
    return fertig(t);
  }
  function fertig(t) {
    const klein = t.klein || [];
    const d = keys(t.a).length;
    t.say = (t.q + ' ' + t.words.map((w, i) => (klein.indexOf(i) >= 0 ? low1(w) : w)).join(' ')).replace(/\n/g, ' ');
    t.explain = (given) => { const x = diagnose(t, given); return x ? x.text : null; };
    if (d > 40) throw new Error('zu lang');
    return t;
  }

  /* ---------------- Fehler einbauen („Verbessere“) ---------------- */
  const FALSCH = { ':„': [',„', '„', ':'], '?“': ['“?', '?', '.“'], '.“': ['“.', '.', '“'], '!“': ['“!', '!', '?“'], '“,': [',“', '.“,', '“'], '?“,': ['“?,', '?“', '“,'], '!“,': ['“!,', '!“', '“,'], ',„': ['„', '.„', ','], '.„': [',„', '„', '.'],
    '„': ['“'], '?“„': ['?“', '“?„', '.“„'], '.“„': ['.“', '“.„'], '.': ['?', '!'], '?': ['.', '!'], '!': ['.', '?'], ',': [''] };
  /** ein oder zwei Fehler, bestimmt durch die Zahlen r1, r2 */
  function verderben(t, r1, r2) {
    const s = Object.assign({}, t.a), ks = keys(t.a);
    const zeichen = t.marks.length > 1;
    const put = (k, v) => { if (v) s[k] = v; else delete s[k]; };
    const change = (r) => { const k = ks[r % ks.length], f = (FALSCH[t.a[k]] || ['']).filter((x) => x.split('').every((c) => t.marks.indexOf(c) >= 0)); put(k, f[Math.floor(r / 7) % f.length]); return k; };
    if (!ks.length) { t.start = verlockend(t, r1); }
    else if (zeichen) {
      const k = change(r1);
      if (ks.length > 2) { let r = r2; while (ks[r % ks.length] === k) r++; change(r); }
      t.start = s;
    } else {
      const extra = verlockend(t, r2);
      if (r1 % 3 !== 1) put(ks[r1 % ks.length], '');
      if (r1 % 3 !== 0) Object.assign(s, extra);
      t.start = s;
    }
    if (!keys(t.start).length && !t.nix) t.start = verlockend(t, r1);
    return t;
  }
  /** Stellen, an denen Kinder typisch ein Komma zu viel setzen: vor und/oder, nach der Subjunktion, nach dem ersten Satzglied */
  function verlockend(t, r) {
    const free = t.offen.filter((i) => !t.a[i] && i > 0 && i < t.words.length);
    const good = free.filter((i) => UND.indexOf(low(t.words[i])) >= 0 || SUBJ.indexOf(low(t.words[i - 1])) >= 0 || GEGEN.indexOf(low(t.words[i - 1])) >= 0);
    const mid = free.filter((i) => i >= 2 && i <= t.words.length - 2 && /^[A-ZÄÖÜ]/.test(t.words[i - 1]));
    const list = good.concat(mid).length ? good.concat(mid) : free;
    const o = {};
    o[list[r % list.length]] = ',';
    return o;
  }

  /* ---------------- Lösungswege ---------------- */
  /** Begründung aller Kommas eines Satzes */
  function kommaWeg(t) {
    const out = [];
    let auf = false;
    keys(t.a).filter((i) => has(t.a[i], ',')).forEach((i) => {
      const nach = t.words[i - 1], vor = t.words[i], g = t.grund[i];
      if (g === 'a') { if (!auf) out.push('Kommas trennen die Glieder der Aufzählung, vor „und“ und „oder“ steht keins.'); auf = true; }
      else if (g === 'g') out.push(GEGEN.indexOf(low(vor)) >= 0 ? `Vor „${vor}“ (Gegensatz) steht ein Komma.` : `Vor „${vor} ${t.words[i + 1]}“ beginnt der Gegensatz: Komma.`);
      else if (g === 'n') out.push(leitetEin(t, i) ? `Vor „${vor}“ beginnt der Nebensatz: Komma.` : `Mit dem Verb „${nach}“ endet der Nebensatz: Komma.`);
      else if (g === 'r') { /* bei der Rede erklärt */ }
    });
    return out.join(' ');
  }
  const RELATIV = ['der', 'die', 'das', 'den', 'dem', 'denen', 'dessen', 'deren'];
  function leitetEin(t, i) {
    const w = low(t.words[i]);
    if (SUBJ.indexOf(w) >= 0 || W_WORT.indexOf(w) >= 0) return true;
    if (t.art === 'mitte') return keys(t.grund)[0] === i;
    return t.art !== 'vorn' && RELATIV.indexOf(w) >= 0 && !vornSubjunktion(t, i);
  }
  /** Beginnt der Satz, zu dem Lücke i gehört, mit einer Subjunktion? Dann endet dort der Nebensatz. */
  function vornSubjunktion(t, i) {
    const v = voll(t);
    let j = i - 1;
    while (j > 0 && !v[j]) j--;
    return SUBJ.indexOf(low(t.words[j])) >= 0;
  }
  const schlussWeg = (t) => keys(t.a).filter((i) => ENDE.test(t.a[i])).map((i, k) => `${k + 1}. ${ART[satzart(t, i)]}.`).join(' ');

  /* ======================= Texte der Fragen und Tipps ======================= */
  const ZAHL = ['kein Komma', 'das fehlende Komma', 'die zwei fehlenden Kommas', 'die drei fehlenden Kommas', 'die vier fehlenden Kommas'];
  const FRAGE = {
    n: (d) => `Setze ${ZAHL[d]}.`,
    o: () => 'Setze alle fehlenden Kommas.',
    x: () => 'Setze die Kommas, die fehlen. Fehlt keins, tippe gleich auf „Fertig“.',
    f: () => 'Hier stimmt etwas mit den Kommas nicht. Verbessere den Satz.',
  };
  const TIP = {
    a: 'Suche die Glieder der Aufzählung. Sprich „und“ zwischen die Glieder: Wo kein „und“ und kein „oder“ steht, kommt ein Komma hin.',
    g: 'Achte auf aber, sondern, doch und jedoch: Vor dem Teil mit dem Gegensatz steht ein Komma. Vor „und“ und „oder“ steht in der Aufzählung keins.',
    k: 'Suche zuerst Glieder, die gleichrangig nebeneinanderstehen. Zwischen zwei Gliedern steht ein Komma, wenn dort kein „und“, „oder“ oder ein ähnliches Wort verbindet. Vor dem Teil mit aber, sondern, doch oder jedoch steht immer eins.',
    n: 'Suche das Wort, das den Nebensatz einleitet, und das konjugierte Verb am Ende des Nebensatzes. Dort liegt die Grenze zum Hauptsatz.',
    x: 'Zähle die konjugierten Verben. Nur wenn es ein eigenes Verb für den Nebensatz gibt, trennt ein Komma die beiden Sätze.',
    m: 'Frage dich bei jedem Komma nach dem Grund: Aufzählung, Gegensatz oder Grenze zwischen Haupt- und Nebensatz?',
    s: 'Lies jeden Satz halblaut. Teilt er etwas mit, fragt er etwas, oder ist er ein Ausruf oder eine Aufforderung?',
    si: 'Schau auf den Hauptsatz: Teilt er etwas mit oder fragt er selbst? Eine Frage im Nebensatz macht noch keinen Fragesatz.',
    t: 'Suche in jedem Satz das konjugierte Verb und sein Subjekt. Wo das nächste Subjekt mit seinem Verb beginnt, war der Satz davor zu Ende.',
    v: 'Der Begleitsatz steht vorn. Danach kommt ein Doppelpunkt, dann beginnt die Rede unten („) und endet oben (“).',
    h: 'Der Begleitsatz steht hinten. Die Rede verliert ihren Punkt, aber nicht ? und !. Nach den Anführungszeichen oben folgt ein Komma.',
    e: 'Der Begleitsatz steht in der Mitte. Suche die beiden Teile der Rede: Jeder Teil bekommt eigene Anführungszeichen.',
    r: 'Suche zuerst den Begleitsatz: Wer spricht? Setze dann die Rede in Anführungszeichen und erst zuletzt die übrigen Zeichen.',
  };
  const REDEWEG = {
    v: 'Begleitsatz vorn: Doppelpunkt, dann die Rede in Anführungszeichen. Ihr Schlusszeichen steht vor den Anführungszeichen oben.',
    h: 'Begleitsatz hinten: Nach den Anführungszeichen oben steht ein Komma. In der Rede bleiben nur ? und ! stehen, der Punkt kommt an das Ende des ganzen Satzes.',
    e: 'Begleitsatz in der Mitte: Er steht zwischen zwei Kommas, und jeder Teil der Rede hat eigene Anführungszeichen.',
    z: 'Der Begleitsatz steht zwischen zwei Sätzen: Nach der ersten Rede kommt ein Komma, nach dem Begleitsatz ein Punkt, dann beginnt ein neuer Satz der Rede.',
  };

  /* ======================= Baupläne ======================= */
  const B = {};
  const num = (s, list) => { const i = Number(s); if (!Number.isInteger(i) || i < 0 || i >= list.length) throw new Error('Eintrag fehlt: ' + s); return list[i]; };
  const mitFehler = (t, mode) => {
    const m = /^f(\d+)\.(\d+)$/.exec(mode || '');
    if (!m) return t;
    verderben(t, Number(m[1]), Number(m[2]));
    return t;
  };

  /* --- Schlusszeichen: Liste einzelner Sätze  s:a3,w2,r5:[i] --- */
  B.s = (list, mode) => {
    const saetze = list.split(',').map((x) => { const m = /^([a-z]+)(\d+)$/.exec(x); return num(m[2], D.satz[m[1]]); });
    const zeilen = [];
    let n = 0;
    saetze.forEach((s) => { if (n) zeilen.push(n); n += parse(s).words.length; });
    return setzen(join(saetze), { k: 'schluss-liste', nimm: PAL.schluss, pal: mode === 'p' ? ['.', '?'] : PAL.schluss, offen: 'ende', alle: true, zeilen, q: 'Setze hinter jeden Satz das passende Schlusszeichen.',
      tip: mode === 'i' ? TIP.si : TIP.s, sol: schlussWeg });
  };
  /* --- Schlusszeichen: Text ohne Satzgrenzen  t:Text:ab:Länge:g|k[:f…] --- */
  B.t = (idx, from, len, gross, mode) => {
    const all = parse(num(idx, D.saetze));
    const ends = [0];
    all.gaps.forEach((g, i) => { if (ENDE.test(g)) ends.push(i); });
    const a = ends[Number(from)], b = ends[Number(from) + Number(len)];
    if (a === undefined || b === undefined) throw new Error('Textausschnitt');
    const p = { words: all.words.slice(a, b), gaps: all.gaps.slice(a, b + 1), tags: {} };
    p.gaps[0] = '';
    const klein = gross === 'k' ? ends.filter((e) => e > a && e < b && all.eigen.indexOf(e) < 0).map((e) => e - a) : null;
    const f = /^f/.test(mode || '');
    const t = setzen(p, { k: f ? 'schluss-fehler' : 'schluss-text', nimm: PAL.schluss, pal: PAL.schluss, offen: 'ab1', klein,
      q: f ? 'Hier stimmen nicht alle Schlusszeichen. Verbessere den Text.' : gross === 'k' ? `Hier stecken ${ZAHLWORT[len]} Sätze ohne Schlusszeichen. Setze an jedes Satzende das passende Zeichen. Das nächste Wort wird dann von selbst groß.`
        : `Hier stecken ${ZAHLWORT[len]} Sätze ohne Schlusszeichen. Setze an jedes Satzende das passende Zeichen.`,
      tip: TIP.t, sol: schlussWeg });
    return mitFehler(t, mode);
  };
  const ZAHLWORT = { 2: 'zwei', 3: 'drei', 4: 'vier', 5: 'fünf' };

  /* --- wörtliche Rede  r:v|h|e|z:Eintrag:Modus --- */
  const nachVerb = (who) => (/^(Der|Die|Das|Ein|Eine|Mein|Meine|Unser|Unsere) /.test(who) ? low1(who) : who);
  const verb = (v) => { const [a, b] = v.split('~'); return { vorn: b ? a + ' ' + b : a, hinten: (who) => a + ' ' + nachVerb(who) + (b ? ' ' + b : '') }; };
  function redeText(form, e) {
    const x = parts(e), v = verb(x[1]);
    if (form === 'v') return `${x[0]} ${v.vorn}: „${x[2]}${x[3]}“`;
    if (form === 'h') return `„${x[2]}${x[3] === '.' ? '' : x[3]}“, ${v.hinten(x[0])}.`;
    if (form === 'e') return `„${x[2]}“, ${v.hinten(x[0])}, „${x[3]}${x[4]}“`;
    return `„${x[2]}${x[3] === '.' ? '' : x[3]}“, ${v.hinten(x[0])}. „${x[4]}${x[5]}“`;
  }
  API.redeText = redeText;
  const REDELISTE = { v: 'rede', h: 'rede', e: 'einschub', z: 'zweisatz' };
  const REDEMODUS = {
    q: { nimm: PAL.gaense, pal: PAL.gaense, q: 'Welche Wörter werden wirklich gesprochen? Setze die Anführungszeichen.' },
    d: { nimm: [':', '„', '“'], pal: PAL.begleit, q: 'Setze die fehlenden Zeichen der wörtlichen Rede.' },
    k: { nimm: ['„', '“', ','], pal: PAL.begleit, q: 'Setze die fehlenden Zeichen der wörtlichen Rede.' },
    x: { nimm: PAL.alles, pal: PAL.alles, q: 'Setze alle fehlenden Zeichen.' },
  };
  B.r = (form, idx, mode) => {
    const p = parse(redeText(form, num(idx, D[REDELISTE[form]])));
    const m = REDEMODUS[mode] || REDEMODUS.x;
    const t = setzen(p, { k: 'rede-' + form, nimm: m.nimm, pal: m.pal, offen: 'alle', max: 3, q: (m === REDEMODUS.x && REDEMODUS[mode] === undefined ? 'Hier stimmen nicht alle Zeichen. ' + (form === 'z' ? 'Verbessere sie.' : 'Verbessere den Satz.') : m.q) + (form === 'z' ? ' Beide Sätze werden gesprochen.' : ''), tip: mode === 'x' || /^f/.test(mode) ? TIP.r : TIP[form] || TIP.e, sol: REDEWEG[form] });
    return mitFehler(t, mode);
  };
  /* --- Frage und Antwort  d:Eintrag:v|h:v|h:[f…] --- */
  B.d = (idx, f1, f2, mode) => {
    const x = parts(num(idx, D.dialog));
    const p = join([redeText(f1, [x[0], x[1], x[2], '?'].join('|')), redeText(f2, [x[3], x[4], x[5], '.'].join('|'))]);
    const f = /^f/.test(mode || '');
    return mitFehler(setzen(p, { k: 'rede-dialog', nimm: PAL.alles, pal: PAL.alles, offen: 'alle', max: 3, q: f ? 'Zwei sprechen miteinander. Hier stimmen nicht alle Zeichen. Verbessere sie.' : 'Zwei sprechen miteinander. Setze alle fehlenden Zeichen.', tip: TIP.r,
      sol: (f1 === f2 ? REDEWEG[f1] : REDEWEG.v + ' ' + REDEWEG.h) }), mode);
  };

  /* --- Kommas  k:Liste:Eintrag:Modus --- */
  const LISTE = { reihen: ['a', 'a'], gegensatz: ['a', 'g'], ohne: ['a', 'g', 'ohne'], doppelt: ['a', 'g'], dass: ['n', 'n'], mitte: ['n', 'n', 'mitte'], vorfeld: ['n', 'x', 'vorfeld'], undneben: ['n', 'n'], mix: ['a', 'm'] };
  const KEINS = { ohne: 'Hier steht kein Komma: und, oder, sowie, sowohl – als auch, weder – noch und entweder – oder verbinden gleichrangige Teile ohne Komma.',
    vorfeld: 'Hier steht kein Komma: Der Satz hat nur ein konjugiertes Verb. Ein langes Satzglied am Anfang oder ein Vergleich mit „wie“ oder „als“ ist kein Nebensatz.' };
  function kommaSatz(p, info, mode, k) {
    const d = p.gaps.filter((g) => has(g, ',')).length;
    const m = (mode || 'o')[0];
    const t = setzen(p, { k, nimm: PAL.komma, pal: PAL.komma, offen: 'innen', grund: info[0], art: info[2], nix: m === 'x', q: FRAGE[m](d), tip: m === 'x' ? (info[0] === 'n' ? TIP.x : TIP.k) : TIP[info[1]], sol: (x) => kommaWeg(x) || KEINS[info[2]] || KEINS.ohne });
    if (/^f/.test(mode)) { if (!d) t.nix = true; return mitFehler(t, mode); }
    return t;
  }
  B.k = (list, idx, mode) => kommaSatz(parse(num(idx, D[list])), LISTE[list], mode, 'komma-' + list);
  /* --- Aufzählung aus Rahmen  w:w|g:Rahmen:0.3.2:u|o:Modus --- */
  B.w = (src, idx, wahl, konj, mode) => {
    const [pre, items, post] = parts(num(idx, src === 'w' ? D.woerter : D.gruppen));
    const list = items.split(';'), pick = wahl.split('.').map((i) => num(i, list));
    if (pick.length < 3) throw new Error('zu wenige Glieder');
    const glied = pick.slice(0, -1).join(', ') + ' und ' + pick[pick.length - 1];
    return kommaSatz(parse(`${pre} ${glied} ${post}`.trim() + '.'), ['a', 'a'], mode, src === 'w' ? 'komma-woerter' : 'komma-gruppen');
  };
  /* --- Haupt- und Nebensatz  g:Satz:Nebensatz:v|h:Modus   p:Satz:Paar:Modus --- */
  function haupt(hs, invert) {
    const [s, v, r] = parts(hs);
    if (!invert) return `${s} ${v} ${r}`;
    const sub = /^(Wir|Ich|Du|Der|Die|Das|Mein|Meine|Unser|Unsere) ?/.test(s) ? low1(s) : s;
    const nomen = !/^(Wir|Ich|Du)$/.test(s);
    // „sich“ steht vor einem Subjekt aus Nomen: versteckt sich die Katze
    return nomen && /^sich /.test(r) ? `${v} sich ${sub} ${r.slice(5)}` : `${v} ${sub} ${r}`;
  }
  API.haupt = haupt;
  B.g = (idx, ns, pos, mode) => {
    const e = num(idx, D.gefuege), n = num(ns, e[1]);
    const text = pos === 'v' ? `${cap1(n)}, ${haupt(e[0], true)}.` : `${haupt(e[0])}, ${n}.`;
    const t = kommaSatz(parse(text), ['n', 'n', pos === 'v' ? 'vorn' : null], mode === 'h' ? 'n' : mode, pos === 'v' ? 'neben-vorn' : 'neben-hinten');
    if (mode === 'h') { t.q = `Der Nebensatz beginnt mit „${n.split(' ')[0]}“. Setze das fehlende Komma.`; fertig(t); }
    return t;
  };
  B.p = (idx, pair, mode) => {
    const e = num(idx, D.gefuege), [a, b] = num(pair, e[2]);
    return kommaSatz(parse(`${cap1(e[1][a])}, ${haupt(e[0], true)}, ${e[1][b]}.`), ['n', 'n'], mode, 'neben-zwei');
  };

  /* --- Texte mit allen Zeichen  x:Liste:Eintrag[:f…] --- */
  B.x = (list, idx, mode) => {
    const p = parse(num(idx, D[list])), rede = list !== 'texte', f = /^f/.test(mode || '');
    const t = setzen(p, { k: 'alles-' + list, nimm: rede ? PAL.alles : PAL.satz, pal: rede ? PAL.alles : PAL.satz, offen: rede ? 'alle' : 'ab1', max: rede ? 3 : 1, grund: 'a',
      q: f ? 'Hier stimmen nicht alle Zeichen. Verbessere sie.' : rede ? 'Setze alle fehlenden Zeichen: Kommas, Schlusszeichen und die Zeichen der wörtlichen Rede.' : 'Setze alle fehlenden Kommas und Schlusszeichen.',
      tip: rede ? TIP.r : 'Suche zuerst die Satzenden, dann in jedem Satz die Aufzählungen und Nebensätze.', sol: (x) => alleWeg(x) });
    return mitFehler(t, mode);
  };
  function alleWeg(t) {
    const rede = voll(t).some((g) => has(g, '„'));
    const v = voll(t);
    const r = !rede ? '' : v.some((g) => has(g, ':')) ? (v.some((g) => has(g, '“,')) ? REDEWEG.v + ' ' + REDEWEG.h : REDEWEG.v) : REDEWEG.h;
    const s = [r, kommaWeg(t), rede ? '' : schlussWeg(t)].filter(Boolean).join(' ');
    return s.length <= 400 ? s : [r, kommaWeg(t)].filter(Boolean).join(' ').slice(0, 390).replace(/ [^.]*$/, '');
  }

  /* --- Auswahl: Warum steht hier ein Komma?  c:Bauplan (Teile mit ~) --- */
  const GRUND = [
    { v: 'a', text: 'Es trennt Glieder einer Aufzählung.', why: 'Hier werden keine gleichrangigen Wörter oder Wortgruppen aufgezählt.' },
    { v: 'n', text: 'Es trennt Haupt- und Nebensatz.', why: 'Hier gibt es keinen Nebensatz mit eigener Subjunktion und dem Verb am Ende.' },
    { v: 'g', text: 'Es steht vor einem Gegensatz.', why: 'Hier steht kein Gegensatz mit aber, sondern, doch oder jedoch.' },
    { v: 'r', text: 'Es trennt Rede und Begleitsatz.', why: 'Hier spricht niemand: Es gibt keine Anführungszeichen und keinen Begleitsatz.' },
  ];
  const GRUNDWEG = { a: 'Die Kommas trennen die Glieder der Aufzählung.', n: 'Das Komma steht an der Grenze zwischen Haupt- und Nebensatz. Der Nebensatz hat eine Subjunktion und sein Verb am Ende.', g: 'Das Komma steht vor dem Teil mit dem Gegensatz.', r: 'Das Komma steht zwischen der wörtlichen Rede und dem Begleitsatz.' };
  B.c = (spec) => {
    const t = bauen(spec.replace(/~/g, ':'));
    const g = gruende(t);
    if (new Set(g).size !== 1) throw new Error('nicht genau ein Grund');
    const satz = compose(t.words, voll(t));
    return { type: 'choice', k: 'grund', q: (g.length > 1 ? 'Warum stehen hier Kommas?\n' : 'Warum steht hier ein Komma?\n') + satz, options: GRUND.map((x) => (g.length > 1 ? Object.assign({}, x, { text: x.text.replace(/^Es trennt/, 'Sie trennen').replace(/^Es steht/, 'Sie stehen') }) : Object.assign({}, x))), a: g[0], shuffle: false,
      tip: 'Schau auf die Wörter um das Komma herum: Wird etwas aufgezählt, beginnt oder endet ein Nebensatz, folgt ein Gegensatz, oder spricht jemand?', sol: GRUNDWEG[g[0]], quelle: spec };
  };
  /* --- Auswahl: Welcher Satz ist richtig?  v:Bauplan~…:r1.r2 --- */
  B.v = (spec, seeds) => {
    const base = spec.replace(/~/g, ':');
    const right = bauen(base);
    const rs = seeds.split('.').map(Number);
    const satz = (g) => { const x = Object.assign({}, right, { a: g }); return compose(x.words, voll(x)); };
    const options = [{ v: 'r', text: satz(right.a) }];
    for (let i = 0; i < 40 && options.length < 3; i++) {
      const t = verderben(bauen(base), rs[0] + i * 5, rs[1] + i * 3);
      const text = satz(t.start);
      if (options.some((o) => o.text === text)) continue;
      options.push({ v: 'f' + options.length, text, why: diagnose(right, t.start).text });
    }
    if (options.length < 3) throw new Error('zu wenige Fehler');
    return { type: 'choice', k: 'richtig', q: 'In welchem Satz sind alle Kommas richtig gesetzt?', options, a: 'r', tip: right.tip, sol: right.sol, quelle: spec };
  };

  /* ======================= Sinnunterschied ======================= */
  const S = D.sinn;
  /** Kommas an Stellen setzen: k = Liste der Lücken */
  const satzMit = (words, stellen, ende) => compose(words, words.map((_, i) => (stellen.indexOf(i) >= 0 ? ',' : '')).concat(ende));
  function sinnSetzen(words, ende, ziel, sinn, frage, tip, k) {
    const p = parse(satzMit(words, ziel, ende));
    return setzen(p, { k, nimm: PAL.komma, pal: PAL.komma, offen: 'innen', grund: 's', nix: true, sinn, q: frage, tip, sol: 'Mit dieser Zeichensetzung bedeutet der Satz: ' + sinn[ziel.join(',')] });
  }
  function sinnWahl(options, a, q, tip, sol, k) { return { type: 'choice', k, q, options, a, shuffle: false, tip, sol, tries: 1 }; }
  const ANREDE_TIP = 'Wird jemand angesprochen, trennt ein Komma die Anrede vom Satz. Sprich den Satz einmal mit und einmal ohne Pause.';
  /* e:wann:Verb:Name:Ziel(m|o):Art(c|s)  Anrede */
  B.e = (wann, vb, name, ziel, art) => {
    const [v, ich, was] = num(vb, S.verben), nm = num(name, S.namen), words = [num(wann, S.wann), v, ich, nm];
    const sinn = { '': `${nm} ${was}.`, 3: `${nm} wird angesprochen.` };
    const key = ziel === 'm' ? [3] : [];
    if (art === 's') return sinnSetzen(words, '.', key, sinn, ziel === 'm' ? `Jemand spricht mit ${nm}. Setze die Zeichen so, dass ${nm} angesprochen wird.` : `Gemeint ist: ${nm} ${was}. Setze ein Komma nur, wenn eins nötig ist.`, ANREDE_TIP, 'sinn-anrede');
    const o = satzMit(words, [], '.'), m = satzMit(words, [3], '.');
    return sinnWahl([{ v: 'o', text: o, why: 'Ohne Komma ist gemeint: ' + sinn[''] }, { v: 'm', text: m, why: 'Mit Komma ist gemeint: ' + sinn[3] }], ziel, ziel === 'm' ? `In welchem Satz wird ${nm} angesprochen?` : `Welcher Satz bedeutet: ${nm} ${was}?`,
      ANREDE_TIP, `Mit Komma wird ${nm} angesprochen. Ohne Komma gehört der Name zum Verb: ${sinn['']}`, 'sinn-anrede-wahl');
  };
  /* z:Paar:Tun:Ziel(2|3):Art  zwei oder drei Personen */
  B.z = (pa, tun, ziel, art) => {
    const [rel, nm] = num(pa, S.paare), tu = num(tun, S.tun), words = `${rel} ${nm} und ich ${tu}`.split(' ');
    const mit = satzMit(words, [2], '.'), ohne = satzMit(words, [], '.');
    const der = (/^Meine /.test(rel) ? 'die ' : 'der ') + rel.split(' ')[1];
    const sinn = { '': `Es sind zwei Personen, denn ${der} heißt ${nm}.`, 2: `Es sind drei Personen, denn ${nm} ist nicht ${der}, sondern noch jemand.` };
    sinn['2,3'] = 'Es sind zwei Personen, denn der Name steht als Zusatz zwischen zwei Kommas.' + (ziel === '2' ? ' Nötig sind diese Kommas hier nicht.' : '');
    const tip = 'Zähle die Personen. Ein Komma trennt zwei Glieder einer Aufzählung, also zwei verschiedene Personen.';
    if (art === 's') return sinnSetzen(words, '.', ziel === '3' ? [2] : [], sinn, `Es sollen ${ziel === '3' ? 'drei' : 'zwei'} Personen sein. Setze ein Komma nur, wenn eins nötig ist.`, tip, 'sinn-personen');
    return sinnWahl([{ v: '2', text: 'zwei Personen', why: 'Das Komma trennt zwei verschiedene Personen. ' + sinn[2] }, { v: '3', text: 'drei Personen', why: 'Ohne Komma gehört der Name zur Person davor. ' + sinn[''] }], ziel, `Wie viele Personen sind es?\n${ziel === '3' ? mit : ohne}`, tip, sinn[ziel === '3' ? 2 : ''], 'sinn-personen-wahl');
  };
  /* w2:Wer:Wer:sagt:was:Ziel(1|2):Art  Wer spricht, über wen? */
  B.w2 = (x, y, sg, ws, ziel, art) => {
    const [X, Xakk] = parts(num(x, S.wer)), [Y, Yakk] = parts(num(y, S.wer)), sagt = num(sg, S.sagt), was = num(ws, S.was);
    if (X === Y) throw new Error('gleiche Person');
    const yy = nachVerb(Y), words = `${X} ${sagt} ${yy} ${was}`.split(' ');
    const i1 = X.split(' ').length, i2 = i1 + 1, i3 = i2 + Y.split(' ').length;
    const sinn = {};
    sinn[i2] = `${X} spricht. ${Y} ${was}.`;
    sinn[i1 + ',' + i3] = `${Y} spricht. ${X} ${was}.`;
    const tip = 'Suche den Begleitsatz: Wer spricht? Er wird durch Komma abgetrennt. Der Rest sagt, um wen es geht.';
    const inf = ziel === '1' ? Y : X;
    const key = ziel === '1' ? [i2] : [i1, i3];
    if (art === 's') return sinnSetzen(words, '.', key, sinn, `Gemeint ist: ${ziel === '1' ? X : Y} spricht. ${inf} ${was}.\nSetze die Kommas so, dass das klar wird.`, tip, 'sinn-wer');
    return sinnWahl([{ v: '1', text: X, why: `Hier spricht ${nachVerb(X)}, und zwar über ${ueber(Y, Yakk)}.` }, { v: '2', text: Y, why: `Hier spricht ${yy}, und zwar über ${ueber(X, Xakk)}.` }], ziel === '1' ? '2' : '1', `Über wen heißt es: „… ${was}“?\n${satzMit(words, key, '.')}`, tip, sinn[key.join(',')], 'sinn-wer-wahl');
  };
  const ueber = (who, akk) => akk || (/^Der /.test(who) ? 'den ' + who.slice(4) : nachVerb(who)); // Akkusativ nach „über“
  /* h:Wer:Tun:Ziel(j|n)  Warte(,) nicht(,) springen! */
  B.h = (wr, ls, ziel) => {
    const W = num(wr, S.halt), los = num(ls, S.los);
    const words = [W, 'nicht', los], wer = W === 'Warte' ? 'Du sollst' : 'Ihr sollt';
    const sinn = { 1: `${wer} nicht ${los}.`, 2: `${wer} sofort ${los}.` };
    return sinnSetzen(words, '!', ziel === 'n' ? [1] : [2], sinn, `Gemeint ist: ${sinn[ziel === 'n' ? 1 : 2]}\nSetze das Komma so, dass das klar wird.`, 'Frage dich, zu welchem Verb „nicht“ gehört. Das Komma trennt die beiden Aufforderungen.', 'sinn-nicht');
  };
  /* i:Rat:Wem:Tat:Ziel(s|a):Art  Infinitivgruppe */
  B.i = (rt, wm, tt, ziel, art) => {
    const [wer, vb, modal] = num(rt, S.rat), [dat, nom, pl] = num(wm, S.wem), [zu, inf] = num(tt, S.tat);
    const words = `${wer} ${vb} ${dat} ${zu}`.split(' ');
    const i1 = wer.split(' ').length + 1, i2 = i1 + dat.split(' ').length;
    const m = modal === 'darf' ? (pl ? 'dürfen' : 'darf') : pl ? 'sollen' : 'soll';
    const sinn = {};
    sinn[i2] = `${cap1(nom)} ${m} selbst ${inf}.`;
    sinn[i1] = `Jemand anders ${modal} ${dat} ${inf}.`;
    const key = ziel === 's' ? [i2] : [i1];
    const tip = `Frage dich, zu welchem Verb „${dat}“ gehört. Das Komma steht vor der Gruppe mit „zu“.`;
    if (art === 's') return sinnSetzen(words, '.', key, sinn, `Gemeint ist: ${sinn[key[0]]}\nSetze das Komma so, dass das klar wird.`, tip, 'sinn-zu');
    return sinnWahl([{ v: 's', text: nom, why: `„${dat}“ steht hinter dem Komma und gehört zu „${zu}“. ${sinn[i1]}` }, { v: 'a', text: 'jemand anders', why: `„${dat}“ steht vor dem Komma und gehört zu „${vb}“. ${sinn[i2]}` }], ziel,
      `Wer ${modal} ${inf}?\n${satzMit(words, key, '.')}`, tip, sinn[key[0]], 'sinn-zu-wahl');
  };

  /** Bauplan → Aufgabe */
  function bauen(id) {
    const [kind, ...args] = String(id).split(':');
    if (!B[kind]) throw new Error('unbekannter Bauplan ' + id);
    return B[kind](...args);
  }
  API.bauen = bauen;

  /* ======================= Stufen: Zufall → Bauplan ======================= */
  const at = (R, list) => R.int(0, list.length - 1);
  const fz = (R) => `f${R.int(0, 999)}.${R.int(0, 999)}`;
  const satzliste = (R, arten) => R.shuffle(arten).reduce((l, a) => { let x; do x = a + at(R, D.satz[a]); while (l.indexOf(x) >= 0); return l.concat(x); }, []).join(',');
  const textteil = (R, len, gk, mode) => `t:${at(R, D.saetze)}:${R.int(0, 5 - len)}:${len}:${gk}${mode ? ':' + mode : ''}`;
  const rahmen = (R, src, n, mode) => `w:${src}:${at(R, src === 'w' ? D.woerter : D.gruppen)}:${R.sample([0, 1, 2, 3, 4, 5], n).join('.')}:u:${mode}`;
  const liste = (R, name, mode) => `k:${name}:${at(R, D[name])}:${mode}`;
  const gefuege = (R, pos, mode) => `g:${at(R, D.gefuege)}:${R.int(0, 3)}:${pos}:${mode}`;
  const paarNr = D.gefuege.reduce((l, e, i) => l.concat(e[2].map((_, j) => i + ':' + j)), []);
  const zwei = (R, mode) => `p:${R.pick(paarNr)}:${mode}`;
  const rede = (R, form, mode) => `r:${form}:${at(R, D[REDELISTE[form]])}:${mode}`;
  const mitte = (R, mode) => rede(R, R.chance(0.6) ? 'e' : 'z', mode);
  const dialog = (R, mode) => `d:${at(R, D.dialog)}:${R.pick(['v', 'h'])}:${R.pick(['v', 'h'])}${mode ? ':' + mode : ''}`;
  const oft = (R, list) => { let x = R.next() * list.reduce((s, y) => s + y[0], 0); const y = list.find((z) => (x -= z[0]) < 0) || list[0]; return y[1](R); };
  const til = (s) => s.replace(/:/g, '~');
  const anrede = (R, art) => `e:${at(R, S.wann)}:${at(R, S.verben)}:${at(R, S.namen)}:${R.pick(['m', 'o'])}:${art}`;
  const personen = (R, art) => `z:${at(R, S.paare)}:${at(R, S.tun)}:${R.pick(['2', '3'])}:${art}`;
  const wer = (R, art) => { const [x, y] = R.sample(S.wer.map((_, i) => i), 2); return `w2:${x}:${y}:${at(R, S.sagt)}:${at(R, S.was)}:${R.pick(['1', '2'])}:${art}`; };
  const nicht = (R) => `h:${at(R, S.halt)}:${at(R, S.los)}:${R.pick(['j', 'n'])}`;
  const rat = (R, art) => `i:${at(R, S.rat)}:${at(R, S.wem)}:${at(R, S.tat)}:${R.pick(['s', 'a'])}:${art}`;

  const PLAN = {
    schluss: [
      (R) => `s:${satzliste(R, R.shuffle(['w', 'e']).slice(0, 1).concat('a', R.pick(['a', 'w', 'e'])))}:p`,
      (R) => `s:${satzliste(R, ['a', R.pick(['w', 'e']), R.pick(['r', 'i'])])}:x`,
      (R) => `s:${satzliste(R, ['w', 'r', R.pick(['e', 'i']), R.pick(['a', 'r', 'w'])])}:x`,
      (R) => `s:${satzliste(R, ['ind', 'fn', R.pick(['ind', 'fn']), R.pick(['i', 'r', 'e'])])}:i`,
      (R) => textteil(R, 3, 'g'),
      (R) => textteil(R, 3, 'k'),
      (R) => textteil(R, 4, 'k'),
      (R) => (R.chance(0.5) ? textteil(R, 5, 'k') : textteil(R, R.int(4, 5), 'g', fz(R))),
    ],
    rede: [
      (R) => rede(R, 'v', 'q'), (R) => rede(R, 'v', 'd'), (R) => rede(R, 'v', 'x'), (R) => rede(R, 'h', 'k'), (R) => rede(R, 'h', 'x'), (R) => mitte(R, 'k'),
      (R) => oft(R, [[1, () => rede(R, 'v', 'x')], [2, () => rede(R, 'h', 'x')], [3, () => mitte(R, 'x')]]),
      (R) => oft(R, [[3, () => dialog(R)], [1, () => dialog(R, fz(R))], [1, () => mitte(R, fz(R))]]),
    ],
    aufzaehlung: [
      (R) => rahmen(R, 'w', 3, 'n'), (R) => rahmen(R, R.pick(['w', 'g']), 4, 'n'), (R) => rahmen(R, 'g', R.int(3, 5), 'o'),
      (R) => oft(R, [[1, () => liste(R, 'ohne', 'x')], [1, () => rahmen(R, R.pick(['w', 'g']), R.int(3, 4), 'x')]]),
      (R) => liste(R, 'reihen', 'o'),
      (R) => oft(R, [[3, () => liste(R, 'gegensatz', 'x')], [1, () => liste(R, 'ohne', 'x')], [1, () => liste(R, 'reihen', 'x')]]),
      (R) => liste(R, 'doppelt', 'o'),
      (R) => oft(R, [[1, () => liste(R, 'doppelt', fz(R))], [1, () => liste(R, 'reihen', fz(R))], [1, () => liste(R, 'gegensatz', fz(R))], [1, () => liste(R, 'ohne', fz(R))], [1, () => rahmen(R, 'g', 5, fz(R))]]),
    ],
    nebensatz: [
      (R) => gefuege(R, 'h', 'h'), (R) => (R.chance(0.3) ? liste(R, 'dass', 'n') : gefuege(R, 'h', 'n')), (R) => gefuege(R, 'v', 'n'),
      (R) => oft(R, [[1, () => liste(R, 'vorfeld', 'x')], [1, () => gefuege(R, 'v', 'x')], [1, () => gefuege(R, 'h', 'x')]]),
      (R) => liste(R, 'mitte', 'n'),
      (R) => oft(R, [[2, () => liste(R, 'undneben', 'x')], [1, () => liste(R, 'vorfeld', 'x')], [1, () => liste(R, 'mitte', 'x')]]),
      (R) => oft(R, [[3, () => zwei(R, 'o')], [1, () => liste(R, 'mitte', 'o')]]),
      (R) => oft(R, [[2, () => zwei(R, fz(R))], [1, () => liste(R, 'mitte', fz(R))], [1, () => liste(R, 'undneben', fz(R))], [1, () => liste(R, 'vorfeld', fz(R))], [1, () => gefuege(R, 'v', fz(R))]]),
    ],
    sinn: [
      (R) => anrede(R, 'c'), (R) => anrede(R, 's'), (R) => personen(R, R.pick(['c', 's'])), (R) => wer(R, 'c'), (R) => wer(R, 's'),
      (R) => oft(R, [[2, () => nicht(R)], [1, () => wer(R, 's')], [1, () => personen(R, 's')]]),
      (R) => rat(R, R.pick(['c', 's'])),
      (R) => oft(R, [[2, () => rat(R, 's')], [1, () => wer(R, 's')], [1, () => nicht(R)], [1, () => anrede(R, 's')], [1, () => personen(R, 's')]]),
    ],
    gemischt: [
      (R) => 'c:' + til(oft(R, [[1, () => rahmen(R, R.pick(['w', 'g']), 3, 'o')], [1, () => gefuege(R, R.pick(['v', 'h']), 'o')], [1, () => liste(R, 'gegensatz', 'o')], [1, () => rede(R, 'h', 'x')]])),
      (R) => 'v:' + til(oft(R, [[1, () => liste(R, 'reihen', 'o')], [1, () => gefuege(R, R.pick(['v', 'h']), 'o')], [1, () => liste(R, 'gegensatz', 'o')], [1, () => liste(R, 'mitte', 'o')], [1, () => liste(R, 'undneben', 'o')]])) + `:${R.int(0, 999)}.${R.int(0, 999)}`,
      (R) => oft(R, [[1, () => liste(R, 'reihen', 'o')], [1, () => gefuege(R, R.pick(['v', 'h']), 'o')], [1, () => liste(R, 'gegensatz', 'o')], [1, () => liste(R, 'mitte', 'o')]]),
      (R) => oft(R, [[1, () => liste(R, 'doppelt', 'x')], [1, () => gefuege(R, 'v', 'x')], [1, () => liste(R, 'ohne', 'x')], [1, () => liste(R, 'vorfeld', 'x')], [1, () => liste(R, 'undneben', 'x')]]),
      (R) => liste(R, 'mix', 'o'),
      (R) => `x:mixrede:${at(R, D.mixrede)}`,
      (R) => `x:texte:${at(R, D.texte)}` + (R.chance(0.3) ? ':' + fz(R) : ''),
      (R) => `x:redetexte:${at(R, D.redetexte)}` + (R.chance(0.3) ? ':' + fz(R) : ''),
    ],
  };
  API.PLAN = PLAN;
  const gen = (name) => (lv, R, fix) => {
    const own = PLAN[name][lv - 1](R);
    const use = (id) => { const t = bauen(id); t.id = id; return t; };
    if (fix && fix.id) { try { return use(String(fix.id)); } catch (e) { /* Eintrag gibt es nicht mehr: neue Aufgabe */ } }
    return use(own);
  };

  /* ======================= Fertigkeiten ======================= */
  API.skills = [
    { id: ID + '-schluss', title: 'Satzschlusszeichen', icon: '❗', start: 4, gen: gen('schluss'), minVariety: 25,
      levels: ['drei Sätze: Punkt oder Fragezeichen', 'drei Sätze: Punkt, Fragezeichen oder Ausrufezeichen', 'vier Sätze: Frage oder Ausruf, auch wenn beide mit „wie“ oder „was“ beginnen', 'Frage im Nebensatz: Punkt oder Fragezeichen',
        'Text mit drei Sätzen: Satzenden finden, die Großschreibung hilft', 'drei Sätze ohne Großschreibung: Satzenden finden', 'vier Sätze ohne Großschreibung', 'fünf Sätze ohne Großschreibung oder einen Text verbessern'],
      card: { title: 'Satzschlusszeichen', text: ['Ein Aussagesatz endet mit einem Punkt, ein Fragesatz mit einem Fragezeichen. Nach einem Ausruf und nach einer nachdrücklichen Aufforderung steht ein Ausrufezeichen.',
        'Achtung: Steckt die Frage nur im Nebensatz, entscheidet der Hauptsatz.'], example: ['Wie hoch ist der Turm?', 'Wie hoch der Turm ist!', 'Ich weiß nicht, wie hoch der Turm ist.'] } },
    { id: ID + '-rede', title: 'Wörtliche Rede', icon: '💬', gen: gen('rede'), minVariety: 22,
      levels: ['Begleitsatz vorn: Anführungszeichen setzen', 'Begleitsatz vorn: dazu der Doppelpunkt', 'Begleitsatz vorn: alle Zeichen', 'Begleitsatz hinten: Anführungszeichen und Komma', 'Begleitsatz hinten: alle Zeichen, der Punkt der Rede fällt weg',
        'Begleitsatz in der Mitte: Anführungszeichen und Kommas', 'Begleitsatz vorn, hinten oder in der Mitte: alle Zeichen', 'Gespräch mit zwei Personen, falsche Zeichen verbessern'],
      card: { title: 'Wörtliche Rede', text: ['Was jemand wirklich sagt, steht in Anführungszeichen: am Anfang unten („), am Ende oben (“). Der Begleitsatz sagt, wer spricht.',
        'Vorn: Doppelpunkt nach dem Begleitsatz. Hinten: Komma nach den Anführungszeichen, und der Punkt der Rede fällt weg. In der Mitte: Der Begleitsatz steht zwischen zwei Kommas.'],
        example: ['Kim fragt: „Wer kommt mit?“', '„Ich komme mit“, sagt Ari.', '„Morgen“, sagt Ari, „komme ich mit.“'] } },
    { id: ID + '-aufzaehlung', title: 'Komma bei Aufzählung', icon: '🧺', gen: gen('aufzaehlung'), minVariety: 20,
      levels: ['drei Wörter: ein Komma', 'vier Glieder: zwei Kommas', 'Wortgruppen mit drei bis fünf Gliedern', 'mit oder ohne Komma: und, oder, sowie, sowohl – als auch, weder – noch', 'Reihen von Tätigkeiten', 'Gegensatz mit aber, sondern, doch, jedoch', 'mehrere Aufzählungen in einem Satz, Adjektivreihen', 'falsche Kommas verbessern'],
      card: { title: 'Komma bei Aufzählung', text: ['Zwischen den Gliedern einer Aufzählung steht ein Komma. Vor „und“, „oder“ und „sowie“ steht keins.', 'Vor dem Teil mit aber, sondern, doch oder jedoch steht ein Komma, weil ein Gegensatz folgt.'],
        example: ['Wir sehen Enten, Schwäne und Gänse.', 'Der See ist klein, aber tief.', 'Der See ist klein, bleibt aber kalt.'] } },
    { id: ID + '-nebensatz', title: 'Komma beim Nebensatz', icon: '🚧', gen: gen('nebensatz'), minVariety: 20,
      levels: ['Nebensatz hinten, das Einleitewort ist genannt', 'Nebensatz hinten, auch mit dass und ob', 'Nebensatz vorn', 'Nebensatz oder nur ein langes Satzglied?', 'Nebensatz in der Mitte: zwei Kommas', 'zwei Nebensätze mit „und“, Sätze ohne Komma', 'zwei Nebensätze in einem Satz', 'falsche Kommas verbessern'],
      card: { title: 'Komma zwischen Haupt- und Nebensatz', text: ['Ein Nebensatz beginnt meist mit einer Subjunktion (weil, wenn, obwohl, dass, als …), und sein konjugiertes Verb steht am Ende. Ein Komma trennt ihn vom Hauptsatz.',
        'Steht der Nebensatz in der Mitte, braucht er zwei Kommas. Ein langes Satzglied am Anfang ist kein Nebensatz: kein Komma.'], example: ['Ich lache, weil du lachst.', 'Wenn es schneit, rodeln wir.', 'Nach dem Essen rodeln wir.'] } },
    { id: ID + '-sinn', title: 'Komma ändert den Sinn', icon: '🎭', gen: gen('sinn'), minVariety: 24,
      levels: ['Anrede: den passenden Satz wählen', 'Anrede: Komma setzen oder weglassen', 'zwei oder drei Personen?', 'Wer spricht, über wen? (wählen)', 'Wer spricht, über wen? (Kommas setzen)', '„nicht“ gehört zum ersten oder zum zweiten Verb', 'Gruppe mit „zu“: Wer soll es tun?', 'alles gemischt: Kommas nach dem Sinn setzen'],
      card: { title: 'Ein Komma ändert den Sinn', text: ['Manchmal entscheidet ein Komma, was gemeint ist. Lies den Satz mit einer kleinen Pause beim Komma und überlege, wer etwas tut oder wer angesprochen wird.'],
        example: ['Wir hören Kim. (Kim ist zu hören.)', 'Wir hören, Kim. (Jemand spricht mit Kim.)'] } },
    { id: ID + '-gemischt', title: 'Alle Zeichen', icon: '🧩', gen: gen('gemischt'), minVariety: 20,
      levels: ['Warum steht hier ein Komma?', 'den richtig gesetzten Satz wählen', 'Kommas setzen, die Regel selbst finden', 'Kommas setzen, manchmal steht keins', 'Aufzählung und Nebensatz in einem Satz', 'wörtliche Rede mit Kommas in der Rede', 'kleiner Text: Kommas und Schlusszeichen', 'kleiner Text mit wörtlicher Rede: alle Zeichen'],
      card: { title: 'Alle Zeichen', text: ['Geh in drei Schritten vor: 1. Wo endet ein Satz? 2. Spricht jemand? 3. Gibt es eine Aufzählung, einen Gegensatz oder einen Nebensatz?'], example: ['Als Kim kam, fragte Ari: „Spielst du mit?“'] } },
  ];
})();
