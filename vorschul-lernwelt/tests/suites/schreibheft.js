/* ==========================================================================
   „Mein Schreibheft“, Oberfläche (js/games/klasse4/schreibheft.js). Der Kern hat eigene Prüfungen (tests/suites/heft.js, tests/lint-heft.js).
     node tests/smoke.js --job=schreiben-heft,schreiben-heftalltag,schreiben-heftlayout --workers=2
   - ablauf:  alle vier Textsorten mit Finger und Tastatur von der Mappe bis ins Regal; bei der Erzählung wird in jedem Schritt neu geladen; „Nochmal“ geht im
              selben Text weiter; Getipptes wird nie als HTML eingesetzt; Abzeichen
   - alltag:  Zurück mitten im Wort, Ende der Zeit (Hinweis, nie mitten im Satz), voller Speicher, zwei Tabs, Löschen und Wiederherstellen aus der Sicherung,
              Hinweise und „So lassen“, Elternkarte, Mission, Anmeldung ohne Quote
   - layout:  eine Seite, sieben Größen, alle Bildschirme mit dem längsten Inhalt; Bildschirmtastatur nicht gemeldet, gemeldet und als kleineres Fenster
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const groessen = require('../lib/groessen');
const { VIEWS, oeffne, pruefe } = require('../lib/k4-station');
const { res, reload } = require('./profiles-lib');
const { KONTRAST, mitFinger } = require('./schreiben');

const ID = 'schreibheft';
const BOESE = '<img src=x onerror="window.__xss=1"><b>fett</b>';
const FRIST = { timeout: 8000 };

/** Spiel starten wie ein Kind: über die Karte der Insel; danach steht die Mappe oder „Weitermachen?“ da */
async function start(page, weiter) {
  await page.evaluate(() => { LT.engine.stop(); document.querySelectorAll('.overlay').forEach((o) => o.remove()); LT.ui.gateReset(); LT.app.screen = null; LT.app.showArea('deutsch4'); });
  await page.waitForSelector('.game-card');
  await page.evaluate((id) => { LT.app.startGame(id, { from: 'area' }); }, ID);
  if (weiter == null) { // ein offener Zwischenstand fragt zuerst; „Zur Mappe“ führt wie bei einem Kind weiter
    await page.waitForSelector('.sh-mappe, .weitermachen', FRIST);
    if (await page.$('.weitermachen')) await page.tap('.wm-neu');
    await page.waitForSelector('.sh-mappe', FRIST); return frei(page);
  }
  await page.waitForSelector('.weitermachen', FRIST);
  await page.tap(weiter ? '.wm-weiter' : '.wm-neu');
  await page.waitForSelector(weiter ? '.sh-kopf' : '.sh-mappe', FRIST);
  return frei(page);
}
const frei = (page) => page.waitForFunction(() => !document.querySelector('.k4-settling'), null, FRIST);
const schrittIst = async (page, name) => { await page.waitForFunction((n) => { const z = document.querySelector('.sh-zeile'); return z && z.textContent.startsWith(n); }, name, FRIST).catch(async () => { throw new Error('Schritt „' + name + '“ kommt nicht, da ist: ' + await page.evaluate(() => document.querySelector('.stage').textContent.slice(0, 80))); }); await frei(page); };
const tippe = async (page, wo, text) => { await page.tap(wo); await page.keyboard.type(text); };
const weiter = (page, was = 'weiter') => page.tap(`[data-act="${was}"]`);
const rundenende = async (page) => { await page.waitForSelector('.round-end .round-lob', FRIST); return page.$eval('.round-lob', (n) => n.textContent); };
/** Eine neue Seite im selben Browser (zweiter Tab, voriger Stand) */
async function tab(env, ctx) {
  const p = await ctx.newPage(); env.watch(p);
  await p.goto(env.url('/index.html?test'));
  await p.waitForFunction(() => window.LT && LT.app && document.querySelector('#app').children.length);
  return p;
}
/** Text direkt anlegen (für Prüfungen, die nicht den Ablauf meinen). → Kennung */
const lege = (page, o) => page.evaluate((x) => {
  const b = LT.k4.heft.blatt({ sorte: x.sorte || 'erz', thema: x.thema || 'erz.1' });
  (x.plan || []).forEach((t, i) => b.tippe('p.' + i, t));
  (x.teile || []).forEach((t, i) => b.tippe('t.' + i, t));
  if (x.titel) b.tippe('titel', x.titel);
  b.setze(Object.assign({ schritt: '1' }, x.setze));
  if (x.fertig) for (let i = 0; i < 9; i++) b.weiter(true); else b.geheZu(x.schritt || 1);
  b.ende();
  return b.id;
}, o);

