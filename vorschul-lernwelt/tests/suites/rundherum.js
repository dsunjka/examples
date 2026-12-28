/* ==========================================================================
   Rund um die Spiele, altersgemäß ab Klasse 4 (node tests/smoke.js --suite=klasse4 --job=rundherum):
   Lernstufe unter dem Alter, Lesekind-Einstellungen beim Umstellen, Tagesabenteuer ohne Testfreigabe, Elternbereich, Malwerkstatt, Sammlung, Pause, Zeitlimit.
   Zu jeder Änderung auch die Gegenprobe: Kita und Klasse 1 bleiben, wie sie waren.
   ========================================================================== */
const path = require('path');
const { res, kid, entry, registry, open, reload } = require('./profiles-lib');
const teile = require('../lib/teile');

const TAG = 86400000;
const K4 = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const KITA = { stage: 'vorschule', dailyLimit: 30, breakMinutes: 15 };
const wer = (id, name, tier, age, t) => Object.assign(entry(id, name, tier, t), age ? { age } : {});
const einKind = (age, settings, extra) => ({ profile: kid(7, Object.assign({ name: 'Mia', settings }, extra)), profiles: registry([wer('p1', 'Mia', '🦊', age, 1)]) });

const TEILE = {
  // Abschnitte in der Reihenfolge der Datei (siehe tests/lib/teile.js)
  stufe: [1, 2, 3, 4, 5, 6, 7, 8, 9],
  abenteuer: [10, 11, 12],
  eltern: [13, 14, 15],
  titel: [16],
  karte: [17],
};

