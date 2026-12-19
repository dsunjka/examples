#!/usr/bin/env node
// Test: Zustände bleiben erhalten, Protokoll, Eltern-Ansicht, Ablage für Claude (nachgebauter Kontospeicher).
//   node tests/elterntest.mjs [pfad-zur-html]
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
const speicher = new Map();
let ok = 0, fehler = 0;
const check = (b, t) => { if (b) ok++; else { fehler++; console.log('  ✗ ' + t); } };
const MOCK = () => {
  const call = (op, path, data) => window.__store(op, path, data ? JSON.stringify(data) : null).then((r) => (r ? JSON.parse(r) : null));
  const doc = (path) => ({ id: path.split('/').pop(), path,
    get: async () => { const d = await call('get', path); return { id: path.split('/').pop(), exists: !!d, data: () => d || undefined, metadata: {} }; },
    set: (data) => call('set', path, data), delete: () => call('delete', path),
    collection: (name) => ({ doc: (id) => doc(`${path}/${name}/${id}`), get: async () => { const l = await call('list', `${path}/${name}`); return { docs: l.map(([p, d]) => ({ id: p.split('/').pop(), exists: true, data: () => d, metadata: {} })), size: l.length, empty: !l.length }; } }) });
  window.claude = { use: async (n) => (n === 'db' ? { doc } : n === 'user' ? { id: async () => 'nutzer1' } : null) };
};
async function seite(mitKonto) {
  const ctx = await browser.newContext({ ...devices['iPad Pro 11 landscape'], acceptDownloads: true });
  if (mitKonto) {
    await ctx.exposeFunction('__store', (op, path, data) => {
      if (op === 'get') return speicher.has(path) ? speicher.get(path) : null;
      if (op === 'set') { speicher.set(path, data); return null; }
      if (op === 'delete') { speicher.delete(path); return null; }
      if (op === 'list') return JSON.stringify([...speicher].filter(([p]) => p.startsWith(path + '/') && p.split('/').length === path.split('/').length + 1).map(([p, d]) => [p, JSON.parse(d)]));
    });
    await ctx.addInitScript(MOCK);
  }
  const page = await ctx.newPage(); page.fehlerliste = [];
  page.on('pageerror', (e) => page.fehlerliste.push(e.message));
  await page.goto(url);
  return page;
}
const profil = (page) => page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('lese-labor-profi:v1')).profile)[0]);
async function elternOeffnen(page) {
  await page.click('.kopf [data-nav="start"]').catch(() => {});
  await page.click('[data-nav="erwachsene"]');
  const f = await page.textContent('label[for="gate-antwort"]'); const [, x, y] = f.match(/(\d+) × (\d+)/);
  await page.fill('#gate-antwort', String(x * y)); await page.click('#gate-form button[type=submit]');
}
try {
  console.log('• Training: halb getippter Freitext und Zwischenstand überstehen ein Neuladen');
  const a = await seite(true);
  await profilAnlegen(a, 'Testkind');
  await a.click('.labor-karte[data-nav="schreiben"]');
  await a.click('[data-act="training-gruppe"][data-g="sc-meinung"]');
  const typen = await a.evaluate(() => window.LL_INHALT.schreiben.themen.find((t) => t.id === 'sc-meinung').items.map((x) => x.typ));
  const ftIdx = typen.indexOf('freitext'), andere = typen.findIndex((x) => x !== 'freitext');
  let falschAntwort = null;
  // eine normale Aufgabe zuerst falsch (mit Tipp), dann richtig lösen
  await a.click(`.navi-punkt[data-i="${andere}"]`);
  let it = await aktuellesItem(a);
  if (it.tipp) await a.click('[data-act="s-tipp"]');
  await beantworte(a, it, false); await a.click('[data-act="s-pruefen"]');
  falschAntwort = it.id;
  await a.click('[data-act="s-nochmal"]'); await beantworte(a, it, true); await a.click('[data-act="s-pruefen"]');
  await a.click(`.navi-punkt[data-i="${ftIdx}"]`);
  it = await aktuellesItem(a);
  check(!!it && it.typ === 'freitext', 'keine Freitext-Aufgabe in der Meinungs-Übung gefunden');
  const FT_ID = it.id;
  await a.fill('textarea.freitext-feld', 'Ich finde, Hunde sind besser als Katzen, weil');
  await a.waitForTimeout(700);
  await a.reload();
  check(await a.isVisible('[data-act="laufend-weiter"]'), 'Nach dem Neuladen fehlt „Weitermachen“ für das Training');
  await a.click('[data-act="laufend-weiter"]');
  check((await a.inputValue('textarea.freitext-feld')) === 'Ich finde, Hunde sind besser als Katzen, weil', 'Der halb getippte Text ist nach dem Neuladen weg');
  check((await a.$$('.navi-punkt.s-r, .navi-punkt.s-h')).length >= 1, 'Bereits gelöste Aufgaben sind nach dem Neuladen nicht mehr markiert');

  console.log('• Freitext prüfen: Text landet in der Mappe, Versuche im Protokoll');
  await a.fill('textarea.freitext-feld', 'Das war es.');
  await a.click('[data-act="s-pruefen"]');
  await a.waitForTimeout(500);
  let p = await profil(a), tag = Object.keys(p.protokoll)[0], ev = p.protokoll[tag];
  check(p.mappe[FT_ID] && p.mappe[FT_ID].text === 'Das war es.', 'Freitext steht nicht in der Mappe');
  check(ev.some((x) => x.i === falschAntwort && (x.e === 'falsch' || x.e === 'teil') && x.a && x.n === 1), 'Falscher Versuch fehlt im Protokoll (mit Antworttext)');
  check(ev.some((x) => x.i === falschAntwort && x.e === 'ok' && x.n === 2), 'Zweiter (richtiger) Versuch fehlt im Protokoll');
  check(ev.some((x) => x.i === FT_ID && x.a === 'Das war es.' && x.e !== 'ok'), 'Freitext-Versuch fehlt im Protokoll');
  check(ev.some((x) => x.e === 'start'), 'Start der Übung nicht protokolliert');
  await a.click('[data-act="s-loesung"]'); await a.waitForTimeout(500);
  p = await profil(a);
  check(Object.values(p.protokoll).flat().some((x) => x.i === FT_ID && x.e === 'loesung'), 'Anzeige der Lösung nicht protokolliert');
  await a.fill('textarea.freitext-feld', 'x').catch(() => {});

  console.log('• Übung beenden und fertig: gemerkter Stand verschwindet');
  await a.click('[data-act="s-beenden"]'); if (await a.isVisible('.dialog')) await a.click('.dialog [data-dlg="1"]');
  check(await a.isVisible('[data-act="laufend-weiter"]'), 'Nach „Beenden“ ist die angefangene Übung nicht mehr fortsetzbar');
  await a.click('[data-act="laufend-weiter"]');
  const rest = (await a.$$('.navi-punkt')).length;
  for (let i = 0; i < rest + 2; i++) {
    if (await a.isVisible('.zusammenfassung, [data-nav="start"].knopf')) break;
    const cur = await aktuellesItem(a); if (!cur) break;
    if (await a.isVisible('[data-act="s-pruefen"]')) { await beantworte(a, cur, true); await a.click('[data-act="s-pruefen"]'); }
    if (await a.isVisible('[data-act="s-loesung"]')) await a.click('[data-act="s-loesung"]');
    if (await a.isVisible('[data-act="s-nochmal"]')) { await a.click('[data-act="s-loesung"]'); }
    if (await a.isVisible('[data-act="s-weiter"]')) await a.click('[data-act="s-weiter"]'); else break;
  }
  await a.waitForTimeout(500);
  p = await profil(a);
  check(!p.laufend, 'Der gemerkte Stand bleibt nach dem Ende der Übung stehen');

  console.log('• Eltern-Ansicht: Texte, Protokoll, Aufgaben nachprüfen');
  await a.goto(url).catch(() => {}); await a.waitForSelector('.held, .profil-karte', { timeout: 8000 }).catch(() => {});
  if (await a.isVisible('[data-act="profil-wahl"]')) await a.click('[data-act="profil-wahl"]');
  await elternOeffnen(a);
  check((await a.textContent('#inhalt')).includes('Nachvollziehen'), 'Erwachsenen-Bereich zeigt den Einstieg nicht');
  await a.click('.eltern-einstieg [data-tab="texte"]');
  let t = await a.textContent('#inhalt');
  check(t.includes('Das war es.') && t.includes('Bewertungskriterien'), 'Texte-Tab zeigt Text oder Kriterien nicht');
  check(await a.isVisible('.eltern-karte .ft-kriterien li'), 'Kriterienliste fehlt');
  await a.click(`[data-act="eltern-p"][data-id="${FT_ID}"][data-w="1"]`);
  await a.fill(`#en-${FT_ID}`, 'Begründung fehlt, Satzanfänge üben'); await a.press(`#en-${FT_ID}`, 'Tab');
  await a.click(`[data-act="eltern-s"][data-id="${FT_ID}"][data-w="besprechen"]`);
  await a.waitForTimeout(400);
  p = await profil(a);
  check(p.elternCheck[FT_ID] && p.elternCheck[FT_ID].p === 1 && p.elternCheck[FT_ID].s === 'besprechen' && /Satzanfänge/.test(p.elternCheck[FT_ID].notiz), 'Eltern-Bewertung oder Notiz nicht gespeichert');
  check((await a.inputValue(`#en-${FT_ID}`)).includes('Satzanfänge'), 'Notiz nach dem Klicken weg');
  await a.click('[data-act="eltern-tab"][data-tab="protokoll"]');
  t = await a.textContent('#inhalt');
  check(/Versuche/.test(t) && /✗ falsch/.test(t) && /Tipp geöffnet|Lösung angezeigt/.test(t), 'Protokoll-Tab zeigt Versuche, Fehler oder Tipps nicht');
  check(/Wo hakt es/.test(t), 'Fehlerschwerpunkte fehlen');
  await a.click('[data-act="eltern-tab"][data-tab="aufgaben"]');
  t = await a.textContent('#inhalt');
  check(/Mit Fehlern/.test(t) && await a.isVisible('.eltern-aufgabe'), 'Aufgaben-Tab zeigt keine Aufgaben mit Fehlern');
  await a.click('.eltern-aufgabe summary');
  t = await a.textContent('.eltern-aufgabe[open]');
  check(t.includes('Richtig ist:') && t.includes('Letzte Antworten'), 'Aufgabe zeigt Lösung oder Antworten nicht');
  await a.click('.eltern-aufgabe[open] [data-act="eltern-s"][data-w="ok"]');
  p = await profil(a);
  check(Object.values(p.elternCheck).some((c) => c.s === 'ok'), 'Haken „Geprüft“ nicht gespeichert');

  console.log('• Ablage für Claude: Text, Aufgabe, Kriterien, Protokoll; Rückmeldung kommt zurück');
  await a.waitForTimeout(4500);
  const pid = p.id, tdoc = JSON.parse(speicher.get(`data/users/nutzer1/lese-labor/texte/${pid}__${FT_ID}`) || 'null');
  check(tdoc && tdoc.text === 'Das war es.' && tdoc.aufgabe && Array.isArray(tdoc.kriterien) && tdoc.kriterien.length >= 2 && typeof tdoc.muster === 'string', 'Text-Dokument für Claude unvollständig');
  check(tdoc && tdoc.eltern && tdoc.eltern.bewertung === 1 && /Satzanfänge/.test(tdoc.eltern.notiz), 'Eltern-Urteil fehlt im Text-Dokument');
  const pdoc = JSON.parse(speicher.get(`data/users/nutzer1/lese-labor/protokoll/${pid}__${tag}`) || 'null');
  check(pdoc && pdoc.ereignisse.length >= 5 && pdoc.zusammenfassung.falsch >= 1 && pdoc.aufgaben[falschAntwort] && pdoc.aufgaben[falschAntwort].richtig, 'Protokoll-Dokument fehlt oder hat keine Aufgaben/Lösungen');
  check(speicher.has('data/users/nutzer1/lese-labor/hilfe/liesmich'), 'Liesmich für Claude fehlt');
  // Claude bewertet: schreibt nur das Feld „claude“ in das Dokument
  tdoc.claude = { bewertung: 'Dein Text ist noch sehr kurz. Begründe deine Meinung mit „weil“.', punkte: 3, max: 10, datum: '2026-12-20' };
  speicher.set(`data/users/nutzer1/lese-labor/texte/${pid}__${FT_ID}`, JSON.stringify(tdoc));
  await a.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await a.waitForTimeout(3000);
  p = await profil(a);
  check(p.claude && p.claude[FT_ID] && p.claude[FT_ID].punkte === 3, 'Rückmeldung von Claude wurde nicht übernommen');
  await a.click('[data-act="eltern-tab"][data-tab="texte"]');
  check((await a.textContent('#inhalt')).includes('Rückmeldung von Claude'), 'Rückmeldung von Claude wird nicht angezeigt');
  const nachher = JSON.parse(speicher.get(`data/users/nutzer1/lese-labor/texte/${pid}__${FT_ID}`));
  check(nachher.claude && nachher.claude.punkte === 3, 'App hat die Claude-Bewertung überschrieben');
  check(a.fehlerliste.length === 0, 'JS-Fehler: ' + a.fehlerliste.join(' | '));

  console.log('• Überarbeiten: Claude-Anmerkungen → Freigabe durch Eltern → Kind verbessert → Vorher/Nachher');
  const docPfad = `data/users/nutzer1/lese-labor/texte/${pid}__${FT_ID}`;
  const dok = JSON.parse(speicher.get(docPfad));
  dok.claude = { bewertung: 'Kurz, aber auf dem Weg.', punkte: 4, max: 10, datum: '2026-12-21', gesamt: 'Schreib mehr Sätze und begründe.', anmerkungen: [
    { zitat: 'Das war', art: 'lob', kommentar: 'Klarer Anfang!' },
    { zitat: 'es.', art: 'wortwahl', kommentar: 'Was war es genau? Schreib einen ganzen Satz mit „weil“.', tipp: 'Meinung + weil + Grund', loesung: 'Ich finde Hunde toll, weil sie treu sind.' } ] };
  speicher.set(docPfad, JSON.stringify(dok));
  await a.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await a.waitForTimeout(3000);
  p = await profil(a);
  check(p.runden && p.runden[FT_ID] && p.runden[FT_ID][0].anmerkungen.length === 2 && !p.runden[FT_ID][0].freigegeben, 'Claude-Anmerkungen wurden nicht als nicht freigegebene Runde angelegt');
  await a.click('[data-act="eltern-tab"][data-tab="texte"]');
  t = await a.textContent('#inhalt');
  check(t.includes('noch nicht freigegeben') && (await a.$$('.runden-block .an-text mark.an')).length === 2, 'Eltern sehen Runde und Marken im Text nicht');
  // Eltern überarbeiten den Hinweis und geben frei
  await a.fill('.runde-karte .eltern-an textarea >> nth=1', 'Was war es genau? Schreib einen ganzen Satz mit „weil“ – du schaffst das!'); await a.press('.runde-karte .eltern-an textarea >> nth=1', 'Tab');
  await a.click(`[data-act="eltern-freigeben"][data-id="${FT_ID}"]`);
  await a.waitForTimeout(400);
  check((await a.textContent('#inhalt')).includes('freigegeben – Kind arbeitet'), 'Freigabe wird in der Eltern-Ansicht nicht angezeigt');
  await a.click('.kopf [data-nav="start"]');
  check(await a.isVisible('.rueckmeldung-band'), 'Kind sieht die freigegebene Rückmeldung nicht auf der Startseite');
  await a.click(`[data-act="ue-start"][data-id="${FT_ID}"]`);
  check((await a.$$('#an-text mark.an')).length === 2, 'Marken im Kindertext fehlen');
  await a.click('#an-text mark.an-wortwahl');
  check((await a.textContent('.an-blase')).includes('du schaffst das'), 'Sprechblase zeigt den (geänderten) Hinweis nicht');
  check(!(await a.textContent('.an-blase')).includes('Ich finde Hunde toll'), 'Lösung ist ungefragt sichtbar');
  await a.click('[data-act="an-loesung"]');
  check((await a.textContent('.an-blase')).includes('Ich finde Hunde toll'), 'Lösung lässt sich nicht aufdecken');
  await a.click('[data-act="an-hier"]');
  const sel = await a.evaluate(() => { const f = document.querySelector('#ue-text'); return f.value.slice(f.selectionStart, f.selectionEnd); });
  check(sel === 'es.', 'Die Stelle wird im Bearbeiten-Modus nicht markiert (war: ' + sel + ')');
  await a.fill('#ue-text', 'Das war eine tolle Idee, weil Hunde treu sind und gern spielen.');
  await a.waitForTimeout(500);
  await a.click('[data-act="ue-fertig"]');
  await a.waitForSelector('.titel-urkunde');
  t = await a.textContent('#inhalt');
  check(t.includes('Gut überarbeitet') && (await a.$$('.an-text.diff ins')).length >= 1 && (await a.$$('.an-text.diff del')).length >= 1, 'Vorher/Nachher-Ansicht fehlt');
  await a.waitForTimeout(500);
  p = await profil(a);
  const rr = p.runden[FT_ID][0];
  check(rr.fertig && rr.anmerkungen.find((x) => x.art === 'wortwahl').status === 'erledigt' && rr.anmerkungen.find((x) => x.art === 'wortwahl').aufgedeckt, 'Runde nicht korrekt abgeschlossen');
  check(p.mappe[FT_ID].text.startsWith('Das war eine tolle Idee') && p.mappe[FT_ID].versionen.some((v) => v.status === 'ueberarbeitet' && v.runde === 1), 'Neue Fassung fehlt in der Mappe');
  check(Object.values(p.protokoll).flat().some((x) => x.e === 'revision' && x.i === FT_ID) && Object.values(p.protokoll).flat().some((x) => x.e === 'aufgedeckt'), 'Überarbeitung nicht protokolliert');
  check(!!p.abzeichen.ueberarbeiter, 'Abzeichen „Überarbeiter“ fehlt');
  await a.waitForTimeout(4500);
  const nach = JSON.parse(speicher.get(docPfad));
  check(nach.text.startsWith('Das war eine tolle Idee') && nach.ueberarbeitung[0].vomKindAbgeschlossen && nach.ueberarbeitung[0].anmerkungen.some((x) => x.art === 'wortwahl' && x.status === 'erledigt' && x.loesungAufgedeckt), 'Claude sieht die Überarbeitung nicht im Dokument');
  check(nach.claude && nach.claude.anmerkungen && nach.claude.anmerkungen.length === 2, 'Claudes Feld wurde überschrieben');
  await elternOeffnen(a);
  await a.click('.eltern-einstieg [data-tab="texte"]');
  t = await a.textContent('#inhalt');
  check(t.includes('vom Kind überarbeitet') && t.includes('Änderungen des Kindes'), 'Eltern sehen die Überarbeitung nicht');
  // Eltern ergänzen eine eigene Anmerkung → neue Runde
  await a.click('.an-neu summary');
  await a.fill(`#an-z-${FT_ID}`, 'tolle Idee'); await a.fill(`#an-k-${FT_ID}`, 'Welche Idee meinst du genau?');
  await a.click(`[data-act="eltern-an-neu"][data-id="${FT_ID}"]`);
  await a.waitForTimeout(400);
  p = await profil(a);
  check(p.runden[FT_ID].length === 2 && p.runden[FT_ID][1].von === 'eltern' && !p.runden[FT_ID][1].freigegeben, 'Eigene Anmerkung der Eltern legt keine neue Runde an');
  check(a.fehlerliste.length === 0, 'JS-Fehler (Überarbeiten): ' + a.fehlerliste.join(' | '));

  console.log('• Hinweis der Eltern bei normaler Aufgabe → Kind wiederholt → Eltern sehen das Ergebnis');
  await a.click('[data-act="eltern-tab"][data-tab="aufgaben"]');
  await a.click(`.eltern-aufgabe[data-id="${falschAntwort}"] summary`);
  await a.fill(`#eh-${falschAntwort}`, 'Lies die Frage noch einmal ganz genau!'); await a.press(`#eh-${falschAntwort}`, 'Tab');
  await a.click(`.eltern-aufgabe[data-id="${falschAntwort}"] [data-act="eltern-s"][data-w="besprechen"]`);
  await a.waitForTimeout(400);
  p = await profil(a);
  check(p.elternCheck[falschAntwort].hinweis && p.elternCheck[falschAntwort].s === 'besprechen', 'Hinweis/Besprechen nicht gespeichert');
  await a.click('.kopf [data-nav="start"]');
  check((await a.textContent('.rueckmeldung-band >> nth=0')).includes('zum Wiederholen markiert') || (await a.$$eval('.rueckmeldung-band', (e) => e.map((x) => x.textContent).join('|'))).includes('zum Wiederholen markiert'), 'Banner für markierte Aufgaben fehlt');
  await a.click('[data-act="training-ids"]');
  check(await a.isVisible('.eltern-hinweis') && (await a.textContent('.eltern-hinweis')).includes('Lies die Frage noch einmal'), 'Hinweis der Eltern erscheint nicht bei der Aufgabe');
  const itW = await aktuellesItem(a);
  check(itW && itW.id === falschAntwort, 'Falsche Aufgabe in der Wiederholung');
  await beantworte(a, itW, true); await a.click('[data-act="s-pruefen"]'); await a.waitForTimeout(500);
  p = await profil(a);
  check(Object.values(p.protokoll).flat().some((x) => x.i === falschAntwort && x.e === 'ok' && /Hinweis der Eltern/.test(x.k || '')), 'Wiederholung nicht als solche protokolliert');
  await a.click('[data-act="s-beenden"]'); if (await a.isVisible('.dialog')) await a.click('.dialog [data-dlg="1"]');
  await elternOeffnen(a);
  await a.click('.eltern-einstieg [data-tab="aufgaben"]');
  await a.click(`.eltern-aufgabe[data-id="${falschAntwort}"] summary`);
  check((await a.textContent(`.eltern-aufgabe[data-id="${falschAntwort}"]`)).includes('Seit Ihrem Hinweis: 1 Versuch'), 'Eltern sehen die Wiederholung nicht');
  check(a.fehlerliste.length === 0, 'JS-Fehler (Hinweise): ' + a.fehlerliste.join(' | '));

  console.log('• Markdown-Export für einen Claude-Chat (ohne Konto)');
  const b = await seite(false);
  await profilAnlegen(b, 'Testkind');
  await b.click('.labor-karte[data-nav="schreiben"]'); await b.click('[data-act="training-gruppe"][data-g="sc-meinung"]');
  let it2 = await aktuellesItem(b);
  if (it2 && it2.typ !== 'freitext') { const k = (await b.evaluate(() => window.LL_INHALT.schreiben.themen.find((t) => t.id === 'sc-meinung').items.map((x) => x.typ))).indexOf('freitext'); await b.click(`.navi-punkt[data-i="${k}"]`); }
  await b.fill('textarea.freitext-feld', 'Ich finde Hunde toll, weil sie treu sind. Außerdem kann man mit ihnen spielen.');
  await b.click('[data-act="s-pruefen"]');
  await b.click('[data-act="s-beenden"]'); if (await b.isVisible('.dialog')) await b.click('.dialog [data-dlg="1"]');
  await elternOeffnen(b);
  await b.click('.eltern-einstieg [data-tab="texte"]');
  const [dl] = await Promise.all([b.waitForEvent('download'), b.click('[data-act="eltern-export-datei"]')]);
  const inhalt = await (await import('node:fs/promises')).readFile(await dl.path(), 'utf8');
  check(/Texte \(1\)/.test(inhalt) && inhalt.includes('Hunde toll') && inhalt.includes('Bewertungskriterien') && inhalt.includes('Protokoll'), 'Markdown-Export unvollständig');
  check(b.fehlerliste.length === 0, 'JS-Fehler (Export): ' + b.fehlerliste.join(' | '));
} catch (e) { fehler++; console.log('  ✗ Testabbruch: ' + (e.stack || e).toString().split('\n').slice(0, 4).join(' | ')); }
finally { await browser.close(); server.close(); }
console.log(`\n${fehler ? '✗' : '✓'} ${ok} Eltern-/Protokoll-Prüfungen bestanden, ${fehler} fehlgeschlagen`);
process.exit(fehler ? 1 : 0);
