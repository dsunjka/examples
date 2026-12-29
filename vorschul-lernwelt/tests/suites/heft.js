/* ==========================================================================
   „Mein Schreibheft“, Kern ohne Oberfläche (js/games/klasse4/heft-kern.js, LT.merge.texte…, LT.profiles.texteLaden)
   - kern:       Zusammenführen, Zufallsabläufe, Hinweise und Größe in Node (tests/lint-heft.js), ohne Browser
   - speichern:  im Browser mit echtem LT.store, LT.profiles und LT.cloud (Stub): hartes Schließen, zwei Tabs, voller Speicher, Kind wechseln, Sicherung
                 speichern und laden, Zurücksetzen, Kind löschen, Konto. Nach jedem Schritt steht der Text noch da.
   ========================================================================== */
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFile } = require('child_process');
const { res, kid, entry, registry, open, dump, reload, viaReload } = require('./profiles-lib');
const cloud = require('./cloud');

async function kern(add) {
  const [code, text] = await new Promise((ok) => execFile(process.execPath, [path.join(__dirname, '..', 'lint-heft.js'), '1500'], { maxBuffer: 1 << 24 }, (e, o, err) => ok([e ? 1 : 0, o + err])));
  add('Zusammenführen, Hinweise, Daten und Größe (tests/lint-heft.js)', code === 0 && /In Ordnung\./.test(text), text.split('\n').filter((l) => /✗|Fehler/.test(l)).slice(0, 6).join(' | '));
}

const bereit = (page) => page.waitForFunction(() => window.LT && LT.app && LT.k4 && LT.k4.heft && LT.k4.heft.blatt && document.querySelector('#app').children.length).then(() => page.evaluate(() => LT.store.ready && LT.store.ready.then(() => 1)));
/** Neuer Text im Heft des spielenden Kindes. → Kennung */
const schreib = (page, teile, titel) => page.evaluate(([t, ti]) => { const b = LT.k4.heft.blatt({ sorte: 'erz', thema: 'erz.5' }); if (ti) b.tippe('titel', ti); t.forEach((x, i) => b.tippe('t.' + i, x)); b.ende(); return b.id; }, [teile, titel || '']);
const heft = (page, kind) => page.evaluate((k) => LT.k4.heft.mappe(k || undefined).texte.map((x) => x.titel + '|' + x.teile.join('|')).sort(), kind);
const knopf = (page, text) => page.evaluate((t) => { Array.from(document.querySelectorAll('.overlay.ask .p-btn')).filter((b) => b.textContent.trim() === t).pop().click(); }, text);
const frage = (page, re) => page.waitForFunction((s) => { const p = Array.from(document.querySelectorAll('.overlay.ask .ask-text')).pop(); return p && new RegExp(s).test(p.textContent) ? p.textContent : false; }, re, { timeout: 6000 }).then((h) => h.jsonValue(), async () => 'fehlt; da ist: ' + await page.evaluate(() => Array.from(document.querySelectorAll('.overlay')).map((o) => o.textContent.slice(0, 200)).join(' / ')));