module.exports = (teil) => async function rundherum(env) {
  const gehoert = teile(TEILE, teil);
  const out = [];
  const add = (name, ok, reason) => out.push(res('Rundherum: ' + name, ok, typeof reason === 'string' ? reason : JSON.stringify(reason)));

  /* ======================= Lernstufe unter dem Alter ======================= */
  if (gehoert(1)) {
    const page = await open(env, { picked: true, local: einKind(6, KITA) });
    const R = await page.evaluate(() => {
      const Pr = LT.profiles, P = LT.progress, o = {};
      for (let a = 0; a <= 14; a++) ['vorschule', 'klasse1', 'klasse4', 'klasse5'].forEach((s) => {
        const e = { id: 'p1', age: a };
        P.setSetting('stage', s);
        const h = Pr.stufeZuNiedrig(e);
        if (h) o[a + ' ' + h.ist] = h.soll;
      });
      return o;
    });
    const soll = {};
    [7, 8].forEach((a) => { soll[a + ' vorschule'] = 'klasse1'; });
    for (let a = 9; a <= 14; a++) { soll[a + ' vorschule'] = 'klasse4'; soll[a + ' klasse1'] = 'klasse4'; }
    const norm = (o) => Object.keys(o).sort().map((k) => k + '→' + o[k]).join();
    add('Gemeldet wird nur eine Lernstufe unter dem Alter (3 bis 6 Jahre, ohne Alter und höher Eingestellte nie)', norm(R) === norm(soll), R);
    await page.context().close();
  }
  if (gehoert(2)) {
    // Der Sechsjährige mit Vorschule: nirgends ein Zeichen
    const page = await open(env, { picked: true, local: einKind(6, KITA) });
    const r = await page.evaluate(() => {
      LT.app.showHome();
      const b = document.querySelector('.topbar .eltern-punkt');
      LT.app.showParents();
      return { punkt: !!b, karte: !!document.querySelector('.p-stufe, [data-stufe-kind]') };
    });
    add('6 Jahre mit Vorschule: kein Punkt am 🔒, keine Karte', !r.punkt && !r.karte, r);
    await page.context().close();
  }
  if (gehoert(3)) {
    const page = await open(env, { picked: true, local: einKind(10, Object.assign({}, KITA, { stage: 'klasse1' })) });
    const start = await page.evaluate(() => {
      LT.app.showHome();
      const p = document.querySelector('.eltern-punkt'), k = p && p.closest('button');
      return { punkt: !!p, anim: p ? getComputedStyle(p).animationName : '', label: k ? k.getAttribute('aria-label') : '', stage: LT.progress.stage() };
    });
    const karte = () => page.evaluate(() => {
      LT.app.showParents();
      const c = document.querySelector('.p-stufe');
      return { da: !!c, erste: !!c && c.parentElement.firstElementChild === c, text: c ? c.textContent : '', knoepfe: c ? [...c.querySelectorAll('button')].map((b) => b.textContent).join('|') : '' };
    });
    const k1 = await karte();
    add('10 Jahre auf Klasse 1: stiller Punkt am 🔒, umgestellt wird nichts von selbst', start.punkt && start.anim === 'none' && /Eltern/.test(start.label) && start.stage === 'klasse1', start);
    add('Karte steht ganz oben im Überblick, nennt Kind, Alter, Stufe, was sich ändert und das Tageslimit', k1.erste && k1.text.includes('Mia ist 10, spielt aber auf Lernstufe Klasse 1') && k1.text.includes('Tageslimit 45 Minuten (bisher 30 Minuten)') && k1.text.includes('Vorlesen nur auf Tipp') && k1.knoepfe === 'So lassen|Auf Klasse 4 umstellen', k1);
    // „So lassen“: gemerkt je Alter, auch nach Neuladen, Zusammenführen und Import
    await page.click('[data-stufe=lassen]');
    const nach = await karte();
    await reload(page);
    const neu = await karte();
    const text = await page.evaluate(() => LT.progress.exportJSON());
    const M = require(path.join(__dirname, '../../js/core/merge.js'));
    const eigen = JSON.parse(text), alt = JSON.parse(text);
    delete alt.settings.stufeOk; delete alt.settingsT.stufeOk;
    const m = [M.profile(eigen, alt), M.profile(alt, eigen)].map((x) => x.settings.stufeOk);
    await page.evaluate((t) => { LT.progress.reset(); LT.progress.importJSON(t); }, text);
    const imp = await karte();
    add('„So lassen“ gilt für dieses Alter: nach Neuladen, Zusammenführen zweier Geräte und Import', !nach.da && !neu.da && m.join() === '10,10' && !imp.da, [nach.da, neu.da, m, imp.da]);
    // Neues Alter in der Kinderkarte: dieselbe Frage; Escape entscheidet nichts
    await page.evaluate(() => LT.app.showParents('settings'));
    await page.selectOption('[data-kid-age="p1"]', '11');
    await page.waitForSelector('.stufe-frage');
    const frage = await page.evaluate(() => document.querySelector('.stufe-frage').textContent);
    await page.keyboard.press('Escape');
    const weg = await page.evaluate(() => ({ zu: !document.querySelector('.stufe-frage'), stage: LT.progress.stage() }));
    const k2 = await karte();
    add('Alter ändern: dasselbe Angebot als Dialog; Escape stellt nichts um, die Karte bleibt', frage.includes('Mia ist 11') && frage.includes('Auf Klasse 4 umstellen') && weg.zu && weg.stage === 'klasse1' && k2.da, [frage, weg, k2.da]);
    // Umstellen
    const vor = await page.evaluate(() => LT.progress.profile.stars);
    await page.click('[data-stufe=um]');
    const um = await page.evaluate((K) => { const s = LT.progress.settings(); return { falsch: Object.keys(K).filter((k) => s[k] !== K[k]), stars: LT.progress.profile.stars, da: !!document.querySelector('.p-stufe'), titel: !!document.querySelector('.p-kpi') }; }, K4);
    const punkt = await page.evaluate(() => { LT.app.showHome(); return !!document.querySelector('.eltern-punkt'); });
    add('„Auf Klasse 4 umstellen“ setzt die vollen Lesekind-Einstellungen, Sterne bleiben, Karte und Punkt sind weg', !um.falsch.length && um.stars === vor && !um.da && um.titel && !punkt, [um, vor, punkt]);
    await page.context().close();
  }
  if (gehoert(4)) {
    // 7 Jahre mit Vorschule: nur die Lernstufe, Zeiten bleiben
    const page = await open(env, { picked: true, local: einKind(7, KITA) });
    const t = await page.evaluate(() => { LT.app.showParents(); return document.querySelector('.p-stufe').textContent; });
    await page.click('[data-stufe=um]');
    const s = await page.evaluate(() => { const x = LT.progress.settings(); return [x.stage, x.dailyLimit, x.breakMinutes, x.speechMode]; });
    add('7 Jahre auf Vorschule: angeboten wird Klasse 1, geändert nur die Lernstufe', /Auf Klasse 1 umstellen/.test(t) && /Tageslimit bleiben/.test(t) && s[0] === 'klasse1' && s[1] === 30 && s[2] === 15 && s[3] !== 'tap', [t, s]);
    await page.context().close();
  }
  if (gehoert(5)) {
    // Der Sohn spielt gerade, die Schwester steht falsch: Zeile im Elternbereich, kein Zeichen auf seiner Karte
    const page = await open(env, { picked: true, local: { profile: kid(3, { name: 'Ben', settings: KITA }), 'p:p2:profile': kid(5, { name: 'Mia', settings: Object.assign({}, KITA, { stage: 'klasse1' }) }), profiles: registry([wer('p1', 'Ben', '🐻', 6, 1), wer('p2', 'Mia', '🦊', 10, 2)]) } });
    const zeile = (tab) => page.evaluate((x) => { LT.app.showParents(x); const z = document.querySelectorAll('[data-stufe-kind]'); return [...z].map((n) => n.dataset.stufeKind + ':' + n.textContent).join(); }, tab);
    const punkt = await page.evaluate(() => { LT.app.showHome(); return !!document.querySelector('.eltern-punkt'); });
    const a = await zeile('overview'), b = await zeile('settings');
    await page.click('[data-stufe-lassen=p2]');
    const c = await page.evaluate(() => ({ weg: !document.querySelector('[data-stufe-kind]'), ok: LT.store.getFor('p2', 'profile').settings.stufeOk, t: LT.store.getFor('p2', 'profile').settingsT.stufeOk > 0, sterne: LT.store.getFor('p2', 'profile').stars, eigen: LT.progress.settings().stufeOk }));
    add('Kind, das gerade nicht spielt: Hinweis im Überblick und in der Kinderliste, kein Punkt beim Geschwisterkind; „So lassen“ schreibt nur in dessen Spielstand', !punkt && /^p2:Mia ist 10/.test(a) && /^p2:Mia ist 10/.test(b) && c.weg && c.ok === 10 && c.t && c.sterne === 5 && c.eigen === undefined, [punkt, a, b, c]);
    await page.context().close();
  }

  if (gehoert(6)) {
    // Mit Konto (nur das spielende Kind wird abgeglichen): Die Zeile nennt den Stand dieses Geräts, statt das Kind für falsch eingestellt zu erklären
    const page = await open(env, { picked: true, local: { profile: kid(3, { name: 'Ben', settings: KITA }), 'p:p2:profile': kid(5, { name: 'Mia', settings: Object.assign({}, KITA, { stage: 'klasse1' }) }), profiles: registry([wer('p1', 'Ben', '🐻', 6, 1), wer('p2', 'Mia', '🦊', 10, 2)]) } });
    const t = await page.evaluate(() => { const alt = LT.cloud.available; LT.cloud.available = () => true; const z = LT.profilesUI.stufeZeilen(() => {})[0].textContent; LT.cloud.available = alt; return z; });
    add('Mit Konto: Hinweis zum Geschwisterkind gilt ausdrücklich für dieses Gerät und nennt den Wechsel als Lösung', /^Auf diesem Gerät steht Mia \(10 Jahre\) noch auf Lernstufe Klasse 1\. Wurde das auf einem anderen Gerät schon umgestellt, genügt es, einmal zu Mia zu wechseln\./.test(t) && !/bekommt deshalb/.test(t), t);
    await page.context().close();
  }
  if (gehoert(7)) {
    // Kleines Handy: Alter ändern wirft nicht an den Seitenanfang, und keine Kurzmeldung liegt über der Frage
    const page = await open(env, { picked: true, viewport: { width: 320, height: 568 }, local: { profile: kid(3, { name: 'Ben', settings: KITA }), 'p:p2:profile': kid(5, { name: 'Mia', settings: Object.assign({}, KITA, { stage: 'klasse1' }) }), profiles: registry([wer('p1', 'Ben', '🐻', 6, 1), wer('p2', 'Mia', '🦊', 8, 2)]) } });
    await page.evaluate(() => { LT.app.showParents('settings'); });
    const alter = async (id, n) => {
      await page.evaluate((x) => { document.querySelector('[data-kid-age="' + x + '"]').scrollIntoView({ block: 'center' }); document.querySelector('.kids-card').dataset.alt = '1'; }, id);
      await page.selectOption(`[data-kid-age="${id}"]`, n);
      return page.evaluate((x) => {
        const sicht = (n) => { if (!n) return null; const r = n.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
        return { neu: !document.querySelector('.kids-card').dataset.alt, zeile: sicht(document.querySelector('.kids-card [data-stufe-kind="' + x + '"]')), wahl: sicht(document.querySelector('[data-kid-age="' + x + '"]')), frage: !!document.querySelector('.stufe-frage'), toast: [...document.querySelectorAll('.toast')].map((n) => n.textContent).join('|') };
      }, id);
    };
    const gleich = await alter('p2', '7'), tief = await alter('p2', '10'), weg = await alter('p2', '8');
    add('Alter eines nicht spielenden Kindes: ohne Hinweis kein Neuaufbau; kommt oder geht der Hinweis, bleibt die Stelle im Bild', !gleich.neu && gleich.wahl && tief.neu && tief.zeile === true && weg.neu && weg.zeile === null && weg.wahl, [gleich, tief, weg]);
    await page.waitForFunction(() => !document.querySelector('.toast'), null, { timeout: 8000 });
    const eigen = await alter('p1', '9');
    add('Alter des spielenden Kindes unter dem Alter: nur die Frage, keine Kurzmeldung darüber', eigen.frage && !eigen.toast, eigen);
    await page.context().close();
  }
  if (gehoert(8)) {
    // Schon früher von Hand auf Klasse 4 gestellt: einmalige Karte, solange die Hilfen für Nichtleser auf den Startwerten stehen
    const lage = (page) => page.evaluate(() => { LT.app.showParents('overview'); const c = document.querySelector('.p-lesekind'), s = LT.progress.settings(); return { text: c ? c.textContent : '', stufe: !!document.querySelector('.p-stufe'), werte: [LT.progress.stage(), s.speechMode, s.showText, s.demoFirst, s.wordIntro, s.previewTap, s.dailyLimit].join() }; });
    const a = await open(env, { picked: true, local: einKind(10, { stage: 'klasse4' }) });
    const vor = await lage(a);
    await a.click('[data-lesekind=lassen]');
    const gelassen = await lage(a);
    await reload(a);
    const neu = await lage(a), t = await a.evaluate(() => LT.progress.profile.settingsT.lesekindOk > 0);
    add('Früher auf Klasse 4 gestellt, Hilfen für Nichtleser noch an: Karte im Überblick; „So lassen“ ändert nichts und gilt auch nach dem Neuladen', /Mia spielt auf Lernstufe Klasse 4/.test(vor.text) && /Vorlesen nur auf Tipp/.test(vor.text) && !vor.stufe && !gelassen.text && gelassen.werte === vor.werte && !neu.text && t, [vor, gelassen, neu, t]);
    await a.context().close();
    const b = await open(env, { picked: true, local: einKind(10, { stage: 'klasse4', jahrgang: 'klasse5' }) });
    await lage(b); await b.click('[data-lesekind=um]');
    const um = await lage(b);
    await b.evaluate(() => LT.progress.setSetting('speechMode', 'auto')); // danach von Eltern gewollt
    const gewollt = await lage(b);
    add('… „Übernehmen“ setzt alle Werte, Klasse 5 bleibt; selbst eingestellte Werte werden nicht gemeldet', um.werte === 'klasse5,tap,true,false,false,false,45' && !um.text && !gewollt.text, [um, gewollt]);
    await b.context().close();
    const still = [];
    for (const s of [KITA, Object.assign({}, KITA, { stage: 'klasse1' }), K4]) { const c = await open(env, { picked: true, local: einKind(s === K4 ? 10 : 6, s) }); still.push((await lage(c)).text); await c.context().close(); }
    add('… keine Karte in Vorschule, Klasse 1 und mit vollen Lesekind-Einstellungen', still.join('') === '', still);
  }

  /* ======================= Auswahl „Lernstufe“ ======================= */
  if (gehoert(9)) {
    const page = await open(env, { picked: true, local: einKind(0, Object.assign({}, KITA, { stage: 'klasse1', previewTap: true })) });
    const stufe = (s) => page.evaluate((x) => {
      LT.app.showParents('settings');
      const sel = [...document.querySelectorAll('.parents select')].find((n) => [...n.options].some((o) => o.value === 'klasse4') && [...n.options].some((o) => o.value === 'vorschule'));
      sel.value = x; sel.dispatchEvent(new Event('change'));
      const d = document.querySelector('.overlay.ask');
      return d ? d.textContent : '';
    }, s);
    const knopf = (t) => page.evaluate((x) => [...document.querySelectorAll('.overlay.ask button')].find((b) => b.textContent === x).click(), t);
    const kita = await stufe('vorschule'), kl1 = await stufe('klasse1');
    const f1 = await stufe('klasse4');
    await knopf('Nur die Lernstufe');
    const nein = await page.evaluate(() => { const s = LT.progress.settings(); return [s.stage, s.speechMode, s.previewTap, s.dailyLimit]; });
    const karte = await page.evaluate(() => { LT.app.showParents('overview'); return !!document.querySelector('.p-lesekind'); });
    await stufe('klasse1');
    await stufe('klasse5');
    await knopf('Übernehmen');
    await page.waitForFunction(() => LT.progress.settings().speechMode === 'tap');
    const ja = await page.evaluate(() => { const s = LT.progress.settings(); return [LT.progress.stage(), s.speechMode, s.previewTap, s.demoFirst, s.wordIntro, s.dailyLimit, s.breakMinutes]; });
    const danach = await stufe('klasse4');
    add('Lernstufe von Hand auf Klasse 4: fragt nach den Lesekind-Einstellungen und nennt sie; „Nur die Lernstufe“ lässt alles andere', !kita && !kl1 && /Vorlesen nur auf Tipp/.test(f1) && /Tageslimit 45 Minuten \(bisher 30 Minuten\)/.test(f1) && nein[0] === 'klasse4' && nein[1] !== 'tap' && nein[2] !== false && nein[3] === 30 && !karte, [kita, kl1, f1, nein]);
    add('… „Übernehmen“ setzt sie, Klasse 5 bleibt Klasse 5, und danach wird nicht noch einmal gefragt', ja.join() === 'klasse5,tap,false,false,false,45,30' && !danach, [ja, danach]);
    await page.context().close();
  }

  /* ======================= Tagesabenteuer ohne Testfreigabe ======================= */
  const START = new Date(2027, 2, 1, 15).getTime();
  const laufen = async (stage, spielt) => {
    const page = await open(env, { picked: true, query: '&unlock=real', local: einKind(10, Object.assign({}, K4, stage === 'klasse5' ? { jahrgang: 'klasse5' } : {}), { games: {} }) });
    await page.clock.install({ time: START });
    const tage = [];
    for (let i = 0; i < 30; i++) {
      await page.clock.setFixedTime(START + i * TAG);
      tage.push(await page.evaluate((mit) => {
        LT.app.screen = null; LT.app.showHome();
        const adv = LT.progress.profile.adventure;
        const r = { g: adv.games.slice(), a: adv.games.map((id) => LT.games[id].area), n: adv.v.length };
        LT.app.showHome();
        r.fest = LT.progress.profile.adventure.games.join() === r.g.join();
        // spielt die erste Station und dazu immer dasselbe Lieblingsspiel
        if (mit) [r.g[0], 'code-labor'].forEach((id) => { if (LT.games[id]) LT.progress.finishRound(id, { score: 0.9, seconds: 200 }); });
        return r;
      }, spielt));
    }
    const offen = await page.evaluate(() => LT.gameOrder.map((id) => LT.games[id]).filter((g) => g.type !== 'free' && !g.ruhig && g.area !== 'kino' && LT.gameShown(g) && LT.unlock.isGameOpen(g.id)).map((g) => g.id));
    await page.context().close();
    return { tage, offen };
  };
  if (gehoert(10)) for (const [stage, spielt] of [['klasse4', false], ['klasse4', true], ['klasse5', false]]) {
    const { tage, offen } = await laufen(stage, spielt);
    const fehlt = []; // je 14 Tage hintereinander
    for (let i = 0; i + 14 <= tage.length; i++) { const da = new Set([].concat(...tage.slice(i, i + 14).map((t) => t.g))); offen.forEach((id) => { if (!da.has(id) && !(spielt && id === 'code-labor')) fehlt.push(i + ':' + id); }); }
    const gestern = tage.filter((t, i) => i && t.g.some((id) => tage[i - 1].g.includes(id))).length;
    const inseln = tage.filter((t) => t.g.length !== 3 || new Set(t.a).size !== 3).length;
    const mde = tage.filter((t) => ['mathe5', 'deutsch5', 'englisch5'].some((a) => !t.a.includes(a))).length;
    const fest = tage.every((t) => t.fest && t.n <= 14);
    const label = (stage === 'klasse5' ? 'Klasse 5' : 'Klasse 4') + (spielt ? ', spielt täglich' : ', spielt nie');
    if (stage === 'klasse4') add(`Tagesabenteuer ${label}, 30 Tage: in jeweils 14 Tagen kommt jedes offene Spiel, nie das von gestern, immer drei Inseln, am selben Tag gleich`, offen.length >= 15 && !fehlt.length && !gestern && !inseln && fest, { offen: offen.length, fehlt: fehlt.slice(0, 5), gestern, inseln, fest });
    else add(`Tagesabenteuer ${label}, 30 Tage: jeden Tag Mathe, Deutsch und Englisch, in jeweils 14 Tagen kommt jedes offene Spiel des Jahrgangs`, offen.length >= 8 && !fehlt.filter((x) => /:(m5|d5|e5)-/.test(x)).length && !mde && fest, { offen, fehlt: fehlt.slice(0, 5), mde, fest });
  }
  if (gehoert(11)) {
    // Fällige Wiederholungen ziehen ein Spiel vor, aber nicht das von gestern
    const page = await open(env, { picked: true, query: '&unlock=real', local: einKind(10, K4, { games: {} }) });
    const r = await page.evaluate(() => {
      const P = LT.progress, U = LT.util, tag = (n) => U.today(new Date(Date.now() - n * 86400000));
      const offen = LT.gameOrder.map((id) => LT.games[id]).filter((g) => g.type !== 'free' && !g.ruhig && LT.gameShown(g)).map((g) => g.id);
      const zieh = (faellig, her) => {
        let n = 0;
        for (let i = 0; i < 30; i++) {
          P.profile.k4 = { v: 1, skills: {} };
          LT.games[faellig].skillKeys.slice(0, 1).forEach((k) => { P.profile.k4.skills[k] = { lv: 3, n: 5, ok: 4, streak: 0, t: 1, rep: [{ k: 'x', p: {} }], due: 1 }; });
          P.profile.adventure = { date: tag(her), games: [faellig, 'x', 'y'], done: [], rewarded: false, v: offen.map((id, j) => tag(id === faellig ? her : 5) + ' ' + id).slice(-14) };
          offen.forEach((id) => { P.profile.games[id] = { level: 1, rounds: 1, tasks: 1, firstTry: 1, wrong: 0, maxLevelReached: 1, lastPlayed: Date.now() - (id === faellig ? her : 5) * 86400000, history: [], seconds: 1 }; });
          LT.app.screen = null; LT.app.showHome();
          if (P.profile.adventure.games.includes(faellig)) n++;
        }
        return n;
      };
      return [zieh('spaltenrechner', 5), zieh('spaltenrechner', 1)];
    });
    add('Fällige Wiederholungen ziehen ein Spiel vor, aber nicht das von gestern', r[0] === 30 && r[1] === 0, r);
    await page.context().close();
  }
  if (gehoert(12)) {
    // Zurück auf Klasse 1: die Auswahl-Einträge stören die Planung der längeren Sachen nicht
    const page = await open(env, { picked: true, local: einKind(6, KITA, { adventure: { date: '2020-01-01', games: ['atlas'], done: [false], rewarded: false, v: ['2020-01-01 atlas,english,spaltenrechner', '2019-12-30 suchen'] } }) });
    const r = await page.evaluate(() => { LT.app.showHome(); const a = LT.progress.profile.adventure; return { v: a.v, n: a.games.length, namen: document.querySelectorAll('.station-name').length, st: document.querySelectorAll('.stations > .station').length, klasse: document.querySelector('.daily').className }; });
    add('Kita: Tagesabenteuer wie bisher (ohne Titel unter den Stationen, eigene Merkliste)', !r.v.some((x) => x.includes(',')) && r.v.includes('2019-12-30 suchen') && r.n === 3 && r.namen === 0 && r.st === 3 && !/mit-namen/.test(r.klasse), r);
    await page.context().close();
  }

  /* ======================= Elternbereich ======================= */
  if (gehoert(13)) {
    const gespielt = { level: 2, rounds: 3, tasks: 9, firstTry: 2, wrong: 7, maxLevelReached: 2, lastPlayed: 1, history: [{ t: 1, score: 0.2, level: 2 }, { t: 2, score: 0.2, level: 2 }, { t: 3, score: 0.2, level: 2 }], seconds: 5 };
    const page = await open(env, { picked: true, local: einKind(10, K4, { games: { zaehlen: gespielt, atlas: Object.assign({}, gespielt) } }) });
    const lies = () => page.evaluate(() => {
      const text = (t) => { LT.app.showParents(t); return document.querySelector('.parents, .screen').textContent; };
      const o = { ueber: text('overview'), reise: /Flos Reise/.test(document.querySelector('.parents').textContent) };
      o.tabs = [...document.querySelectorAll('.parents .tabs .tab')].map((b) => b.textContent).join('|');
      o.empf = [...document.querySelectorAll('.p-card')].filter((c) => /Gemeinsam üben|Empfehl/.test(c.textContent)).map((c) => c.textContent).join(' ');
      o.stand = text('progress');
      o.zeilen = [...document.querySelectorAll('.p-table-wrap td:first-child, .p-due-list b')].map((n) => n.textContent);
      LT.app.showParents('didactics');
      o.zeilen.push(...[...document.querySelectorAll('.parents summary')].map((n) => n.textContent.split(' – ')[0]));
      return o;
    });
    const verboten = await page.evaluate(() => LT.gameOrder.map((id) => LT.games[id]).filter((g) => !LT.gameShown(g) && g.id !== 'zaehlen').map((g) => [g.icon + ' ' + g.title, g.title]));
    const a = await lies();
    const drin = verboten.filter(([mit, t]) => a.zeilen.includes(mit) || a.empf.includes(mit) || a.empf.includes(', ' + t));
    const z = await page.evaluate(() => LT.games.zaehlen.title);
    add('Elternbereich Klasse 4: Überblick, Lernstand und Pädagogik nennen kein ausgeblendetes, nie gespieltes Spiel; schon Gespieltes bleibt im Lernstand', verboten.length > 40 && !drin.length && a.zeilen.length > 30 && a.stand.includes(z), [a.zeilen.length, verboten.length, drin.slice(0, 6), a.stand.includes(z)]);
    add('… empfohlen wird nur Sichtbares, ohne Reise-Karte und ohne Reiter „Lesen lernen“', !a.empf.includes(z) && a.empf.length > 0 && !a.reise && !/Lesen lernen/.test(a.tabs) && /Einstellungen/.test(a.tabs), [a.empf.slice(0, 200), a.reise, a.tabs]);
    const lesen = await page.evaluate(() => { LT.app.showParents('lesen'); return !!document.querySelector('.p-kpi'); });
    add('… wer den Reiter noch offen hatte, landet im Überblick', lesen, 'kein Überblick');
    add('… Klasse-4-Inseln heißen im Lernstand nicht „Schulstoff der ersten Klasse“', a.stand.includes('Schulstoff der Klassen 3 und 4 (LehrplanPLUS Bayern).') && !/ersten Klasse/.test(a.stand), a.stand.slice(0, 300));
    await page.evaluate(() => LT.progress.setSetting('stage', 'vorschule'));
    const k = await lies();
    add('Kita: Reise-Karte und Reiter „Lesen lernen“ sind da', k.reise && /Lesen lernen/.test(k.tabs), [k.reise, k.tabs]);
    await page.context().close();
  }

  /* ======================= Malwerkstatt und Inselreihenfolge ======================= */
  if (gehoert(14)) {
    const page = await open(env, { picked: true, query: '&unlock=real', local: einKind(10, K4) });
    const R = await page.evaluate(() => {
      const o = {}, P = LT.progress;
      const gesagt = []; const say = LT.speech.say, alt = LT.ui.sayAll;
      LT.speech.say = (t) => { gesagt.push(String(t)); return Promise.resolve(); };
      LT.ui.sayAll = (l) => { gesagt.push(...l.map(String)); return Promise.resolve(); };
      const inseln = () => { LT.app.screen = null; LT.app.showHome(); return [...document.querySelectorAll('.area-card')].map((c) => c.dataset.area); };
      const karten = () => { LT.app.showArea('werkstatt'); return LT.shownGamesOfArea('werkstatt').map((g) => g.id).join() + ' / ' + [...document.querySelectorAll('.screen .game-card')].map((c) => LT.gameOrder.find((id) => LT.games[id].title === c.getAttribute('aria-label'))).join(); };
      o.i4 = inseln(); o.ohne = karten();
      LT.app.greeted = {}; gesagt.length = 0; LT.app.showArea('werkstatt'); o.hallo = gesagt.join(' ');
      LT.store.set('ausmalen-haus', { fills: { a: '#f00' }, t: 1 }); // schon ein Bild gemalt
      o.mit = karten();
      LT.app.showParents('didactics'); o.eltern = document.querySelector('.parents').textContent;
      P.setSetting('stage', 'klasse5'); o.i5 = inseln();
      P.setSetting('stage', 'vorschule'); P.setSetting('unlockAll', true);
      o.kitaSpiele = LT.gamesOfArea('werkstatt').filter((g) => LT.gameShown(g)).map((g) => g.id).join();
      o.kitaGleich = LT.orderedAreas() === LT.areas;
      LT.app.greeted = {}; gesagt.length = 0; LT.app.showArea('werkstatt'); o.kitaHallo = gesagt.join(' ');
      LT.speech.say = say; LT.ui.sayAll = alt;
      return o;
    });
    const ZWEI = 'rechne-male,spiegel-atelier';
    add('Inseln Klasse 4: Malwerkstatt zuletzt; Klasse 5: eigene Inseln vorn, Malwerkstatt zuletzt', R.i4[0] === 'mathe4' && R.i4[R.i4.length - 1] === 'werkstatt' && R.i5[0] === 'mathe5' && R.i5[R.i5.length - 1] === 'werkstatt', [R.i4, R.i5]);
    add('Malwerkstatt Klasse 4: „Rechne & male“ vor „Spiegel-Atelier“, „Ausmalbilder“ nur mit eigenen Bildern und dann zuletzt', R.ohne === ZWEI + ' / ' + ZWEI && R.mit === ZWEI + ',ausmalen / ' + ZWEI + ',ausmalen', [R.ohne, R.mit]);
    add('… eigene Begrüßung und eigener Elterntext', /Rechenaufgaben und zeichnest Spiegelmuster/.test(R.hallo) && !/Schwünge/.test(R.hallo) && /Achsen- und Drehsymmetrie/.test(R.eltern) && !/Schwungübungen/.test(R.eltern), [R.hallo, /Schwungübungen/.test(R.eltern)]);
    add('Kita: Reihenfolge der Inseln, Spiele und Begrüßung der Malwerkstatt unverändert', R.kitaGleich && R.kitaSpiele === 'nachspuren,punkte-verbinden,ausmalen' && R.kitaHallo.startsWith('Willkommen in der Malwerkstatt! Hier malen wir, spuren nach und verbinden Punkte.'), [R.kitaGleich, R.kitaSpiele, R.kitaHallo]);
    await page.context().close();
  }

  /* ======================= Sammlung, Pause, Zeitlimit ======================= */
  if (gehoert(15)) {
    const page = await open(env, { picked: true, local: einKind(10, K4) });
    const R = await page.evaluate(async () => {
      const o = {}, gesagt = [], say = LT.speech.say;
      LT.speech.say = (t) => { gesagt.push(String(t)); return Promise.resolve(); };
      LT.k4s.ui.show('karten');
      o.reihen = [...document.querySelectorAll('[data-chip^=cat-]')].map((c) => c.textContent);
      LT.app.showPause();
      const c = document.querySelector('.break-rest'), r = c.getBoundingClientRect();
      o.pause = [c.textContent, r.width > 100 && r.height > 14];
      await new Promise((f) => setTimeout(f, 1300));
      o.pauseEnde = c.textContent;
      document.querySelectorAll('.overlay').forEach((x) => x.remove());
      gesagt.length = 0; LT.app.screen = null; LT.app.showLimit();
      o.satz = document.querySelector('.limit-text').textContent; o.limit = gesagt.slice();
      gesagt.length = 0; LT.ui.onMascotTap(); o.tipp = gesagt.slice();
      LT.progress.setSetting('stage', 'vorschule');
      LT.app.showPause(); o.kitaPause = !!document.querySelector('.overlay p.sr-only') && !document.querySelector('.break-rest');
      document.querySelectorAll('.overlay').forEach((x) => x.remove());
      gesagt.length = 0; LT.app.screen = null; LT.app.showLimit(); o.kitaLimit = gesagt.join();
      LT.speech.say = say;
      return o;
    });
    add('Sammlung: jede Reihe hat einen Namen', R.reihen.length > 3 && !R.reihen.some((x) => /undefined/.test(x)) && R.reihen.some((x) => /Forscher/.test(x)), R.reihen);
    add('Pause Klasse 4: Restzeit sichtbar, Ende ohne Kita-Lob; Kita: nur für Vorleser', /^Noch \d+ Sekunden? …$/.test(R.pause[0]) && R.pause[1] && R.pauseEnde === 'Die Pause ist geschafft.' && R.kitaPause, [R.pause, R.pauseEnde, R.kitaPause]);
    add('Zeitlimit Klasse 4: Flo sagt den sichtbaren Satz, auch auf Antippen; Kita unverändert', R.limit.join() === 'Für heute ist Schluss! ' + R.satz && R.tipp.join() === R.limit.join() && R.kitaLimit === 'Für heute ist Schluss! Flo ist müde und macht ein Nickerchen. Morgen spielen wir weiter!', [R.satz, R.limit, R.tipp, R.kitaLimit]);
    const z = await page.evaluate(() => ['good', 'pack', 'rounds', 'round', 'tasks'].map((t) => [t, LT.k4s.missions.describe({ t, n: 1 }).icon]).concat([['ziel', '🎯']]));
    add('„Sichere Runde“ hat ein eigenes Zeichen', z.filter((m) => m[1] === z[0][1]).length === 1, z);
    await page.context().close();
  }

  /* ======================= Titel unter den Stationen ======================= */
  if (gehoert(16)) for (const [label, viewport] of [['320×568', { width: 320, height: 568 }], ['390×844', { width: 390, height: 844 }], ['844×390', { width: 844, height: 390 }], ['768×1024', { width: 768, height: 1024 }]]) {
    const page = await open(env, { picked: true, viewport, local: einKind(10, K4) });
    await page.evaluate(() => document.fonts && document.fonts.ready);
    const R = await page.evaluate(() => {
      const P = LT.progress, bad = [];
      let n = 0, max = 0;
      ['klasse4', 'klasse5'].forEach((stage) => {
        P.setSetting('stage', stage);
        const alle = LT.gameOrder.map((id) => LT.games[id]).filter((g) => g.type !== 'free' && g.area !== 'kino' && LT.gameShown(g)).map((g) => g.id);
        for (let i = 0; i < alle.length; i += 3) {
          const games = [0, 1, 2].map((j) => alle[(i + j) % alle.length]);
          P.profile.adventure = { date: LT.util.today(), games, done: [true, false, false], rewarded: false, v: [] };
          LT.app.screen = null; LT.app.showHome();
          const kiste = document.querySelector('.daily').getBoundingClientRect();
          max = Math.max(max, kiste.height);
          const namen = [...document.querySelectorAll('.station-name')];
          if (namen.map((x) => x.textContent).join() !== games.map((id) => LT.games[id].title).join()) bad.push('Titel ' + games);
          const recs = namen.map((x) => x.getBoundingClientRect());
          namen.forEach((x, j) => {
            n++;
            const t = x.firstChild, r = document.createRange();
            // jedes Wort (Leerzeichen und Bindestrich trennen) steht in einer Zeile und in seiner Spalte
            t.data.replace(/[^\s-]+-?/g, (w, at) => { r.setStart(t, at); r.setEnd(t, at + w.length); if (r.getClientRects().length !== 1) bad.push('Umbruch ' + w); const b = r.getBoundingClientRect(); if (b.left < kiste.left || b.right > kiste.right || (j && b.left < recs[j - 1].right - 0.5)) bad.push('ragt heraus ' + w); });
          });
          document.querySelectorAll('.daily .station').forEach((s) => { const b = s.getBoundingClientRect(); if (b.width < 44 || b.left < kiste.left || b.right > kiste.right) bad.push('Station'); });
        }
      });
      return { bad, n, max, quer: document.documentElement.scrollWidth - innerWidth };
    });
    add(`Tagesabenteuer ${label}: Titel unter jeder Station, kein Umbruch im Wort, nichts ragt heraus`, R.n >= 30 && !R.bad.length && R.quer <= 0, R);
    await page.context().close();
  }

  /* ======================= Kleine 3D-Karte: der Kopf lässt den Inseln Platz ======================= */
  if (gehoert(17)) for (const [label, viewport] of [['320×568', { width: 320, height: 568 }], ['360×640', { width: 360, height: 640 }], ['667×320', { width: 667, height: 320 }]]) {
    const SLOW = { timeout: 90000 };
    const page = await open(env, { picked: true, viewport, local: einKind(10, K4), query: '&unlock=real&3d=1' });
    await page.waitForFunction(() => window.LT && LT.w3d, null, SLOW);
    await require('../lib/drei').start(page);
    const R = await page.evaluate(async () => {
      await document.fonts.ready;
      const bad = [];
      let n = 0;
      // alle Titel der Reihe nach und die drei mit den längsten Wörtern zusammen
      const alle = LT.gameOrder.map((id) => LT.games[id]).filter((g) => g.type !== 'free' && g.area !== 'kino' && LT.gameShown(g));
      const wort = (g) => Math.max(...g.title.split(/[\s-]+/).map((w) => w.length));
      const lang = alle.slice().sort((a, b) => wort(b) - wort(a)).slice(0, 3).map((g) => g.id);
      const reihe = alle.map((g) => g.id);
      const zeige = (games) => {
        LT.progress.profile.adventure = { date: LT.util.today(), games, done: [true, false, false], rewarded: false, v: [] };
        LT.app.screen = null; LT.app.showHome();
        const box = document.querySelector('.daily').getBoundingClientRect(), raus = (b) => b.left < box.left || b.right > box.right + 0.5;
        const namen = [...document.querySelectorAll('.station-name')], recs = namen.map((x) => x.getBoundingClientRect());
        namen.forEach((x, j) => {
          n++;
          const t = x.firstChild, r = document.createRange();
          t.data.replace(/[^\s-]+-?/g, (w, at) => { r.setStart(t, at); r.setEnd(t, at + w.length); const b = r.getBoundingClientRect(); if (r.getClientRects().length !== 1) bad.push('Umbruch ' + w); if (raus(b) || (j && b.left < recs[j - 1].right - 0.5)) bad.push('ragt heraus ' + w); });
        });
        // Größe ohne die Einblendung des Bildschirms (die verkleinert kurz) messen
        const klein = (x) => x.offsetWidth < 44 || x.offsetHeight < 44;
        const chest = document.querySelector('.daily .chest'), kiste = chest.getBoundingClientRect();
        if (klein(chest) || raus(kiste) || kiste.left < recs[2].right - 0.5) bad.push('Kiste ' + games);
        document.querySelectorAll('.daily .station').forEach((s) => { const b = s.getBoundingClientRect(); if (klein(s) || raus(b)) bad.push('Station ' + games); });
      };
      for (let i = 0; i < reihe.length; i += 3) zeige([0, 1, 2].map((j) => reihe[(i + j) % reihe.length]));
      zeige(lang);
      return { bad: [...new Set(bad)].slice(0, 8), n, lang };
    });
    const f0 = await page.evaluate(() => LT.w3d.stats.frames);
    await page.waitForFunction((f) => LT.w3d.stats.frames > f + 3 && !LT.w3d.rig.pending, f0, SLOW).catch(() => {});
    // Schilder gleiten an ihren Platz: warten, bis sie eine halbe Sekunde stillstehen (höchstens 15 s)
    await page.evaluate(async () => {
      const lage = () => [...document.querySelectorAll('.w3d-map .area-card')].map((x) => { const b = x.getBoundingClientRect(); return Math.round(b.left) + ',' + Math.round(b.top); }).join(' ');
      for (let i = 0, ruhig = 0, vor = ''; i < 150 && ruhig < 5; i++) { await new Promise((r) => setTimeout(r, 100)); const l = lage(); ruhig = l === vor ? ruhig + 1 : 0; vor = l; }
    });
    const K = await page.evaluate(() => {
      const c = [...document.querySelectorAll('.w3d-map .area-card:not(.w3d-off)')].map((x) => [x.dataset.area, x.getBoundingClientRect()]), ov = [];
      c.forEach(([a, p], i) => c.slice(i + 1).forEach(([b, q]) => { if (p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom) ov.push(a + '/' + b); }));
      return { n: c.length, ov, pan: LT.w3d.canPan().on };
    });
    add(`3D-Karte ${label}: Stationen mit Titel und Kiste passen in eine Zeile, die Inselschilder überlappen nicht${viewport.height > viewport.width ? ', die Karte lässt sich schieben' : ''}`,
      R.n >= 15 && !R.bad.length && K.n >= 1 && !K.ov.length && (viewport.height < viewport.width || K.pan), [R, K]);
    await page.context().close();
  }
  return out;
};
