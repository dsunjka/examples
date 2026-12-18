#!/usr/bin/env node
// Prüft Geschichten-Aufträge (profil "erzaehlung"/"grusel") mit demselben Geschichten-Check wie die App.
//   node tools/geschichte-pruefen.mjs <datei.json> [auftrag-id <textdatei>]
// Ohne Textdatei wird die Beispielgeschichte (muster) jedes Auftrags geprüft – sie muss alle Punkte erreichen.
// Mit Textdatei wird dieser Text gegen den Auftrag geprüft (z. B. um zu sehen, ob ein schwacher Text Punkte verliert).
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
const ctx = createContext({});
const js = (f) => readFileSync(new URL(`../src/js/${f}`, import.meta.url), 'utf8');
runInContext(js('03b-freitext.js') + '\n' + js('03c-geschichtencheck.js') + '\nthis.geschichteCheck = geschichteCheck;', ctx);
const d = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const liste = (Array.isArray(d) ? d : d.auftraege || []).filter((a) => a.profil === 'erzaehlung' || a.profil === 'grusel');
let fehler = 0;
for (const a of liste) {
  if (process.argv[3] && process.argv[3] !== a.id) continue;
  const text = process.argv[4] ? readFileSync(process.argv[4], 'utf8') : a.muster;
  if (typeof text !== 'string') { fehler++; console.log(`✗ ${a.id}: keine Beispielgeschichte (muster)`); continue; }
  const e = ctx.geschichteCheck(text, a);
  if (e.ok !== e.gesamt) fehler++;
  console.log(`${e.ok === e.gesamt ? '✓' : '✗'} ${a.id}: ${e.ok}/${e.gesamt} Punkte`);
  for (const k of e.kriterien) if (!k.ok || process.argv[4]) console.log(`    ${k.ok ? '✓' : '✗'} ${k.name}: ${k.t}`);
}
console.log(fehler ? `\n${fehler} Text(e) erreichen nicht alle Punkte.` : '\nAlle Texte erreichen alle Punkte.');
process.exit(fehler ? 1 : 0);