module.exports = (part) => async (env0) => {
  const env = mitFinger(env0), out = [];
  const add = (name, ok, reason) => out.push(res('Schreibheft: ' + name, ok, reason));
  const teil = async (name, fn) => { const b = []; try { await fn((c, m) => { if (!c) b.push(m); }); } catch (e) { b.push('abgebrochen: ' + String((e && e.message) || e).split('\n').slice(0, 2).join(' ')); } add(name, !b.length, b.join(' | ')); };

  if (part === 'ablauf') {
    const page = await oeffne(env, { viewport: VIEWS[0][1] });
    await teil('Erzählung mit eigenem Thema: neun Schritte, in jedem neu geladen, danach steht alles noch da', async (c) => {
      await start(page);
      const erst = await page.$eval('.sh-info', (n) => n.textContent);
      c(/Deine Eltern können deine Texte im Elternbereich lesen/.test(erst) && /keine Note/.test(erst) && /keine Adresse/.test(erst), 'Hinweise beim ersten Öffnen fehlen');
      await weiter(page, 'neu'); await frei(page); await page.tap('[data-sorte="erz"]'); await frei(page);
      const erste = await page.$$eval('[data-thema]', (l) => l.map((n) => n.dataset.thema));
      await weiter(page, 'andere');
      c((await page.$$eval('[data-thema]', (l) => l.map((n) => n.dataset.thema))).slice(0, 3).every((t) => !erste.slice(0, 3).includes(t)), '„Andere Themen“ zeigt dieselben');
      await page.tap('[data-thema="e"]'); await schrittIst(page, 'Stichpunkte');
      const neu = async (name, sel, soll) => {
        await page.waitForFunction((s) => (localStorage.getItem('lernwelt-test.texte') || '').includes(s) || (localStorage.getItem('lernwelt-test.texteEntwurf') || '').includes(s), soll.slice(0, 20), FRIST);
        await reload(page); await start(page, true); await schrittIst(page, name);
        const da = await page.$eval(sel, (n) => (n.value == null ? n.textContent : n.value));
        c(da.includes(soll), name + ': nach dem Neuladen steht da „' + da.slice(0, 40) + '“');
      };
      await tippe(page, '[data-feld="titel"] textarea', 'Der Dieb');
      await page.keyboard.press('Enter'); await page.keyboard.type('Opa und ich'); await page.keyboard.press('Enter'); await page.keyboard.type('im Garten');
      await neu('Stichpunkte', '[data-feld="p.1"] textarea', 'im Garten');
      await weiter(page); await schrittIst(page, 'Ordnen');
      await page.tap('[data-p="0"] [data-act="runter"]');
      await page.tap('[data-wort="Plötzlich"]'); await page.tap('[data-wort="Zum Glück"]');
      await reload(page); await start(page, true); await schrittIst(page, 'Ordnen');
      c((await page.$$eval('.sh-stich', (l) => l.map((n) => n.dataset.p).join())) === '1,0' && (await page.$$eval('.sh-wort.is-an', (l) => l.length)) === 2, 'Reihenfolge oder Wörter weg');
      await weiter(page);
      const lob = await rundenende(page);
      c(lob === 'Du hast heute deinen Text geplant.', lob);
      c(await page.evaluate(() => { LT.k4s.badges.check(); return !((LT.progress.profile.k4 || {}).bd || {}).autor; }), 'Abzeichen schon für einen angefangenen Text');
      await page.tap('.round-again'); await schrittIst(page, 'Anfang'); // „Nochmal“: gleich die nächste Sitzung desselben Texts
      await page.tap('.sf-feld'); await page.tap('[data-klappe="woerter"]'); await page.tap('.sh-klappe [data-wort="Plötzlich"]');
      c(await page.evaluate(() => document.activeElement.classList.contains('sf-feld')), 'Feld verliert beim Einsetzen den Fokus');
      await page.keyboard.type(' raschelte es.'); await page.tap('.sh-klappe [data-wort="Zum Glück"]'); await page.keyboard.type(' war Opa da. ' + BOESE);
      const T0 = 'Plötzlich raschelte es. Zum Glück war Opa da. ' + BOESE;
      await neu('Anfang', '.sf-feld', T0);
      await weiter(page); await schrittIst(page, 'Mitte');
      await tippe(page, '.sf-feld', 'Wir schlichen hin.'); await page.tap('[data-zeichen="„"]'); await page.keyboard.type('Halt!'); await page.tap('[data-zeichen="“"]'); await page.keyboard.press('Enter'); await page.keyboard.type('rief Opa');
      await neu('Mitte', '.sf-feld', 'Wir schlichen hin.„Halt!“\nrief Opa');
      await weiter(page); await schrittIst(page, 'Schluss');
      await weiter(page); // leeres Feld: eine Rückfrage, keine Mindestlänge
      await page.waitForSelector('.overlay.ask'); c(/Hier steht noch nichts/.test(await page.$eval('.ask-text', (n) => n.textContent)), 'keine Rückfrage bei leerem Feld');
      await page.tap('.overlay.ask .p-btn.light'); await page.waitForFunction(() => !document.querySelector('.overlay')); await schrittIst(page, 'Schluss');
      await tippe(page, '.sf-feld', 'Es war nur ein Igel.');
      await neu('Schluss', '.sf-feld', 'Es war nur ein Igel.');
      await weiter(page);
      const lob2 = await rundenende(page); c(lob2 === 'Du hast heute den Anfang, die Mitte und den Schluss geschrieben.', lob2);
      await page.tap('.round-again'); await schrittIst(page, 'Lesen');
      c(await page.$eval('[data-act="weiter"]', (n) => n.disabled), 'Ziel: „Weiter“ geht ohne Wahl');
      await page.tap('[data-ziel="1"]'); await page.tap('[data-aendern="1"]'); await page.waitForSelector('.sf-feld'); await frei(page);
      await page.tap('.sf-feld'); await page.keyboard.press('Control+End'); await page.keyboard.type(' laut.'); await weiter(page); await schrittIst(page, 'Lesen');
      await neu('Lesen', '.sh-ganz', 'rief Opa laut.');
      c(await page.$eval('[data-ziel="1"]', (n) => n.classList.contains('is-an')), 'Ziel nach dem Neuladen weg');
      await weiter(page); await schrittIst(page, 'Hinweise'); await reload(page); await start(page, true); await schrittIst(page, 'Hinweise');
      await weiter(page); await schrittIst(page, 'Rückblick');
      await page.tap('[data-r="0j"]'); await page.tap('[data-r="1n"]'); await tippe(page, '.sf-feld', 'die Rede');
      await neu('Rückblick', '.sf-feld', 'die Rede');
      c((await page.$$eval('.sh-antwort.is-an', (l) => l.map((n) => n.dataset.r).join())) === '0j,1n', 'Rückblick-Antworten weg');
      await weiter(page, 'umschlag'); await page.waitForSelector('[data-farbe]'); await frei(page);
      await page.tap('[data-farbe="3"]'); await page.tap('.sh-zeichen[data-zeichen="12"]'); await weiter(page, 'fertig');
      await page.waitForSelector('.sh-schluss'); await frei(page); await weiter(page, 'schluss');
      const lob3 = await rundenende(page); c(lob3 === 'Du hast heute deinen Text überarbeitet.', lob3);
      const t = await page.evaluate(() => LT.k4.heft.mappe().fertig[0]);
      c(t && t.titel === 'Der Dieb' && t.teile[0] === T0 && t.teile[1].endsWith('rief Opa laut.') && t.umschlag.join() === '3,12' && t.rueck.join('') === 'jn-' && t.ziel === 1, JSON.stringify(t));
      // im Regal: Umschlag, blättern; Getipptes steht als Text da
      await page.tap('.round-again'); await page.waitForSelector('.sh-mappe'); await frei(page);
      await page.tap('[data-buch]'); await page.waitForSelector('.sh-buch'); await frei(page); await weiter(page, 'vor');
      const buch = await page.evaluate(() => [document.querySelector('.sh-buchtext').textContent.includes('<img src=x'), !!document.querySelector('.stage img, .sh-buchtext b'), window.__xss === 1]);
      c(buch.join() === 'true,false,false', 'Text als HTML eingesetzt ' + buch);
    });
    for (const [sorte, thema, name, teile] of [
      ['ber', null, 'Bericht', ['Am Montag fiel ein Glas um.', 'Zuerst klirrte es. Danach kehrten wir.', 'Niemand wurde verletzt.']],
      ['bes', 'e.bes', 'Beschreibung', ['Mein Ball ist rund.', 'Oben ist er rot. Unten ist er blau.', 'Er hat einen Stern.']],
      ['bri', null, 'Brief', ['Ulm, den 3. Mai\n\nLiebe Oma,', 'wie geht es dir? Ich habe ein Tor geschossen.', 'Viele Grüße\nMia']],
    ]) await teil(name + ' von der Mappe bis ins Regal', async (c) => {
      await start(page); await weiter(page, 'neu'); await frei(page); await page.tap(`[data-sorte="${sorte}"]`); await frei(page);
      if (sorte === 'bri') c(/verschickt ihn nicht/.test(await page.$eval('.sh-info', (n) => n.textContent)), 'Hinweis zum Brief fehlt');
      await page.tap(thema ? `[data-thema="${thema}"]` : '[data-thema]'); await schrittIst(page, 'Stichpunkte');
      if (thema) { await tippe(page, '[data-feld="titel"] textarea', 'Mein Ball'); c(/Gesamt|Eindruck/.test(await page.$eval('.sh-plan', (n) => n.textContent)), 'Beschreibung zeigt den Plan der Anleitung'); }
      await tippe(page, '[data-feld="p.0"] textarea', 'erster Punkt'); await weiter(page); await schrittIst(page, 'Ordnen'); await weiter(page);
      await rundenende(page); await page.tap('.round-again');
      for (const t of teile) { await page.waitForFunction(() => { const f = document.querySelector('.sf-feld'); return f && !f.value; }, null, FRIST); await frei(page); await tippe(page, '.sf-feld', t); await weiter(page); }
      await rundenende(page); await page.tap('.round-again'); await schrittIst(page, 'Lesen');
      await page.tap('[data-ziel="0"]'); await weiter(page); await schrittIst(page, 'Hinweise');
      c(/hat nichts gefunden/.test(await page.$eval('.sh-hinweise', (n) => n.textContent)), 'Hinweise zu einem sauberen Text: ' + await page.$eval('.sh-hinweise', (n) => n.textContent.slice(0, 120)));
      await weiter(page); await schrittIst(page, 'Rückblick'); await weiter(page, 'umschlag'); await page.waitForSelector('[data-farbe]'); await frei(page); await weiter(page, 'fertig');
      await page.waitForSelector('.sh-schluss'); await frei(page); await weiter(page, 'schluss'); await rundenende(page);
      const t = await page.evaluate((s) => LT.k4.heft.mappe().fertig.filter((x) => x.sorte === s)[0], sorte);
      c(t && JSON.stringify(t.teile) === JSON.stringify(teile) && t.plan[0] === 'erster Punkt', JSON.stringify(t && t.teile));
    });
    await teil('Vier fertige Texte: beide Abzeichen, vier Bücher im Regal, der Zwischenstand der Runde enthält keinen Text', async (c) => {
      const r = await page.evaluate(() => ({ bd: Object.keys((LT.progress.profile.k4 || {}).bd || {}), z: JSON.stringify(LT.store.get('zwischen', null)) + JSON.stringify(LT.progress.profile) }));
      c(r.bd.includes('autor') && r.bd.includes('textsorten'), r.bd.join());
      c(!/Igel|Glas um|Liebe Oma/.test(r.z), 'Text steht im Spielstand');
      await start(page); c((await page.$$('.sh-ruecken')).length === 4, 'Bücher im Regal');
    });
    add('keine Fehler in der Konsole (Ablauf)', !page.fehler.length, page.fehler.join(' | '));
    await page.context().close();
  }

  if (part === 'alltag') {
    const page = await oeffne(env, { viewport: VIEWS[1][1] });
    const mitte = 'Mitten im Wort hör';
    let id = '';
    await teil('Zurück mitten im Wort: gesichert; „Weitermachen?“ nennt Text und Schritt, „Zur Mappe“ geht auch', async (c) => {
      id = await lege(page, { teile: ['Es war Nacht.'], titel: 'Nachts', schritt: 4 });
      await start(page); await page.tap(`[data-text="${id}"]`); await schrittIst(page, 'Mitte');
      await tippe(page, '.sf-feld', mitte);
      await page.evaluate(() => { const z = document.querySelector('.topbar .btn-back, .topbar [aria-label*="urück"], .topbar button'); z.click(); });
      await page.waitForFunction(() => !LT.engine.current, null, FRIST);
      c((await page.evaluate((i) => LT.k4.heft.lies(i).teile[1], id)) === mitte, 'Text nach „Zurück“ weg');
      c(!(await page.evaluate(() => document.body.classList.contains('sf-tippt'))), 'Tippmodus bleibt an');
      await page.evaluate((x) => { LT.app.startGame(x, { from: 'area' }); }, ID); await page.waitForSelector('.weitermachen');
      const w = await page.$eval('.weitermachen', (n) => n.textContent);
      c(/„Nachts“, Schreiben: Mitte · 2 von 3/.test(w) && /Zur Mappe/.test(w) && !/Von vorn/.test(w), w);
      await page.tap('.wm-neu'); await page.waitForSelector('.sh-mappe');
    });
    await teil('Alle Schritte: zurück zu den Stichpunkten und wieder in die Mappe, nichts geht verloren', async (c) => {
      await start(page); await page.tap(`[data-text="${id}"]`); await schrittIst(page, 'Mitte');
      await weiter(page, 'weg'); await page.waitForSelector('.sh-ov'); await page.tap('[data-schritt="1"]'); await schrittIst(page, 'Stichpunkte');
      await weiter(page, 'weg'); await page.waitForSelector('.sh-ov'); await page.tap('[data-schritt="4"]'); await schrittIst(page, 'Mitte');
      c((await page.$eval('.sf-feld', (n) => n.value)) === mitte, 'Text weg');
      await weiter(page, 'weg'); await page.waitForSelector('.sh-ov'); await weiter(page, 'mappe'); await page.waitForSelector('.sh-mappe');
      // Feld geleert: Text lässt sich zurückholen
      const lang = 'Dieser Abschnitt ist lang genug, damit er sich zurückholen lässt.';
      const l = await lege(page, { teile: ['', lang], titel: 'Leeren', schritt: 4 });
      await start(page); await page.tap(`[data-text="${l}"]`); await schrittIst(page, 'Mitte');
      await page.tap('.sf-feld'); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await weiter(page, 'holen');
      c((await page.$eval('.sf-feld', (n) => n.value)) === lang, 'Zurückholen');
      await page.evaluate(() => LT.engine.stop()); await page.evaluate((i) => LT.k4.heft.loesche(LT.k4.heft.lies(i)), l);
    });
    await teil('Zeit um: Hinweis über dem Feld, Fokus und Schreibmarke bleiben; Schluss erst nach dem Satz, Text gesichert', async (c) => {
      await start(page); await page.tap(`[data-text="${id}"]`); await schrittIst(page, 'Mitte'); await page.tap('.sf-feld');
      await page.evaluate(() => { const f = document.querySelector('.sf-feld'); f.setSelectionRange(3, 3); window.__rest = LT.app.remainingSeconds; LT.app.remainingSeconds = () => 0; });
      await page.waitForSelector('.sh-zeit', FRIST);
      const r = await page.evaluate(() => { const f = document.activeElement; return [document.querySelector('.sh-zeit').textContent, f.classList.contains('sf-feld'), f.selectionStart]; });
      c(/Schreib den Satz noch fertig, alles ist gespeichert/.test(r[0]) && r[1] && r[2] === 3, r.join());
      const wo = await page.evaluate(() => { const z = document.querySelector('.sh-zeit').getBoundingClientRect(), s = document.querySelector('.stage').getBoundingClientRect(), f = document.querySelector('.sf-feld').getBoundingClientRect(); return [document.body.classList.contains('sf-tippt'), z.top >= s.top - 1 && z.bottom <= f.top && z.height > 20, Math.round(z.top)]; });
      c(wo[0] && wo[1], 'Meldung beim Tippen nicht im Bild: ' + wo);
      await page.keyboard.press('Control+End');
      const m = await page.evaluate(() => {
        const def = LT.games.schreibheft, f = document.querySelector('.sf-feld'), t = (x) => { f.value = x; f.dispatchEvent(new Event('input')); return def.mitten(); };
        return [t('Ein halber Sa'), t('Ein ganzer Satz.'), t('„Halt!“'), t('Und dann kam')].join();
      });
      c(m === 'true,false,false,true', 'mitten im Satz: ' + m);
      // Frist auf 4 Ticks: im halben Satz geht es höchstens noch einmal so lange weiter, danach ist Schluss
      const halb = await page.evaluate(() => new Promise((ok) => {
        LT.app.ruhigUeberzug = 4; let n = 0; const alt = LT.games.schreibheft.mitten; const da = () => !!LT.engine.current;
        LT.games.schreibheft.mitten = () => { n++; return alt(); };
        const uhr = setInterval(() => { const f = document.querySelector('.sf-feld'); if (f && n < 3) { f.value += ' x'; f.dispatchEvent(new Event('input')); } else if (f && n === 3) { window.__da = da(); f.value += ' Ende.'; f.dispatchEvent(new Event('input')); } if (!da()) { clearInterval(uhr); LT.games.schreibheft.mitten = alt; ok(n); } }, 300);
      }));
      c(halb >= 3 && await page.evaluate(() => window.__da), 'Runde endet mitten im Satz (' + halb + ')');
      const nach = await page.evaluate((i) => { LT.app.ruhigUeberzug = 300; LT.app.remainingSeconds = window.__rest; return LT.k4.heft.lies(i).teile[1]; }, id);
      c(/Ende\.$/.test(nach), 'Text nach dem Ende der Zeit: ' + nach);
    });
    await teil('Zeit um: Nach „Weiter“ endet die Runde, es kommt kein neuer Schritt; der nächste ist gemerkt', async (c) => {
      const z = await lege(page, { teile: [], titel: 'Zeitende', schritt: 3 });
      await start(page); await page.tap(`[data-text="${z}"]`); await schrittIst(page, 'Anfang');
      await page.evaluate(() => { window.__rest = LT.app.remainingSeconds; LT.app.remainingSeconds = () => 0; });
      await tippe(page, '.sf-feld', 'Ein Satz noch.'); await weiter(page);
      await page.waitForSelector('.round-end, .sh-ov, .sh-zeile', FRIST);
      const l = await rundenende(page).catch(() => 'kein Rundenende'); c(l === 'Du hast heute den Anfang geschrieben.', l);
      const t = await page.evaluate((i) => { LT.app.remainingSeconds = window.__rest; LT.engine.stop(); const x = LT.k4.heft.lies(i), r = x.schritt + x.teile[0]; LT.k4.heft.loesche(x); return r; }, z); c(t === '4Ein Satz noch.', t);
    });
    await teil('Zeit um oder Speicher voll: Auch der nächste Bildschirm baut sich auf und zeigt die Meldung', async (c) => {
      const z = await lege(page, { teile: ['Es war Nacht.', 'Ich ging los.', 'Alles war gut.'], titel: 'Meldung', schritt: 6 });
      await start(page); await page.tap(`[data-text="${z}"]`); await page.waitForSelector('[data-aendern="1"]');
      await page.evaluate(() => { window.__rest = LT.app.remainingSeconds; LT.app.remainingSeconds = () => 0; }); await page.waitForSelector('.sh-zeit', FRIST);
      await page.tap('[data-aendern="1"]');
      const da = await page.waitForSelector('.sf-feld', { timeout: 5000 }).catch(() => null);
      c(da, 'Zeit um: „Ändern“ öffnet kein Feld');
      c(await page.evaluate(() => !!document.querySelector('.sh-schreiben .sh-zeit')), 'Zeit um: keine Meldung über dem Feld');
      await page.evaluate(() => { LT.app.remainingSeconds = window.__rest; LT.engine.stop(); LT.k4.heft.blatt({ id: LT.k4.heft.mappe().texte.find((t) => t.titel === 'Meldung').id }).geheZu(3); });
      await start(page); await page.tap(`[data-text="${z}"]`); await page.waitForSelector('.sf-feld');
      await page.evaluate(() => { const a = window.__setz = Storage.prototype.setItem; Storage.prototype.setItem = function (k, w) { if (/texte/.test(k)) throw new DOMException('voll', 'QuotaExceededError'); return a.call(this, k, w); }; });
      await tippe(page, '.sf-feld', ' Es war dunkel.'); await page.waitForSelector('.sh-warn', FRIST);
      await weiter(page);
      c(await page.waitForFunction(() => document.querySelector('.sf-feld') && document.querySelector('.sf-feld').value === 'Ich ging los.' && document.querySelector('.sh-warn'), null, { timeout: 5000 }).catch(() => null), 'Speicher voll: Nach „Weiter“ fehlt der nächste Bildschirm oder die Warnung');
      const t = await page.evaluate((i) => { Storage.prototype.setItem = window.__setz; LT.engine.stop(); const x = LT.k4.heft.lies(i), r = x.teile[0]; LT.k4.heft.loesche(x); return r; }, z); c(t === 'Es war Nacht. Es war dunkel.', t);
    });
    await teil('Voller Speicher: Hinweis im Schritt, Text bleibt, „Als Textdatei sichern“ enthält ihn, danach wieder gesichert', async (c) => {
      await start(page); await page.tap(`[data-text="${id}"]`); await schrittIst(page, 'Mitte');
      await page.evaluate(() => { const alt = window.__alt = Storage.prototype.setItem; Storage.prototype.setItem = function (k, w) { if (/texte/.test(k)) throw new DOMException('voll', 'QuotaExceededError'); return alt.call(this, k, w); }; });
      await page.tap('.sf-feld'); await page.keyboard.press('Control+End'); await page.keyboard.type(' Passt nicht mehr.');
      await page.waitForSelector('.sh-warn', FRIST);
      c(await page.evaluate(() => document.querySelector('.sh-warn').getBoundingClientRect().top >= document.querySelector('.stage').getBoundingClientRect().top - 1), 'Speicherwarnung beim Tippen nicht im Bild');
      const [dl] = await Promise.all([page.waitForEvent('download', FRIST), weiter(page, 'datei')]);
      c(/Passt nicht mehr\./.test(fs.readFileSync(await dl.path(), 'utf8')) && dl.suggestedFilename() === 'nachts.txt', 'Textdatei ' + dl.suggestedFilename());
      await page.evaluate(() => LT.engine.stop());
      await start(page); c(!!(await page.$('.sh-mappe .sh-warn')), 'Mappe sagt nichts vom ungesicherten Text');
      await page.evaluate(() => { Storage.prototype.setItem = window.__alt; });
      await weiter(page, 'sichern'); await page.waitForFunction(() => !document.querySelector('.sh-warn'), null, FRIST);
      c(/Passt nicht mehr\.$/.test(await page.evaluate((i) => LT.k4.heft.lies(i).teile[1], id)), 'danach nicht gesichert');
    });
    await teil('Zwei Tabs schreiben am selben Abschnitt: beide Fassungen zur Wahl, „Beide untereinander“ behält beide', async (c) => {
      const k = await lege(page, { teile: ['Los.'], titel: 'Zwei Tabs', schritt: 4 });
      const B = await tab(env, page.context());
      for (const p of [page, B]) { await start(p); await p.tap(`[data-text="${k}"]`); await schrittIst(p, 'Mitte'); }
      await tippe(page, '.sf-feld', 'Aus Tab A.'); await tippe(B, '.sf-feld', 'Aus Tab B.');
      await page.evaluate(() => document.activeElement.blur()); await B.evaluate(() => document.activeElement.blur());
      await B.waitForFunction((i) => LT.k4.heft.lies(i).konflikte.length, k, FRIST);
      await weiter(B); await B.waitForSelector('[data-fassung]', FRIST); await frei(B);
      const f = await B.$$eval('.sh-fassung p', (l) => l.map((n) => n.textContent).sort().join('|'));
      c(f === 'Aus Tab A.|Aus Tab B.', f);
      await weiter(B, 'beide'); await schrittIst(B, 'Schluss');
      const t = await B.evaluate((i) => LT.k4.heft.lies(i).teile[1], k);
      c(/Aus Tab A\./.test(t) && /Aus Tab B\./.test(t), t);
      // im anderen Tab gelöscht, während er hier offen ist: zurück in die Mappe oder der Text bleibt ganz, nie ein Absturz
      await B.close(); await page.evaluate(() => LT.engine.stop());
    });
    await teil('Ohne ein Wort durchgetippt: gemerkte Wörter und Schritt bleiben, ins Regal kommt nichts Leeres', async (c) => {
      const vor = await page.evaluate(() => LT.k4.heft.mappe().fertig.length), trotzdem = async () => { await weiter(page); await page.waitForSelector('.overlay.ask'); await page.tap('.overlay.ask .p-btn:not(.light)'); await page.waitForFunction(() => !document.querySelector('.overlay')); };
      await start(page); await weiter(page, 'neu'); await frei(page); await page.tap('[data-sorte="ber"]'); await frei(page); await page.tap('[data-thema="ber.4"]').catch(() => page.tap('[data-thema]')); await schrittIst(page, 'Stichpunkte');
      await trotzdem(); await schrittIst(page, 'Ordnen'); await weiter(page); await rundenende(page);
      c(await page.evaluate(() => !LT.k4.heft.mappe().angefangen.some((t) => t.sorte === 'ber')), 'ganz ohne Inhalt steht schon ein Text im Heft');
      await page.tap('.round-again'); await schrittIst(page, 'Einleitung'); // nicht zurück zu den Stichpunkten
      await weiter(page, 'weg'); await page.waitForSelector('.sh-ov'); await page.tap('[data-schritt="2"]'); await schrittIst(page, 'Ordnen'); await page.tap('.sh-wort');
      const wort = await page.$eval('.sh-wort.is-an', (n) => n.dataset.wort);
      await reload(page); await start(page, true); await schrittIst(page, 'Ordnen');
      c((await page.$$eval('.sh-wort.is-an', (l) => l.map((n) => n.dataset.wort).join())) === wort, 'gemerktes Wort nach dem Neuladen weg');
      await weiter(page, 'weg'); await page.waitForSelector('.sh-ov'); await page.tap('[data-schritt="8"]'); await schrittIst(page, 'Rückblick'); await weiter(page, 'umschlag');
      await page.waitForSelector('.overlay.ask'); c(/steht noch nichts/.test(await page.$eval('.ask-text', (n) => n.textContent)), 'keine Rückfrage');
      await page.tap('.overlay.ask .p-btn:not(.light)'); await schrittIst(page, 'Einleitung');
      c(await page.evaluate((n) => { const H = LT.k4.heft, b = H.offen()[0]; b.geheZu(8); const r = b.weiter(true); b.geheZu(3); return r.leer === true && H.mappe().fertig.length === n; }, vor), 'leerer Text wurde fertig');
      await page.evaluate(() => { LT.engine.stop(); const H = LT.k4.heft; H.mappe().angefangen.filter((t) => t.sorte === 'ber').forEach((t) => H.loesche(t)); });
    });
    await teil('Zur Stelle: Weitertippen ersetzt nie ganze Sätze, die Stelle ist im Bild; Überschriebenes lässt sich zurückholen; bei offener Tastatur sind Wörter zu sehen', async (c) => {
      const lang = 'Wir liefen los. Der Weg war steinig. Papa pfiff ein Lied. '.repeat(8), ende = 'Ich sah mich um. Ich hielt die Luft an und wartete, bis alles still war. Dann kam Ben';
      const h = await lege(page, { teile: ['Es war Nacht.', lang + ende, 'Gut.'], titel: 'Stelle', schritt: 7, setze: { woerter: ['Plötzlich', 'rief'] } });
      for (const [nr, soll] of [['H1', 'Ben|x'], ['H3', 'x sah mich um. Ich hielt']]) {
        await start(page); await page.tap(`[data-text="${h}"]`); await schrittIst(page, 'Hinweise');
        await page.tap(`[data-hinweis="${nr}"] [data-act="stelle"]`); await page.waitForSelector('.sf-feld'); await frei(page);
        await page.waitForFunction(() => document.querySelector('.sf-feld').scrollTop > 60, null, FRIST).catch(() => c(false, nr + ': Stelle nicht im Bild'));
        await page.keyboard.type('x');
        const t = await page.$eval('.sf-feld', (f) => f.value);
        c(nr === 'H1' ? t === lang + ende + 'x' : t.endsWith(soll + ' die Luft an und wartete, bis alles still war. Dann kam Benx'), nr + ': nach einem Buchstaben steht da „…' + t.slice(-90) + '“');
        if (nr === 'H1') { await page.evaluate(() => LT.engine.stop()); continue; }
        await page.tap('[data-klappe="woerter"]'); await page.waitForSelector('.sh-klappe .sh-wort');
        const v = await page.evaluate(() => { const k = document.querySelector('.sh-klappe').getBoundingClientRect(); return [document.body.classList.contains('sf-tippt'), [...document.querySelectorAll('.sh-klappe .sh-wort')].filter((n) => { const r = n.getBoundingClientRect(); return r.top >= k.top && r.bottom <= k.bottom + 1; }).length]; });
        c(v[0] && v[1] >= 2, 'sichtbare Wörter bei offener Tastatur: ' + v);
        // das Feld ist jetzt niedriger: Die Schreibmarke bleibt im Bild, auch nach dem Einsetzen eines Worts am Ende
        await page.evaluate(() => { const f = document.querySelector('.sf-feld'); f.setSelectionRange(f.value.length, f.value.length); f.dispatchEvent(new Event('keyup')); f.scrollTop = 0; });
        await page.tap('.sh-klappe [data-wort="rief"]');
        const tief = await page.evaluate(() => { const f = document.querySelector('.sf-feld'); return [f.value.endsWith(' rief'), f.scrollHeight - f.clientHeight - f.scrollTop]; });
        c(tief[0] && tief[1] < 16, 'eingesetztes Wort nicht im Bild: ' + tief);
        await page.tap('[data-klappe="woerter"]'); await page.evaluate(() => new Promise((ok) => requestAnimationFrame(ok)));
        await page.evaluate(() => { document.querySelector('.sf-feld').scrollTop = 1e6; }); await page.tap('[data-klappe="woerter"]');
        c(await page.evaluate(() => { const f = document.querySelector('.sf-feld'); return f.scrollHeight - f.clientHeight - f.scrollTop < 16; }), 'Klappe auf: Schreibmarke rutscht aus dem Bild');
        // ein großes Stück markiert und überschrieben: zurückholen, und auch das wieder rückgängig
        const voll = await page.evaluate(() => { const f = document.querySelector('.sf-feld'); f.focus(); f.setSelectionRange(16, 200); return f.value; });
        await page.keyboard.type('Hm'); const kurz = await page.$eval('.sf-feld', (f) => f.value);
        c(kurz.length < voll.length - 100 && await page.isVisible('[data-act="holen"]'), '„Text zurückholen“ fehlt nach dem Überschreiben');
        await weiter(page, 'holen'); c((await page.$eval('.sf-feld', (f) => f.value)) === voll, 'Zurückholen'); await weiter(page, 'holen'); c((await page.$eval('.sf-feld', (f) => f.value)) === kurz, 'zurück zur neuen Fassung');
      }
      await page.evaluate((i) => { LT.engine.stop(); LT.k4.heft.loesche(LT.k4.heft.lies(i)); }, h);
    });
    await teil('Hinweise: höchstens fünf, „Zur Stelle“ markiert, „So lassen“ räumt weg, die richtige Schreibung erst auf Antippen', async (c) => {
      const h = await lege(page, { teile: ['Wir gingen los. dann kam vieleicht ein Hund', 'Es war warm. Es war hell. Es war schön.', 'Ende.'], titel: 'Hinweise', schritt: 7 });
      await start(page); await page.tap(`[data-text="${h}"]`); await schrittIst(page, 'Hinweise');
      const n = (await page.$$('.sh-hin')).length; c(n >= 4 && n <= 5, n + ' Hinweise');
      c(!/vielleicht/.test(await page.$eval('.sh-hinweise', (x) => x.textContent)), 'richtige Schreibung steht gleich da');
      await page.tap('[data-hinweis="H9"] [data-act="richtig"]'); c(/So schreibt man es: vielleicht/.test(await page.$eval('[data-hinweis="H9"]', (x) => x.textContent)), 'Schreibung zeigen');
      await page.tap('[data-hinweis="H9"] [data-act="stelle"]'); await page.waitForSelector('.sf-feld');
      const s = await page.evaluate(() => { const f = document.querySelector('.sf-feld'); return [document.activeElement === f, f.value.slice(f.selectionStart, f.selectionEnd)]; });
      c(s.join() === 'true,vieleicht', s.join()); await frei(page);
      await page.keyboard.type('vielleicht'); await weiter(page); await schrittIst(page, 'Hinweise');
      c(!(await page.$('[data-hinweis="H9"]')), 'verbesserte Stelle wird weiter gemeldet');
      await page.tap('[data-hinweis="H3"] [data-act="lassen"]'); c(!(await page.$('[data-hinweis="H3"]')), '„So lassen“');
      await page.evaluate(() => LT.engine.stop());
    });
    await teil('Löschen mit Rückfrage, Wiederherstellen aus der Sicherungsdatei', async (c) => {
      const datei = await page.evaluate(() => LT.profiles.exportFull(LT.profiles.activeId()));
      await start(page); const vor = (await page.$$('[data-text]')).length;
      await page.tap(`[data-weg="${id}"]`); await page.waitForSelector('.overlay.ask');
      await page.tap('.overlay.ask .p-btn.light'); await page.waitForFunction(() => !document.querySelector('.overlay')); c(!!(await page.$(`[data-text="${id}"]`)), '„Behalten“ löscht');
      await page.tap(`[data-weg="${id}"]`); await page.waitForSelector('.overlay.ask'); await page.tap('.overlay.ask .p-btn.danger');
      await page.waitForFunction((i) => !document.querySelector(`[data-text="${i}"]`), id, FRIST);
      c((await page.$$('[data-text]')).length === vor - 1, 'andere Texte fehlen auch');
      await page.evaluate((d) => { LT.engine.stop(); const P = LT.profiles; P.applyBackup(P.parseBackup(d)); }, datei);
      await start(page); c(!!(await page.$(`[data-text="${id}"]`)) && /Passt nicht mehr\./.test(await page.evaluate((i) => LT.k4.heft.lies(i).teile[1], id)), 'Text kommt nicht zurück');
    });
    await teil('Elternbereich: Karte zum Lesen und Sichern, ehrlicher Hinweis, keine Quote und keine Stufe', async (c) => {
      const x = await lege(page, { teile: [BOESE, 'Zeile eins\nZeile zwei'], titel: 'Für die Eltern ' + BOESE, fertig: true });
      await page.evaluate(() => { LT.engine.stop(); LT.progress.finishRound('schreibheft', { score: 1 }); LT.app.showParents('progress'); });
      const k = await page.$eval('[data-test="schreibheft"]', (n) => n.textContent);
      c(/bewertet sie nicht/.test(k) && /Keine KI/.test(k) && /Nennen Sie zuerst eine Stelle/.test(k) && /weiß, dass Sie/.test(k), k.slice(0, 200));
      await page.tap(`[data-lesen="${x}"]`); await page.waitForSelector('.sh-eltern');
      const l = await page.evaluate(() => { const o = document.querySelector('.sh-eltern'); return [o.textContent.includes('<img src=x'), !!o.querySelector('img, textarea, input, p b'), /Zeile eins\nZeile zwei/.test(o.textContent), window.__xss === 1]; });
      c(l.join() === 'true,false,true,false', 'Lesefenster ' + l); await page.tap('.sh-eltern .p-btn');
      const [dl] = await Promise.all([page.waitForEvent('download', FRIST), page.tap(`[data-datei="${x}"]`)]);
      c(/Zeile eins\nZeile zwei/.test(fs.readFileSync(await dl.path(), 'utf8')), 'Textdatei');
      const z = await page.evaluate(() => [Array.from(document.querySelectorAll('.p-progress tr')).filter((r) => /Mein Schreibheft/.test(r.textContent))[0].textContent, Array.from(document.querySelectorAll('.p-dran-liste li')).filter((r) => /Mein Schreibheft/.test(r.textContent))[0].textContent]);
      c(!/%|Stufe|\d \/ \d|sicher/.test(z.join()), z.join(' / '));
      const karte = await page.evaluate(() => { LT.app.screen = null; LT.app.showArea('deutsch4'); const k = Array.from(document.querySelectorAll('.game-card')).filter((n) => /Mein Schreibheft/.test(n.textContent))[0]; return [k.querySelectorAll('.crown, .level-pips i').length, !!LT.progress.profile.games.schreibheft.mastered]; });
      c(karte.join() === '0,false', 'Krone oder Stufenpunkte auf der Karte ' + karte);
    });
    await teil('Anmeldung, Mission und Dateien: nie „fertig geübt“, eigener Satz, keine Netzanfrage und nichts in die Konsole', async (c) => {
      const r = await page.evaluate(() => { const d = LT.games.schreibheft; return [d.ruhig, d.levels, d.rounds, d.ohneQuote, LT.fokus.selten(d), LT.k4s.missions.describe({ t: 'lang', g: 'schreibheft', n: 1 }).desc, LT.areaById('deutsch4').parent.includes('Die App bewertet sie nicht')]; });
      c(r.join('|') === 'true|1|3|true|false|Schreib eine Sitzung im Schreibheft. Dein Text bleibt gespeichert.|true', r.join('|'));
      ['schreibheft', 'heft-kern', 'heft-daten'].forEach((f) => { const s = fs.readFileSync(path.join(__dirname, '../../js/games/klasse4/' + f + '.js'), 'utf8'); c(!/\bfetch\s*\(|XMLHttpRequest|sendBeacon|console\.|innerHTML|insertAdjacent|html:/.test(s), f + '.js'); });
    });
    add('keine Fehler in der Konsole (Alltag)', !page.fehler.filter((f) => !/Quota|voll/.test(f)).length, page.fehler.join(' | '));
    await page.context().close();
  }

  if (part === 'layout') {
    const page = await oeffne(env, { viewport: VIEWS[0][1] });
    const G = groessen(page, VIEWS), S = '.sh-auf b, .sh-etappe, .sh-zeile, .sh-karte b, .sh-stich-t, .sh-umschlag, .sh-hin, .sh-ganz, .sh-klappe';
    const run = async (wo) => { await frei(page); await G.jede(wo, pruefe(S)); await G.jede(wo, KONTRAST.replace('.ss-wrap *', '.sh-wrap *')); };
    await teil('Layout: alle Bildschirme erreichbar aufgebaut', async (c) => {
      await start(page); await run('Mappe leer');
      const lang = 'Donnerstagnachmittagsspaziergang mit Großtante Margarete im Wald'.slice(0, 60), T = 'Plötzlich knackte es hinter uns, und mir stockte der Atem. dann war es vieleicht still. ';
      const ids = await page.evaluate(([titel, T]) => {
        const H = LT.k4.heft, mk = (s, th, u, fertig, n) => { const b = H.blatt({ sorte: s, thema: th }); H.planFelder(s, th).forEach((p) => b.tippe(p.feld, 'mit meiner Schwester und unserem Hund ganz hinten im dunklen Wald am alten See'.slice(0, 80))); [0, 1, 2].forEach((i) => b.tippe('t.' + i, T.repeat(n).trim())); b.tippe('titel', titel); b.setze({ umschlag: u, woerter: H.D.SORTEN[s].woerter[3][1].slice(0, 6) }); if (fertig) for (let i = 0; i < 9; i++) b.weiter(true); b.ende(); return b.id; };
        for (let i = 0; i < 9; i++) mk(['erz', 'ber', 'bes', 'bri'][i % 4], ['erz', 'ber', 'bes', 'bri'][i % 4] + '.' + i, [i % 8, i], true, 3);
        mk('ber', 'ber.2', [1, 1], false, 1);
        return ['erz', 'ber', 'bes', 'bri'].map((s) => mk(s, s + '.10', [5, 0], false, 5));
      }, [lang, T]);
      await start(page); await run('Mappe voll');
      await page.tap('.sh-ruecken'); await page.waitForSelector('.sh-buch'); await run('Buch, Umschlag'); await weiter(page, 'vor'); await run('Buch, Seite');
      // jede Seite blättern: am Ende steht der letzte Satz im Bild, keine Zeile fehlt
      for (const [name, v] of VIEWS) {
        await page.setViewportSize(v);
        const lies = () => page.evaluate(() => {
          const vor = document.querySelector('[data-act="vor"]'), blatt = document.querySelector('.sh-buchseite'), text = document.querySelector('.sh-buchtext');
          for (let i = 0; i < 80 && !vor.disabled; i++) vor.click();
          const g = document.createRange(), l = text.querySelector('p:last-child').firstChild; g.setStart(l, l.length - 5); g.setEnd(l, l.length);
          const a = g.getBoundingClientRect(), b = blatt.getBoundingClientRect();
          return [vor.disabled, a.left >= b.left && a.right <= b.right + 1 && a.top >= b.top && a.bottom <= b.bottom + 1, document.querySelector('.sh-nr').textContent];
        });
        let r = await lies(); // die neue Größe kommt mit dem nächsten resize an
        for (const bis = Date.now() + 3000; !(r[0] && r[1]) && Date.now() < bis;) r = await lies();
        c(r[0] && r[1], name + ': letzte Seite ' + r.join());
      }
      await page.setViewportSize(VIEWS[0][1]);
      await start(page); await weiter(page, 'neu'); await run('Textsorte'); await page.tap('[data-sorte="bes"]'); await run('Thema');
      const zu = async (id, n) => { await page.evaluate(([i, m]) => { LT.engine.stop(); const b = LT.k4.heft.blatt({ id: i }); b.geheZu(m); b.ende(); LT.fokus.zwischenstand.verwerfen('schreibheft'); }, [id, n]); await start(page); await page.tap(`[data-text="${id}"]`); await page.waitForSelector('.sh-kopf'); await frei(page); };
      for (const [k, id] of ids.entries()) { await zu(id, 1); await run('Plan ' + k); }
      await zu(ids[2], 2); await run('Ordnen');
      await zu(ids[3], 3); await run('Schreiben');
      for (const k of ['plan', 'woerter', 'beispiel']) { await page.tap(`[data-klappe="${k}"]`); await run('Klappe ' + k); }
      await weiter(page, 'weg'); await page.waitForSelector('.sh-ov');
      await G.jede('Alle Schritte', `(async () => { const p = document.querySelector('.sh-ov .panel'), bad = []; await Promise.all(document.getAnimations().filter((a) => p.parentElement.contains(a.effect.target) && a.effect.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))); [...p.querySelectorAll('button')].forEach((b) => { b.scrollIntoView({ block: 'center' }); const s = b.getBoundingClientRect(); if (s.height < 43.5 || s.left < 0 || s.right > innerWidth || s.top < -1 || s.bottom > innerHeight + 1) bad.push(LABEL + ' ' + b.textContent + [s.left, s.top, s.right, s.bottom].map(Math.round)); }); return bad; })()`);
      await zu(ids[0], 6); await run('Ziel'); await zu(ids[1], 7); await run('Hinweise'); await zu(ids[2], 8); await page.tap('[data-r="0n"]'); await run('Rückblick');
      await weiter(page, 'umschlag'); await page.waitForSelector('[data-farbe]'); await run('Umschlag'); await weiter(page, 'fertig'); await page.waitForSelector('.sh-schluss'); await run('Schluss');
      await page.evaluate(([i, t]) => { LT.engine.stop(); const M = LT.merge, s = LT.store.get('texte', null); LT.store.set('texte', M.texteSchreibe(s, { id: i, a: s.d[i].a, s: s.d[i].s, w: 'dfremd00.1', jetzt: Date.now(), felder: [{ feld: 't.1', text: t, g: {} }] }).st); }, [ids[3], ('Ganz anders geschrieben. ' + T).repeat(4).trim()]);
      await start(page); await page.tap(`[data-text="${ids[3]}"]`); await page.waitForSelector('.sh-fassung'); await run('Zwei Fassungen'); await weiter(page, 'beide'); await page.waitForSelector('.sh-kopf');
      G.ergebnis((name, b) => add(`Layout ${name}: 22 Bildschirme mit langem Inhalt: alles erreichbar, Ziele ≥ 44 px, Schrift ≥ 16 px, Kontrast, kein seitliches Rollen`, !b.length, b.length + ' Funde: ' + Array.from(new Set(b)).slice(0, 8).join(' | ')));

      // ---- Bildschirmtastatur ----
      await page.evaluate(() => { window.__tast = 0; const p = Object.getOwnPropertyDescriptor(VisualViewport.prototype, 'height').get; Object.defineProperty(window.visualViewport, 'height', { configurable: true, get() { return p.call(this) * (1 - window.__tast); } }); });
      const bild = () => page.evaluate(() => new Promise((r) => setTimeout(() => requestAnimationFrame(r), 800)));
      const messe = (wo, anteil, klappe) => page.evaluate(([w, a, k]) => {
        const g = innerHeight * a, st = document.querySelector('.stage').getBoundingClientRect(), out = [], f = document.activeElement;
        if (!f.classList.contains('sf-feld')) return [w + ': kein Feld mit Fokus'];
        if (!document.body.classList.contains('sf-tippt')) out.push(w + ': kein Tippmodus');
        const c = (n, name) => { const r = n.getBoundingClientRect(); if (r.top < Math.max(0, st.top) - 1 || r.bottom > g + 1) out.push(w + ': ' + name + ' verdeckt ' + [r.top, r.bottom, g].map(Math.round)); };
        c(f, 'Feld');
        document.querySelectorAll('.sh-schreiben .ss-knoepfe .ss-go, .sh-schreiben .sf-taste').forEach((n) => { if (n.offsetWidth) c(n, n.textContent); });
        if (k) c(document.querySelector('.sh-klappe'), 'Klappe');
        return out;
      }, [wo, anteil, klappe]);
      await zu(ids[0], 4);
      for (const [name, v] of VIEWS) {
        const b = [];
        await page.evaluate(() => { document.activeElement.blur(); window.__tast = 0; }); await page.setViewportSize(v); await bild();
        await page.tap('.sf-feld'); await bild(); b.push(...await messe('nicht gemeldet', 0.55));
        await page.tap('[data-klappe="woerter"]'); await bild(); b.push(...await messe('mit Wörtern', 0.55, true));
        await page.evaluate(() => { window.__tast = 0.45; window.visualViewport.dispatchEvent(new Event('resize')); }); await bild(); b.push(...await messe('gemeldet', 0.55, true));
        await page.tap('[data-klappe="woerter"]'); await page.keyboard.press('Control+End'); await page.keyboard.type(' Noch ein Satz.'); await bild(); b.push(...await messe('am Ende des Texts', 0.55));
        // Zeit um: Die Meldung steht beim Tippen im Bild (Handy quer: kurz neben den Zeichentasten), Feld und Knöpfe bleiben
        await page.evaluate(() => { window.__zeit = LT.app.remainingSeconds; LT.app.remainingSeconds = () => 0; }); await page.waitForSelector('.sh-zeit', { state: 'attached' }); await bild(); b.push(...await messe('Zeit um', 0.55));
        b.push(...await page.evaluate(() => { const n = [...document.querySelectorAll('.sh-zeit, .sh-kurz')].filter((x) => x.offsetHeight && x.textContent), t = document.querySelector('.stage').getBoundingClientRect().top; return n.length === 1 && n.every((x) => { const r = x.getBoundingClientRect(); return r.top >= Math.max(0, t) - 1 && r.bottom <= innerHeight * 0.55 + 1; }) ? [] : ['Zeit um: Meldung nicht im Bild ' + n.map((x) => x.className + Math.round(x.getBoundingClientRect().top))]; }));
        await page.evaluate(() => { LT.app.remainingSeconds = window.__zeit; }); await page.waitForFunction(() => !document.querySelector('.sh-zeit'));
        await page.evaluate(() => { document.activeElement.blur(); window.__tast = 0; }); await bild();
        if (await page.evaluate(() => document.body.classList.contains('sf-tippt'))) b.push('Tippmodus bleibt an');
        await page.tap('.sf-feld'); await page.setViewportSize({ width: v.width, height: Math.round(v.height * 0.55) }); await bild(); b.push(...await messe('kleineres Fenster', 1));
        add(`Tastatur ${name}: Feld, Klappe, Zeichentasten und Knöpfe bleiben sichtbar`, !b.length, b.slice(0, 6).join(' | '));
      }
      c(/Noch ein Satz\.$/.test(await page.$eval('.sf-feld', (n) => n.value)), 'Text nach dem Umstellen der Größe weg');
    });
    add('keine Fehler in der Konsole (Layout)', !page.fehler.length, page.fehler.join(' | '));
    await page.context().close();
  }
  return out;
};
