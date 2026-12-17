#!/usr/bin/env node
// Test des geräteübergreifenden Speicherns: zwei „Geräte“ teilen einen nachgebauten claude.ai-Kontospeicher.
//   node tests/synctest.mjs [pfad-zur-html]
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
const speicher = new Map(); // Pfad → JSON
let ok = 0, fehler = 0;
const check = (b, t) => { if (b) ok++; else { fehler++; console.log('  ✗ ' + t); } };
const MOCK = () => {
  const call = (op, path, data) => window.__store(op, path, data ? JSON.stringify(data) : null).then((r) => (r ? JSON.parse(r) : null));
  const doc = (path) => ({ id: path.split('/').pop(), path,
    get: async () => { const d = await call('get', path); return { id: path.split('/').pop(), exists: !!d, data: () => d || undefined, metadata: {} }; },
    set: (data) => call('set', path, data), delete: () => call('delete', path),
    collection: (name) => ({ doc: (id) => doc(`${path}/${name}/${id}`), get: async () => { const l = await call('list', `${path}/${name}`); return { docs: l.map(([p, d]) => ({ id: p.split('/').pop(), exists: true, data: () => d, metadata: {} })), size: l.length, empty: !l.length }; } }) });
  const db = { doc };
  window.claude = { use: async (n) => (n === 'db' ? db : n === 'user' ? { id: async () => 'nutzer1' } : null) };
};
async function geraet() {
  const ctx = await browser.newContext({ ...devices['iPad Pro 11 landscape'] });
  await ctx.exposeFunction('__store', (op, path, data) => {
    if (op === 'get') return speicher.has(path) ? speicher.get(path) : null;
    if (op === 'set') { speicher.set(path, data); return null; }
    if (op === 'delete') { speicher.delete(path); return null; }
    if (op === 'list') return JSON.stringify([...speicher].filter(([p]) => p.startsWith(path + '/') && p.split('/').length === path.split('/').length + 1).map(([p, d]) => [p, JSON.parse(d)]));
  });
  await ctx.addInitScript(MOCK);
  const page = await ctx.newPage(); page.fehlerliste = [];
  page.on('pageerror', (e) => page.fehlerliste.push(e.message));
  await page.goto(url);
  return page;
}
const profil = (page) => page.evaluate(() => { const d = JSON.parse(localStorage.getItem('lese-labor-profi:v1')); return d.profile; });
try {
  console.log('• Gerät A legt ein Profil an und übt – Gerät B sieht denselben Stand');
  const a = await geraet();
  await profilAnlegen(a, 'Testkind');
  // Fortschritt erzeugen: Daumen-Check (gibt Punkte und einen Fahrplan-Eintrag)
  await a.click('.kopf [data-nav="start"]'); await a.click('.fahrplan-band'); await a.click('[data-act="daumen-start"]');
  for (let i = 0; i < 8; i++) { await a.click('.daumen-knopf[data-w="2"]'); await a.click('[data-act="daumen-weiter"]'); }
  await a.waitForTimeout(4000);
  check([...speicher.keys()].some((k) => k.startsWith('data/users/nutzer1/lese-labor/profile/')), 'Profil wurde nicht online gespeichert');
  check(speicher.has('data/users/nutzer1/lese-labor'), 'Einstellungen wurden nicht online gespeichert');
  const b = await geraet();
  await b.waitForTimeout(2500);
  const pb = Object.values(await profil(b));
  check(pb.length === 1 && pb[0].name === 'Testkind' && pb[0].punkte >= 10, 'Gerät B hat das Profil nicht übernommen');
  check(await b.isVisible('.profil-karte, [data-act="profil-wahl"], .held'), 'Gerät B zeigt das Profil nicht an');
  check((await b.textContent('body')).includes('all euren Geräten'), 'Hinweis spricht noch von „nur auf diesem Gerät“');

  console.log('• Gerät B löst eine Aufgabe – Gerät A übernimmt es beim Zurückkehren');
  if (await b.isVisible('[data-act="profil-wahl"]')) await b.click('[data-act="profil-wahl"]');
  await b.click('.labor-karte[data-nav="grammatik"]'); await b.click('[data-act="training-gruppe"]');
  const it = await aktuellesItem(b); await beantworte(b, it, true); await b.click('[data-act="s-pruefen"]');
  await b.waitForTimeout(4500);
  const pb2 = Object.values(await profil(b))[0];
  check(pb2.items[it.id], 'Gerät B hat die Aufgabe nicht gespeichert');
  await a.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await a.waitForTimeout(2500);
  const pa = Object.values(await profil(a))[0];
  check(pa.items[it.id] && pa.punkte === pb2.punkte, `Gerät A hat die Aufgabe von B nicht übernommen (A ${pa.punkte}, B ${pb2.punkte})`);

  console.log('• Profil auf Gerät A löschen – verschwindet auch auf Gerät B');
  await a.click('[data-nav="erwachsene"]');
  const f = await a.textContent('label[for="gate-antwort"]'); const [, x, y] = f.match(/(\d+) × (\d+)/);
  await a.fill('#gate-antwort', String(x * y)); await a.click('#gate-form button[type=submit]');
  check((await a.textContent('#inhalt')).includes('Geräteübergreifend gespeichert'), 'Erwachsenen-Bereich zeigt den Online-Speicher nicht an');
  await a.click(`[data-act="profil-loeschen"][data-id="${pa.id}"]`); await a.click('.dialog [data-dlg="1"]');
  await a.waitForTimeout(3500);
  check(![...speicher.keys()].some((k) => k.endsWith('/profile/' + pa.id)), 'Gelöschtes Profil liegt noch online');
  await b.click('[data-act="s-beenden"]').catch(() => {}); if (await b.isVisible('.dialog')) await b.click('.dialog [data-dlg="1"]');
  await b.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await b.waitForTimeout(2500);
  check(Object.keys(await profil(b)).length === 0, 'Gerät B behält das gelöschte Profil');
  check(a.fehlerliste.length === 0 && b.fehlerliste.length === 0, 'JS-Fehler: ' + [...a.fehlerliste, ...b.fehlerliste].join(' | '));
} catch (e) { fehler++; console.log('  ✗ Testabbruch: ' + (e.stack || e).toString().split('\n').slice(0, 3).join(' | ')); }
finally { await browser.close(); server.close(); }
console.log(`\n${fehler ? '✗' : '✓'} ${ok} Sync-Prüfungen bestanden, ${fehler} fehlgeschlagen`);
process.exit(fehler ? 1 : 0);
