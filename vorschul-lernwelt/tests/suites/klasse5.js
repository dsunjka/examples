/* ==========================================================================
   Klasse 5 wählbar (Suite unit, Job klasse5): Inseln Mathe-Sternwarte (drei Stationen), Deutsch-Bibliothek (vier) und English Garden (drei), Auswahl im Elternbereich,
   Elternschalter „Frühere Jahrgänge zum Wiederholen zeigen“, Vorlesen nur auf Tipp, Abzeichen, Missionen (Mathe, Deutsch und Englisch reihum), Tagesabenteuer –
   und: unter Klasse 5 ändert sich nichts Sichtbares. Einzeln: node tests/smoke.js --suite=unit --job=klasse5
   Dazu die Weltkarte in 3D im Hochformat (Suite 3d, Job klasse5-karte): Mit den Pfeilen ist jede Insel samt Schild erreichbar, auch mit „Frühere Jahrgänge“.
   ========================================================================== */
const res = (name, ok, reason = '') => ({ name: 'Klasse 5: ' + name, ok: !!ok, reason: ok ? '' : String(reason).slice(0, 400) });
const STATIONS = 'm5-zahlen,m5-strich,m5-groessen,d5-wort,d5-satz,d5-recht,d5-zeichen,e5-words,e5-grammar,e5-time';
const INSELN = 'mathe5,deutsch5,englisch5';

