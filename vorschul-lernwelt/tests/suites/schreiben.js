/* ==========================================================================
   Schreib-Schmiede (Klasse 4). Jobs in tests/suites/checks.js, Suite klasse4:
     node tests/smoke.js --suite=klasse4 --job=schreiben-logik,schreiben-spielen,schreiben-layout,schreiben-welt --workers=1
   - logik:   Prüfung aller Aufgaben und Kinderantworten in Node (tests/lint-schreiben.js), ohne Browser
   - spielen: Karte und Startstufe; jede Aufgabenart einmal falsch (Tipp) und dann richtig getippt; die Ergebnisse der Prüfung mit ihren Folgen
              (versehen, auftrag, falsch, unklar), Bausteinform durch Antippen, Zeichentasten, eine ganze Runde, nichts Getipptes im Speicher oder als HTML;
              die Vorlage steht vollständig da, der Tipp passt zum Fehler, der Knopf „Tipp“ zählt nicht, die Lösung einer Lücke ist ein ganzer Satz
   - layout:  eine Seite, sieben Größen (tests/lib/groessen.js) in allen Zuständen; dazu die Bildschirmtastatur: nicht gemeldet, gemeldet (visualViewport)
              und als kleineres Fenster – Feld und „Prüfen“ bleiben darüber sichtbar; nach dem zweiten Fehler stehen eigener Satz, Lösung und „Weiter“ im Bild;
              Kontrast der Texte
   - welt:    3D-Insel „Sprach-Werkstatt“: das Schreibpult (gehört auch „Mein Schreibheft“) steht einmal da und frei
   Das Schreibheft hat eigene Prüfungen: tests/suites/schreibheft.js.
   Aufgaben: [Fertigkeit, Stufe, Nummer in S.liste].
   ========================================================================== */
const path = require('path');
const { execFile } = require('child_process');
const groessen = require('../lib/groessen');
const { VIEWS, oeffne, starte, springe, richtig, pruefe, belegt, insel3d } = require('../lib/k4-station');
const { res } = require('./profiles-lib');

const ID = 'schreib-schmiede';
/** Layout: die Aufgaben mit dem meisten Text je Form (Lücke, Auswahl, Stichpunkte, Sprechblasen, drei Sätze …) */
const STELLEN = [['swverb', 1, 9], ['swverb', 8, 49], ['swanfang', 7, 12], ['swanfang', 8, 8], ['swwort', 2, 11], ['swwort', 3, 32], ['swwort', 7, 23], ['swrede', 2, 31], ['swrede', 7, 35], ['swrede', 8, 1], ['swkurz', 4, 19], ['swstich', 2, 30], ['swstich', 7, 21], ['swstich', 8, 2]];
const UNSINN = 'Der blaue Drache tanzt morgens gern auf dem Mond.';
/** Kontext mit Finger statt Maus: So verhält sich das Schreibfeld wie auf iPhone und iPad */
const mitFinger = (env) => Object.assign({}, env, { newContext: (o) => env.newContext(Object.assign({}, o, { hasTouch: true })) });

/** Kontrast der Texte auf ihrer Fläche (ab 4,5, große Schrift ab 3); halb durchsichtige Flächen gelten auf hellem Grund, gesperrte Knöpfe zählen nicht. Ausdruck für groessen().jede */
const KONTRAST = `(() => {
  const label = LABEL, bad = [], farbe = (c) => (c.match(/[\\d.]+/g) || []).map(Number), grund = [233, 245, 250];
  const lum = (c) => c.slice(0, 3).map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const flaeche = (n) => { for (; n && !n.classList.contains('stage'); n = n.parentElement) { const c = farbe(getComputedStyle(n).backgroundColor), a = c.length > 3 ? c[3] : 1; if (a > 0.5) return c.slice(0, 3).map((v, i) => v * a + grund[i] * (1 - a)); } return grund; };
  document.querySelectorAll('.ss-wrap *').forEach((n) => {
    if (n.disabled || n.closest('button:disabled') || !n.offsetWidth || ![...n.childNodes].some((k) => k.nodeType === 3 && k.data.trim())) return;
    const c = getComputedStyle(n), a = lum(farbe(c.color)), b = lum(flaeche(n)), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), px = parseFloat(c.fontSize);
    if (k < (px >= 24 || (px >= 18.6 && c.fontWeight >= 700) ? 3 : 4.5) || c.opacity < 0.9) bad.push(label + ' schwacher Kontrast ' + k.toFixed(1) + ' ' + n.className + ' ' + n.textContent.trim().slice(0, 18));
  });
  return bad;
})()`;

