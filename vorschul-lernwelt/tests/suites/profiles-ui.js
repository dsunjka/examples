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
    const tiles = n < 6 ? n + 1 : n; // dazu die Kachel „➕ Neu“ (bei der Obergrenze von 6 Kindern entfällt sie)
    add(`Wer spielt? (${label}): ${n} große Tier-Bilder (+ „➕ Neu“), jede Tippfläche ≥ 96 px, nichts ragt heraus`, r.screen === 'who' && r.n === tiles && r.minW >= 96 && r.minH >= 96 && r.within && r.noHScroll, JSON.stringify(r));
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
    await page.evaluate(() => { window.__before = 1; window.addEventListener('lt:kind', () => { window.__before = 0; }, { once: true }); /* Wechsel ohne Neuladen */ });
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
      ov.querySelector('.gate-input').value = ans;
      ov.querySelector('.gate-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    await page.evaluate(() => LT.app.showParents('settings'));
    const q = (sel) => page.$(sel);
    let r = await page.evaluate(() => ({ card: !!document.querySelector('.kids-card'), rows: document.querySelectorAll('.kids-card .kid-row').length, del: document.querySelectorAll('[data-kid-delete]').length, bind: !!document.querySelector('[data-bind]'), add: !!document.querySelector('[data-kid-new=add]') }));
    add('Elternbereich: Karte „Kinder“ mit dem einen Kind, Hinzufügen und „Gerät fest“ möglich, Löschen erst ab zwei Kindern', r.card && r.rows === 1 && r.del === 0 && r.bind && r.add, JSON.stringify(r));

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
    await page.evaluate(() => { window.__before = 1; window.addEventListener('lt:kind', () => { window.__before = 0; }, { once: true }); /* Wechsel ohne Neuladen */ });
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
    await page.evaluate(() => { window.__before = 1; window.addEventListener('lt:kind', () => { window.__before = 0; }, { once: true }); /* Wechsel ohne Neuladen */ });
    await page.evaluate(() => Array.from(document.querySelectorAll('.overlay.ask .p-btn')).find((b) => b.textContent === 'Wechseln').click());
    await page.waitForFunction(() => !window.__before && window.LT && window.LT.app && document.querySelector('#app').children.length, null, { timeout: 8000 });
    const r2 = await page.evaluate(() => ({ active: LT.profiles.activeId(), stars: LT.progress.profile.stars, bound: LT.profiles.bound() }));
    add('Wechsel aus dem Elternbereich: Neuladen mit dem anderen Kind (Bindung gilt beim nächsten Start weiter)', r2.active === 'p1' && r2.stars === 10 && r2.bound === 'pk1', JSON.stringify(r2));
    await page.context().close();
  }

  /* ---------- Tier-Dialog: vergebene Tiere gesperrt, schmales Handy ---------- */
  {
    const longNames = registry([entry('p1', 'Maximiliane-Sophie', AV[0], 0), entry('pk1', 'Konstantinopolis', AV[1], 10), entry('pk2', 'Wilhelmine Charlotte', AV[2], 20)]);
    const page = await open(env, { viewport: { width: 320, height: 568 }, local: { profile: kid(10, { name: 'Maximiliane-Sophie' }), profiles: longNames }, picked: true });
    await page.evaluate(() => LT.app.showParents('settings'));
    await page.click('[data-kid-new=avatar]');
    await page.waitForSelector('.kid-avatar-opt');
    const r = await page.evaluate(() => {
      const opts = Array.from(document.querySelectorAll('.kid-avatar-opt'));
      const panel = document.querySelector('.overlay .panel').getBoundingClientRect();
      const grid = document.querySelector('.kid-avatar-grid').getBoundingClientRect();
      const taken = opts.filter((o) => o.disabled);
      const bounds = opts.map((o) => o.getBoundingClientRect());
      return {
        n: opts.length, taken: taken.length, marks: taken.filter((o) => o.querySelector('.kid-taken-mark')).length,
        names: taken.map((o) => (o.querySelector('small') || {}).textContent).join(),
        takenAv: taken.map((o) => o.dataset.avatar).join(''),
        freeEnabled: opts.filter((o) => !o.disabled).length,
        label: taken[0] && taken[0].getAttribute('aria-label'),
        inside: bounds.every((b) => b.left >= panel.left - 1 && b.right <= panel.right + 1),
        panelInside: panel.left >= 0 && panel.right <= window.innerWidth + 0.5,
        noHScroll: document.documentElement.scrollWidth <= window.innerWidth + 1,
        gridFits: grid.right <= panel.right + 1 && grid.left >= panel.left - 1,
        cols: getComputedStyle(document.querySelector('.kid-avatar-grid')).gridTemplateColumns.split(' ').length,
        ellipsis: getComputedStyle(document.querySelector('.kid-avatar-opt small')).textOverflow,
      };
    });
    add('Tier-Dialog: die Tiere der anderen Kinder sind gesperrt (ausgegraut, ✓, Name des Kindes, Bildschirmleser-Text)', r.taken === 3 && r.marks === 3 && r.takenAv === '🦊🐻🐼' && /Maximiliane/.test(r.names) && /Konstantinopolis/.test(r.names) && /schon vergeben/.test(r.label) && r.freeEnabled === 9, JSON.stringify(r));
    add('Tier-Dialog bei 320 px: 4 gleich breite Spalten, nichts ragt heraus, lange Namen mit Auslassung', r.cols === 4 && r.inside && r.panelInside && r.noHScroll && r.gridFits && r.ellipsis === 'ellipsis', JSON.stringify(r));
    const before = await page.evaluate(() => document.querySelectorAll('.overlay').length);
    await page.evaluate(() => document.querySelector('.kid-avatar-opt:disabled').click());
    const afterClick = await page.evaluate(() => document.querySelectorAll('.overlay').length);
    add('Tier-Dialog: ein vergebenes Tier lässt sich nicht wählen (Dialog bleibt offen)', before === 1 && afterClick === 1);
    await page.click('.kid-avatar-opt:has-text("🐰")');
    const pick = await page.evaluate(() => document.querySelector('[data-kid-new=avatar]').textContent);
    add('Tier-Dialog: ein freies Tier wird übernommen', pick === '🐰', pick);
    await page.context().close();
  }

  /* ---------- „Wer spielt?“ im Querformat 568×320 mit 6 Kindern ---------- */
  {
    const page = await open(env, { viewport: { width: 568, height: 320 }, local: { profile: kid(3), profiles: reg(6) } });
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => {
      const scr = document.querySelector('.who');
      const head = document.querySelector('.who-head').getBoundingClientRect();
      const cards = Array.from(document.querySelectorAll('.who-card')).map((c) => c.getBoundingClientRect());
      const o = { scrollTop: scr.scrollTop, headTop: Math.round(head.top), scrollable: scr.scrollHeight > scr.clientHeight + 1, sh: scr.scrollHeight, ch: scr.clientHeight, minW: Math.round(Math.min(...cards.map((b) => b.width))), minH: Math.round(Math.min(...cards.map((b) => b.height))), within: cards.every((b) => b.left >= 0 && b.right <= window.innerWidth + 1), justify: getComputedStyle(scr).justifyContent };
      const topbar = document.querySelector('.topbar');
      o.firstReachable = head.top >= (topbar ? topbar.getBoundingClientRect().bottom : 0) - 1 && head.top >= 0;
      scr.scrollTop = scr.scrollHeight;
      const last = document.querySelectorAll('.who-card')[5].getBoundingClientRect();
      o.lastReachable = last.bottom <= window.innerHeight + 1 && last.top >= 0;
      scr.scrollTop = 0;
      const top = document.querySelector('.who-head').getBoundingClientRect().top;
      o.topAfter = Math.round(top);
      return o;
    });
    add('Wer spielt? 568×320, 6 Kinder: Überschrift oben erreichbar (nicht abgeschnitten), unterste Karte erreichbar, Tippflächen ≥ 96 px, nichts ragt seitlich heraus', r.firstReachable && r.lastReachable && r.minW >= 96 && r.minH >= 96 && r.within && r.topAfter >= 0, JSON.stringify(r));
    // Karte antippen funktioniert auch hier
    const hit = await page.evaluate(() => { const c = document.querySelectorAll('.who-card')[5]; c.scrollIntoView({ block: 'center' }); const b = c.getBoundingClientRect(); return c.contains(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)); });
    add('Wer spielt? 568×320, 6 Kinder: auch die letzte Karte ist tippbar', hit);
    await page.context().close();
  }

  /* ---------- Namensfelder und Überschriften bleiben synchron ---------- */
  {
    const page = await open(env, { local: { profile: kid(10, { name: 'Mia' }), profiles: reg(2) }, picked: true });
    await page.evaluate(() => LT.app.showParents('settings'));
    const titles = () => page.evaluate(() => ({ h: document.querySelector('[data-kid-title]').textContent, field: document.querySelector('input[data-active-name]').value, row: document.querySelector('[data-kid-name="p1"]').value, head: document.querySelector('[data-kid-head-name]').textContent }));
    let t = await titles();
    add('Überschrift „Kind: …“, Namensfeld, Kinder-Karte und Kopfzeile nennen dasselbe Kind', /Kind: 🦊 Mia \(spielt gerade\)/.test(t.h) && t.field === 'Mia' && t.row === 'Mia' && /🦊 Mia/.test(t.head), JSON.stringify(t));
    // in der Karte „Kinder“ umbenennen → Überschrift, Namensfeld, Kopfzeile sofort neu, ohne Neuaufbau
    await page.evaluate(() => { window.__marker = document.querySelector('.kids-card'); });
    await page.fill('[data-kid-name="p1"]', 'Mimi');
    await page.dispatchEvent('[data-kid-name="p1"]', 'change');
    t = await titles();
    const same = await page.evaluate(() => window.__marker === document.querySelector('.kids-card'));
    add('Umbenennen in der Karte „Kinder“: Überschrift, Namensfeld und Kopfzeile ändern sich sofort (kein Neuaufbau)', /Mimi/.test(t.h) && t.field === 'Mimi' && /Mimi/.test(t.head) && same, JSON.stringify(t));
    // im Namensfeld umbenennen → Kinder-Karte, Überschrift, Kopfzeile
    await page.fill('input[data-active-name]', 'Mia M');
    await page.dispatchEvent('input[data-active-name]', 'change');
    t = await titles();
    add('Umbenennen im Namensfeld: Karte „Kinder“, Überschrift und Kopfzeile ziehen sofort nach', /Mia M/.test(t.h) && t.row === 'Mia M' && /Mia M/.test(t.head), JSON.stringify(t));
    // Tier ändern: Knopf und Kopfzeile
    await page.click('[data-kid-avatar="p1"]');
    await page.click('.kid-avatar-opt:has-text("🐯")');
    await page.waitForTimeout(150);
    t = await titles();
    add('Tier ändern: Überschrift und Kopfzeile zeigen das neue Tier', /🐯/.test(t.h) && /🐯/.test(t.head), JSON.stringify(t));
    await page.context().close();
  }

  /* ---------- Kopfzeile im Elternbereich (ab zwei Kindern) ---------- */
  {
    const page = await open(env, { local: { profile: kid(10, { name: 'Mia' }), 'p:pk1:profile': kid(4, { name: 'Kind1' }), profiles: reg(2) }, picked: true });
    const seen = {};
    for (const tab of ['overview', 'progress', 'lesen', 'didactics', 'settings', 'help']) {
      seen[tab] = await page.evaluate((t) => { LT.app.showParents(t); const h = document.querySelector('[data-kid-head]'); return h ? h.textContent : null; }, tab);
    }
    add('Kopfzeile „🦊 Mia (spielt gerade)“ oben in Überblick, Lernstand, Pädagogik und Einstellungen (nicht in der Hilfe)', ['overview', 'progress', 'lesen', 'didactics', 'settings'].every((t) => /🦊 Mia/.test(seen[t] || '') && /spielt gerade/.test(seen[t])) && seen.help === null, JSON.stringify(seen));
    await page.evaluate(() => LT.app.showParents('progress'));
    const st = await page.evaluate(() => { const h = document.querySelector('[data-kid-head]'); const tabs = h.parentElement; return { sticky: getComputedStyle(tabs).position, inTabs: tabs.classList.contains('tabs'), first: tabs.firstElementChild === h, tabsCount: tabs.querySelectorAll('.tab').length, top: Math.round(h.getBoundingClientRect().top) }; });
    add('Kopfzeile ist fest (klebt mit den Reitern oben) und steht über den Reitern', st.sticky === 'sticky' && st.inTabs && st.first && st.tabsCount === 6 && st.top >= 0, JSON.stringify(st));
    // Wechsel aus der Kopfzeile
    await page.click('[data-kid-head-switch]');
    await page.waitForSelector('[data-kid-pick="pk1"]');
    await page.click('[data-kid-pick="pk1"]');
    await page.waitForSelector('.overlay.ask:has-text("wechseln")');
    const q = await page.evaluate(() => document.querySelector('.overlay.ask .ask-text').textContent);
    await page.evaluate(() => { window.__before = 1; window.addEventListener('lt:kind', () => { window.__before = 0; }, { once: true }); /* Wechsel ohne Neuladen */ });
    await page.evaluate(() => Array.from(document.querySelectorAll('.overlay.ask .p-btn')).find((b) => b.textContent === 'Wechseln').click());
    await page.waitForFunction(() => !window.__before && window.LT && window.LT.app && document.querySelector('#app').children.length, null, { timeout: 8000 });
    const r = await page.evaluate(() => ({ active: LT.profiles.activeId(), stars: LT.progress.profile.stars }));
    add('Kopfzeile: „Wechseln“ → Kind wählen → Rückfrage mit Name und Tier → Neuladen als dieses Kind', /🐻 Kind1/.test(q) && /🦊 Mia/.test(q) && r.active === 'pk1' && r.stars === 4, q + JSON.stringify(r));
    await page.context().close();
  }
  {
    // ein Kind: keine Kopfzeile, kein Chip; bei Rückfragen keine Namen
    const page = await open(env, { local: { profile: kid(10, { name: 'Mia' }) } });
    const r = await page.evaluate(() => {
      LT.app.showParents('overview');
      const o = { head: !!document.querySelector('[data-kid-head]') };
      LT.app.showHome();
      o.chip = !!document.querySelector('.kid-chip');
      return o;
    });
    add('nur ein Kind: weder Kopfzeile im Elternbereich noch Tier-Chip auf der Weltkarte', !r.head && !r.chip, JSON.stringify(r));
    await page.context().close();
  }

  /* ---------- Tier-Chip auf der Weltkarte ---------- */
  for (const [label, viewport] of [['Tablet', { width: 1024, height: 768 }], ['Handy 320×568', { width: 320, height: 568 }]]) {
    const page = await open(env, { viewport, local: { profile: kid(10, { name: 'Mia' }), 'p:pk1:profile': kid(4), profiles: reg(2) }, picked: true, query: '&profile=pk1' });
    const r = await page.evaluate(() => {
      const c = document.querySelector('.topbar .kid-chip');
      const b = c ? c.getBoundingClientRect() : null;
      const bar = document.querySelector('.topbar').getBoundingClientRect();
      const kids = Array.from(document.querySelectorAll('.topbar > *')).map((n) => n.getBoundingClientRect());
      return {
        chip: !!c, text: c && c.textContent, tag: c && c.tagName, role: c && c.getAttribute('role'), label: c && c.getAttribute('aria-label'),
        pe: c && getComputedStyle(c).pointerEvents, clickable: c && (c.tagName === 'BUTTON' || c.tagName === 'A' || c.hasAttribute('tabindex') || !!c.closest('button, a')),
        size: b && Math.round(b.width), inBar: kids.every((k) => k.right <= bar.right + 1 && k.left >= bar.left - 1), noHScroll: document.documentElement.scrollWidth <= window.innerWidth + 1,
        stars: !!document.querySelector('.topbar .star-counter'),
      };
    });
    add(`Tier-Chip (${label}): zeigt das Tier des spielenden Kindes (🐻), kein Text nötig, nicht antippbar (kein Knopf, pointer-events: none), Kopfzeile bleibt heil`, r.chip && r.text.trim() === '🐻' && r.tag === 'SPAN' && r.role === 'img' && /Kind1/.test(r.label) && r.pe === 'none' && !r.clickable && r.inBar && r.noHScroll && r.stars, JSON.stringify(r));
    // Antippen tut nichts
    const same = await page.evaluate(() => { document.querySelector('.kid-chip').click(); return LT.app.screen; });
    add(`Tier-Chip (${label}): Antippen bewirkt nichts (keine Verwaltung für Kinder)`, same === 'home' && !(await page.$('.overlay')));
    await page.context().close();
  }

  /* ---------- Neues Kind: Hinweis „Lernstufe/Tageslimit prüfen“ ---------- */
  {
    const page = await open(env, { local: { profile: kid(10, { name: 'Mia' }) } });
    await page.evaluate(() => LT.app.showParents('settings'));
    await page.fill('[data-kid-new=name]', 'Ben');
    await page.click('[data-kid-new=add]');
    await page.waitForSelector('.overlay.ask');
    const ask = await page.evaluate(() => document.querySelector('.overlay.ask .ask-text').textContent);
    await page.evaluate(() => Array.from(document.querySelectorAll('.overlay.ask .p-btn')).find((b) => b.textContent === 'Später').click());
    await page.waitForTimeout(200);
    const r = await page.evaluate(() => { const h = document.querySelector('[data-kid-hint]'); return { text: h && h.textContent, id: h && h.dataset.kidHint, picker: LT.profiles.needPicker(), screen: LT.app.screen, sw: !!document.querySelector('[data-kid-hint-switch]') }; });
    add('Kind anlegen: Hinweis „Lernstufe und Tageslimit für 🐻 Ben prüfen – gelten je Kind“ im Elternbereich, Wechsel-Knopf', r.text && /Lernstufe und Tageslimit für 🐻 Ben prüfen/.test(r.text) && /je Kind/.test(r.text) && r.sw && /je Kind/.test(ask), JSON.stringify(r) + ask);
    add('Kind anlegen, „Später“: das spielende Kind bleibt dran – kein „Wer spielt?“ beim Zurückgehen', r.screen === 'parents' && !r.picker, JSON.stringify(r));
    await page.evaluate(() => { document.querySelector('[data-kid-hint-done]').click(); });
    const gone = await page.evaluate(() => !document.querySelector('[data-kid-hint]') && LT.profiles.hints().length === 0);
    add('Hinweis „Erledigt“: verschwindet dauerhaft', gone);
    await page.context().close();
  }

  /* ---------- Löschen: kompletter Export, ehrlicher Text ---------- */
  {
    const bens = { 'p:pk1:profile': kid(4, { name: 'Kind1' }), 'p:pk1:reise': { done: { a: 1 }, chests: {}, intros: {}, tries: {} }, 'p:pk1:wissenKarten': { t: [1] }, 'p:pk1:ausmalen-x': { fills: { a: 1 }, t: 1 }, 'p:pk1:nlHints': { h: 1 } };
    const page = await open(env, { local: Object.assign({ profile: kid(10, { name: 'Mia' }), profiles: reg(2) }, bens), picked: true });
    await page.evaluate(() => LT.app.showParents('settings'));
    await page.click('[data-kid-delete="pk1"]');
    await page.waitForSelector('.overlay.ask');
    const t1 = await page.evaluate(() => document.querySelector('.overlay.ask .ask-text').textContent);
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 4000 }), page.click('.overlay [data-kid-export="pk1"]')]);
    const file = JSON.parse(require('fs').readFileSync(await dl.path(), 'utf8'));
    add('Löschen: „Spielstand sichern“ enthält den KOMPLETTEN Stand des Kindes (profile, reise, wissenKarten, ausmalen-*, nlHints) und nennt das Kind', file.lernwelt === 'kind' && file.kid.id === 'pk1' && ['profile', 'reise', 'wissenKarten', 'ausmalen-x', 'nlHints'].every((k) => k in file.keys) && file.keys.profile.stars === 4 && /kind1/.test(dl.suggestedFilename()), JSON.stringify(Object.keys(file.keys)) + dl.suggestedFilename());
    add('Löschen Stufe 1: Text sagt die Wahrheit (kompletter Stand in der Datei, Wiederherstellen über „Sicherung laden“ bei einem neuen Kind)', /kompletten Stand/.test(t1) && /Sicherung laden/.test(t1) && /Reise/.test(t1) && /Forscherbuch/.test(t1) && /🐻 Kind1/.test(t1), t1);
    await page.evaluate(() => Array.from(document.querySelectorAll('.overlay.ask .p-btn')).find((b) => b.textContent === 'Weiter').click());
    await page.waitForTimeout(150);
    const t2 = await page.evaluate(() => document.querySelector('.overlay.ask .ask-text').textContent);
    add('Löschen Stufe 2 ohne Konto: sagt ehrlich, dass keine Kopie zurückbleibt (keine Behauptung über eine Konto-Kopie)', /Ohne Konto bleibt keine Kopie/.test(t2) && !/Sicherheitskopie/.test(t2), t2);
    await page.evaluate(() => Array.from(document.querySelectorAll('.overlay.ask .p-btn')).find((b) => b.textContent === 'Abbrechen').click());
    // Datei in ein neues Kind einspielen (Rundreise): löschen, neu anlegen, wechseln, „Sicherung laden“
    await page.evaluate(() => Array.from(document.querySelectorAll('.overlay.ask .p-btn')).find((b) => b.textContent === 'Endgültig löschen') || 0);
    await page.context().close();
  }

  /* ---------- „Sicherung laden“: Rückfrage mit Name + Tier, Warnung bei fremder Datei ---------- */
  {
    const page = await open(env, { local: { profile: kid(10, { name: 'Mia' }), 'p:pk1:profile': kid(4, { name: 'Kind1' }), 'p:pk1:reise': { done: { a: 1 }, chests: {}, intros: {}, tries: {} }, profiles: reg(2) }, picked: true });
    const full = await page.evaluate(() => LT.profiles.exportFull('pk1'));
    const fs = require('fs'), os = require('os'), path = require('path');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lt-'));
    const f1 = path.join(dir, 'lernwelt-fortschritt-kind1-2026-12-11.json');
    fs.writeFileSync(f1, full);
    await page.evaluate(() => LT.app.showParents('settings'));
    await page.setInputFiles('input[type=file]', f1);
    await page.waitForSelector('.overlay.ask');
    const warn = await page.evaluate(() => ({ text: document.querySelector('.overlay.ask .ask-text').textContent, btns: Array.from(document.querySelectorAll('.overlay.ask .p-btn')).map((b) => b.textContent) }));
    add('Sicherung laden (Datei von Kind 2, aktiv ist Kind 1): Warnung nennt beide Kinder mit Tier; Standard ist Abbrechen', /Achtung/.test(warn.text) && /🐻 Kind1/.test(warn.text) && /🦊 Mia/.test(warn.text) && warn.btns.includes('Trotzdem laden') && warn.btns.includes('Abbrechen'), JSON.stringify(warn));
    await page.evaluate(() => Array.from(document.querySelectorAll('.overlay.ask .p-btn')).find((b) => b.textContent === 'Abbrechen').click());
    await page.waitForTimeout(150);
    let r = await page.evaluate(() => ({ stars: LT.progress.profile.stars, reise: LT.store.get('reise', null) }));
    add('Sicherung laden abgebrochen: Stand von Kind 1 unverändert', r.stars === 10 && !r.reise, JSON.stringify(r));
    // passende Datei (eigene Kennung): normale Rückfrage mit Name + Tier, dann geladen inkl. Reise
    const mine = await page.evaluate(() => { LT.store.set('reise', { done: { m: 1 }, chests: {}, intros: {}, tries: {} }); LT.progress.setStars(12); return LT.profiles.exportFull('p1'); });
    const f2 = path.join(dir, 'lernwelt-fortschritt-mia-2026-12-11.json');
    fs.writeFileSync(f2, mine);
    await page.evaluate(() => { LT.progress.setStars(99); LT.store.remove('reise'); });
    await page.setInputFiles('input[type=file]', f2);
    await page.waitForSelector('.overlay.ask');
    const ask = await page.evaluate(() => document.querySelector('.overlay.ask .ask-text').textContent);
    await page.evaluate(() => Array.from(document.querySelectorAll('.overlay.ask .p-btn')).find((b) => b.textContent === 'Sicherung laden').click());
    await page.waitForTimeout(300);
    r = await page.evaluate(() => ({ stars: LT.progress.profile.stars, reise: (LT.store.get('reise', {}) || {}).done }));
    add('Sicherung laden (eigene Datei): Rückfrage nennt „🦊 Mia“, danach sind Sterne UND Reise zurück (kompletter Import)', /🦊 Mia/.test(ask) && r.stars === 12 && r.reise && r.reise.m === 1 && !/Achtung/.test(ask), ask + JSON.stringify(r));
    // bisheriges reines Profil (Altformat) mit Dateiname eines anderen Kindes → Warnung, „Trotzdem laden“ lädt nur das Profil
    const f3 = path.join(dir, 'lernwelt-fortschritt-kind1-2026-01-01.json');
    fs.writeFileSync(f3, JSON.stringify(kid(77)));
    await page.setInputFiles('input[type=file]', f3);
    await page.waitForSelector('.overlay.ask');
    const w3 = await page.evaluate(() => document.querySelector('.overlay.ask .ask-text').textContent);
    await page.evaluate(() => Array.from(document.querySelectorAll('.overlay.ask .p-btn')).find((b) => b.textContent === 'Trotzdem laden').click());
    await page.waitForTimeout(300);
    r = await page.evaluate(() => ({ stars: LT.progress.profile.stars, reise: (LT.store.get('reise', {}) || {}).done, name: LT.progress.profile.name }));
    add('Sicherung laden (Altformat, Dateiname eines anderen Kindes): Warnung; „Trotzdem laden“ lädt nur das Profil, Reise bleibt, Name bleibt', /Achtung/.test(w3) && /Kind1/.test(w3) && r.stars === 77 && r.reise && r.reise.m === 1 && r.name === 'Mia', w3 + JSON.stringify(r));
    // kaputte Datei
    const f4 = path.join(dir, 'kaputt.json');
    fs.writeFileSync(f4, '{"x":1}');
    await page.setInputFiles('input[type=file]', f4);
    await page.waitForSelector('.overlay.ask');
    const bad = await page.evaluate(() => document.querySelector('.overlay.ask .ask-text').textContent);
    add('Sicherung laden: ungültige Datei wird abgelehnt, nichts geändert', /nicht gelesen/.test(bad) && (await page.evaluate(() => LT.progress.profile.stars)) === 77, bad);
    await page.context().close();
  }
  {
    // ein Kind: „Sicherung laden“ wie bisher (ohne zusätzliche Rückfrage)
    const page = await open(env, { local: { profile: kid(10, { name: 'Mia' }) } });
    const fs = require('fs'), os = require('os'), path = require('path');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lt-'));
    const f = path.join(dir, 'alt.json');
    fs.writeFileSync(f, JSON.stringify(kid(31)));
    await page.evaluate(() => LT.app.showParents('settings'));
    await page.setInputFiles('input[type=file]', f);
    await page.waitForFunction(() => LT.progress.profile.stars === 31, null, { timeout: 3000 }).catch(() => {});
    const r = await page.evaluate(() => ({ stars: LT.progress.profile.stars, ask: !!document.querySelector('.overlay.ask') }));
    add('Sicherung laden bei einem Kind: wie bisher direkt eingelesen (keine Zusatzfrage)', r.stars === 31 && !r.ask, JSON.stringify(r));
    await page.context().close();
  }

  /* ---------- Überzählige Kinder: Hinweis im Elternbereich ---------- */
  {
    const list = Array.from({ length: 6 }, (_, i) => entry(i === 0 ? 'p1' : 'pk' + i, i === 0 ? 'Mia' : 'Kind' + i, AV[i], i * 10));
    const r0 = registry(list);
    r0.extra = [entry('pxa', 'Extra', '🐸', 100)];
    const page = await open(env, { local: { profile: kid(10, { name: 'Mia' }), profiles: r0 }, picked: true });
    await page.evaluate(() => LT.app.showParents('settings'));
    const r = await page.evaluate(() => ({ note: (document.querySelector('[data-kid-overflow]') || {}).textContent, rows: document.querySelectorAll('.kids-card .kid-row').length, add: !!document.querySelector('[data-kid-new=add]') }));
    add('Mehr als 6 Kinder bekannt: Hinweis nennt die nicht angezeigten (Name + Tier), 6 Zeilen, kein „Hinzufügen“', r.rows === 6 && !r.add && /Extra/.test(r.note || '') && /🐸/.test(r.note || '') && /Löschen Sie ein Kind/.test(r.note || ''), JSON.stringify(r));
    await page.context().close();
  }
  return out;
};
