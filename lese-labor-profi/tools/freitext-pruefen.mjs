#!/usr/bin/env node
// Prüft Freitext-Aufgaben: erfüllt jeder Mustertext seine Kriterien? Optional: ein Probetext.
//   node tools/freitext-pruefen.mjs <datei.json> [item-id "Probetext"]
// Die Datei darf { items: [...] }, { themen: [{ items }] } oder ein Item-Array enthalten.
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
const ctx = createContext({});
runInContext(readFileSync(new URL('../src/js/03b-freitext.js', import.meta.url), 'utf8') + '\nthis.ftPruefen = ftPruefen;', ctx);
const d = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const items = Array.isArray(d) ? d : d.items || (d.themen || []).flatMap((t) => t.items || []) || [];
let fehler = 0;
for (const it of items.filter((x) => x.typ === 'freitext')) {
  const text = process.argv[3] === it.id ? process.argv[4] : it.muster;
  const e = ctx.ftPruefen(it, text);
  if (e.status !== 'richtig') fehler++;
  console.log(`${e.status === 'richtig' ? '✓' : '✗'} ${it.id}: ${e.kriterien.map((k) => (k.ok ? '✓ ' : '✗ ') + k.text).join(' | ')}`);
}
console.log(fehler ? `\n${fehler} Mustertext(e) erfüllen ihre Kriterien nicht.` : '\nAlle Mustertexte erfüllen ihre Kriterien.');
process.exit(fehler ? 1 : 0);
