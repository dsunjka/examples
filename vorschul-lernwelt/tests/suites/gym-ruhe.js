/* ==========================================================================
   Stationsrahmen (js/games/gym/_rahmen.js): Ruhe nach einem Fehler und die Karte hinter „Erklärung“ – für ALLE Stationen. Job gym-ruhe:
   node tests/smoke.js --suite=gym --job=gym-ruhe

   - Doppeltipp: Der zweite Tipp eines Doppeltipps auf „Fertig“ (und ein zweites oder gehaltenes Enter) darf „Weiter“ nicht auslösen, sonst sieht
     das Kind die Lösung nie. Geprüft wird im selben Augenblick, in dem „Weiter“ erscheint, also unabhängig von der Geschwindigkeit.
   - Erst danach geht „Weiter“ mit einem echten Tipp und mit Enter.
   - Eine zweite Abgabe im Augenblick des Tipps zählt nicht (Enter im Zahlenfeld kommt an der Sperre für Berührungen vorbei), nach der Ruhe schon.
   - „Richtig!“ bleibt stehen, bis die Aufgabe geht.
   - „Erklärung“ zeigt in „Gemischt“ die Karte der Fertigkeit, die gerade dran ist.
   ========================================================================== */
const path = require('path');
const { res, kid, open } = require('./profiles-lib');
const ROOT = path.resolve(__dirname, '..', '..');
const SETTINGS_K4 = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };

