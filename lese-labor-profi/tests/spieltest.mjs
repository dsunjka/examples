#!/usr/bin/env node
// Test der Sternenzeit: Spielzeit durch Lernen verdienen, Sternentasten spielen, Zeitende mit Lied zu Ende spielen.
//   node tests/spieltest.mjs [pfad-zur-html]
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { starteServer, profilAnlegen, aktuellesItem, beantworte } from './hilfen.mjs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATEI = resolve(process.argv[2] || join(ROOT, 'dist', 'lese-labor-profi.html'));
const { server, url } = await starteServer(DATEI);
const browser = await chromium.launch();
let ok = 0, fehler = 0;
const check = (b, t) => { if (b) ok++; else { fehler++; console.log('  ✗ ' + t); } };
const KEY = 'lese-labor-profi:v1';
const profil = (page) => page.evaluate((k) => { const d = JSON.parse(localStorage.getItem(k)); return d.profile[d.aktivesProfil]; }, KEY);
try {
  const ctx = await browser.newContext({ ...devices['iPad Pro 11 landscape'] });
  const page = await ctx.newPage(); const fl = [];
  page.on('pageerror', (e) => fl.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') fl.push(m.text()); });
  await page.goto(url); await profilAnlegen(page, 'Spielkind');
  console.log('• Ohne verdiente Zeit kein Spiel, mit Lernen gibt es Sternenzeit');
  check(await page.isVisible('.spiel-band'), 'Startseite ohne Sternentasten-Band');
  check(!(await page.$('[data-act="spiel-start"]')), 'Spielen ist ohne Sternenzeit möglich');
  await page.click('[data-act="spiel-info"]'); check((await page.textContent('.dialog')).includes('Sternenzeit'), 'Erklärung fehlt'); await page.click('.dialog [data-dlg="0"]');
  await page.click('.labor-karte[data-nav="grammatik"]'); await page.click('[data-act="training-gruppe"]');
  for (let i = 0; i < 2; i++) { const it = await aktuellesItem(page); await beantworte(page, it, true); await page.click('[data-act="s-pruefen"]'); await page.click('[data-act="s-weiter"]'); }
  await page.waitForTimeout(500);
  let p = await profil(page);
  check(p.spielzeit && p.spielzeit.sek === 60, `Zwei gelöste Aufgaben bringen nicht 1 Minute (${JSON.stringify(p.spielzeit)})`);
  await page.click('[data-act="s-beenden"]'); if (await page.isVisible('.dialog')) await page.click('.dialog [data-dlg="1"]');
  await page.click('[data-nav="start"]').catch(() => {});
  await page.goto(url + '#start'); await page.waitForTimeout(300);
  check(await page.isVisible('[data-act="spiel-start"]'), 'Mit 1 Minute erscheint kein Spielen-Knopf');

  console.log('• Tageslimit begrenzt das Verdienen');
  await page.evaluate((k) => { const d = JSON.parse(localStorage.getItem(k)); const q = d.profile[d.aktivesProfil]; q.spielzeit = { sek: 1190, heute: 1190, tag: q.spielzeit.tag }; localStorage.setItem(k, JSON.stringify(d)); }, KEY);
  await page.reload(); await page.click('.labor-karte[data-nav="rechtschreibung"]'); await page.click('[data-act="training-gruppe"]');
  { const it = await aktuellesItem(page); await beantworte(page, it, true); await page.click('[data-act="s-pruefen"]'); }
  await page.waitForTimeout(500);
  p = await profil(page); check(p.spielzeit.sek === 1200 && p.spielzeit.heute === 1200, `Tageslimit wird überschritten (${JSON.stringify(p.spielzeit)})`);

  console.log('• Sternentasten spielen: Zeit läuft, Lied darf zu Ende gespielt werden, Spielstand wird gespeichert');
  await page.evaluate((k) => { const d = JSON.parse(localStorage.getItem(k)); d.profile[d.aktivesProfil].spielzeit.sek = 64; localStorage.setItem(k, JSON.stringify(d)); }, KEY);
  await page.clock.install();
  await page.goto(url + '#start'); await page.reload(); await page.click('[data-act="spiel-start"]');
  const frame = await (await page.waitForSelector('#spiel-rahmen')).contentFrame();
  await frame.waitForSelector('#menu .song', { timeout: 8000 });
  check(await frame.isVisible('.logo'), 'Spiel lädt nicht im Rahmen');
  const schrift = await frame.evaluate(() => document.fonts.check('900 20px Grandstander'));
  check(schrift, 'Eingebettete Spielschrift fehlt');
  await frame.click('#tglNames'); await page.waitForTimeout(400);
  p = await profil(page); check(typeof p.spielstand === 'string' && JSON.parse(p.spielstand).settings, 'Spielstand landet nicht im Profil');
  await frame.click('[data-song="entchen"]'); await page.clock.runFor(500);
  for (let s = 0; s < 70; s++) await page.clock.runFor(1000);
  check((await page.textContent('#spiel-hinweis')).includes('zu Ende'), 'Bei laufendem Lied kommt kein „Lied zu Ende spielen“-Hinweis');
  check(await page.isVisible('#spiel-rahmen'), 'Spiel wird mitten im Lied beendet');
  await frame.click('#btnPause'); await frame.click('#btnQuit'); await page.clock.runFor(500);
  await page.waitForSelector('.ergebnis-kopf', { timeout: 4000 });
  check((await page.textContent('#inhalt')).includes('Sternenzeit ist um'), 'Nach dem Lied kein Ende-Bildschirm');
  p = await profil(page); check(p.spielzeit.sek === 0, 'Restzeit nicht verbraucht');
  console.log('• Einstellung „aus“ blendet das Spiel aus');
  await page.evaluate((k) => { const d = JSON.parse(localStorage.getItem(k)); d.einstellungen.spielLimit = 0; localStorage.setItem(k, JSON.stringify(d)); }, KEY);
  await page.goto(url + '#start'); await page.reload(); await page.waitForTimeout(400);
  check(!(await page.isVisible('.spiel-band')), 'Spiel trotz „aus“ sichtbar');
  check(fl.length === 0, 'JS-/Konsolenfehler: ' + fl.join(' | '));
  console.log('• Spielrahmen füllt den Bildschirm (Handy, Hochkant-Tablet, schmales Fenster, hoher Rahmen)');
  for (const [name, opt] of [['iPhone', devices['iPhone 13']], ['iPad hoch', { viewport: { width: 820, height: 1180 } }], ['schmal', { viewport: { width: 700, height: 900 } }], ['iPad quer', { viewport: { width: 1180, height: 820 } }]]) {
    const c2 = await browser.newContext(opt); const pg = await c2.newPage();
    await pg.goto(url); await profilAnlegen(pg, 'Rahmenkind'); await pg.waitForTimeout(600);
    await pg.evaluate((k) => { const d = JSON.parse(localStorage.getItem(k)); const q = d.profile[d.aktivesProfil]; q.spielzeit = { sek: 600, heute: 600, tag: new Date().toISOString().slice(0, 10) }; localStorage.setItem(k, JSON.stringify(d)); }, KEY);
    await pg.reload(); await pg.click('[data-act="spiel-start"]');
    const fr = await (await pg.waitForSelector('#spiel-rahmen')).contentFrame();
    await fr.waitForSelector('#menu .song', { timeout: 8000 });
    const m = await pg.evaluate(() => ({ r: document.querySelector('#spiel-rahmen').getBoundingClientRect().height, w: innerHeight }));
    check(m.r >= 400 && m.r >= m.w * 0.8, `${name}: Spielrahmen nur ${Math.round(m.r)} px hoch (Fenster ${m.w} px)`);
    await c2.close();
  }
} catch (e) { fehler++; console.log('  ✗ Testabbruch: ' + String(e.stack || e).split('\n').slice(0, 3).join(' | ')); }
finally { await browser.close(); server.close(); }
console.log(`\n${fehler ? '✗' : '✓'} ${ok} Spiel-Prüfungen bestanden, ${fehler} fehlgeschlagen`);
process.exit(fehler ? 1 : 0);
