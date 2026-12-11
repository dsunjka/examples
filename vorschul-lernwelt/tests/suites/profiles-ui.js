/* ==========================================================================
   Mehrere Kinder – Oberfläche: „Wer spielt?“ (Handy/Tablet, Tippflächen, Flos Satz), Gerät fest
   zugeordnet, Karte „Kinder“ im Elternbereich (anlegen, umbenennen, Tier, löschen in zwei Stufen,
   Gerätebindung), Kind selbst kann nichts verwalten.
   ========================================================================== */
const { res, kid, entry, registry, open, dump, viaReload } = require('./profiles-lib');

const AV = ['🦊', '🐻', '🐼', '🐰', '🐱', '🐶'];
const reg = (n, extra) => registry(Array.from({ length: n }, (_, i) => entry(i === 0 ? 'p1' : 'pk' + i, i === 0 ? 'Mia' : 'Kind' + i, AV[i], i * 10)), extra);

module.exports = async function profilesUi(env) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Kinder-Oberfläche: ' + name, ok, reason));

  /* ---------- „Wer spielt?“ ---------- */
  for (const [label, viewport, n] of [['Handy 375×667', { width: 375, height: 667 }, 2], ['Handy klein 320×568, 6 Kinder', { width: 320, height: 568 }, 6], ['Tablet 1024×768', { width: 1024, height: 768 }, 3], ['Tablet hoch 768×1024, 6 Kinder', { width: 768, height: 1024 }, 6]]) {
    const page = await open(env, { viewport, local: { profile: kid(3), profiles: reg(n) } });
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('.who-card'));
      const rects = cards.map((c) => { const b = c.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height), Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]; });
      const scr = document.querySelector('.who-screen');
      const name = document.querySelector('.who-name');
      return { screen: LT.app.screen, n: cards.length, rects, minW: Math.min(...rects.map((x) => x[0])), minH: Math.min(...rects.map((x) => x[1])), within: rects.every((x) => x[2] >= 0 && x[4] <= window.innerWidth + 1), noHScroll: document.documentElement.scrollWidth <= window.innerWidth + 1, nameSize: name ? parseFloat(getComputedStyle(name).fontSize) : 0, animalSize: parseFloat(getComputedStyle(document.querySelector('.who-animal')).fontSize), scrollable: scr ? scr.scrollHeight : 0 };
    });
    add(`Wer spielt? (${label}): ${n} große Tier-Bilder, jede Tippfläche ≥ 96 px, nichts ragt heraus`, r.screen === 'who' && r.n === n && r.minW >= 96 && r.minH >= 96 && r.within && r.noHScroll, JSON.stringify(r));
    add(`Wer spielt? (${label}): Tier groß (≥ 64 px), Name nur klein als Zusatz (≤ 16 px)`, r.animalSize >= 64 && r.nameSize > 0 && r.nameSize <= 16, JSON.stringify(r));
    if (n === 6) {
      // erreichbar: jede Karte lässt sich in den sichtbaren Bereich scrollen und tippen
      const reach = await page.evaluate(() => Array.from(document.querySelectorAll('.who-card')).every((c) => { c.scrollIntoView({ block: 'center' }); const b = c.getBoundingClientRect(); const e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return c.contains(e); }));
      add(`Wer spielt? (${label}): alle Karten erreichbar und tippbar`, reach);
    }
    await page.context().close();
  }
  {
    const page = await open(env, { local: { profile: kid(3), profiles: reg(2) } });
    await page.waitForTimeout(100);
    const said = await page.evaluate(async () => {
      const said = [];
      LT.speech.say = (t) => { said.push(t); return Promise.resolve(); };
      LT.profilesUI.showWho(() => {});
      await new Promise((r) => setTimeout(r, 500));
      return { said, sentence: LT.app.SAY.WHO };
    });
    add('Wer spielt? Flo spricht „Wer spielt heute?“ als ganzen Satz (auch aufgenommen)', said.said.length >= 1 && said.said.every((t) => t === 'Wer spielt heute?') && said.sentence === 'Wer spielt heute?', JSON.stringify(said));
    await page.context().close();
  }
  {
    // Tippen: anderes Kind → Wechsel (Neuladen), danach kein erneutes „Wer spielt?“ in dieser Sitzung
    const page = await open(env, { local: { profile: kid(7), profiles: reg(3) } });
    const act = await page.evaluate(() => ({ screen: LT.app.screen, active: LT.profiles.activeId(), picker: LT.profiles.needPicker() }));
    add('mehrere Kinder, Gerät nicht fest: „Wer spielt?“ erscheint beim Start (Testmodus: statt Weltkarte)', act.screen === 'who' && act.picker, JSON.stringify(act));
    await page.evaluate(() => { window.__before = 1; });
    await page.click('.who-card[data-profile="pk2"]');
    await page.waitForFunction(() => !window.__before && window.LT && window.LT.app && document.querySelector('#app').children.length, null, { timeout: 8000 });
    const r = await page.evaluate(() => ({ screen: LT.app.screen, active: LT.profiles.activeId(), picker: LT.profiles.needPicker(), stars: LT.progress.profile.stars, name: LT.progress.profile.name }));
    add('Tier antippen: dieses Kind spielt (Neuladen), danach direkt die Weltkarte – kein zweites „Wer spielt?“', r.screen === 'home' && r.active === 'pk2' && !r.picker && r.stars === 0 && r.name === 'Kind2', JSON.stringify(r));
    await page.reload();
    await page.waitForFunction(() => window.LT && window.LT.app && document.querySelector('#app').children.length);
    const again = await page.evaluate(() => ({ screen: LT.app.screen, active: LT.profiles.activeId() }));
    add('weiteres Neuladen derselben Sitzung: kein erneutes „Wer spielt?“, gleiches Kind', again.screen === 'home' && again.active === 'pk2', JSON.stringify(again));
    await page.context().close();
  }
  {
    // dasselbe Kind antippen: kein Neuladen
    const page = await open(env, { local: { profile: kid(7), profiles: reg(2) } });
    await page.evaluate(() => { window.__keep = 1; });
    await page.click('.who-card[data-profile="p1"]');
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => ({ kept: window.__keep === 1, screen: LT.app.screen }));
    add('das schon aktive Kind antippen: ohne Neuladen weiter zur Weltkarte', r.kept && r.screen === 'home', JSON.stringify(r));
    await page.context().close();
  }
  {
    // Gerät fest zugeordnet: direkt starten, auch gegen „zuletzt aktiv“
    const page = await open(env, { local: { profile: kid(7), 'p:pk1:profile': kid(40), profiles: reg(2), profileDevice: 'pk1', profileActive: 'p1' } });
    const r = await page.evaluate(() => ({ screen: LT.app.screen, active: LT.profiles.activeId(), bound: LT.profiles.bound(), picker: LT.profiles.needPicker(), stars: LT.progress.profile.stars }));
    add('Gerät fest einem Kind zugeordnet: startet direkt mit diesem Kind, kein „Wer spielt?“', r.screen === 'home' && r.active === 'pk1' && r.bound === 'pk1' && !r.picker && r.stars === 40, JSON.stringify(r));
    // Zuordnung ist gerätelokal und nicht im Konto-Stand; ungültige Zuordnung (Kind gelöscht) wird ignoriert
    const keys = await page.evaluate(() => { const c = LT.cloud && LT.cloud._decideLocal ? Object.keys(JSON.parse(LT.cloud._decideLocal().payload).keys) : []; return c; });
    add('Gerätebindung, aktives Profil und Liste stehen nicht im Konto-Stand', !keys.some((k) => /profileDevice|profileActive|profiles/.test(k)), keys.join());
    await page.evaluate(() => LT.profiles.bind(null));
    add('Zuordnung aufheben: nächste Sitzung fragt wieder', await page.evaluate(() => { sessionStorage.clear(); return LT.profiles.needPicker(); }));
    await page.context().close();
    const p2 = await open(env, { local: { profile: kid(7), profiles: reg(2), profileDevice: 'pgone' }, picked: true });
    const r2 = await p2.evaluate(() => ({ bound: LT.profiles.bound(), active: LT.profiles.activeId() }));
    add('Zuordnung auf ein nicht (mehr) vorhandenes Kind wird ignoriert (Start mit dem ersten Kind)', r2.bound === null && r2.active === 'p1', JSON.stringify(r2));
    await p2.context().close();
  }
  {
    // aktives Profil existiert nicht mehr (auf anderem Gerät gelöscht): Rückfall, Reste werden entfernt
    const page = await open(env, { local: { profile: kid(7), 'p:pdel:profile': kid(9), profiles: registry([entry('p1', 'Mia', '🦊', 0)], { pdel: 99 }), profileActive: 'pdel' }, picked: true });
    const r = await page.evaluate(() => ({ active: LT.profiles.activeId(), stars: LT.progress.profile.stars, left: Object.keys(localStorage).filter((k) => k.indexOf('p:pdel:') >= 0 || k.indexOf(':pdel:') >= 0) }));
    add('aktives Kind wurde (anderswo) gelöscht: Rückfall auf ein vorhandenes Kind, lokale Reste werden entfernt', r.active === 'p1' && r.stars === 7 && !r.left.length, JSON.stringify(r));
    await page.context().close();
  }

  /* ---------- Elternbereich: Karte „Kinder“ ---------- */
  {
    const page = await open(env, { local: { profile: kid(10, { name: 'Mia' }) } });
    // Kind selbst: nirgends im Kinder-Bereich etwas anlegen oder löschen
    const child = await page.evaluate(async () => {
      const o = {};
      o.home = !document.querySelector('[data-kids], .kids-card, [data-kid-new], [data-kid-delete]');
      LT.app.showArea(LT.areas[0].id); await new Promise((r) => setTimeout(r, 200));
      o.area = !document.querySelector('[data-kids], .kids-card, [data-kid-new], [data-kid-delete]');
      LT.app.showHome(); await new Promise((r) => setTimeout(r, 200));
      document.querySelector('[aria-label="Elternbereich"]').click();
      await new Promise((r) => setTimeout(r, 200));
      o.gate = !!document.querySelector('.overlay.gate') && LT.app.screen !== 'parents';
      o.gateNoKids = !document.querySelector('.kids-card');
      return o;
    });
    add('Kind selbst: Weltkarte und Inseln ohne Verwaltung; der Elternbereich liegt hinter der Eltern-Schranke', child.home && child.area && child.gate && child.gateNoKids, JSON.stringify(child));
    // Schranke lösen (Testmodus liefert die Antwort im DOM)
    await page.evaluate(async () => {
      const ov = document.querySelector('.overlay.gate');
      const ans = ov.dataset.answer;
      ans.split('').forEach((d) => Array.from(ov.querySelectorAll('.keypad button')).find((b) => b.textContent === d).click());
      Array.from(ov.querySelectorAll('.keypad button')).find((b) => b.textContent === 'OK').click();
    });
    await page.evaluate(() => LT.app.showParents('settings'));
    const q = (sel) => page.$(sel);
    let r = await page.evaluate(() => ({ card: !!document.querySelector('.kids-card'), rows: document.querySelectorAll('.kids-card .kid-row').length, del: document.querySelectorAll('[data-kid-delete]').length, bind: !!document.querySelector('[data-bind]'), add: !!document.querySelector('[data-kid-new=add]') }));
    add('Elternbereich: Karte „Kinder“ mit dem einen Kind, Hinzufügen möglich, Löschen/Gerätebindung erst ab zwei Kindern', r.card && r.rows === 1 && r.del === 0 && !r.bind && r.add, JSON.stringify(r));

    // anlegen
    await page.fill('[data-kid-new=name]', 'Ben');
    await page.click('[data-kid-new=avatar]');
    await page.click('.kid-avatar-opt:has-text("🐯")');
    await page.click('[data-kid-new=add]');
    await page.waitForSelector('.overlay.ask');
    await page.click('.overlay.ask .ask-buttons .p-btn.light'); // „Später“
    await page.waitForTimeout(200);
    r = await page.evaluate(() => ({ list: LT.profiles.list().map((e) => [e.name, e.avatar]), rows: document.querySelectorAll('.kids-card .kid-row').length, bind: !!document.querySelector('[data-bind]'), active: LT.profiles.activeId(), title: Array.from(document.querySelectorAll('.p-card h3')).map((h) => h.textContent).find((t) => /^Kind:/.test(t)) }));
    add('Kind anlegen (Name + Tier): erscheint in der Liste, das aktive Kind bleibt, Karte „Kind:“ nennt es', r.list.length === 2 && r.list[1][0] === 'Ben' && r.list[1][1] === '🐯' && r.rows === 2 && r.active === 'p1' && /Mia/.test(r.title || ''), JSON.stringify(r));
    add('ab zwei Kindern: Gerätebindung und Löschen werden angezeigt', r.bind && (await page.$$('[data-kid-delete]')).length === 2);
    const bid = await page.evaluate(() => LT.profiles.list()[1].id);

    // umbenennen, Tier ändern
    await page.fill(`[data-kid-name="${bid}"]`, 'Benno');
    await page.dispatchEvent(`[data-kid-name="${bid}"]`, 'change');
    await page.waitForTimeout(150);
    await page.click(`[data-kid-avatar="${bid}"]`);
    await page.click('.kid-avatar-opt:has-text("🦄")');
    await page.waitForTimeout(150);
    r = await page.evaluate((id) => ({ e: LT.profiles.get(id), stored: (LT.store.getFor(id, 'profile') || {}).name }), bid);
    add('Kind umbenennen und Tier ändern (Liste; Name steht auch im Spielstand des Kindes, sobald es einen gibt)', r.e.name === 'Benno' && r.e.avatar === '🦄', JSON.stringify(r));

    // Das Namensfeld gehört zum aktiven Kind
    await page.fill('input[placeholder="z. B. Max"]', 'Mimi');
    await page.dispatchEvent('input[placeholder="z. B. Max"]', 'change');
    await page.waitForTimeout(200);
    r = await page.evaluate((id) => ({ a: LT.profiles.get('p1').name, b: LT.profiles.get(id).name, pn: LT.progress.profile.name }), bid);
    add('Namensfeld des Elternbereichs gehört zum aktiven Kind (Liste und Spielstand), das andere bleibt', r.a === 'Mimi' && r.pn === 'Mimi' && r.b === 'Benno', JSON.stringify(r));

    // Löschen: zweistufig, Export-Angebot, Abbruch auf beiden Stufen löscht nichts
    await page.click(`[data-kid-delete="${bid}"]`);
    await page.waitForSelector('.overlay.ask');
    const st1 = await page.evaluate(() => ({ text: document.querySelector('.overlay.ask').textContent, btns: Array.from(document.querySelectorAll('.overlay.ask .p-btn')).map((b) => b.textContent) }));
    add('Löschen Stufe 1: bietet vorher das Sichern des Spielstands an', /sichern/.test(st1.text) && st1.btns.some((t) => /Spielstand sichern/.test(t)) && st1.btns.includes('Weiter') && st1.btns.includes('Abbrechen'), JSON.stringify(st1));
    await page.evaluate(() => Array.from(document.querySelectorAll('.overlay.ask .p-btn')).find((b) => b.textContent === 'Abbrechen').click());
    await page.waitForTimeout(100);
    let n = await page.evaluate(() => LT.profiles.count());
    add('Löschen abbrechen (Stufe 1): nichts gelöscht', n === 2, String(n));
    await page.click(`[data-kid-delete="${bid}"]`);
    await page.waitForSelector('.overlay.ask');
    await page.evaluate(() => Array.from(document.querySelectorAll('.overlay.ask .p-btn')).find((b) => b.textContent === 'Weiter').click());
    await page.waitForTimeout(150);
    const st2 = await page.evaluate(() => ({ text: (document.querySelector('.overlay.ask') || {}).textContent || '', btns: Array.from(document.querySelectorAll('.overlay.ask .p-btn')).map((b) => b.textContent) }));
    add('Löschen Stufe 2: eigene Rückfrage „Wirklich endgültig löschen“', /endgültig/.test(st2.text) && st2.btns.includes('Endgültig löschen'), JSON.stringify(st2));
    await page.evaluate(() => Array.from(document.querySelectorAll('.overlay.ask .p-btn')).find((b) => b.textContent === 'Abbrechen').click());
    await page.waitForTimeout(100);
    n = await page.evaluate(() => LT.profiles.count());
    add('Löschen abbrechen (Stufe 2): nichts gelöscht', n === 2, String(n));
    await page.evaluate((id) => { LT.store.setFor(id, 'profile', { version: 1, games: {}, stars: 3 }); LT.store.setFor(id, 'reise', { done: {} }); }, bid);
    await page.click(`[data-kid-delete="${bid}"]`);
    await page.waitForSelector('.overlay.ask');
    await page.evaluate(() => Array.from(document.querySelectorAll('.overlay.ask .p-btn')).find((b) => b.textContent === 'Weiter').click());
    await page.waitForTimeout(150);
    await page.evaluate(() => Array.from(document.querySelectorAll('.overlay.ask .p-btn')).find((b) => b.textContent === 'Endgültig löschen').click());
    await page.waitForTimeout(300);
    r = await page.evaluate((id) => ({ n: LT.profiles.count(), tomb: LT.profiles.isDeleted(id), left: Object.keys(localStorage).filter((k) => k.indexOf(':' + id + ':') >= 0), p1: LT.progress.profile.stars, rows: document.querySelectorAll('.kids-card .kid-row').length }), bid);
    add('Löschen bestätigt: Kind weg (Grabstein), seine lokalen Daten entfernt, das andere Kind unberührt', r.n === 1 && r.tomb && !r.left.length && r.p1 === 10 && r.rows === 1, JSON.stringify(r));
    const last = await page.evaluate(() => LT.profiles.remove('p1'));
    add('das letzte Kind kann nicht gelöscht werden', last === false && (await page.evaluate(() => LT.profiles.count())) === 1);

    // Export-Angebot: Datei wird erzeugt
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 4000 }).catch(() => null), page.click('.kid-actions .p-btn:has-text("Sichern")')]);
    add('„Sichern“ je Kind lädt den Spielstand als Datei herunter', !!dl && /lernwelt-fortschritt-.*\.json$/.test(dl.suggestedFilename()), dl && dl.suggestedFilename());

    // sechs Kinder: Grenze
    await page.evaluate(() => { while (LT.profiles.canAdd()) LT.profiles.create('K' + LT.profiles.count()); LT.app.showParents('settings'); });
    r = await page.evaluate(() => ({ rows: document.querySelectorAll('.kids-card .kid-row').length, add: !!document.querySelector('[data-kid-new=add]'), note: /höchstens 6/.test(document.querySelector('.kids-card').textContent) }));
    add('Höchstens 6 Kinder: bei sechs entfällt „Hinzufügen“, ein Hinweis erscheint', r.rows === 6 && !r.add && r.note, JSON.stringify(r));
    await page.context().close();
  }
  {
    // Gerät fest + Wechsel aus dem Elternbereich
    const page = await open(env, { local: { profile: kid(10, { name: 'Mia' }), 'p:pk1:profile': kid(4), profiles: reg(2) }, picked: true });
    await page.evaluate(() => LT.app.showParents('settings'));
    const info = await page.evaluate(() => document.querySelector('.kids-card').textContent);
    add('Elternbereich zeigt die Geräte-Zuordnung (nicht fest → fragt beim Start)', /nicht fest/.test(info) && /Wer spielt/.test(info), info.slice(-250));
    await page.selectOption('[data-bind]', 'pk1');
    await page.waitForSelector('.overlay.ask');
    await page.evaluate(() => { window.__before = 1; });
    await page.evaluate(() => Array.from(document.querySelectorAll('.overlay.ask .p-btn')).find((b) => b.textContent === 'Festlegen').click());
    await page.waitForFunction(() => !window.__before && window.LT && window.LT.app && document.querySelector('#app').children.length, null, { timeout: 8000 });
    const r = await page.evaluate(() => ({ bound: LT.profiles.bound(), active: LT.profiles.activeId(), stars: LT.progress.profile.stars }));
    add('„Dieses Gerät gehört fest: <Kind>“: Zuordnung gesetzt, Gerät wechselt zu diesem Kind', r.bound === 'pk1' && r.active === 'pk1' && r.stars === 4, JSON.stringify(r));
    await page.evaluate(() => LT.app.showParents('settings'));
    const t = await page.evaluate(() => document.querySelector('.kids-card').textContent + '|' + document.querySelector('.kid-row.active').dataset.kid + '|' + Array.from(document.querySelectorAll('.kid-badge')).map((b) => b.textContent).join());
    add('Elternbereich: Zuordnung sichtbar („📌 dieses Gerät“, „startet immer direkt“)', /startet immer direkt/.test(t) && /📌 dieses Gerät/.test(t) && /pk1/.test(t), t.slice(-200));
    // Wechsel zu einem anderen Kind aus dem Elternbereich
    await page.click('[data-kid-switch="p1"]');
    await page.waitForSelector('.overlay.ask');
    await page.evaluate(() => { window.__before = 1; });
    await page.evaluate(() => Array.from(document.querySelectorAll('.overlay.ask .p-btn')).find((b) => b.textContent === 'Wechseln').click());
    await page.waitForFunction(() => !window.__before && window.LT && window.LT.app && document.querySelector('#app').children.length, null, { timeout: 8000 });
    const r2 = await page.evaluate(() => ({ active: LT.profiles.activeId(), stars: LT.progress.profile.stars, bound: LT.profiles.bound() }));
    add('Wechsel aus dem Elternbereich: Neuladen mit dem anderen Kind (Bindung gilt beim nächsten Start weiter)', r2.active === 'p1' && r2.stars === 10 && r2.bound === 'pk1', JSON.stringify(r2));
    await page.context().close();
  }
  return out;
};