module.exports = async function gymRuhe(env) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Stationsrahmen: ' + name, ok, reason));
  const page = await open(env, { picked: true, viewport: { width: 390, height: 844 }, local: { profile: kid(5, { name: 'Lea', settings: SETTINGS_K4 }) } });
  await page.addScriptTag({ path: path.join(ROOT, 'tests/lib/gym-beispiel.js') });
  // Abgeben ohne Bedienung: Jede Aufgabenart reicht ihre Schnittstelle zum Rahmen hier durch
  await page.evaluate(() => {
    Object.values(LT.gym.types).forEach((t) => { const w = t.widget; t.widget = function (task, api) { window.__api = api; return w.apply(this, arguments); }; });
  });
  const ids = await page.evaluate(() => Object.keys(LT.gym.stations));

  const ruhe = [], karte = [], wechsel = [], gesehen = new Set(), richtig = [], doppelt = [];
  let geprueft = 0, zweimal = 0, richtigZahl = 0;
  for (const id of ids) {
    const wo = id + ': ';
    try {
      await page.evaluate((x) => { LT.gym.now = null; LT.ui.gateReset(); LT.app.screen = null; LT.test.start(x); }, id);
      await page.waitForSelector('.gy-pick');
      await page.click('.k4-mix');
      await page.waitForSelector('.gy-card');
      const vorweg = await page.evaluate((x) => [document.querySelector('.gy-card-title').textContent, LT.gym.stations[x].card.title], id);
      if (LTtext(vorweg[0]) !== LTtext(vorweg[1])) karte.push(wo + 'vor „Gemischt“ steht nicht die Karte der Station: ' + vorweg[0]);
      await page.waitForFunction(() => !document.querySelector('.k4-settling'));
      await page.click('.gy-card [data-act="start"]');
      await page.waitForFunction(() => LT.gym.now && document.querySelector('.gy-wrap'));

      // ---- „Erklärung“: mehrere Aufgaben, damit verschiedene Fertigkeiten drankommen
      for (let i = 0; i < 3; i++) {
        await page.waitForFunction(() => !document.querySelector('.k4-settling'));
        await page.click('.gy-wrap [data-act="card"]');
        const k = await page.evaluate((x) => {
          const def = LT.gym.stations[x], s = def.skills.find((y) => y.id === LT.gym.now.task.skill), soll = s.card || def.card;
          const probe = document.createElement('div');
          LT.gym.rich(soll.title).forEach((n) => probe.append(n));
          return { ist: document.querySelector('.gy-card-title').textContent, soll: probe.textContent, skill: s.id, eigene: !!s.card };
        }, id);
        if (k.ist !== k.soll) karte.push(`${wo}${k.skill} zeigt „${k.ist}“ statt „${k.soll}“`);
        gesehen.add(k.skill + (k.eigene ? '' : ' (allgemein)'));
        await page.waitForFunction(() => !document.querySelector('.k4-settling'));
        await page.click('.gy-card [data-act="start"]');
        if (i === 2) break;
        await page.evaluate(() => { window.__prev = LT.gym.now.task; });
        await page.waitForFunction(() => !document.querySelector('.k4-settling'));
        await page.evaluate(() => {
          // jede Änderung an der Rückmeldung mitschreiben, solange die Aufgabe da ist: also unabhängig von der Geschwindigkeit
          const fb = document.querySelector('.gy-wrap .gy-fb'), l = (window.__fb = []);
          new MutationObserver(() => { if (fb.isConnected) l.push((/is-\w+/.exec(fb.className) || ['leer'])[0] + ' ' + fb.textContent); }).observe(fb, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden', 'style'] });
          window.__api.submit(LT.gym.types[LT.gym.now.task.type].solution(LT.gym.now.task));
        });
        await page.waitForFunction(() => LT.gym.now.task !== window.__prev && document.querySelector('.gy-wrap'));
        const fb = await page.evaluate(() => window.__fb);
        richtigZahl++;
        if (!fb.length || fb.some((x) => x !== 'is-ok Richtig!')) richtig.push(`${wo}${k.skill}: ${JSON.stringify(fb)}`);
      }

      // ---- falsch bis zur Lösung; der Beobachter spielt im Augenblick des Erscheinens den zweiten Tipp und das zweite Enter
      const r = await page.evaluate(() => new Promise((fertig) => {
        const G = LT.gym, t = G.now.task, wrap = document.querySelector('.gy-wrap'), falsch = G.types[t.type].wrong(t), o = { tipp: null };
        const zu = (n) => getComputedStyle(n).pointerEvents === 'none';
        const beob = new MutationObserver(() => {
          const fb = wrap.querySelector('.gy-fb.is-tip');
          if (fb && !o.tipp) {
            o.tipp = zu(wrap.querySelector('.gy-side').firstElementChild || wrap.querySelector('.gy-side')) ? 'ruhig' : 'offen';
            const vorher = window.__api.ctx.wrongCount;
            window.__api.submit(falsch); // zweite Abgabe im selben Augenblick
            o.sofort = window.__api.ctx.wrongCount - vorher;
            setTimeout(gib, 600);
          }
          const n = wrap.querySelector('.gy-foot > button');
          if (!n) return;
          beob.disconnect();
          const q = n.getBoundingClientRect(), ziel = document.elementFromPoint(q.left + q.width / 2, Math.min(q.top + q.height / 2, innerHeight - 2));
          o.weiter = zu(n) ? 'ruhig' : 'offen';
          o.trifft = !!ziel && (ziel === n || n.contains(ziel));
          const taste = (mehr) => { const e = new KeyboardEvent('keydown', Object.assign({ key: 'Enter', bubbles: true, cancelable: true }, mehr)); n.dispatchEvent(e); return e.defaultPrevented; };
          o.enter = taste({});
          // nach der Ruhe: gehaltenes Enter weiter nicht, ein neues schon
          const w = setInterval(() => { if (wrap.querySelector('.gy-foot.k4-settling') || (o.weiter === 'offen' && !(o.runden = (o.runden || 0) + 1 > 40))) return; clearInterval(w); o.gehalten = taste({ repeat: true }); o.danach = taste({}); o.wiederOffen = !zu(n); o.da = document.body.contains(n); fertig(o); }, 20);
        });
        beob.observe(wrap, { childList: true, subtree: true, attributes: true });
        let mal = 0;
        const gib = () => { if (mal++ < 4 && !wrap.querySelector('.gy-foot')) window.__api.submit(falsch); };
        gib();
        setTimeout(() => fertig(Object.assign(o, { zeit: true, typ: t.type, fb: wrap.querySelector('.gy-fb').textContent.slice(0, 80) })), 20000);
      }));
      const gut = !r.zeit && (r.tipp === null || r.tipp === 'ruhig') && r.weiter === 'ruhig' && !r.trifft && r.enter && r.gehalten && !r.danach && r.wiederOffen && r.da;
      if (!gut) ruhe.push(wo + JSON.stringify(r));
      if (r.tipp) { zweimal++; if (r.sofort !== 0) doppelt.push(id); }
      geprueft++;
      // ---- danach führt „Weiter“ weiter: abwechselnd ein echter Tipp und die Tastatur
      await page.evaluate(() => { window.__prev = LT.gym.now.task; });
      if (geprueft % 2) await page.click('.gy-foot [data-act="next"]'); else { await page.focus('.gy-foot [data-act="next"]'); await page.keyboard.press('Enter'); }
      await page.waitForFunction(() => LT.gym.now.task !== window.__prev, null, { timeout: 8000 }).catch(() => wechsel.push(wo + '„Weiter“ führt nicht weiter'));
    } catch (e) { ruhe.push(wo + String((e && e.message) || e).split('\n').slice(0, 2).join(' ')); }
  }
  add(`${geprueft} Stationen: Nach dem letzten Fehler nehmen „Weiter“ (Tipp und Enter) und nach dem ersten die Antworten einen Moment nichts an, danach schon`, !ruhe.length && geprueft === ids.length && ids.length >= 12, ruhe.length + ' ' + ruhe.join(' | '));
  add(`nach dem ersten Fehler zählt eine sofortige zweite Abgabe nicht (${zweimal} Stationen mit zweitem Versuch)`, zweimal >= ids.length / 2 && !doppelt.length, 'zählt sofort: ' + doppelt.join());
  add(`„Richtig!“ bleibt stehen, bis die nächste Aufgabe kommt (${richtigZahl} Antworten)`, !richtig.length && richtigZahl >= ids.length * 2, richtig.length + ' ' + richtig.slice(0, 5).join(' | '));
  add('„Weiter“ führt danach mit einem Tipp und mit Enter zur nächsten Aufgabe', !wechsel.length, wechsel.join(' | '));
  add(`„Gemischt“: vorweg die Karte der Station, „Erklärung“ zeigt die Karte der laufenden Fertigkeit (${gesehen.size} Fertigkeiten gesehen)`, !karte.length && gesehen.size >= ids.length, karte.length + ' ' + karte.join(' | '));
  const ohne = await page.evaluate(() => Object.values(LT.gym.stations).flatMap((d) => d.skills.filter((s) => { const c = s.card || d.card; return !(c && c.title && (c.text || []).length); }).map((s) => s.id)));
  add('jede Fertigkeit hat eine Karte (eigene oder die der Station)', !ohne.length, ohne.join());
  await page.context().close();
  return out;
};
/** Vergleich ohne Auszeichnung (Fett, gestapelte Brüche) */
const LTtext = (s) => String(s).replace(/[*_{}\/\s]/g, '');
