/* Auswahl für node tests/smoke.js --geaendert[=<git-Stand>]: nur die Prüfungen, die zu den geänderten Dateien gehören.

   Geändert heißt: Unterschied des Arbeitsstands zum angegebenen Stand (Standard HEAD), dazu neue, noch nicht eingecheckte Dateien.
   Zuordnung (im Zweifel eher zu viel als zu wenig):
     - Prüfdateien (tests/…): jede Prüfung, die die Datei direkt oder über andere Prüfdateien benutzt
     - Spieldateien (js/games/…, css/k4-….css, css/gym-….css, css/games/…): jede Prüfung, deren Dateien den Dateinamen, die Station oder eine
       Spiel-id daraus nennen, dazu das Durchspielen dieser Spiele (Suite games) und die Prüfungen, die alle Spiele durchgehen (ALLE_SPIELE)
     - gemeinsame Dateien eines Spielordners (_shared.js, _k4.js, gym.css …): alle Spiele des Ordners
     - js/world3d/…: Suite 3d; js/voice/…: Prüfungen mit echten Aufnahmen
     - Kern (KERN) und jede App-Datei, die sich nicht zuordnen lässt: alles
     - Texte, Werkzeuge, Filme (OHNE): keine Prüfung
   Es ersetzt den vollen Lauf vor dem Zusammenführen nicht; der Bericht nennt, was ausgelassen wurde. */
const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const KERN = /^(index\.html|manifest\.webmanifest|js\/app\.js|js\/core\/|js\/data\/|js\/voice\/index\.js|css\/(base|theme|schrift|reise|profiles|lesen|fokus)\.css|tests\/smoke\.js|tests\/lib\/(tempo|server|geaendert)\.js|vendor\/)/;
const OHNE = /^(docs\/|tools\/|videos\/|README|.*\.md$|tests\/lib\/zeiten\.json$)/;
const ALLE_SPIELE = /^(data:data|unit:unit|unit:nichtleser|layout:layout .*|layout:ui-nichtleser|voice:voice|storage:storage)$/;
const NUR_JUNG = /^schrift:/; // Vorschule und Klasse 1

