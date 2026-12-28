/* ==========================================================================
   Station „Wortarten und Fälle“ (Klasse 4). Jobs in tests/suites/checks.js, Suite klasse4:
     node tests/smoke.js --suite=klasse4 --job=wort4-logik,wort4-spielen,wort4-layout --workers=1
   - logik:   Eigenschaftsprüfung in Node (tests/lint-wort4.js), ohne Browser. Was hier geprüft ist, wird im Browser nicht wiederholt.
   - spielen: Karte auf der Insel, Startstufe mit zehn Jahren; jede Bedienung einmal richtig und einmal falsch durch echte Klicks und Tasten;
              falsch Geschriebenes bleibt stehen, die Lücke im Satz füllt sich, Doppeltippen überspringt die Lösung nicht;
              Farben der vier Fälle nur in „Die vier Fälle erkennen“ und erst nach der Antwort; Aufgaben der Klasse 5 bleiben ohne Zusätze
   - layout:  eine Seite, sieben Größen (tests/lib/groessen.js); die längsten Aufgaben je Bedienung direkt aus Fertigkeit, Stufe, Startwert
   Der 3D-Karteischrank wird in tests/suites/satz.js „welt“ geprüft (steht einmal da, Platz frei).
   ========================================================================== */
const groessen = require('../lib/groessen');
const { VIEWS, oeffne, starte, springe, richtig, pruefe } = require('../lib/k4-station');
const { res } = require('./profiles-lib');

const ID = 'k4-wort';
/** Spielen: [Fertigkeit, Stufe, Startwert, Art]; die Art wird geprüft, damit ein geänderter Erzeuger auffällt */
const SPIELEN = [
  ['arten', 1, 167, 'karten'], ['arten', 8, 386, 'doppelkorb'], ['arten', 6, 5, 'satz-X'], ['arten', 8, 33, 'doppel'], // Fächer, drei Sätze, Antippen, Auswahl
  ['faelle', 6, 103, 'fallkorb-vier'], ['faelle', 4, 340, 'fall-4'], ['faelle', 1, 5, 'frage-1'], ['faelle', 5, 39, 'tippen-fall-3'], ['faelle', 8, 15, 'gleich-4'], ['faelle', 7, 50, 'praep-3'],
  ['form', 8, 20, 'vierer'], ['form', 3, 218, 'ein-schreiben-4'], ['form', 5, 67, 'teile-adj-3'], ['form', 4, 75, 'artikel-4'], // Lücken mit Wortgruppen, Schreiben, Teile
  ['pron', 8, 40, 'text'], ['steigern', 5, 4, 'ordnen'], ['bau', 5, 370, 'familie-karten-5'], ['bau', 7, 74, 'dreiteilig'], // eigene Wörter je Lücke, Ordnen, Karten, drei Bausteine
];
/** Layout: die längsten Aufgaben je Bedienung */
const LAYOUT = [['arten', 1, 167], ['arten', 3, 22], ['arten', 7, 225], ['arten', 8, 386], ['faelle', 6, 103], ['faelle', 6, 1], ['bau', 6, 338], ['arten', 6, 5], ['pron', 5, 133], ['bau', 5, 370], ['faelle', 7, 56],
  ['faelle', 4, 340], ['faelle', 7, 50], ['faelle', 8, 15], ['bau', 3, 97], ['steigern', 7, 122], ['pron', 7, 173], ['form', 5, 67], ['bau', 7, 74], ['steigern', 7, 17], ['form', 8, 20], ['pron', 8, 40], ['bau', 8, 78], ['steigern', 8, 191], ['steigern', 4, 223], ['steigern', 5, 4]];