async function speichern(env, add) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lt-heft-'));
  try {
    { /* ---------- Entstehen, hartes Schließen, zwei Tabs, voller Speicher ---------- */
      const page = await open(env); await bereit(page);
      const r = await page.evaluate(() => { const H = LT.k4.heft; H.mappe(); const b = H.blatt({ sorte: 'ber', thema: 'ber.1' }); b.weiter(true); b.ende(); return { keys: LT.store.keys().filter((k) => /texte/.test(k)), frisch: LT.cloud.frisch() }; });
      add('Öffnen ohne Schreiben legt nichts an, das Gerät gilt weiter als leer', !r.keys.length && r.frisch, JSON.stringify(r));
      await page.evaluate(() => { window.b = LT.k4.heft.blatt({ sorte: 'erz', thema: 'erz.1' }); b.tippe('t.0', 'Es war Nacht.'); b.sichere(); b.tippe('t.1', 'Da knackte es laut'); });
      await page.waitForFunction(() => /knackte es laut/.test(localStorage.getItem('lernwelt-test.texteEntwurf') || ''));
      const ctx = page.context(), vor = await dump(page);
      add('Beim Tippen steht der Abschnitt nur im Entwurf', !/knackte/.test(vor.texte) && /Nacht/.test(vor.texte));
      await page.close({ runBeforeUnload: false });
      const neu = async () => { const p = await ctx.newPage(); env.watch(p); await p.goto(env.url('/index.html?test')); await bereit(p); return p; };
      const A = await neu();
      add('Hartes Schließen: Der angefangene Abschnitt steht nach dem Start im Heft', (await heft(A)).join() === '|Es war Nacht.|Da knackte es laut|', (await heft(A)).join());
      const B = await neu(), id = await A.evaluate(() => LT.k4.heft.mappe().texte[0].id);
      await A.evaluate((i) => { window.b = LT.k4.heft.blatt({ id: i }); }, id); await B.evaluate((i) => { window.b = LT.k4.heft.blatt({ id: i }); }, id);
      await A.evaluate(() => { b.tippe('t.2', 'Schluss aus Tab A.'); b.tippe('t.0', 'Anfang aus Tab A.'); b.sichere(); });
      await B.evaluate(() => { b.tippe('t.0', 'Anfang aus Tab B.'); b.tippe('titel', 'Titel aus Tab B'); b.sichere(); });
      // Beide Tabs sehen Änderungen des anderen erst nach einem Augenblick; danach muss alles da sein
      await A.waitForFunction((i) => { const x = LT.k4.heft.lies(i); return x.titel && x.teile[2] && x.konflikte.length; }, id, { timeout: 6000 }).catch(() => {});
      const k = await A.evaluate((i) => { b.ende(); const c = LT.k4.heft.blatt({ id: i }), f = c.fassungen('t.0').map((x) => x.text).sort(); const o = { konflikte: c.konflikte(), f, schluss: c.wert('t.2'), titel: c.wert('titel') }; o.beide = c.waehle('t.0', c.fassungen('t.0'), 'beide'); o.danach = c.konflikte().length; c.ende(); return o; }, id);
      add('Zwei Tabs am selben Text: verschiedene Felder fügen sich zusammen, beim selben Feld bleiben beide Fassungen zur Wahl', k.konflikte.join() === 't.0' && k.f.join() === 'Anfang aus Tab A.,Anfang aus Tab B.' && k.schluss === 'Schluss aus Tab A.' && k.titel === 'Titel aus Tab B' && /A\.\n\nAnfang|B\.\n\nAnfang/.test(k.beide) && k.danach === 0, JSON.stringify(k));
      await B.close();
      const v = await A.evaluate((i) => {
        const alt = Storage.prototype.setItem, c = LT.k4.heft.blatt({ id: i }), o = {};
        Storage.prototype.setItem = function (k2, w) { if (/texte/.test(k2)) throw new DOMException('voll', 'QuotaExceededError'); return alt.call(this, k2, w); };
        c.tippe('t.1', 'Passt nicht mehr hinein.'); o.ok = c.sichere(); o.gesp = c.gespeichert(); o.da = c.wert('t.1'); o.ende = c.ende();
        Storage.prototype.setItem = alt; o.spaeter = c.ende(); o.heft = LT.k4.heft.lies(i).teile[1]; return o;
      }, id);
      add('Voller Speicher wird ehrlich gemeldet, der Text bleibt im Spiel und wird später gesichert', v.ok === false && v.gesp === false && v.da === 'Passt nicht mehr hinein.' && v.ende === false && v.spaeter === true && v.heft === v.da, JSON.stringify(v));
      const e = await A.evaluate((i) => {
        const alt = Storage.prototype.setItem, S = LT.store, x = LT.k4.heft.lies(i);
        S.set('texteEntwurf', { 'dfremd000.0': { id: i, a: x.angelegt, s: 'erz', feld: 'p.1', g: {}, t: Date.now(), text: 'im Wald, nachts' } });
        Storage.prototype.setItem = function (k2, w) { if (/texte$/.test(k2)) throw new DOMException('voll', 'QuotaExceededError'); return alt.call(this, k2, w); };
        LT.profiles.texteLaden(S.get('texte')); const noch = !!S.get('texteEntwurf', null);
        Storage.prototype.setItem = alt; return [noch, LT.k4.heft.lies(i).plan[1], S.get('texteEntwurf', null)];
      }, id);
      add('Sicherung laden bei vollem Speicher: Ein liegen gebliebener Entwurf bleibt, bis er im Heft steht', e[0] === true && e[1] === 'im Wald, nachts' && e[2] === null, JSON.stringify(e));
      await A.evaluate((i) => { window.b = LT.k4.heft.blatt({ id: i }); b.tippe('t.2', 'Gerade noch getippt'); window.dispatchEvent(new Event('pagehide')); }, id);
      add('Seite wird verdeckt oder geschlossen: sofort im Heft', /Gerade noch getippt/.test((await dump(A)).texte));
      await ctx.close();
    }
    { /* ---------- Sicherung: gleiches Kind, anderes Kind, Zurücksetzen, Kind löschen, Kind wechseln ---------- */
      const reg = registry([entry('p1', 'Mia', '🦊', 0), entry('pk1', 'Ben', '🐻', 5)]);
      const page = await open(env, { local: { profile: kid(10, { name: 'Mia' }), 'p:pk1:profile': kid(4, { name: 'Ben' }), profiles: reg }, picked: true }); await bereit(page);
      await schreib(page, ['Mias Text eins.'], 'Eins'); const zwei = await schreib(page, ['Mias Text zwei.'], 'Zwei');
      await page.evaluate(() => LT.app.showParents('settings'));
      const laden = async (datei) => { const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 6000 }), datei()]); return JSON.parse(fs.readFileSync(await dl.path(), 'utf8')); };
      const mia = await laden(() => page.evaluate(() => Array.from(document.querySelectorAll('.p-btn')).find((b) => /Fortschritt sichern/.test(b.textContent)).click()));
      add('„Fortschritt sichern“ enthält das Schreibheft, aber keinen Entwurf', mia.keys && /Mias Text eins/.test(JSON.stringify(mia.keys.texte)) && !('texteEntwurf' in mia.keys) && mia.keys.profile.stars === 10, JSON.stringify(Object.keys(mia.keys || mia)));
      const einspielen = async (name, inhalt) => { const f = path.join(dir, name); fs.writeFileSync(f, JSON.stringify(inhalt)); await page.setInputFiles('input[type=file]', f); };
      await page.evaluate((i) => { LT.k4.heft.loesche(LT.k4.heft.lies(i)); LT.progress.setStars(33); }, zwei);
      await schreib(page, ['Neu nach der Sicherung.'], 'Drei');
      await einspielen('mia.json', mia); await frage(page, 'Sicherung'); await knopf(page, 'Sicherung laden');
      await page.waitForFunction(() => LT.progress.profile.stars === 10);
      add('Sicherung laden (gleiches Kind): gelöschter Text kommt zurück, neuer bleibt, Sterne wie in der Datei', (await heft(page)).join() === 'Drei|Neu nach der Sicherung.||,Eins|Mias Text eins.||,Zwei|Mias Text zwei.||', (await heft(page)).join());
      const ohne = JSON.parse(JSON.stringify(mia)); delete ohne.keys.texte; ohne.keys.profile.stars = 11;
      await page.waitForFunction(() => !document.querySelector('.overlay.ask')); await einspielen('ohne.json', ohne); await frage(page, 'Sicherung'); await knopf(page, 'Sicherung laden');
      await page.waitForFunction(() => LT.progress.profile.stars === 11);
      add('Sicherung ohne Schreibheft (ältere App): das Heft bleibt', (await heft(page)).length === 3);
      // anderes Kind: eigene Rückfrage mit Zahl
      const ben = JSON.parse(JSON.stringify(mia)); ben.kid = { id: 'pk1', name: 'Ben', avatar: '🐻' }; ben.keys.profile = kid(4, { name: 'Ben' });
      ben.keys.texte = { v: 1, d: { tbenbenben: { a: 1.7e12, s: 'ber', f: { titel: { d: { '1700000000000|dben00000.0': 'Bens Bericht' } } } } } };
      await page.waitForFunction(() => !document.querySelector('.overlay.ask')); await einspielen('ben.json', ben); await frage(page, 'Achtung'); await knopf(page, 'Trotzdem laden');
      const f1 = await frage(page, 'Schreibheft');
      const vorher = await laden(() => page.click('[data-heft-sichern]'));
      await knopf(page, 'Abbrechen'); await page.waitForFunction(() => !document.querySelector('.overlay.ask'));
      add('Datei eines anderen Kindes: eigene Rückfrage mit Zahl, „Vorher sichern“ sichert die Texte, Abbrechen ändert nichts', /stehen 3 Texte\. Sie werden durch die Texte aus der Datei ersetzt/.test(f1) && /Neu nach der Sicherung/.test(JSON.stringify(vorher)) && (await heft(page)).length === 3 && await page.evaluate(() => LT.progress.profile.stars) === 11, f1);
      await einspielen('ben.json', ben); await frage(page, 'Achtung'); await knopf(page, 'Trotzdem laden'); await frage(page, 'Schreibheft'); await knopf(page, 'Texte ersetzen');
      await page.waitForFunction(() => LT.progress.profile.stars === 4);
      add('Danach steht nur das Heft aus der Datei da', (await heft(page)).join() === 'Bens Bericht|||', (await heft(page)).join());
      // reines Profil (altes Format): Texte bleiben
      const nurProfil = await page.evaluate(() => { const P = LT.profiles; P.applyBackup(P.parseBackup(JSON.stringify({ version: 1, name: 'Mia', stars: 8, stickers: [], games: { zaehlen: {} }, daily: {}, savedAt: 1 }))); return [LT.progress.profile.stars, P.heftZahl()]; });
      add('Reine Profildatei (altes Format) lässt das Heft in Ruhe', nurProfil.join() === '8,1', nurProfil.join());
      // Kind wechseln mit offenem Text
      await page.evaluate(() => { window.b = LT.k4.heft.blatt({ sorte: 'bri', thema: 'bri.1' }); b.tippe('t.1', 'Mitten im Satz'); });
      await viaReload(page, () => { LT.profiles.switchTo('pk1'); }); await bereit(page);
      add('Kind wechseln mit offenem Text: er steht beim richtigen Kind, das andere Heft ist leer', (await heft(page)).length === 0 && /Mitten im Satz/.test((await heft(page, 'p1')).join()) && await page.evaluate(() => LT.store.profile()) === 'pk1', JSON.stringify([await heft(page), await heft(page, 'p1')]));
      // nur Texte zählen als „hat gespielt“; Löschdialog nennt die Zahl
      const h = await page.evaluate(() => { const Pr = LT.profiles, e = Pr.create('Lea', '🐼'), t = { v: 1, d: { tleaaaaaa: { a: 1.7e12, s: 'erz', f: { 't.0': { d: { '1700000000000|dlea00000.0': 'Leas Text.' } } } } } }; const vor = Pr.hasPlayed(e.id); LT.store.setFor(e.id, 'texte', t); return { id: e.id, vor, nach: Pr.hasPlayed(e.id) }; });
      await page.evaluate(() => LT.app.showParents('settings')); await page.click('[data-kid-delete="' + h.id + '"]');
      const f2 = await frage(page, 'Schreibheft');
      add('Ein Kind, das nur geschrieben hat, gilt nicht als leer; der Löschdialog nennt seine Texte', !h.vor && h.nach && /1 Text im Schreibheft/.test(f2), JSON.stringify(h) + f2);
      await knopf(page, 'Abbrechen');
      // Zurücksetzen
      const rid = await schreib(page, ['Bens eigener Text.'], 'Weg damit');
      await page.evaluate((i) => LT.k4.heft.blatt({ id: i }).tippe('t.1', 'Nur im Entwurf.'), rid); await page.waitForFunction(() => /Nur im Entwurf/.test(JSON.stringify(LT.store.get('texteEntwurf', null)))); // auch der muss weg
      await page.waitForFunction(() => !document.querySelector('.overlay.ask')); await page.evaluate(() => LT.app.showParents('settings'));
      await page.evaluate(() => Array.from(document.querySelectorAll('.p-btn.danger')).find((x) => /Zurücksetzen|zurücksetzen|Alles löschen/.test(x.textContent)).click());
      const f3 = await frage(page, 'gesamten Fortschritt'); await knopf(page, 'Alles löschen');
      await page.waitForFunction(() => LT.store.get('texte', null) === null);
      await reload(page); await bereit(page);
      add('Zurücksetzen nennt den Text und löscht ihn auch nach dem Neuladen; andere Kinder behalten ihre', /und auch den Text im Schreibheft/.test(f3) && (await heft(page)).length === 0 && (await heft(page, 'p1')).length === 2, f3 + JSON.stringify(await heft(page)));
      // In einem anderen Tab gelöscht, während das Kind hier noch schreibt: Sein Text steht danach nirgends mehr
      { const t2 = await page.context().newPage(); env.watch(t2); await t2.goto(env.url('/index.html?test')); await bereit(t2);
        const id = await t2.evaluate(() => LT.profiles.create('Tom', '🐸').id); await viaReload(t2, (k) => LT.profiles.switchTo(k), id); await bereit(t2);
        await t2.evaluate(() => { window.__b = LT.k4.heft.blatt({ sorte: 'erz', thema: 'erz.2' }); window.__b.tippe('t.0', 'Toms Geheimnis.'); window.__b.sichere(); });
        const vor = Object.keys(await dump(page)).some((k) => k.includes(id) && /texte/.test(k)); await page.evaluate((k) => LT.profiles.remove(k), id);
        await t2.evaluate(() => { window.__b.tippe('t.0', 'Toms Geheimnis. Noch mehr.'); window.__b.sichere(); }); await t2.close();
        const d = await dump(page); add('Kind in einem anderen Tab gelöscht, während es schreibt: kein Text bleibt auf dem Gerät', vor && !/Toms Geheimnis/.test(JSON.stringify(d)), vor + ' ' + Object.keys(d).filter((k) => /Geheimnis/.test(d[k])).join()); }
      await page.context().close();
    }
    { /* ---------- Konto ---------- */
      const auf = async (o) => { const ctx = await env.newContext(), p = await ctx.newPage(); env.watch(p); await p.addInitScript(cloud.initScript, o); await p.goto(env.url('/index.html?test&cloud=stub')); await bereit(p); await p.waitForFunction(() => ['ok', 'error', 'off', 'anon', 'behind'].includes(LT.cloud.status().phase), null, { timeout: 8000 }); return p; };
      const konto = (p) => p.evaluate(() => { const m = window.__srv['data/users/u1/state']; return m ? m.parts.map((i) => window.__srv['data/users/u1/' + i].s).join('') : ''; });
      const A = await auf({ local: { profile: cloud.profileWith(20, 5000) } });
      const id = await schreib(A, ['Auf Gerät A.'], 'Gemeinsam');
      await A.evaluate((i) => { window.b = LT.k4.heft.blatt({ id: i }); b.tippe('t.2', 'nur Entwurf'); }, id);
      await A.waitForFunction(() => /nur Entwurf/.test(localStorage.getItem('lernwelt-test.texteEntwurf') || ''));
      await A.evaluate(() => LT.cloud.saveNow());
      await A.waitForFunction(() => { const m = window.__srv['data/users/u1/state']; return m && /Auf Gerät A/.test(m.parts.map((i) => window.__srv['data/users/u1/' + i].s).join('')); }, null, { timeout: 8000 });
      const s = await konto(A);
      add('Das Heft geht ins Konto, der Entwurf nicht', /Auf Gerät A/.test(s) && !/nur Entwurf|texteEntwurf/.test(s));
      const seed = await A.evaluate(() => window.__srv); await A.context().close();
      // Gerät B hat ohne Verbindung am selben Text und an einem eigenen geschrieben
      const st = JSON.parse(s).keys.texte, tb = JSON.parse(JSON.stringify(st));
      tb.d[id].f['t.0'].d = { ['1700000000000|dbbbbbbbb.0']: 'Auf Gerät B, Uhr geht nach.' }; tb.d.tbbbbbbbb = { a: 1.7e12, s: 'bri', f: { titel: { d: { '1700000000001|dbbbbbbbb.0': 'Nur auf B' } } } };
      const B = await auf({ seed, local: { profile: cloud.profileWith(25, 6000), texte: tb } });
      await B.waitForFunction(() => LT.k4.heft.mappe().texte.some((x) => x.konflikte.length), null, { timeout: 8000 }).catch(() => {});
      const nb = await B.evaluate((i) => { const c = LT.k4.heft.blatt({ id: i }); return { zahl: LT.k4.heft.mappe().zahl, f: c && c.fassungen('t.0').map((x) => x.text).sort() }; }, id);
      add('Zweites Gerät ohne Verbindung geschrieben (Uhr geht nach): beide Fassungen und der eigene Text sind da', nb.zahl === 2 && nb.f && nb.f.join('|') === 'Auf Gerät A.|Auf Gerät B, Uhr geht nach.', JSON.stringify(nb));
      // „Aus dem Konto laden“ ersetzt Sterne, aber keine Texte
      await B.context().close();
      const C = await auf({ seed, local: { profile: cloud.profileWith(90, 9000), texte: { v: 1, d: { tcccccccc: tb.d.tbbbbbbbb } } }, stub: { failRead: true } });
      await C.evaluate(async () => { window.__stub.failRead = false; await LT.cloud.loadNow(); });
      await C.waitForFunction(() => LT.k4.heft.mappe().zahl === 2, null, { timeout: 8000 }).catch(() => {});
      add('„Aus dem Konto laden“: die Texte des Geräts bleiben neben denen aus dem Konto', (await heft(C)).join() === 'Gemeinsam|Auf Gerät A.||,Nur auf B|||', (await heft(C)).join());
      await C.waitForFunction(() => { const m = window.__srv['data/users/u1/state']; return m && /Nur auf B/.test(m.parts.map((i) => window.__srv['data/users/u1/' + i].s).join('')); }, null, { timeout: 8000 }).catch(() => {});
      add('und gehen danach selbst ins Konto', /Nur auf B/.test(await konto(C)));
      await C.context().close();
    }
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

module.exports = (teil) => async function heftSuite(env) {
  const out = [], add = (name, ok, reason) => out.push(res('Schreibheft: ' + name, ok, reason));
  if (teil === 'kern') await kern(add); else await speichern(env, add);
  return out;
};