module.exports = (part) => async (env) => {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Schreib-Schmiede: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 3).join(' ')); } };
  const an = (s) => ({ id: ID, skill: s[0], lv: s[1], seed: s[2] });

  if (part === 'logik') await guard('Logik', async () => {
    const [code, text] = await new Promise((ok) => execFile(process.execPath, [path.join(__dirname, '..', 'lint-schreiben.js')], { maxBuffer: 1 << 24 }, (e, o, err) => ok([e ? 1 : 0, o + err])));
    add('alle Aufgaben, Fassungen, Tippfehler und Kinderantworten (tests/lint-schreiben.js)', code === 0 && /In Ordnung\./.test(text), text.split('\n').filter((l) => /✗|Fehler/.test(l)).slice(0, 6).join(' | '));
  });

  if (part === 'spielen') await guard('Spielen', async () => {
    const page = await oeffne(env);
    await page.evaluate(() => { LT.app.screen = null; LT.app.showArea('deutsch4'); });
    await page.waitForSelector('.game-card');
    const karten = await page.$$eval('.game-card', (l) => l.map((n) => n.getAttribute('aria-label')));
    await starte(page, { id: ID });
    const stufen = await page.$$eval('.k4-skill', (l) => l.map((n) => n.getAttribute('aria-label').match(/Stufe (\d)/)[1]).join(''));
    add('Karte auf der Insel; mit zehn Jahren beginnt jede Fertigkeit auf Stufe 3', karten.includes('Schreib-Schmiede') && stufen === '333333', JSON.stringify([karten, stufen]));

    const stand = (skill) => page.evaluate((k) => { const r = (((LT.progress.profile.k4 || {}).skills || {})[k]) || {}; return { n: r.n || 0, ok: r.ok || 0, rep: (r.rep || []).length }; }, skill);
    const bis = (fn, arg, was) => page.waitForFunction(fn, arg, { timeout: 8000 }).catch(() => { throw new Error(was); });
    /** Rückmeldung einer Art, und das Feld nimmt wieder an */
    const meldung = async (art, muster, was) => {
      await bis(([a, m]) => { const n = document.querySelector('.ss-fb.is-' + a); return n && new RegExp(m).test(n.textContent); }, [art, muster], was + ': keine Meldung „' + muster + '“ (' + art + ')');
      return page.evaluate(() => new Promise((ok) => setTimeout(ok, 700))); // Sperre gegen Doppeltippen, läuft im Zeitraffer mit
    };
    const tippe = async (text) => { await page.click('.sf-feld'); await page.keyboard.press('Control+A'); await page.keyboard.type(text); };
    const pruefen = () => page.click('[data-act="done"]');
    const voll = () => page.evaluate(() => LT.k4.schreib.now.task.voll);
    const teil = async (name, fn) => { const b = []; try { await fn((c, m) => { if (!c) b.push(m); }); } catch (e) { b.push(String((e && e.message) || e).split('\n')[0]); } add(name, !b.length, b.join(' | ')); };

    // jede Aufgabenart: falsche Fassung → Tipp, dann die Lösung → richtig, aber als Fehler gemerkt
    const arten = await page.evaluate(() => {
      const S = LT.k4.schreib, out = [], da = {};
      S.ids.forEach((id) => { for (let lv = 1; lv <= 8; lv++) S.liste(id, lv).forEach((x, i) => {
        if (da[id + x.k]) return;
        const t = S.build(id, x.k, x.p), L = S.bauLoesung(t).map((e) => e.t);
        let f = null;
        S.spec(t).teile.some((T, j) => Array.from(T.F.keys()).slice(0, 60).some((n) => { const v = L.map((y, z) => (z === j ? n : y)).join(' '); if (S.check(t, v).r === 'falsch') f = v; return f; }));
        if (f) { da[id + x.k] = 1; out.push({ s: [id, lv, i], k: x.k, falsch: f }); }
      }); });
      const alle = new Set(); S.ids.forEach((id) => { for (let lv = 1; lv <= 8; lv++) S.liste(id, lv).forEach((x) => alle.add(id + ' ' + x.k)); });
      return { out, fehlt: Array.from(alle).filter((k) => !da[k.replace(' ', '')]) };
    });
    const schlecht = arten.fehlt.map((k) => k + ': keine falsche Fassung gefunden');
    for (const a of arten.out) {
      const wer = a.s.join(' ') + ' ' + a.k;
      try {
        await springe(page, an(a.s));
        const vor = await stand(a.s[0]);
        // die Vorlage steht vollständig da: jeder Text, jede Sprecherin mit ihrem Verb, das zu ersetzende Wort, die Auswahl
        const weg = await page.evaluate(() => {
          const t = LT.k4.schreib.now.task, glatt = (x) => x.replace(/[\s·:_]+/g, ''), da = glatt(document.querySelector('.ss-wrap').textContent), m = document.querySelector('.ss-ersetze');
          const soll = [t.auftrag].concat(t.vorlage.map((v) => v.t.replace(/[.:]? /g, ' ')), t.wahl || []), nur = (x) => glatt(x).replace(/[.,]/g, '');
          const out = soll.filter((x) => !nur(da).includes(nur(x)));
          t.vorlage.forEach((v) => { if (v.a === 'blase' && !da.includes(glatt(v.wer + (v.verb ? '(' + v.verb + ')' : '') + v.t))) out.push('Sprechblase ' + v.wer); });
          if (t.ersetze && (!m || m.textContent !== t.ersetze)) out.push('Markierung ' + t.ersetze);
          return out;
        });
        if (weg.length) schlecht.push(wer + ': in der Vorlage fehlt ' + weg.join(', '));
        await tippe(a.falsch); await pruefen();
        await meldung('tip', 'Noch nicht', wer + ' falsch');
        await tippe(await voll()); await page.keyboard.press('Enter');
        await bis(([k, n]) => (LT.progress.profile.k4.skills[k] || { n: 0 }).n === n + 1, [a.s[0], vor.n], wer + ': Lösung nicht angenommen');
        const nach = await stand(a.s[0]);
        if (nach.ok !== vor.ok || !nach.rep) schlecht.push(wer + ': der erste Versuch wurde nicht als Fehler gemerkt');
      } catch (e) { schlecht.push(String((e && e.message) || e).split('\n')[0]); }
    }
    add(`${arten.out.length} Aufgabenarten: falsch getippt (Tipp), dann richtig getippt`, arten.out.length >= 30 && !schlecht.length, arten.out.length + ' Arten: ' + schlecht.slice(0, 6).join(' | '));

    await teil('Richtig: Standardlösung geht von selbst weiter, andere Fassung zeigt „So geht es auch“ mit „Weiter“', async (ok) => {
      await springe(page, an(['swverb', 3, 0]));
      const text = await voll();
      await richtig(page, 'swverb', async () => { await tippe(text); await page.keyboard.press('Enter'); });
      await springe(page, an(['swverb', 3, 0]));
      await richtig(page, 'swverb', async () => { await tippe('Weil es heute stark regnet, nimmt Ben den Schirm mit.'); await pruefen(); });
      const fb = await page.textContent('.ss-fb.is-ok');
      ok(/So geht es auch:/.test(fb) && fb.includes(text), 'andere Fassung: ' + fb);
      ok(await page.$eval('.sf-feld', (f) => f.readOnly), 'Feld nach der Lösung noch offen');
      await page.evaluate(() => { window.__alt = LT.k4.schreib.now; });
      await page.click('[data-act="next"]');
      await bis(() => LT.k4.schreib.now !== window.__alt && document.querySelectorAll('.ss-wrap').length === 1, null, '„Weiter“ bringt keine neue Aufgabe');
    });
    await teil('Versehen: zählt nicht als Fehler, markiert das Wort, zeigt beim zweiten Mal die Schreibweise und übernimmt sie', async (ok) => {
      await springe(page, an(['swverb', 3, 0]));
      const vor = await stand('swverb');
      await tippe('Ben nimmt den Schrim mit, weil es heute stark regnet.'); await pruefen();
      await meldung('neutral', 'Schrim', 'erstes Versehen');
      ok(await page.$eval('.sf-feld', (f) => f.value.slice(f.selectionStart, f.selectionEnd)) === 'Schrim', 'Wort nicht markiert');
      ok(!(await page.$('[data-act="nimm"]')), 'Schreibweise schon beim ersten Mal');
      await pruefen();
      await page.waitForSelector('[data-act="nimm"]', { timeout: 8000 });
      ok((await stand('swverb')).n === vor.n, 'Versehen gewertet');
      await page.evaluate(() => new Promise((r) => setTimeout(r, 700)));
      await richtig(page, 'swverb', () => page.click('[data-act="nimm"]'));
    });
    await teil('Auftrag: beim ersten Mal kein Fehler, danach Tipp, dann Lösung mit Regel und „Weiter“', async (ok) => {
      await springe(page, an(['swkurz', 2, 0]));
      const vor = await stand('swkurz'), fehler = () => page.evaluate(() => LT.engine.current.stats.wrong);
      await tippe('Die kleine Katze schläft.'); await pruefen();
      await meldung('neutral', 'kürzer', 'erster Auftrag');
      ok((await fehler()) === 0, 'erster Auftrag zählt als Fehler');
      await pruefen(); await meldung('tip', 'Tipp:', 'zweiter Auftrag');
      ok((await fehler()) === 1, 'zweiter Auftrag zählt nicht');
      await pruefen(); await page.waitForSelector('.is-ende [data-act="next"]', { timeout: 8000 });
      const l = await page.$eval('.ss-unten', (n) => [n.querySelector('.sf-feld').value, n.querySelector('.ss-fb').textContent]);
      ok(l[0] === 'Die kleine Katze schläft.' && l[1].includes('Die Katze schläft.') && /kürzeste Satz/.test(l[1]), 'eigener Satz, Lösung, Regel: ' + l.join(' / '));
      const nach = await stand('swkurz');
      ok(nach.n === vor.n + 1 && nach.ok === vor.ok, 'Wertung ' + JSON.stringify([vor, nach]));
    });
    await teil('Der Tipp passt zum Fehler: Er steht nur dabei, wenn er dieselbe Stelle meint', async (ok) => {
      // [Fertigkeit, Stufe, Regel, Tipp dabei?] gegen die erste Aufgabe der Stufe
      const falsch = await page.evaluate((l) => { const S = LT.k4.schreib; return l.filter(([id, lv, regel, soll]) => { const x = S.liste(id, lv)[0]; return S.tippPasst(S.build(id, x.k, x.p), regel) !== soll; }).map((x) => x.join(' ')); },
        [['swverb', 1, 'wahl', true], ['swverb', 3, 'verbende', true], ['swverb', 3, 'verbkomma', false], ['swverb', 3, 'komma', false], ['swverb', 5, 'verbkomma', true], ['swverb', 5, 'verbende', false], ['swverb', 6, 'sinn', true], ['swverb', 6, 'verbende', false],
          ['swanfang', 2, 'verbzwei', true], ['swanfang', 3, 'verbzwei', false], ['swwort', 1, 'passtnicht', true], ['swwort', 1, 'form', false], ['swwort', 2, 'form', true], ['swrede', 1, 'zeichenumfang', true], ['swrede', 1, 'doppelpunkt', false],
          ['swrede', 2, 'doppelpunkt', true], ['swrede', 2, 'zeichenzu', false], ['swrede', 4, 'redekomma', true], ['swrede', 5, 'redekomma', false], ['swrede', 5, 'redepunkt', true], ['swrede', 6, 'zeichenfehlt', false], ['swkurz', 5, 'verbzwei', false], ['swkurz', 5, 'fuerwort', true],
          ['swstich', 1, 'form', true], ['swstich', 1, 'verbzwei', false], ['swstich', 4, 'verbzwei', true], ['swkurz', 2, undefined, true]]);
      ok(!falsch.length, falsch.join(' | '));
      await springe(page, an(['swverb', 3, 0]));
      await tippe('Weil es heute stark regnet, Ben nimmt den Schirm mit.'); await pruefen(); await meldung('tip', 'Nach dem Komma kommt gleich das Verb', 'Verb nach dem Komma');
      ok(!/Tipp:/.test(await page.textContent('.ss-fb')) && await page.$('[data-act="tipp"]'), 'Tipp zeigt auf die falsche Stelle');
      await springe(page, an(['swverb', 3, 0]));
      await tippe('Ben nimmt den Schirm mit, weil es regnet heute stark.'); await pruefen(); await meldung('tip', 'Tipp:.*Wohin rückt das Verb', 'Verb im Nebensatz');
      ok(!(await page.$('[data-act="tipp"]')), 'Knopf „Tipp“ steht noch da, obwohl der Tipp schon dasteht');
    });
    await teil('Knopf „Tipp“: hilft ohne Antwort, zählt nicht als Fehler, das Feld bleibt offen', async (ok) => {
      await springe(page, an(['swkurz', 2, 0]));
      const vor = await stand('swkurz');
      await tippe('Die'); await page.click('[data-act="tipp"]');
      await meldung('neutral', 'Tipp: ', 'Tipp');
      ok(await page.evaluate(() => document.querySelector('.ss-fb').textContent === 'Tipp: ' + LT.k4.schreib.now.task.tip && document.activeElement === document.querySelector('.sf-feld') && document.querySelector('.sf-feld').value === 'Die' && !document.querySelector('[data-act="tipp"]')), 'Text, Feld oder Knopf: ' + await page.textContent('.ss-fb'));
      ok((await page.evaluate(() => LT.engine.current.stats.wrong)) === 0, 'Tipp zählt als Fehler');
      await tippe(await voll()); await page.keyboard.press('Enter');
      await bis((n) => LT.progress.profile.k4.skills.swkurz.n === n, vor.n + 1, 'Lösung nach dem Tipp nicht angenommen');
      ok((await stand('swkurz')).ok === vor.ok + 1, 'Lösung nach dem Tipp gilt als Fehler');
    });
    await teil('Zweimal falsch bei Lücke und Wort: Die Lösung steht als ganzer Satz da, das Wort hervorgehoben', async (ok) => {
      for (const s of [['swverb', 1, 0], ['swwort', 3, 0]]) {
        await springe(page, an(s));
        const [falsch, soll, wort] = await page.evaluate(() => {
          const S = LT.k4.schreib, t = S.now.task, z = t.vorlage.find((v) => v.t.includes('___') || (t.ersetze && v.a === 'arbeit')).t;
          return [Array.from(S.spec(t).teile[0].F.keys()).find((k) => S.check(t, k).r === 'falsch'), z.includes('___') ? z.replace('___', t.voll) : z.replace(t.ersetze, t.voll), t.voll];
        });
        await tippe(falsch); await pruefen(); await meldung('tip', 'Noch nicht', s.join(' ')); await pruefen();
        await page.waitForSelector('.is-ende [data-act="next"]', { timeout: 8000 });
        const da = await page.$eval('.ss-fb .ss-satz', (n) => [n.textContent, (n.querySelector('.ss-neu') || {}).textContent]);
        ok(da[0] === soll && da[1] === wort, s.join(' ') + ': ' + da.join(' / ') + ' statt ' + soll);
      }
    });
    await teil('Ein Doppeltipp auf „Prüfen“ gibt nur einmal ab', async (ok) => {
      await springe(page, an(['swkurz', 2, 0]));
      await tippe('Die kleine Katze schläft.');
      await page.evaluate(() => { window.__z = 0; const S = LT.k4.schreib, c = S.check; window.__c = c; S.check = (...x) => { window.__z++; return c(...x); }; });
      await page.dblclick('[data-act="done"]');
      await meldung('neutral', 'kürzer', 'Doppeltipp');
      ok((await page.evaluate(() => { LT.k4.schreib.check = window.__c; return window.__z; })) === 1, 'mehr als eine Prüfung');
    });
    await teil('Unklar: ohne Wertung; „Ich ändere etwas“ lässt den Satz stehen, „Neue Aufgabe“ bringt Ersatz; nach dem dritten Mal Satzteile zum Antippen', async (ok) => {
      await springe(page, an(['swverb', 3, 0]));
      const vor = await stand('swverb'), rest = () => page.evaluate(() => [LT.engine.current.stats.wrong, LT.engine.current.results.length]);
      const unklar = async () => { await tippe(UNSINN); await pruefen(); await page.waitForSelector('[data-act="neu"]', { timeout: 8000 }); };
      await unklar();
      const fb = await page.textContent('.ss-fb');
      ok(/kenne ich nicht\. Sie kann trotzdem richtig sein/.test(fb) && (await page.$$('.ss-fb .ss-satz')).length === 2 && /Verb am Ende/.test(fb), 'Text: ' + fb);
      await page.click('[data-act="aendern"]');
      ok(await page.$eval('.sf-feld', (f) => !f.readOnly && document.activeElement === f && /Drache/.test(f.value)), '„Ich ändere etwas“: Feld nicht offen oder leer');
      const neue = async () => { await page.evaluate(() => { window.__f.seed++; window.__alt = LT.k4.schreib.now; }); await page.click('[data-act="neu"]'); await bis(() => LT.k4.schreib.now !== window.__alt && !document.querySelector('.k4-settling'), null, 'keine Ersatzaufgabe'); ok(await page.evaluate(() => LT.k4.schreib.now.task.key !== window.__alt.task.key), '„Neue Aufgabe“ bringt dieselbe Aufgabe noch einmal'); };
      await unklar(); await neue();
      ok(await page.$('.sf-feld'), 'schon nach dem zweiten Mal Satzteile');
      await unklar(); await neue();
      const nach = await stand('swverb');
      ok(nach.n === vor.n && (await rest()).join() === '0,0', 'unklar gewertet: ' + JSON.stringify([vor, nach, await rest()]));
      ok((await page.$('.mit-bau')) && !(await page.$('.sf-feld')), 'keine Bausteinform nach dem dritten Mal');
      // falsche Reihenfolge, dann die richtige, jeweils durch Antippen
      const legen = async (l) => { for (const w of l) await page.click(`.ss-vorrat .ss-teil:not([disabled])[data-teil="${w}"]`); };
      const soll = await page.evaluate(() => { const t = LT.k4.schreib.now.task; return LT.k4.schreib.bauLoesung(t)[0].stuecke; });
      const falsch = soll.slice(); falsch.push(falsch.splice(falsch.length - 2, 1)[0]); // das Verb rückt vom Ende weg
      await legen(falsch);
      ok(!(await page.isVisible('.ss-vorrat')), 'leerer Vorrat nimmt noch Platz weg');
      await pruefen();
      await bis(() => document.querySelector('.ss-fb').textContent, null, 'Bausteine: keine Rückmeldung');
      ok(!(await page.$('.ss-fb.is-ok')) && !/Tipp:/.test(await page.textContent('.ss-fb')), 'falsche Reihenfolge angenommen oder unpassender Tipp');
      await page.evaluate(() => new Promise((r) => setTimeout(r, 700)));
      while (await page.$('.ss-linie .ss-teil')) await page.click('.ss-linie .ss-teil');
      await legen(soll); await pruefen();
      await bis(([k, n]) => LT.progress.profile.k4.skills[k].n === n + 1, ['swverb', nach.n], 'Bausteine: Lösung nicht angenommen');
    });
    await teil('Bausteinform bei Lücken: ein Wort antippen, es steht in der Lücke', async (ok) => {
      await starte(page, { id: ID, lv: 2, seed: 0 });
      await page.evaluate(() => { LT.engine.current.data.bau = true; });
      await page.click('.k4-skill[data-skill="swwort"]');
      await page.waitForSelector('.mit-bau');
      await page.waitForFunction(() => !document.querySelector('.k4-settling'));
      const [gut, falsch] = await page.evaluate(() => { const v = LT.k4.schreib.now.task.voll; return [v, Array.from(document.querySelectorAll('.ss-teil')).map((n) => n.textContent).find((w) => w !== v)]; });
      await page.click(`[data-teil="${falsch}"]`); await pruefen();
      await meldung('tip', 'Noch nicht', 'falsches Wort');
      await page.click(`[data-teil="${gut}"]`);
      ok((await page.textContent('.ss-luecke')) === gut, 'Lücke zeigt das Wort nicht');
      const n = (await stand('swwort')).n; await pruefen();
      await bis((v) => LT.progress.profile.k4.skills.swwort.n === v + 1, n, 'richtiges Wort nicht angenommen');
    });
    await teil('Zeichentasten schreiben an der Schreibmarke, das Feld behält den Fokus; Anführungszeichen vom iPhone gelten', async (ok) => {
      await springe(page, an(['swrede', 1, 0]));
      await page.click('.sf-feld');
      const marke = (n) => page.$eval('.sf-feld', (f, i) => { const k = i < 0 ? f.value.length : f.value.indexOf('Hast'); f.setSelectionRange(k, k); }, n);
      await marke(0); await page.click('[data-zeichen="„"]');
      ok(await page.evaluate(() => document.activeElement.className === 'sf-feld'), 'Fokus weg');
      await marke(-1); await page.click('[data-zeichen="“"]');
      ok((await page.inputValue('.sf-feld')) === 'Mama fragt: „Hast du Hunger?“', await page.inputValue('.sf-feld'));
      await richtig(page, 'swrede', pruefen);
      await springe(page, an(['swrede', 1, 0]));
      await richtig(page, 'swrede', async () => { await page.fill('.sf-feld', 'Mama fragt: “Hast du Hunger?”'); await pruefen(); });
    });
    await teil('Eingaben erscheinen nie als HTML und landen nicht im Speicher', async (ok) => {
      const boese = '<img src=x onerror="window.__boese=1"> <b>Geheimwort</b>';
      await springe(page, an(['swverb', 1, 0]));
      await tippe(boese);
      ok((await page.textContent('.ss-luecke')) === boese, 'Lücke zeigt den Text nicht als Text');
      await pruefen();
      await bis(() => document.querySelector('.ss-fb').textContent, null, 'keine Rückmeldung');
      ok(!(await page.$('.stage img, .ss-wrap .ss-luecke *, .ss-fb img')) && !(await page.evaluate(() => window.__boese)), 'als HTML eingesetzt');
      const da = await page.evaluate((w) => { LT.store.flush && LT.store.flush(); const s = JSON.stringify(Object.entries(localStorage)) + JSON.stringify(LT.progress.profile); return w.filter((x) => s.includes(x)); }, ['Geheimwort', 'Drache tanzt', 'Schrim']);
      ok(!da.length, 'im Speicher: ' + da);
      const rep = await page.evaluate(() => [].concat(...Object.values(LT.progress.profile.k4.skills).map((x) => x.rep || [])).filter((x) => Object.keys(x).join() !== 'k,p' || !Object.keys(LT.progress.profile.k4.skills).some((id) => [1, 2, 3, 4, 5, 6, 7, 8].some((lv) => LT.k4.schreib.liste(id, lv).some((y) => y.k === x.k && JSON.stringify(y.p) === JSON.stringify(x.p))))).length);
      ok(rep === 0, rep + ' gemerkte Aufgaben mit mehr als Art und Werten');
    });
    await teil('Eine Runde hat fünf Aufgaben und endet mit dem Abschluss', async (ok) => {
      await springe(page, an(['swkurz', 2, 0]));
      for (let i = 0; i < 5; i++) {
        await page.waitForFunction(() => document.querySelector('.ss-wrap') && !document.querySelector('.k4-settling'));
        await page.evaluate(() => { window.__f.seed++; window.__alt = LT.k4.schreib.now; });
        await tippe(await voll()); await page.keyboard.press('Enter');
        await bis((letzte) => (letzte ? !document.querySelector('.ss-wrap') : LT.k4.schreib.now !== window.__alt), i === 4, 'nach Aufgabe ' + (i + 1) + ' geht es nicht weiter');
      }
      ok(!(await page.$('.ss-wrap')) && !(await page.evaluate(() => document.body.classList.contains('sf-tippt'))), 'Runde nicht zu Ende');
    });
    add('keine Fehler in der Konsole', !page.fehler.length, page.fehler.join(' | '));
    await page.context().close();
  });

  if (part === 'layout') await guard('Layout', async () => {
    const page = await oeffne(mitFinger(env), { viewport: VIEWS[0][1] });
    const G = groessen(page, VIEWS), mehr = '.ss-vorlage, .ss-zeile, .ss-rede, .ss-zettel, .ss-satz, .ss-teil, .ss-linie';
    // zusätzlich: Der Text im Feld ist ganz zu sehen (oder das Feld füllt die Bühne)
    // nach einer neuen Breite misst das Feld im nächsten Bild noch einmal: höchstens zehn Bilder warten, bis der Text ganz dasteht
    const ruhig = (code) => `(async () => { const f = document.querySelector('.sf-feld'); for (let i = 0; i < 10 && (i < 2 || (f && f.scrollHeight > f.clientHeight + 1)); i++) await new Promise((r) => requestAnimationFrame(r)); return ${code}; })()`;
    const run = (label) => G.jede(label, ruhig(pruefe(mehr).replace('return bad;', "[...document.querySelectorAll('.sf-feld')].forEach((f) => chk(f.scrollHeight <= f.clientHeight + 1 || f.offsetHeight >= st.clientHeight - 24, 'Text im Feld abgeschnitten')); return bad;")));
    const frei = () => page.waitForFunction(() => !document.querySelector('.k4-settling') && !document.body.classList.contains('sf-tippt'));
    const zu = async () => { await page.evaluate(() => document.activeElement.blur()); await frei(); };
    await starte(page, { id: ID });
    await run('Auswahl');
    const lang = (n) => page.evaluate((k) => { const v = LT.k4.schreib.now.task.voll; return k ? v : v + ' ' + v; }, n);
    for (const s of STELLEN) {
      const wo = s.join(' ');
      await G.naechste();
      await springe(page, an(s));
      await run(wo);
      await G.jede(wo, KONTRAST);
      // unklar: der längste Schluss (Satz, zwei Fassungen, Regel, zwei Knöpfe)
      await page.fill('.sf-feld', (await lang(0)).slice(0, 220)); await page.tap('[data-act="done"]');
      await page.waitForFunction(() => document.querySelector('.ss-fb').textContent);
      await zu();
      await run(wo + ' nach der Antwort');
      await G.jede(wo + ' nach der Antwort', KONTRAST);
    }
    for (const s of [STELLEN[2], STELLEN[8]]) { // Bausteinform
      await starte(page, { id: ID, lv: s[1], seed: s[2] });
      await page.evaluate(() => { LT.engine.current.data.bau = true; });
      await page.tap(`.k4-skill[data-skill="${s[0]}"]`);
      await page.waitForSelector('.mit-bau');
      await frei();
      await run(s.join(' ') + ' Bausteine');
      await page.evaluate(() => LT.k4.schreib.now.bau.loese());
      await run(s.join(' ') + ' Bausteine gelegt');
    }
    G.ergebnis((name, b) => add(`Layout ${name}: Auswahl, ${STELLEN.length} Aufgaben (auch nach der Antwort) und Bausteinform: alles erreichbar, Ziele ≥ 44 px, Schrift im Feld ≥ 16 px, kein seitliches Scrollen`, !b.length, b.length + ' Funde: ' + Array.from(new Set(b)).slice(0, 8).join(' | ')));

    // ---- Bildschirmtastatur: Feld und „Prüfen“ müssen über ihr stehen ----
    await page.evaluate(() => { // // nachgebaute Meldunge Meldung: visualViewport ist um __tast (Anteil der Höhe) kleiner
      window.__tast = 0;
      const p = Object.getOwnPropertyDescriptor(VisualViewport.prototype, 'height').get;
      Object.defineProperty(window.visualViewport, 'height', { configurable: true, get() { return p.call(this) * (1 - window.__tast); } });
    });
    const bild = () => page.evaluate(() => new Promise((r) => setTimeout(() => requestAnimationFrame(r), 800)));
    const messe = (wo, anteil, mitFb) => page.evaluate(([w, a, fb]) => {
      const grenze = innerHeight * a, R = (n) => n.getBoundingClientRect(), f = R(document.querySelector('.sf-feld')), g = R(document.querySelector('.ss-knoepfe')), t = document.querySelector('.sf-tasten'), st = R(document.querySelector('.stage')), out = [];
      const c = (x, m) => { if (!x) out.push(w + ': ' + m); };
      c(document.body.classList.contains('sf-tippt'), 'kein Tippmodus');
      c(document.activeElement === document.querySelector('.sf-feld'), 'Feld ohne Fokus');
      c(f.top >= Math.max(0, st.top) - 1 && f.bottom <= grenze + 1, 'Feld verdeckt ' + [f.top, f.bottom, grenze].map(Math.round));
      c(g.bottom <= grenze + 1 && g.top >= 0, '„Prüfen“ verdeckt ' + [g.top, g.bottom, grenze].map(Math.round));
      if (t) c(R(t).bottom <= grenze + 1, 'Zeichentasten verdeckt');
      if (fb) { const k = R(document.querySelector('.ss-fb')); c(k.top < grenze - 40 && k.bottom > st.top + 40, 'Rückmeldung nicht zu sehen'); }
      return out;
    }, [wo, anteil, mitFb]);
    for (const [name, v] of VIEWS) {
      const b = [];
      await page.setViewportSize(v);
      for (const s of [STELLEN[1], STELLEN[8]]) {
        const wo = s.join(' '), text = await page.evaluate((x) => { const S = LT.k4.schreib, l = S.liste(x[0], x[1])[x[2]]; return S.build(x[0], l.k, l.p).voll; }, s);
        await page.evaluate(() => { window.__tast = 0; });
        await springe(page, an(s));
        await page.tap('.sf-feld'); await bild();
        b.push(...await messe(wo + ' nicht gemeldet', 0.55));
        await page.evaluate(() => { window.__tast = 0.45; window.visualViewport.dispatchEvent(new Event('resize')); }); await bild();
        b.push(...await messe(wo + ' gemeldet', 0.55));
        await page.keyboard.type(text.replace(/[„“,]/g, '')); await bild(); // ganzer Text, damit das Feld gewachsen ist
        b.push(...await messe(wo + ' mit Text', 0.55));
        await page.tap('[data-act="done"]'); await bild(); // Zeichen fehlen: Tipp, das Feld bleibt offen
        if (!(await page.$('.is-ende'))) b.push(...await messe(wo + ' nach „Prüfen“', 0.55, true));
        // Tastatur zu: alles wieder wie vorher, auch wenn das visualViewport den alten Wert behält
        await page.evaluate(() => document.activeElement.blur()); await bild();
        const rest = await page.evaluate(() => [document.body.classList.contains('sf-tippt'), document.body.style.getPropertyValue('--sf-platz'), getComputedStyle(document.querySelector('.topbar')).display]);
        if (rest[0] || rest[1] || rest[2] === 'none') b.push(wo + ': Tippmodus bleibt an ' + rest);
      }
      // Schluss der Aufgabe: Tastatur zu, der Anfang der Rückmeldung steht frei über den Knöpfen
      await page.evaluate(() => { window.__tast = 0; });
      await springe(page, an(STELLEN[2]));
      await page.tap('.sf-feld'); await page.keyboard.type(UNSINN); await page.tap('[data-act="done"]');
      await page.waitForSelector('[data-act="neu"]'); await bild();
      b.push(...await page.evaluate(() => {
        const R = (q) => document.querySelector(q).getBoundingClientRect(), k = R('.ss-fb'), g = R('.ss-knoepfe'), s = R('.stage');
        return !document.body.classList.contains('sf-tippt') && k.top >= s.top - 1 && (Math.min(k.bottom, k.top + 90) <= g.top + 1 || (k.left >= g.right - 1 && Math.min(k.bottom, k.top + 90) <= s.bottom + 1)) && g.bottom <= s.bottom + 1 ? [] : ['Rückmeldung am Schluss verdeckt ' + [s.top, k.top, k.bottom, g.top, g.bottom, s.bottom].map(Math.round)];
      }));
      // zweimal falsch bei viel Text: Lösung und „Weiter“ im Bild, nichts übereinander; auf dem Handy quer steht der eigene Satz links daneben
      for (const s of [STELLEN[12], STELLEN[13]]) {
        await springe(page, an(s));
        const lang8 = await page.evaluate(() => LT.k4.schreib.now.task.voll.replace(/, weil/, ' weil').replace('rief der Hausmeister', 'der Hausmeister rief'));
        for (let i = 0; i < 2; i++) { await page.tap('.sf-feld'); await page.fill('.sf-feld', lang8); await page.tap('[data-act="done"]'); await bild(); }
        b.push(...await page.evaluate(() => {
          const R = (q) => { const n = document.querySelector(q); return n ? n.getBoundingClientRect() : { top: -1, bottom: -1, left: 0, right: 0 }; }, f = R('.sf-feld'), k = R('.ss-fb.is-miss'), l = R('.ss-fb .ss-satz'), g = R('.is-ende .k4-next'), s = R('.stage'), out = [];
          const c = (x, m) => { if (!x) out.push('zweimal falsch: ' + m + ' ' + [s.top, s.bottom, f.top, f.bottom, l.top, l.bottom, g.top, g.bottom].map(Math.round)); };
          c(g.top >= s.top - 1 && g.bottom <= s.bottom + 1, '„Weiter“ nicht im Bild');
          c(l.top >= s.top - 1 && l.bottom <= s.bottom + 1 && (l.bottom <= g.top + 1 || l.left >= g.right), 'Lösung verdeckt');
          c(f.bottom <= k.top + 1 || f.right <= k.left + 1, 'eigener Satz und Rückmeldung übereinander');
          if (innerHeight > 500) c(k.bottom <= g.top + 1 || k.top <= s.top + 12, 'Ende der Regel hinter den Knöpfen');
          if (innerHeight <= 500) c(f.top >= s.top - 1 && f.bottom <= g.top + 1 && f.right <= k.left + 1, 'eigener Satz nicht neben der Lösung');
          return out;
        }));
      }
      // kleineres Fenster (so meldet es mancher Rahmen): Feld bleibt sichtbar, der Text bleibt stehen
      await page.evaluate(() => { window.__tast = 0; });
      await springe(page, an(STELLEN[8]));
      await page.tap('.sf-feld'); await page.keyboard.type('Emma fragt');
      await page.setViewportSize({ width: v.width, height: Math.round(v.height * 0.55) }); await bild();
      b.push(...await messe('kleineres Fenster', 1));
      await page.setViewportSize({ width: v.height, height: v.width }); await bild(); // drehen
      if ((await page.inputValue('.sf-feld')) !== 'Emma fragt') b.push('Text nach dem Drehen weg');
      await page.evaluate(() => LT.engine.stop());
      if (await page.evaluate(() => document.body.classList.contains('sf-tippt') || document.body.classList.contains('ss-run'))) b.push('Tippmodus bleibt nach dem Verlassen an');
      add(`Tastatur ${name}: Feld, „Prüfen“, Zeichentasten und Rückmeldung bleiben sichtbar (nicht gemeldet, gemeldet, kleineres Fenster), Text übersteht das Drehen`, !b.length, Array.from(new Set(b)).slice(0, 6).join(' | '));
    }
    add('keine Fehler in der Konsole (Layout)', !page.fehler.length, page.fehler.join(' | '));
    await page.context().close();
  });

  if (part === 'welt') await guard('Insel 3D', async () => {
    const page = await oeffne(env, { query: '&unlock=real&3d=1', viewport: { width: 1024, height: 768 } });
    const an3d = await insel3d(page, 'deutsch4');
    const b = await belegt(page, 'deutsch4', 'schreibpult');
    add('3D-Insel „Sprach-Werkstatt“: das Schreibpult steht einmal da und frei', an3d && !b.length, JSON.stringify([an3d, b]));
    add('keine Fehler in der Konsole (3D)', !page.fehler.length, page.fehler.join(' | '));
    await page.context().close();
  });

  return out;
};
module.exports.KONTRAST = KONTRAST;
module.exports.mitFinger = mitFinger;