/** dazu mit Tipp gemessen: je Bedienung die längsten */
const MIT_TIPP = ['arten 7/225', 'arten 8/386', 'faelle 6/103', 'arten 6/5', 'faelle 7/50', 'form 5/67', 'bau 7/74', 'pron 7/173', 'form 8/20', 'pron 8/40', 'steigern 8/191', 'steigern 5/4'];
const GRUEN = '.gy-opt.is-right, .d5-wort-token.is-right, .d5-wort-drin.is-right, .d5-wort-stueck.is-right, .is-solution .gy-gap, .is-solution .gy-slot';
/** Zusatz zu pruefe(): kein Wort bricht mitten im Wort um; was zusammengehört, steht in einer Zeile; „Weiter“ verdeckt nichts */
const WORTE = `
  [...st.querySelectorAll('.d5-wort-wort, .d5-wort-drin, .d5-wort-korbkopf, .d5-wort-token, .d5-wort-teil, .d5-wort-satz, .gy-chipbtn, .gy-opt, .gy-tile, .gy-slot, .gy-cloze, .k4w-schild, .gy-example, .k4-skill-name')].filter(sicht).forEach((n) => {
    const w = document.createTreeWalker(n, 4);
    for (let x = w.nextNode(); x; x = w.nextNode()) (x.nodeValue.match(/\\S+/g) || []).reduce((ab, wort) => {
      const i = x.nodeValue.indexOf(wort, ab), r = document.createRange(); r.setStart(x, i); r.setEnd(x, i + wort.length);
      chk(new Set([...r.getClientRects()].map((q) => Math.round(q.top))).size < 2, 'Umbruch im Wort „' + wort + '“');
      return i + wort.length;
    }, 0);
  });
  const stelle = (x, a, e) => { const r = document.createRange(); r.setStart(x, a); r.setEnd(x, e); return r.getBoundingClientRect(); };
  const texte = (wahl) => [].concat(...[...st.querySelectorAll(wahl)].filter(sicht).map((n) => { const w = document.createTreeWalker(n, 4), l = []; for (let x = w.nextNode(); x; x = w.nextNode()) l.push(x); return l; }));
  const einzeilig = (l, re, was) => l.forEach((x) => { const m = re.exec(x.nodeValue); if (m) { const a = stelle(x, m.index, m.index + 1), e = stelle(x, m.index + m[0].length - 1, m.index + m[0].length); chk(!a.height || Math.abs(a.top - e.top) < a.height / 2, was + ' in zwei Zeilen: ' + m[0]); } });
  // „3. Fall“, „1. Vergleichsstufe“, „-los“ und „den Freundinnen“ im Fach stehen in einer Zeile
  einzeilig(texte('.gy-q, .gy-fb'), /[1-4]\\.\\s(Fall|Vergleichsstufe)|„-\\u2060?[a-zäöü]+“/, 'Text');
  einzeilig(texte('.k4w-n4 .d5-wort-drin, .d5-wort-mark'), /\\S.*\\S/, 'Wortgruppe');
  // die Lücke, ihr Satzzeichen und „am“ davor bleiben beisammen; der Punkt hinter den Bausteinen auch
  [...st.querySelectorAll('.gy-gap')].filter(sicht).forEach((n) => {
    const g = R(n), eck = n.parentNode.classList.contains('k4w-kleb') ? n.parentNode : n;
    const nah = (x, re, ende) => { const m = x && x.nodeType === 3 && re.exec(x.nodeValue); if (m) { const p = stelle(x, ende ? m.index : 0, ende ? m.index + 2 : 1); chk(p.bottom > g.top && p.top < g.bottom, '„' + m[0].trim() + '“ getrennt von der Lücke'); } };
    nah(n.nextSibling || eck.nextSibling, /^[.,!?]/, false);
    nah(n.previousSibling || eck.previousSibling, /\\bam\\s*$/, true);
  });
  [...st.querySelectorAll('.d5-wort-stueck, .k4w-voll')].filter(sicht).forEach((n) => { const x = n.nextSibling; if (x && x.nodeType === 3 && /^[.,!?]/.test(x.nodeValue)) { const q = [...n.getClientRects()].pop(), p = stelle(x, 0, 1); chk(p.bottom > q.top && p.top < q.bottom, 'Satzzeichen allein in einer Zeile'); } });
  // passt die Aufgabe ins Bild, liegt „Weiter“ nicht auf Erklärung oder Lösung
  const fuss = st.querySelector('.gy-foot > button'), wrap = st.querySelector('.gy-wrap');
  if (fuss && sicht(wrap) && wrap.offsetHeight <= st.clientHeight) { const f = R(fuss); [...st.querySelectorAll('.gy-fb, .d5-wort-korb, .gy-cloze, .d5-wort-satz')].filter(sicht).forEach((n) => { const q = R(n); chk(q.bottom <= f.top + 1 || q.top >= f.bottom - 1 || q.right <= f.left || q.left >= f.right, '„Weiter“ liegt auf ' + name(n)); }); }
  return bad;`;