module.exports = function auswahl({ root, stand, queue, jobs }) {
  const git = (...a) => { const r = cp.spawnSync('git', a, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 }); if (r.status) throw new Error('git ' + a.join(' ') + ': ' + r.stderr.trim()); return r.stdout.split('\n').filter(Boolean); };
  const dateien = [...new Set(git('-c', 'core.quotepath=off', 'diff', '--name-only', '--relative', stand, '--', '.').concat(git('-c', 'core.quotepath=off', 'ls-files', '--others', '--exclude-standard', '.')))].sort();
  const key = (j) => j.suite + ':' + j.name;

  /* Prüfdateien, die eine Prüfung benutzt (require und mit Namen genannte Skripte), samt Text */
  const inhalt = new Map();
  const lies = (f) => { if (!inhalt.has(f)) { let t = ''; try { t = fs.readFileSync(f, 'utf8'); } catch (e) { /* fehlt */ } inhalt.set(f, t); } return inhalt.get(f); };
  const verweise = (text, ordner) => {
    const o = [];
    for (const m of text.matchAll(/['"`](\.{0,2}\/?[\w./-]+)['"`]/g)) {
      if (!/^\.|\.js(on)?$/.test(m[1])) continue;
      for (const base of [ordner, path.join(root, 'tests')]) for (const end of ['', '.js', '.json']) {
        const f = path.resolve(base, m[1] + end);
        if (f.startsWith(path.join(root, 'tests') + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile()) { o.push(f); break; }
      }
    }
    return o;
  };
  const checksJs = path.join(root, 'tests/suites/checks.js');
  const info = new Map();
  for (const j of jobs) {
    const run = String(j.run), da = new Set(), offen = verweise(run, path.dirname(checksJs));
    const intern = !/require\(/.test(run); // steht ganz in checks.js
    while (offen.length) { const f = offen.pop(); if (da.has(f) || f === checksJs) continue; da.add(f); if (/\.js$/.test(f)) offen.push(...verweise(lies(f), path.dirname(f))); }
    info.set(key(j), { intern, dateien: da, text: run + [...da].filter((f) => /\.js$/.test(f)).map(lies).join('\n') });
  }
  const appInfo = { intern: false, dateien: new Set([path.join(root, 'tests/suites/app.js')]), text: '' };
  const von = (q) => (q.suite === 'app' ? appInfo : info.get(key(q)) || appInfo);

  /* Spiele: id → Ordner und Datei */
  const spiele = [];
  const sp = path.join(root, 'js/games');
  for (const d of fs.readdirSync(sp)) for (const f of fs.readdirSync(path.join(sp, d))) {
    const t = lies(path.join(sp, d, f));
    if (!/registerGame/.test(t)) continue;
    const ids = [...t.matchAll(/\bid: '([\w-]+)'/g)].map((m) => m[1]);
    ids.forEach((id) => spiele.push({ id, ordner: d, datei: f.replace(/\.js$/, '') }));
  }

  const grund = new Map(); // Prüfung → Datei, wegen der sie läuft
  const nimm = (q, warum) => { if (!grund.has(q)) grund.set(q, warum); };
  let alles = '';
  const namen = [], ohne = [];
  const wort = (w) => new RegExp('(^|[^\\w-])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\w-])');
  for (const f of dateien) {
    if (OHNE.test(f)) { ohne.push(f); continue; }
    if (KERN.test(f)) { alles = alles || f; continue; }
    const voll = path.join(root, f);
    let treffer = 0;
    const n = (q) => { treffer++; nimm(q, f); };
    if (f === 'tests/suites/checks.js') {
      const neu = new Set(git('diff', '-U0', stand, '--', f).filter((z) => /^\+/.test(z)).flatMap((z) => [...z.matchAll(/name: '([\w -]+)'/g)].map((m) => m[1])));
      queue.forEach((q) => { if (q.kind === 'check' && (von(q).intern || [...neu].some((x) => q.name.startsWith(x)))) n(q); });
      continue;
    }
    if (/^tests\//.test(f)) {
      queue.forEach((q) => { if (q.kind === 'check' && von(q).dateien.has(voll)) n(q); });
      if (!treffer) ohne.push(f);
      continue;
    }
    const stamm = path.basename(f).replace(/\.(js|css)$/, '');
    const nenn = new Set([stamm]);
    const ids = new Set();
    if (/^js\/world3d\//.test(f)) queue.forEach((q) => { if (q.suite === '3d') n(q); });
    if (/^js\/voice\//.test(f)) { const echt = new Set(jobs.filter((j) => j.stimmen).map(key)); queue.forEach((q) => { if (q.kind === 'check' && (echt.has(key(q)) || q.suite === 'voice')) n(q); }); }
    const ordner = (/^js\/games\/([\w-]+)\//.exec(f) || [])[1];
    if (ordner) {
      const eigene = spiele.filter((s) => s.ordner === ordner && s.datei === stamm);
      (stamm[0] === '_' ? spiele.filter((s) => s.ordner === ordner) : eigene).forEach((s) => ids.add(s.id));
    } else if (/^css\//.test(f)) {
      const kurz = stamm.replace(/^(k4|gym)-/, '');
      const ganz = { k4: 'klasse4', gym: 'gym', kino: 'kino' }[stamm] || (spiele.some((s) => s.ordner === stamm) ? stamm : '');
      if (ganz) spiele.filter((s) => s.ordner === ganz).forEach((s) => ids.add(s.id));
      else { nenn.add(kurz); const m = /^([a-z]+\d?)-(.+)$/.exec(stamm); if (m) spiele.filter((s) => s.ordner === m[1] && s.datei === m[2]).forEach((s) => ids.add(s.id)); }
    }
    const suiteDatei = (q) => [...von(q).dateien].some((d) => nenn.has(path.basename(d, '.js')));
    // Kurznamen wie „code“, „text“, „zeit“ (css/k4-code.css) stehen in fast jeder Prüfdatei: Gibt es eine Prüfdatei dieses Namens, zählt nur sie
    const kurzname = (/^css\/(?:k4|gym)-(.+)\.css$/.exec(f) || [])[1];
    const muster = [...nenn].filter((x) => (x.length > 3 || x.includes('-')) && !(x === kurzname && queue.some(suiteDatei))).map(wort);
    const direkt = queue.filter((q) => q.kind === 'check' && (suiteDatei(q) || muster.some((r) => r.test(von(q).text))));
    direkt.forEach(n);
    // Hilfsdateien einer Station (…-tasks.js): Spiele, die die gefundenen Prüfungen mit Namen starten
    const heim = ordner || (kurzname ? (/^css\/k4/.test(f) ? 'klasse4' : 'gym') : '');
    if (heim && !ids.size) for (const s of spiele) if (s.ordner === heim && direkt.some((q) => new RegExp("['\"]" + s.id + "['\"]").test(von(q).text))) ids.add(s.id);
    const idMuster = [...ids].map((id) => new RegExp("['\"`]" + id + "['\"`]"));
    queue.forEach((q) => { if (q.kind === 'game' ? ids.has(q.id) : idMuster.some((r) => r.test(von(q).text))) n(q); });
    if (treffer && /^(js\/games|css)\//.test(f)) queue.forEach((q) => { if (q.kind === 'check' && (ALLE_SPIELE.test(key(q)) || q.suite === 'app' || (NUR_JUNG.test(key(q)) && !/^(klasse4|gym)$/.test(ordner || '') && !/css\/(k4|gym)/.test(f)))) nimm(q, f); });
    if (treffer) namen.push(f); else if (f === 'sw.js') queue.forEach((q) => { if (q.kind === 'check' && /sw\.js/.test(von(q).text)) n(q); }); else alles = alles || f;
  }

  const neu = alles ? queue : queue.filter((q) => grund.has(q));
  const weg = queue.filter((q) => !neu.includes(q));
  const zeig = (l) => l.slice(0, 12).join(', ') + (l.length > 12 ? ` … (${l.length})` : '');
  const gruppen = (l) => { const o = {}; l.forEach((q) => { const g = q.kind === 'game' ? 'Spiel ' + q.id : q.name.replace(/-(logik|spielen|welt|layout|ablauf)\d*$/, ''); o[g] = (o[g] || 0) + 1; }); return Object.keys(o); };
  const b = [`Auswahl nach Änderungen gegen ${stand}: ${dateien.length} Dateien geändert (${zeig(dateien) || 'keine'}).`];
  if (alles) b.push(`Alles läuft, weil ${alles} den Kern betrifft oder sich keiner Prüfung zuordnen lässt.`);
  else {
    b.push(`Es laufen ${neu.length} von ${queue.length} Prüfungen: ${gruppen(neu).join(', ') || 'keine'}.`);
    b.push(`AUSGELASSEN (${weg.length}): ${gruppen(weg).join(', ') || 'nichts'}.`);
    if (ohne.length) b.push(`Ohne zugehörige Prüfung: ${zeig(ohne)}.`);
  }
  return {
    queue: neu,
    bericht: b.join('\n') + '\n',
    kurz: alles ? 'Nach Änderungen ausgewählt: alles.' : `Nur eine Auswahl nach Änderungen gegen ${stand}: ${weg.length} von ${queue.length} Prüfungen ausgelassen. Vor dem Zusammenführen einmal alles laufen lassen.`,
  };
};
