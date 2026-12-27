#!/usr/bin/env node
/* ==========================================================================
   Eigenschaftsprüfung der Station „Rechtschreib-Detektiv 5“ ohne Browser:
     node tests/lint-d5-recht.js [--n=400] [--zeigen=3] [--nur=d5-recht-silben]
     node tests/lint-d5-recht.js --woerter     # Wortliste tests/lib/d5-recht-woerter.json neu erzeugen (braucht hunspell mit de_DE)
   --zeigen=K gibt je Fertigkeit und Stufe K Beispielaufgaben zum Gegenlesen aus. Code 1 bei Fehlern. Was geprüft wird: tests/lib/d5-recht-props.js.
   Nach --woerter bleiben unbekannte richtige Wörter und bekannte Falschschreibungen offen: erst von Hand prüfen, dann unten eintragen.
   ========================================================================== */
const fs = require('fs');
const props = require('./lib/d5-recht-props');

// von Hand geprüft: richtig, aber nicht im Wörterbuch
const RICHTIG = ('Radierer einrahmen gedröhnt Kleefeld Aalfang Kompotte Lena Mira Zoe Planetarium Dreimeterbrett Tropfsteinschloss Ida Willibald Reiher leidenschaftslos höflicherweise überpünktlich '
  + 'Hüpfspiel blutsverwandt Hummel Rasierer Zwiebäcke').split(' ');
// Trennungen, die von Hand geprüft sind (das Trennprogramm macht hier Fehler)
const TRENNUNG = ['Zahn-arzt', 'Karp-fen'];

const arg = (name, def) => { const a = process.argv.find((x) => x.startsWith('--' + name + '=')); return a ? a.slice(a.indexOf('=') + 1) : def; };
const show = Number(arg('zeigen', 0));
if (process.argv.includes('--woerter')) {
  const cp = require('child_process');
  const { D, FD } = props.load(), { richtig, falsch } = props.sammle(D, FD);
  const unbekannt = (list) => new Set(cp.execFileSync('hunspell', ['-i', 'UTF-8', '-d', 'de_DE', '-l'], { input: list.join('\n'), env: Object.assign({}, process.env, { LC_ALL: 'C.UTF-8' }) }).toString().split('\n').filter(Boolean));
  const r = Array.from(richtig).sort(), f = Array.from(falsch.keys()).sort(), ur = unbekannt(r), uf = unbekannt(f);
  const offenR = r.filter((w) => ur.has(w) && !RICHTIG.includes(w)), offenF = f.filter((w) => !uf.has(w));
  const trennung = {}, offenT = [];
  const woerter = [].concat(...props.zeilen(D.SILBEN).filter((l) => l[0] !== '@').map((l) => l.split(/\s+/)));
  // zweite Quelle für Trennstellen: Python-Paket pyphen (nur beim Erzeugen nötig)
  const py = JSON.parse(cp.execFileSync('python3', ['-c', 'import sys,json,pyphen\np=pyphen.Pyphen(lang="de_DE")\nprint(json.dumps([p.inserted(w) for w in json.load(sys.stdin)]))'], { input: JSON.stringify(woerter.map((w) => w.replace(/-/g, ''))) }).toString());
  woerter.forEach((w, i) => { if (w === py[i] || TRENNUNG.includes(w)) trennung[w.replace(/-/g, '')] = w; else offenT.push(w + ' / ' + py[i]); });
  fs.writeFileSync(props.LISTE, JSON.stringify({ richtig: r.filter((w) => !offenR.includes(w)), falsch: f.filter((w) => !offenF.includes(w)), trennung }).replace(/((?:"[^"]*"[,:]){12})/g, '$1\n') + '\n');
  console.log(`${r.length} richtige, ${f.length} falsche Schreibungen, ${woerter.length} Trennungen`);
  console.log('offen (richtig?): ' + offenR.join(' ') + '\noffen (falsch?): ' + offenF.map((w) => w + ' ← ' + falsch.get(w)[0]).join(', ') + '\noffen (Trennung?): ' + offenT.join(', '));
  process.exitCode = offenR.length || offenF.length || offenT.length ? 1 : 0;
} else if (show) {
  const { G } = props.load(), def = G.stations['d5-recht'], nur = arg('nur', '');
  def.skills.filter((s) => !nur || s.id === nur).forEach((s) => {
    for (let lv = 1; lv <= 8; lv++) {
      for (let i = 0; i < show; i++) {
        const t = G.build(def, s.id, lv, (i + 1) * 7919 + lv);
        if (!t) continue;
        const type = G.types[t.type], wrong = type.wrong(t);
        console.log(`\n[${s.id} ${lv}] ${t.type}/${t.k}\n  Frage: ${t.q.replace(/\n/g, ' | ')}`
          + (t.options ? '\n  Wahl:  ' + t.options.map((o) => o.text || o).join(' ; ') : '') + (t.left ? `\n  links: ${t.left.join(' ; ')}\n  rechts: ${t.right.join(' ; ')}` : '') + (t.text ? '\n  Text:  ' + t.text.replace(/\n/g, ' | ') + ' ' + JSON.stringify(t.gaps.map((g) => g.options)) : '')
          + (t.tokens ? '\n  Text:  ' + (t.titel ? t.titel + ': ' : '') + t.tokens.map((x, j) => x.v + (j === t.at ? '[' + t.zeigt + ']' : t.luecken && t.luecken.includes(j) ? '____' : x.w) + x.n).join(' ') : '') + (t.wahl ? '\n  Wahl:  ' + t.wahl.join(' ; ') : '') + (t.beweise ? '\n  Beweis: ' + t.beweise.join(' ; ') : '')
          + `\n  Lösung: ${type.solutionText(t).replace(/\n/g, ' | ')}\n  Tipp:  ${t.tip}\n  Weg:   ${t.sol}\n  Fehler ${JSON.stringify(wrong)}: ${G.explain(t, G.check(t, wrong), wrong)}`);
      }
    }
  });
} else {
  const t0 = Date.now(), r = props(Number(arg('n', 200)));
  console.log(`${r.bad.length ? '✗' : '✓'} d5-recht: ${r.count} Aufgaben geprüft (dazu ${r.lintCount} durch LT.gym.lint), ${r.nulls} ohne Ergebnis, ${Math.round((Date.now() - t0) / 1000)} s; Wortliste: ${r.menge.richtig} richtige, ${r.menge.falsch} falsche Schreibungen`);
  console.log('  Aufgabenarten: ' + r.kinds.join(', '));
  console.log('  falsche Antworten nach Code: ' + Object.entries(r.codes).map(([k, v]) => `${k} ${v}`).join(', '));
  const by = {};
  r.rows.forEach(([s, , c]) => (by[s] = by[s] || []).push(c));
  console.log('  verschiedene Aufgaben je Stufe 1 bis 8:\n' + Object.entries(by).map(([k, v]) => `    ${k}: ${v.join(' ')}`).join('\n'));
  r.bad.forEach((b) => console.log('  - ' + b));
  process.exitCode = r.bad.length ? 1 : 0;
}