const MESSEN = pruefe('.d5-wort-satz, .d5-wort-korb, .gy-cloze, .k4w-zeile, .k4w-schild').replace(/return bad;(?![\s\S]*return bad;)/, () => WORTE);

const q = (s) => String(s).replace(/(["\\])/g, '\\$1');
const aufgabe = (page) => page.evaluate(() => {
  const t = LT.gym.now.task, ty = LT.gym.types[t.type];
  return { type: t.type, k: t.k, a: t.a, gaps: (t.gaps || []).map((g) => ({ typed: !!g.typed })), loesung: ty.solution(t), falsch: ty.wrong(t), versuche: t.tries || (ty.tries ? ty.tries(t) : 2) };
});
const einzeln = (t) => t.type === 'choice' || t.type === 'd5-wort-wahl';
/** Antwort nur mit Klicks und Tasten eingeben */
async function eingeben(page, t, g) {
  const fertig = () => page.click('.gy-wrap [data-act="done"]');
  if (einzeln(t)) return page.click(`.gy-opt[data-v="${q(g)}"]`);
  if (t.type === 'd5-wort-tippen') {
    const an = await page.$$eval('.d5-wort-token', (l) => l.map((n) => [n.dataset.i, n.classList.contains('is-sel')]));
    for (const [i, ist] of an) if (ist !== g.includes(i)) await page.click(`.d5-wort-token[data-i="${i}"]`);
  } else if (t.type === 'd5-wort-koerbe') {
    while (await page.$('.d5-wort-drin')) await page.click('.d5-wort-drin >> nth=0');
    for (const v of Object.keys(g)) { await page.click(`.d5-wort-wort[data-w="${q(v)}"]`); await page.click(`.d5-wort-korbkopf[data-korb="${q(g[v])}"]`); }
  } else if (t.type === 'd5-wort-teile') {
    for (let i = 0; i < g.length; i++) await page.click(`.d5-wort-teil[data-slot="${i}"][data-o="${q(g[i])}"]`);
  } else if (t.type === 'order') {
    while (await page.$('.gy-slot.is-filled')) await page.click('.gy-slot.is-filled >> nth=0');
    for (const v of g) await page.click(`.gy-tile[data-v="${q(v)}"]`);
  } else if (t.type === 'cloze') {
    for (let i = 0; i < g.length; i++) {
      await page.click(`.gy-gap[data-gap="${i}"]`);
      if (t.gaps[i].typed) { await page.fill(`.gy-gap[data-gap="${i}"]`, ''); await page.keyboard.type(g[i]); } else await page.click(`.gy-bank .gy-chipbtn[data-v="${q(g[i])}"]`);
    }
    if (t.gaps[g.length - 1].typed) return page.keyboard.press('Enter');
  } else throw new Error('unbekannter Typ ' + t.type);
  return fertig();
}
/** wiederholt tun(), bis etwas da ist: Nach dem Tipp nimmt der Rahmen einen Moment lang absichtlich nichts an */
async function bis(page, tun, wahl) {
  for (let i = 0; i < 20; i++) {
    await tun();
    if (await page.waitForSelector(wahl, { timeout: 400 }).then(() => true, () => false)) return true;
  }
  return false;
}
/** sichtbare Fallfarben → '3' (Nummern sortiert) und ob Nummer und Frage dabeistehen */
const farben = (page) => page.evaluate(() => {
  const FRAGE = ['', 'Wer oder was?', 'Wessen?', 'Wem?', 'Wen oder was?'], l = [...document.querySelectorAll('.k4w-f1, .k4w-f2, .k4w-f3, .k4w-f4')], nr = new Set(l.map((n) => /k4w-f([1-4])/.exec(n.className)[1]));
  const text = document.querySelector('.gy-wrap').textContent;
  // die Farbe sitzt am richtigen Fach und an der richtigen Wortgruppe
  const fach = l.every((n) => { const m = /^([1-4])\. Fall/.exec(n.textContent); return !m || n.classList.contains('k4w-f' + m[1]); });
  const t = LT.gym.now.task, satz = !t.worte || [...document.querySelectorAll('.d5-wort-mark[data-fall]')].every((n, i) => t.a[t.worte[i].v][0] === n.dataset.fall && n.classList.contains('k4w-f' + n.dataset.fall));
  return { nr: [...nr].sort().join(''), text: fach && satz && [...nr].every((n) => text.includes(n + '. Fall') && text.includes(FRAGE[n])) };
});

module.exports = (part) => async (env) => {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Wortarten und Fälle: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 3).join(' ')); } };

  if (part === 'logik') await guard('Logik', async () => {
    const r = require('../lib/wort4-props')(60);
    add(`${r.count} Aufgaben unabhängig nachgerechnet`, r.count > 2000 && !r.bad.length, r.bad.length + ' Funde: ' + r.bad.slice(0, 5).join(' | '));
  });

  if (part === 'spielen') await guard('Spielen', async () => {
    const page = await oeffne(env);
    await page.evaluate(() => { LT.app.screen = null; LT.app.showArea('deutsch4'); });
    await page.waitForSelector('.game-card');
    const karten = await page.$$eval('.game-card', (l) => l.map((n) => n.getAttribute('aria-label')));
    await starte(page, { id: ID });
    const stufen = await page.$$eval('.k4-skill', (l) => l.map((n) => n.getAttribute('aria-label').match(/Stufe (\d)/)[1]).join(''));
    add('Karte auf der Insel; mit zehn Jahren beginnt jede Fertigkeit auf Stufe 3', karten.includes('Wortarten und Fälle') && /^3+$/.test(stufen), JSON.stringify([karten, stufen]));
    const bad = [], arten = new Set();
    for (const [f, lv, seed, k] of SPIELEN) {
      const e = { id: ID, skill: `${ID}-${f}`, lv, seed }, wo = `${f} ${lv}/${seed} ${k}: `, soll = f !== 'faelle' ? '' : k === 'fallkorb-vier' ? '1234' : k.slice(-1);
      await springe(page, e);
      let t = await aufgabe(page);
      if (t.k !== k) { bad.push(wo + 'ist jetzt ' + t.k); continue; }
      arten.add(t.type);
      if ((await farben(page)).nr) bad.push(wo + 'Fallfarbe vor der Antwort');
      await richtig(page, e.skill, () => eingeben(page, t, t.loesung)).catch((x) => bad.push(wo + 'richtig nicht angenommen: ' + String(x.message).split('\n')[0]));

      await springe(page, e);
      t = await aufgabe(page);
      await eingeben(page, t, t.falsch);
      if (t.versuche > 1) {
        if (!(await page.waitForSelector('.gy-fb.is-tip', { timeout: 6000 }).catch(() => null))) { bad.push(wo + 'kein Tipp'); continue; }
        // was geschrieben wurde, bleibt zum Verbessern stehen; ohne Änderung lässt es sich nicht noch einmal abgeben
        if (t.gaps.length && t.gaps[0].typed) {
          await page.focus(`.gy-gap[data-gap="${t.gaps.length - 1}"]`);
          const e = await page.evaluate(() => { const n = document.querySelector('.gy-gap[data-gap="0"]'); return [n.value, n.classList.contains('is-bad'), document.querySelector('.gy-wrap [data-act="done"]').disabled]; });
          if (e[0] !== t.falsch[0] || !e[1] || !e[2]) bad.push(wo + 'das falsche Wort bleibt nicht rot stehen: ' + JSON.stringify(e));
        }
        if (!/Tipp: .{8,}/.test(await page.$eval('.gy-fb', (n) => n.textContent))) bad.push(wo + 'Tipp ohne Text');
        if ((await farben(page)).nr || (await page.$(GRUEN))) bad.push(wo + 'Lösung oder Fallfarbe schon beim Tipp');
        await page.evaluate(() => { window.__fuss = null; new MutationObserver(() => { const n = document.querySelector('.gy-foot > button'); if (n && !window.__fuss) window.__fuss = getComputedStyle(n).pointerEvents; }).observe(document.querySelector('.gy-wrap'), { childList: true }); });
        // Einzelauswahl: die erste falsche Antwort ist gesperrt, also eine andere falsche antippen
        const g = einzeln(t) ? await page.$$eval('.gy-opt:not([disabled])', (l, a) => l.map((n) => n.dataset.v).find((v) => v !== a), t.a) : t.falsch;
        if (!einzeln(t)) await eingeben(page, t, g);
        if (!(await bis(page, () => page.evaluate((v) => { const b = v === null ? document.querySelector('.gy-wrap [data-act="done"]') : [...document.querySelectorAll('.gy-opt')].find((n) => n.dataset.v === v); if (b) b.click(); }, einzeln(t) ? g : null), '.gy-foot [data-act="next"]'))) bad.push(wo + 'keine Lösung mit „Weiter“');
        // „Weiter“ erscheint oft genau unter dem Finger auf „Fertig“: Ein Doppeltipp darf die Lösung nicht wegwischen
        else if (await page.evaluate(() => window.__fuss) !== 'none') bad.push(wo + '„Weiter“ nimmt sofort Berührungen an');
      } else await page.waitForSelector('.gy-foot [data-act="next"]', { timeout: 6000 }).catch(() => bad.push(wo + 'keine Lösung mit „Weiter“'));
      const gruen = await page.$$eval(GRUEN, (l) => l.filter((n) => n.getBoundingClientRect().height > 0).length), fa = await farben(page);
      const satz = await page.evaluate(() => {
        const t = LT.gym.now.task, l = document.querySelector('.k4w-voll'), b = document.querySelectorAll('.gy-fb > b')[1], s = document.querySelector('.gy-sol'), f = /k4w-f/.test((document.querySelector('.d5-wort-token.is-right') || {}).className);
        return [/___/.test(t.satz || '') && (!l || l.textContent !== t.a || document.querySelector('.d5-wort-luecke')) ? 'die Lücke im Satz bleibt leer' : '', !/Erklärung/.test(getComputedStyle(b, '::after').content) || parseFloat(getComputedStyle(b).fontSize) || s.getBoundingClientRect().width > 2 ? 'Überschrift der Erklärung' : '',
          f && !/✓/.test(getComputedStyle(document.querySelector('.d5-wort-token.is-right'), '::after').content) ? 'Häkchen fehlt' : ''].filter(Boolean);
      });
      if (satz.length) bad.push(wo + satz.join(', '));
      if (!gruen) bad.push(wo + 'die Lösung steht nicht grün da');
      if (fa.nr !== soll || !fa.text) bad.push(wo + 'Fallfarben nach der Antwort: ' + JSON.stringify(fa) + ' statt ' + soll);
      await page.click('.gy-foot [data-act="next"]');
      await page.waitForFunction((alt) => LT.gym.now && document.querySelector('.gy-wrap') && !document.querySelector('.gy-foot') && alt, true, { timeout: 8000 }).catch(() => bad.push(wo + '„Weiter“ führt nicht weiter'));
    }
    add(`${SPIELEN.length} Aufgaben (${arten.size} Bedienungen) mit Klicks und Tasten: richtig wird angenommen; falsch zeigt Tipp ohne Lösung, dann die Lösung grün; Fallfarben nur bei den Fällen und erst nach der Antwort`, !bad.length && arten.size === 7, bad.join(' | ') + ' ' + [...arten]);

    // nur mit der Tastatur: Wort wählen, Fach wählen, „Fertig“
    await springe(page, { id: ID, skill: `${ID}-arten`, lv: 1, seed: 167 });
    const t = await aufgabe(page);
    await richtig(page, `${ID}-arten`, async () => {
      for (const v of Object.keys(t.loesung)) { await page.focus(`.d5-wort-wort[data-w="${q(v)}"]`); await page.keyboard.press('Enter'); await page.focus(`.d5-wort-korbkopf[data-korb="${q(t.loesung[v])}"]`); await page.keyboard.press('Space'); }
      await page.focus('.gy-wrap [data-act="done"]'); await page.keyboard.press('Enter');
    }).then(() => add('Fächer lassen sich ganz mit der Tastatur füllen', true), (x) => add('Fächer lassen sich ganz mit der Tastatur füllen', false, x.message));

    // Klasse 5 benutzt dieselben Aufgabentypen: dort darf kein Zusatz dieser Station auftauchen
    const fremd = await page.evaluate(() => {
      const def = LT.gym.stations['d5-wort'], bad = [];
      let n = 0;
      def.skills.forEach((s) => { for (let i = 1; i < 25; i++) {
        const t = LT.gym.build(def, s.id, 1 + (i % 8), i);
        if (!t) continue;
        const w = LT.gym.types[t.type].widget(t, { R: LT.gym.rng(1), submit() {}, hint() {}, ctx: { onCleanup() {} } });
        w.lock(true);
        n++;
        if ([w.view, w.el].some((x) => x && /k4w-/.test(x.outerHTML))) bad.push(s.id + ' ' + t.k);
      } });
      return { bad, n };
    });
    add('Aufgaben des Wortarten-Sortierers (Klasse 5) bleiben ohne Zusätze dieser Station', fremd.n > 100 && !fremd.bad.length, JSON.stringify(fremd).slice(0, 300));
    add('keine Fehler in der Konsole', !page.fehler.length, page.fehler.join(' | '));
    await page.context().close();
  });

  if (part === 'layout') await guard('Layout', async () => {
    const page = await oeffne(env, { viewport: VIEWS[0][1] });
    const G = groessen(page, VIEWS), run = (label) => G.jede(label, MESSEN);
    await starte(page, { id: ID });
    await run('Auswahl');
    for (const f of ['arten', 'faelle']) { // die beiden längsten Lernkarten
      await starte(page, { id: ID, skill: `${ID}-${f}` });
      await page.waitForSelector('.gy-card');
      await run('Karte ' + f);
    }
    for (const [f, lv, seed] of LAYOUT) {
      const wo = `${f} ${lv}/${seed}`;
      await G.naechste(); // jede Aufgabe beginnt in einer anderen Größe, danach werden alle gemessen
      await springe(page, { id: ID, skill: `${ID}-${f}`, lv, seed });
      await run(wo);
      const t = await aufgabe(page);
      const daneben = () => page.evaluate((g) => {
        const { task: x, widget } = LT.gym.now, b = Array.isArray(x.a) || typeof x.a === 'object' || !x.options ? null : [...document.querySelectorAll('.gy-opt:not([disabled])')].find((n) => n.dataset.v !== String(x.a));
        if (b) b.click(); else widget.auto(g);
      }, t.falsch);
      if (MIT_TIPP.includes(wo)) { // der Tipp schiebt sich zwischen Aufgabe und Antworten
        if (await bis(page, daneben, '.gy-fb.is-tip')) await run(wo + ' Tipp'); else G.bad.push(wo + ' kein Tipp');
      }
      // echte Auflösung über zwei falsche Antworten: Erklärung, grüne Lösung und „Weiter“ stehen mit im Bild
      const ok = await bis(page, daneben, '.gy-foot');
      if (!ok) G.bad.push(wo + ' keine Auflösung');
      await run(wo + ' Lösung');
    }
    G.ergebnis((name, b) => add(`Layout ${name}: Auswahl, 2 Lernkarten und ${LAYOUT.length} Aufgaben, auch mit Auflösung, ${MIT_TIPP.length} auch mit Tipp: alles erreichbar, Ziele ≥ 44 px, kein seitliches Scrollen, kein Umbruch im Wort, „Weiter“ verdeckt nichts`, !b.length, b.length + ' Funde: ' + Array.from(new Set(b)).slice(0, 12).join(' | ')));
    add('Layout: keine Fehler in der Konsole', !page.fehler.length, page.fehler.join(' | '));
    await page.context().close();
  });

  return out;
};