module.exports = async function klasse5(env, { boot }) {
  const page = await boot(env);
  const out = await page.evaluate(async ([stations, inseln]) => {
    const LT = window.LT, P = LT.progress, out = [];
    const add = (name, ok, reason) => out.push({ name, ok: !!ok, reason: ok ? '' : reason });
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const areas = () => LT.orderedAreas().filter((a) => LT.areaShown(a.id) && LT.shownGamesOfArea(a.id).length).map((a) => a.id);
    const k5games = () => LT.gameOrder.filter((id) => LT.gameShown(id) && /^[mde]5-/.test(id)).join();
    const cards = () => { LT.app.showHome(); return Array.from(document.querySelectorAll('#app .area-card[data-area]')).map((c) => c.dataset.area); };
    const parents = (tab) => { LT.app.showParents(tab); return document.querySelector('#app'); };
    const earlier = () => Array.from(document.querySelectorAll('.parents .p-row')).find((r) => /Frühere Jahrgänge/.test(r.textContent));
    const K = LT.k4s;

    /* ---------- unter Klasse 5 ---------- */
    P.reset();
    for (const st of ['vorschule', 'klasse1', 'klasse4']) {
      P.setSetting('stage', st);
      P.setSetting('showEarlier', true); // wirkt unter Klasse 5 nicht
      const withOn = areas().join();
      P.setSetting('showEarlier', false);
      const list = areas();
      add(`${st}: keine Insel der Klasse 5, keine Station, der Schalter wirkt nicht`, !list.some((x) => /5$/.test(x)) && k5games() === '' && withOn === list.join() && !cards().some((x) => /5$/.test(x)), JSON.stringify([list, withOn]));
      const over = parents('overview').textContent;
      const hit = (over + parents('progress').textContent).match(/.{0,40}(Zahlen und Zahlenstrahl|Größen-Markt 5|Sternwarte|Deutsch-Bibliothek|Wortarten-Sortierer|Satzglied-Werkstatt|Rechtschreib-Detektiv|Zeichen-Setzer|English Garden|Grammar Workshop|Time Machine 5).{0,40}/);
      add(`${st}: Überblick und Lernstand nennen keine Station der Klasse 5`, !hit, hit && hit[0]);
      parents('settings');
      add(`${st}: kein Schalter „Frühere Jahrgänge“`, !earlier(), 'Schalter sichtbar');
    }
    add('Klasse 4: Abzeichen ohne die der Klasse 5', K.badges.shown().length === K.badges.list.length && !K.badges.shown().some((b) => /^[mde]5/.test(b.id)), String(K.badges.shown().length));

    /* ---------- Auswahl im Elternbereich ---------- */
    P.setSetting('speechMode', 'auto');
    parents('settings');
    const sel = document.querySelector('select[aria-label="Lernstufe"]');
    sel.value = 'klasse5';
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    const s = P.settings();
    add('wählbar; gespeichert als klasse4 + jahrgang klasse5, mit Erklärung', P.stage() === 'klasse5' && s.stage === 'klasse4' && s.jahrgang === 'klasse5' && /Mathe-Sternwarte/.test(document.querySelector('#app').textContent) && /Deutsch-Bibliothek/.test(document.querySelector('#app').textContent) && /English Garden.*Words.*Grammar Workshop.*Time Machine 5/.test(document.querySelector('#app').textContent) && /Mathe, Deutsch, Englisch/.test(sel.selectedOptions[0].textContent), JSON.stringify([s.stage, s.jahrgang]));
    add('Schalter „Frühere Jahrgänge“ erscheint und ist aus', earlier() && !earlier().querySelector('.toggle.on, [aria-checked="true"], input:checked'), earlier() && earlier().innerHTML);
    const mode = document.querySelector('.p-reader select');
    add('Vorlesen nur auf Tipp: „auto“ wirkt wie „tap“ und wird nicht angeboten', P.speechMode() === 'tap' && s.speechMode === 'auto' && document.body.classList.contains('speech-tap') && Array.from(mode.options).map((o) => o.value).join() === 'tap,off' && mode.value === 'tap', JSON.stringify([P.speechMode(), s.speechMode]));

    /* ---------- Inseln und Stationen ---------- */
    const list = areas();
    add('Karte: Mathe-Sternwarte, Deutsch-Bibliothek und English Garden (vorn), dazu nur Tüftler-Insel und Malwerkstatt', list.slice(0, 3).join() === inseln && list.slice().sort().join() === 'deutsch5,englisch5,mathe5,tueftler,werkstatt' && cards().join() === list.join(), JSON.stringify([list, cards()]));
    add('die zehn Stationen sind sichtbar und offen', k5games() === stations && stations.split(',').every((id) => LT.unlock.isGameOpen(id)), k5games());
    LT.app.showArea('mathe5');
    await sleep(100);
    const app = document.querySelector('#app').textContent;
    add('Insel zeigt die drei Stationen', /Zahlen und Zahlenstrahl/.test(app) && /Plus und Minus/.test(app) && /Größen-Markt 5/.test(app), app.slice(0, 200));
    LT.app.showArea('deutsch5');
    await sleep(100);
    const dk = Array.from(document.querySelectorAll('#app .game-card')).map((c) => c.textContent.trim());
    add('Deutsch-Bibliothek zeigt ihre vier Stationen in der Reihenfolge der Insel', dk.length === 4 && ['Wortarten-Sortierer', 'Satzglied-Werkstatt', 'Rechtschreib-Detektiv 5', 'Zeichen-Setzer'].every((t, i) => dk[i].includes(t)), JSON.stringify(dk));
    LT.app.showArea('englisch5');
    await sleep(100);
    const ek = Array.from(document.querySelectorAll('#app .game-card')).map((c) => c.textContent.trim());
    add('English Garden zeigt seine drei Stationen in der Reihenfolge der Insel', ek.length === 3 && ['Words', 'Grammar Workshop', 'Time Machine 5'].every((t, i) => ek[i].includes(t)), JSON.stringify(ek));
    const eng = LT.areaById('englisch5');
    add('Begrüßung des English Garden ohne englische Wörter (die deutsche Stimme liest sie vor)', LT.app.islandSay('englisch5').join() === eng.hello && !/English|Garden|Welcome|Words|Grammar|Time|simple|present/.test(eng.hello), eng.hello);
    const titel = {};
    LT.gameOrder.filter((id) => LT.games[id].adaptive === 'k4').forEach((id) => { const x = LT.games[id].skillKeys || []; new Set(x.map((k) => LT.k4.skillInfo(k).title)).size === x.length || (titel[id] = x.length); });
    const k5t = stations.split(',').flatMap((id) => LT.games[id].skillKeys.map((k) => LT.k4.skillInfo(k).title));
    add('keine zwei Fertigkeiten der Klasse 5 mit demselben Titel; jede Station mit eigenem Symbol', !Object.keys(titel).length && new Set(k5t).size === k5t.length && new Set(stations.split(',').map((id) => LT.games[id].icon)).size === 10, JSON.stringify([titel, k5t.filter((t, i) => k5t.indexOf(t) !== i)]));
    LT.app.showParents('progress');
    const pt = document.querySelector('#app').textContent;
    add('Lernstand der Eltern nennt die drei Inseln und alle Stationen', ['Mathe-Sternwarte', 'Deutsch-Bibliothek', 'English Garden'].concat(stations.split(',').map((id) => LT.games[id].title)).every((t) => pt.includes(t)), pt.slice(0, 300));

    /* ---------- Schalter an und aus ---------- */
    parents('settings');
    earlier().querySelector('button, input').click();
    const on = areas();
    add('Schalter an: Klasse-4-Inseln zum Wiederholen dazu, keine Kita- oder Klasse-1-Insel', P.settings().showEarlier === true && P.profile.settingsT.showEarlier > 0 && on.slice(0, 3).join() === inseln
      && ['mathe4', 'deutsch4', 'sach4', 'englisch4', 'tueftler', 'werkstatt'].every((id) => on.includes(id)) && on.length === 9 && LT.gameShown('kopfrechen-dojo') && !LT.gameShown('nachspuren') && LT.unlock.isGameOpen('kopfrechen-dojo'), JSON.stringify(on));
    earlier().querySelector('button, input').click();
    add('Schalter wieder aus: nur noch der Jahrgang, Tüftler und Malwerkstatt', P.settings().showEarlier === false && areas().slice().sort().join() === 'deutsch5,englisch5,mathe5,tueftler,werkstatt', areas().join());

    /* ---------- Abzeichen, Missionen, Tagesabenteuer ---------- */
    add('Abzeichen: eines je Station zusätzlich (neue hinten), Titel verschieden, Kennungen passen ins Konto-Kerndokument', K.badges.shown().length === K.badges.list.length + 10 && K.badges.k5.map((b) => b.id).join() === 'm5zahlen,m5strich,m5groessen,d5wort,d5satz,d5recht,d5zeichen,e5words,e5grammar,e5time' && new Set(K.badges.shown().map((b) => b.title)).size === K.badges.shown().length && K.badges.k5.every((b) => /^[a-z0-9]{2,12}$/.test(b.id)), String(K.badges.shown().length));
    const ids = LT.games['m5-zahlen'].skillKeys;
    const skills = {};
    ids.forEach((id) => { skills[id] = { lv: 2, n: 5, ok: 3 }; });
    skills[ids[0]].n = 4;
    P.profile.k4 = { v: 1, skills };
    K.badges.check();
    const before = K.badges.has('m5zahlen');
    skills[ids[0]].n = 5;
    K.badges.check();
    add('Abzeichen „Zahlenforscher“ erst, wenn alle Fertigkeiten der Station je 5 Aufgaben haben', !before && K.badges.has('m5zahlen') && !K.badges.has('m5strich') && K.badges.count() >= 1, JSON.stringify([before, K.badges.earned()]));
    for (const [game, badge] of [['d5-wort', 'd5wort'], ['d5-satz', 'd5satz'], ['d5-recht', 'd5recht'], ['d5-zeichen', 'd5zeichen'], ['e5-words', 'e5words'], ['e5-grammar', 'e5grammar'], ['e5-time', 'e5time']]) {
      const sk = {}, own = LT.games[game].skillKeys;
      own.forEach((id) => { sk[id] = { lv: 2, n: 5, ok: 3 }; });
      sk[own[own.length - 1]].n = 4;
      P.profile.k4 = { v: 1, skills: sk };
      K.badges.check();
      const early = K.badges.has(badge);
      sk[own[own.length - 1]].n = 5;
      K.badges.check();
      add(`Abzeichen „${K.badges.byId(badge).title}“ erst, wenn alle Fertigkeiten von ${game} geübt sind`, !early && K.badges.has(badge) && K.badges.k5.filter((b) => K.badges.has(b.id)).length === 1, JSON.stringify([early, K.badges.earned()]));
    }
    /* Missionen: das Fach wechselt von Tag zu Tag, ohne und mit Lernstand, auch mit „Frühere Jahrgänge“ */
    const day0 = LT.util.today(), areaOf = (k) => { const x = LT.k4.skillMeta[k]; return x ? LT.games[x.game].area : LT.k4.dojo.ids.includes(k) ? 'mathe4' : ''; };
    const plan = () => Array.from({ length: 14 }, (_, i) => areaOf(K.missions.weakest(K.addDays(day0, i))));
    const alt = (l, re) => l.every((x, i) => (i > 2 ? x === l[i - 3] : true) && re.test(x)) && new Set(l.slice(0, 3)).size === 3; // drei Fächer reihum
    P.profile.k4 = { v: 1, skills: {} };
    const neu = plan();
    const ganz = new Set(Array.from({ length: 200 }, (_, i) => K.missions.weakest(K.addDays(day0, i))));
    add('Mission „Stärken“ ohne Lernstand: Mathe, Deutsch und Englisch Tag für Tag reihum, alle Stationen kommen vor', alt(neu, /^(mathe5|deutsch5|englisch5)$/) && new Set(Array.from(ganz).map((k) => LT.k4.skillMeta[k].game)).size === 10, JSON.stringify(neu));
    const nurMathe = LT.games['m5-strich'].skillKeys[0], schwach = LT.games['d5-satz'].skillKeys[2], stark = LT.games['d5-wort'].skillKeys[0], engl = LT.games['e5-time'].skillKeys[3], englStark = LT.games['e5-words'].skillKeys[1];
    P.profile.k4 = { v: 1, skills: { [nurMathe]: { lv: 1, n: 9, ok: 1 } } };
    const m1 = plan();
    P.profile.k4 = { v: 1, skills: { [nurMathe]: { lv: 1, n: 9, ok: 1 }, [stark]: { lv: 5, n: 9, ok: 8 }, [schwach]: { lv: 3, n: 9, ok: 4 }, [englStark]: { lv: 4, n: 9, ok: 7 }, [engl]: { lv: 2, n: 9, ok: 4 } } };
    const m2 = Array.from({ length: 14 }, (_, i) => K.missions.weakest(K.addDays(day0, i)));
    add('Mission „Stärken“ mit Lernstand: Fach des Tages, darin die schwächste geübte Fertigkeit; auch wenn bisher nur Mathe geübt wurde', alt(m1, /^(mathe5|deutsch5|englisch5)$/) && m2.every((k, i) => k === ({ mathe5: nurMathe, deutsch5: schwach, englisch5: engl })[m1[i]]), JSON.stringify([m1, m2]));
    P.setSetting('showEarlier', true);
    const alt4 = LT.games['fehlerfahnder'].skillKeys[0], altE = LT.games['english'].skillKeys[0];
    P.profile.k4 = { v: 1, skills: { [LT.k4.dojo.ids[0]]: { lv: 1, n: 9, ok: 1 }, [alt4]: { lv: 1, n: 9, ok: 1 }, [altE]: { lv: 1, n: 9, ok: 1 }, [englStark]: { lv: 4, n: 9, ok: 7 }, [stark]: { lv: 5, n: 9, ok: 8 } } };
    const m3 = plan();
    P.profile.k4 = { v: 1, skills: {} };
    const m4 = plan();
    P.setSetting('showEarlier', false);
    add('Mission „Stärken“ mit „Frühere Jahrgänge“: ältere Fertigkeiten desselben Fachs zählen mit, ohne Lernstand die des Jahrgangs', alt(m3, /^(mathe4|deutsch4|englisch4)$/) && alt(m4, /^(mathe5|deutsch5|englisch5)$/), JSON.stringify([m3, m4]));
    /* „Lernrunde starten“: bei gleich vielen gespielten Runden wechseln die Fächer */
    const gespielt = P.profile.games;
    P.profile.games = {};
    const folge = [];
    for (let i = 0; i < 15; i++) { const id = K.ui.learnGame(); folge.push(id); P.game(id).rounds = (P.game(id).rounds || 0) + 1; }
    P.profile.games = gespielt;
    const kopf = folge.map((id) => id.slice(0, 2)).join('');
    add('„Lernrunde starten“: Mathe, Deutsch und Englisch reihum, in 15 Runden jede Station mindestens einmal', [0, 1, 2, 3, 4].every((i) => new Set(kopf.slice(i * 6, i * 6 + 6).match(/../g)).size === 3) && new Set(folge).size === 10, folge.join());

    const dojo = LT.k4.dojo.ids[0];
    P.profile.k4 = { v: 1, skills: { [dojo]: { lv: 1, n: 9, ok: 0, rep: [{}], due: 0 } } };
    const m = K.missions.ensure(LT.util.today()).defs;
    const learn = K.ui.learnGame();
    add('Tagesmissionen und „Lernrunde starten“ nur für sichtbare Spiele', m.length > 0 && m.every((x) => !x.k || (LT.k4.skillMeta[x.k] && LT.gameShown(LT.k4.skillMeta[x.k].game))) && K.missions.dueCount() === 0 && LT.gameShown(learn), JSON.stringify([m, learn]));
    P.profile.adventure = null;
    cards();
    const adv = (P.profile.adventure && P.profile.adventure.games) || [];
    add('Tagesabenteuer: drei sichtbare Spiele', adv.length === 3 && new Set(adv).size === 3 && adv.every((id) => LT.gameShown(id)), JSON.stringify(adv));
    const misch = [];
    for (let i = 0; i < 30; i++) { P.profile.adventure = null; LT.app.showHome(); const l = P.profile.adventure.games.map((id) => LT.games[id].area); if (l.slice().sort().join() !== 'deutsch5,englisch5,mathe5') misch.push(l.join()); }
    add('Tagesabenteuer (30 Mal gezogen): immer je ein Spiel aus Mathe, Deutsch und Englisch', !misch.length, misch.join(' | '));

    /* ---------- zurück ---------- */
    P.profile.k4 = { v: 1, skills: {}, bd: { m5zahlen: LT.util.today() } };
    P.setSetting('stage', 'klasse4');
    add('zurück zu Klasse 4: Inseln wie vorher, gespeicherter Lesemodus gilt wieder, Abzeichen bleibt sichtbar', !areas().some((x) => /5$/.test(x)) && areas().includes('mathe4') && P.speechMode() === 'auto' && K.badges.shown().filter((b) => /^[mde]5/.test(b.id)).map((b) => b.id).join() === 'm5zahlen', JSON.stringify([areas(), P.speechMode()]));
    return out;
  }, [STATIONS, INSELN]);
  /* Quer und schmal: Karte und Elternbereich ohne seitliches Scrollen */
  for (const [w, h] of [[375, 667], [667, 320]]) {
    await page.setViewportSize({ width: w, height: h });
    for (const where of ['home', 'area', 'deutsch', 'englisch', 'settings']) {
      const wide = await page.evaluate(async (where) => {
        const LT = window.LT;
        LT.progress.setSetting('stage', 'klasse5');
        LT.progress.setSetting('showEarlier', true);
        if (where === 'home') LT.app.showHome(); else if (where === 'area') LT.app.showArea('mathe5'); else if (where === 'deutsch' || where === 'englisch') LT.app.showArea(where + '5'); else LT.app.showParents('settings');
        await new Promise((r) => setTimeout(r, 250));
        return document.documentElement.scrollWidth - window.innerWidth;
      }, where);
      out.push({ name: `${w}×${h} ${where}: kein seitliches Scrollen`, ok: wide <= 1, reason: 'Überstand ' + wide });
    }
  }
  await page.context().close();
  return out.map((x) => res(x.name, x.ok, x.reason));
};

module.exports.karte = async function karte(env) {
  const SLOW = { timeout: 90000 }, out = [];
  const page = await env.newPage({ viewport: { width: 390, height: 844 } });
  await require('../lib/drei').blind(page); // erst zum Budget wird gezeichnet
  await page.goto(env.url('/index.html?test&3d=1'), Object.assign({ waitUntil: 'domcontentloaded' }, SLOW));
  await page.waitForFunction(() => window.LT && LT.app && LT.w3d && document.querySelector('#app').children.length, null, SLOW);
  for (const frueher of [false, true]) {
    await page.evaluate((f) => { LT.app.showSplash(); LT.progress.setSetting('stage', 'klasse5'); LT.progress.setSetting('showEarlier', f); }, frueher);
    await require('../lib/drei').start(page);
    await page.evaluate(async () => { if (LT.w3d.neueInseln) await LT.w3d.neueInseln(); LT.app.showHome(); });
    await page.waitForFunction(() => document.querySelector('.w3d-map .area-card') && LT.w3d.canPan().on, null, SLOW);
    const ruhig = async () => { // Karte steht: zwei Mal dieselben Schilder
      let alt = '';
      for (let i = 0; i < 60; i++) {
        const neu = await page.evaluate(() => new Promise((res) => {
          const W = LT.w3d, f = W.stats.frames, t0 = performance.now();
          (function p() {
            if (W.stats.frames < f + 4 && performance.now() - t0 < 20000) return setTimeout(p, 30);
            const da = [...document.querySelectorAll('.w3d-map .area-card')].filter((c) => { const r = c.getBoundingClientRect(); return !c.classList.contains('w3d-off') && r.width > 0 && r.left >= 0 && r.right <= innerWidth; }).map((c) => c.dataset.area);
            return res(JSON.stringify([da, Math.round(W.canPan().x * 10), Math.round(W.camera.position.x * 10)]));
          })();
        }));
        if (neu === alt) break;
        alt = neu;
      }
      return JSON.parse(alt)[0];
    };
    const alle = await page.evaluate(() => LT.orderedAreas().filter((a) => LT.areaShown(a.id) && LT.shownGamesOfArea(a.id).length).map((a) => a.id));
    const lauf = async (seite) => {
      const gesehen = new Set(await ruhig());
      for (let n = 0; n < 14; n++) {
        const x = await page.evaluate((s) => { const v = LT.w3d.canPan().x; document.querySelector('.w3d-pan-btn.is-' + s).click(); return LT.w3d.canPan().x !== v; }, seite);
        if (!x) break;
        (await ruhig()).forEach((id) => gesehen.add(id));
      }
      return alle.filter((id) => !gesehen.has(id));
    };
    await lauf('left');
    const rechts = await lauf('right'), links = await lauf('left');
    out.push(res(`Weltkarte 3D im Hochformat${frueher ? ' mit „Frühere Jahrgänge“' : ''}: mit den Pfeilen zeigt jede der ${alle.length} Inseln ihr Schild, in beide Richtungen`, alle.length === (frueher ? 9 : 5) && !rechts.length && !links.length, JSON.stringify({ alle, rechts, links })));
  }
  const budget = await page.evaluate(() => { const o = { n: 0, t: 0 }; LT.w3d.islands.englisch5.group.traverse((m) => { if (m.isMesh && m.geometry) { o.n++; const g = m.geometry; o.t += ((g.index ? g.index.count : g.attributes.position.count) / 3) * (m.isInstancedMesh ? m.count : 1); } }); o.t = Math.round(o.t); return o; });
  out.push(res(`English Garden auf der Weltkarte: ${budget.t} Dreiecke (höchstens 10 500), ${budget.n} Netze (höchstens 12)`, budget.t > 1000 && budget.t <= 10500 && budget.n > 0 && budget.n <= 12, JSON.stringify(budget)));
  // volle Karte (Klasse 5 mit den Klasse-4-Inseln) auf dem iPad quer: Budget wie in der Suite 3d
  await page.setViewportSize({ width: 1180, height: 820 });
  await require('../lib/drei').sehend(page);
  await page.evaluate(() => { LT.app.showSplash(); LT.app.showHome(); });
  await page.evaluate(() => new Promise((r) => { const W = LT.w3d, f = W.stats.frames, t0 = performance.now(); (function p() { if (W.stats.frames >= f + 8 || performance.now() - t0 > 40000) r(); else setTimeout(p, 30); })(); }));
  const px = await page.evaluate(() => Object.assign({ inseln: Object.keys(LT.w3d.islands).length }, LT.w3d.debugPixels()));
  out.push(res(`Weltkarte mit allen ${px.inseln - 1} Inseln: ${px.calls} Draw-Calls (< 200), ${px.triangles} Dreiecke (< 150000)`, px.ok && px.inseln === 10 && px.calls > 0 && px.calls < 200 && px.triangles < 150000, JSON.stringify(px)));
  await page.context().close();
  return out;
};
