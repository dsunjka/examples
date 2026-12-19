/* ===== Eltern-Bereich: Texte, Protokoll und Aufgaben nachprüfen ===== */
const EV_NAME = {
  ok: '✓ richtig', teil: '½ teilweise', falsch: '✗ falsch', tipp: '💡 Tipp geöffnet', loesung: '👁 Lösung angezeigt', leer: '– nicht beantwortet',
  start: '▶ Übung gestartet', ende: '■ Übung beendet', abgabe: '⏹ Prüfung abgegeben', tempo: '⏱ Lese-Tempo', blitz: '⚡ Blitz-Lesen', check: '✎ Schreib-Check', fertig: '✔ Text fertig', freigabe: '📤 Rückmeldung freigegeben', revision: '🛠️ Text überarbeitet', aufgedeckt: '🔓 Lösung aufgedeckt',
};
const zeitKurz = (t) => new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
const tagKurz = (tag) => { try { return new Date(tag + 'T12:00:00').toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'long' }); } catch (e) { return tag; } };
const ELTERN_TABS = [['texte', '✍️ Texte'], ['protokoll', '📋 Protokoll'], ['aufgaben', '🔍 Aufgaben nachprüfen']];

function elternSteuerung(p, id, hinweisFeld = false) {
  const c = (p.elternCheck || {})[id] || {};
  const knopf = (feld, w, text) => `<button type="button" class="knopf knopf-klein ${c[feld] === w ? '' : 'knopf-zweit'}" data-act="eltern-${feld}" data-id="${esc(id)}" data-pid="${esc(p.id)}" data-w="${w}" aria-pressed="${c[feld] === w}">${text}</button>`;
  return `<div class="eltern-steuerung">
    <div class="zeile">${knopf('s', 'ok', '✓ Geprüft, passt')}${knopf('s', 'besprechen', '🔸 Besprechen')}</div>
    ${hinweisFeld ? `<div class="feld"><label for="eh-${esc(id)}">Hinweis an das Kind (erscheint bei der Aufgabe, wenn es sie wiederholt)</label><input type="text" id="eh-${esc(id)}" class="notiz-feld" maxlength="300" data-act="eltern-hinweis" data-id="${esc(id)}" data-pid="${esc(p.id)}" value="${esc(c.hinweis || '')}" placeholder="z. B. Lies die Aufgabe noch einmal genau – was wird gefragt?"></div>` : ''}
    <div class="feld"><label for="en-${esc(id)}">Notiz der Eltern (nur für Erwachsene sichtbar)</label><textarea id="en-${esc(id)}" class="notiz-feld" rows="2" maxlength="1000" data-act="eltern-notiz" data-id="${esc(id)}" data-pid="${esc(p.id)}" placeholder="z. B. Satzanfänge üben, „Stimme“ mit Doppelkonsonant …">${esc(c.notiz || '')}</textarea></div></div>`;
}
function elternPunkteSteuerung(p, id) {
  const c = (p.elternCheck || {})[id] || {};
  return `<div class="zeile" role="group" aria-label="Bewertung durch die Eltern"><span class="klein"><b>Eure Bewertung:</b></span>${[[0, '0 – noch nicht'], [1, '1 – teilweise'], [2, '2 – gelungen']].map(([w, t]) => `<button type="button" class="knopf knopf-klein ${c.p === w ? '' : 'knopf-zweit'}" data-act="eltern-p" data-id="${esc(id)}" data-pid="${esc(p.id)}" data-w="${w}" aria-pressed="${c.p === w}">${t}</button>`).join('')}</div>`;
}
function claudeBox(p, id) {
  const c = (p.claude || {})[id]; if (!c) return '';
  return `<div class="info-box" style="--farbe:var(--akzent)"><b>Rückmeldung von Claude${c.punkte != null ? ` – ${c.punkte}${c.max ? ' von ' + c.max : ''} Punkte` : ''}</b><p style="white-space:pre-wrap;margin:6px 0 0">${esc(c.bewertung)}</p>${c.gesamt ? `<p class="klein"><b>An das Kind:</b> ${esc(c.gesamt)}</p>` : ''}<p class="klein leise" style="margin-top:6px">${esc(datumLesbar(c.datum))}</p></div>`;
}

function elternTextKarte(p, d) {
  const w = FT.woerter(d.text).length;
  const kri = d.kriterien.length ? `<ul class="ft-kriterien" aria-label="Bewertungskriterien">${d.kriterien.map((k) => `<li class="${k.erfuellt ? 'gut' : 'tipp'}"><i aria-hidden="true">${k.erfuellt ? '✓' : '!'}</i><span>${esc(k.name ? k.name + ': ' + (k.hinweis || '') : k.text)}</span></li>`).join('')}</ul>` : '';
  const bogen = d.elternBogen && d.elternBogen.length ? `<p class="klein"><b>Eltern-Bogen (aus dem Schreibauftrag):</b> ${d.elternBogen.map((x) => `${esc(x.kriterium)} ${x.punkte == null ? '–' : x.punkte}/2`).join(' · ')}</p>` : '';
  const alt = (d.versionen || []).slice(0, -1).reverse();
  return `<article class="karte eltern-karte" style="display:grid;gap:10px"><div class="zeile" style="justify-content:space-between"><h3 style="font-size:1.1rem;margin:0">${esc(d.titel || d.id)}</h3><span class="etikett">${d.art === 'auftrag' ? 'Schreibauftrag · ' + esc(d.textsorte || '') : 'Freitext-Aufgabe'}</span></div>
    <p class="klein leise">${w} Wörter · ${d.geaendert ? esc(datumLesbar(d.geaendert)) : ''}${d.status ? ' · Stand: ' + esc(d.status) : ''}${d.fertig ? ' · als fertig markiert' : ''}</p>
    <details open><summary><b>Aufgabe</b></summary><p>${esc(d.aufgabe)}</p>${d.ausgangstext ? `<p class="einleitung-vorgabe"><span class="klein leise">Ausgangstext:</span> ${esc(d.ausgangstext)}</p>` : ''}</details>
    <div><b>Text des Kindes</b><div class="eltern-text">${esc(d.text)}</div></div>
    ${d.autoPunkte ? `<p class="klein"><b>Automatischer Check:</b> ${d.autoPunkte.erfuellt} von ${d.autoPunkte.gesamt} Kriterien erfüllt. Er zählt nur Merkmale – Inhalt, Logik und Rechtschreibung bewerten Sie bitte selbst.</p>` : ''}${kri}${bogen}
    ${alt.length ? `<details><summary>Frühere Fassungen (${alt.length})</summary>${alt.map((v) => `<p class="klein leise" style="margin:8px 0 2px">${esc(new Date(v.t).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' }))}${v.ok != null ? ` · ${v.ok}/${v.n} Kriterien` : ''}</p><div class="eltern-text">${esc(v.text)}</div>`).join('')}</details>` : ''}
    ${d.muster ? `<details><summary>Mustertext der App ansehen</summary><div class="eltern-text">${esc(d.muster)}</div></details>` : ''}
    ${claudeBox(p, d.id)}${elternRundenHTML(p, d)}${elternPunkteSteuerung(p, d.id)}${elternSteuerung(p, d.id)}</article>`;
}

function elternTexteTab(p) {
  const docs = Object.values(claudeTextDokumente(p)).sort((a, b) => (b.geaendert || 0) - (a.geaendert || 0));
  return `<p class="klein leise">Alle freien Texte Ihres Kindes mit Aufgabe, Bewertungskriterien und früheren Fassungen. Tipp: „Als Markdown für Claude“ oben enthält genau diese Angaben für eine zusätzliche Bewertung.</p>
    ${docs.length ? docs.map((d) => elternTextKarte(p, d)).join('') : '<section class="karte"><p>Noch keine Texte. Sobald Ihr Kind in der Schreib-Werkstatt oder bei einer Freitext-Aufgabe schreibt und prüft, erscheinen sie hier.</p></section>'}`;
}

function elternEreignisZeile(x) {
  const it = x.i && REG.items[x.i] ? REG.items[x.i].it : null;
  return `<li class="proto-ev ev-${esc(x.e)}"><span class="proto-zeit">${zeitKurz(x.t)}</span><span class="proto-art">${esc(EV_NAME[x.e] || x.e)}</span><span class="proto-text">${it ? esc(kuerzen(it.frage, 90)) : ''}${x.k ? ' ' + esc(x.k) : ''}${x.n ? ` <span class="klein leise">(Versuch ${x.n})</span>` : ''}${x.a ? `<br><span class="klein">Antwort: <i>${esc(kuerzen(x.a, 220))}</i></span>` : ''}</span></li>`;
}
function elternProtokollTab(p, param) {
  const st = protokollStatistik(p);
  const tage = Object.keys(p.protokoll || {}).sort().reverse();
  const kachel = (n, t) => `<div class="stat-kachel"><b>${n}</b><span>${t}</span></div>`;
  const mod = Object.entries(st.proModul).sort((a, b) => b[1].falsch - a[1].falsch);
  const fe = haeufigeFehler(p, 8);
  const alle = !!(param && param.alleTage), zeige_ = alle ? tage : tage.slice(0, 7);
  return `<div class="stat-raster">${kachel(st.versuche, 'Versuche')}${kachel(st.richtig, 'richtig')}${kachel(st.falsch, 'falsch')}${kachel(st.teil, 'teilweise')}${kachel(st.tipps, 'Tipps geöffnet')}${kachel(st.loesungen, 'Lösung angezeigt')}</div>
    ${mod.length ? `<section class="karte"><h2 style="font-size:1.1rem">Nach Labor</h2><div class="tabelle-scroll"><table class="verlauf-tabelle"><thead><tr><th>Labor</th><th>Versuche</th><th>richtig</th><th>falsch</th><th>Tipps</th><th>Lösung</th></tr></thead><tbody>${mod.map(([m, v]) => `<tr><td>${esc(MODUL[m] ? MODUL[m].titel : m)}</td><td>${v.versuche}</td><td>${v.richtig}</td><td>${v.falsch}</td><td>${v.tipps}</td><td>${v.loesungen}</td></tr>`).join('')}</tbody></table></div></section>` : ''}
    ${fe.length ? `<section class="karte" style="display:grid;gap:8px"><h2 style="font-size:1.1rem">Wo hakt es? Die meisten Fehlversuche</h2><ol style="margin:0;padding-left:22px;display:grid;gap:6px">${fe.map((f) => `<li><b>${f.falsch + f.teil}× nicht richtig</b>${f.tipps ? `, ${f.tipps}× Tipp` : ''}${f.loesungen ? `, ${f.loesungen}× Lösung gezeigt` : ''}: ${esc(kuerzen(REG.items[f.id].it.frage, 110))}</li>`).join('')}</ol></section>` : ''}
    <section class="karte" style="display:grid;gap:10px"><h2 style="font-size:1.1rem">Verlauf nach Tagen</h2>
    ${zeige_.length ? zeige_.map((tag, i) => { const l = p.protokoll[tag], s = protokollStatistik({ protokoll: { [tag]: l } }); return `<details ${i === 0 ? 'open' : ''}><summary><b>${esc(tagKurz(tag))}</b> – ${s.versuche} Versuche, ${s.falsch} falsch, ${s.tipps} Tipps</summary><ul class="proto-liste">${l.map(elternEreignisZeile).join('')}</ul></details>`; }).join('') : '<p class="leise">Noch nichts protokolliert. Ab jetzt wird jeder Versuch festgehalten.</p>'}
    ${!alle && tage.length > 7 ? `<button type="button" class="knopf knopf-zweit knopf-klein" data-act="eltern-tab" data-tab="protokoll" data-alle="1" data-pid="${esc(p.id)}">Ältere Tage zeigen (${tage.length - 7})</button>` : ''}</section>`;
}

function elternAufgabenTab(p, param) {
  const f = (param && param.f) || 'fehler', n = (param && param.n) || 30;
  let ids = Object.keys(p.items || {}).filter((id) => REG.items[id] && p.items[id].v > 0);
  const gesamt = ids.length;
  if (f === 'fehler') { const pf = new Set(Object.values(p.protokoll || {}).flat().filter((x) => x.i && (x.e === 'falsch' || x.e === 'teil' || x.e === 'loesung')).map((x) => x.i)); ids = ids.filter((id) => p.items[id].x > 0 || p.items[id].l === 'f' || p.items[id].l === 't' || pf.has(id) || (p.elternCheck || {})[id]); }
  else if (f === 'offen') ids = ids.filter((id) => !(p.elternCheck || {})[id]);
  ids.sort((a, b) => (p.items[b].x - p.items[a].x) || (p.items[b].z - p.items[a].z));
  const chip = (k, t) => `<button type="button" class="kat-chip" data-act="eltern-tab" data-tab="aufgaben" data-f="${k}" data-pid="${esc(p.id)}" aria-pressed="${f === k}">${t}</button>`;
  const ereignisse = {};
  for (const tag of Object.keys(p.protokoll || {}).sort().reverse()) for (const x of p.protokoll[tag].slice().reverse()) if (x.i && (x.e === 'ok' || x.e === 'teil' || x.e === 'falsch') && (ereignisse[x.i] = ereignisse[x.i] || []).length < 4) ereignisse[x.i].push(x);
  /** Was hat das Kind seit dem Hinweis der Eltern getan? */
  const wiederholt = (p, id, c) => {
    if (!c || !(c.hinweis || c.s === 'besprechen')) return '';
    const ev = Object.values(p.protokoll || {}).flat().filter((x) => x.i === id && x.t > (c.datum || 0) && ['ok', 'teil', 'falsch'].includes(x.e));
    return `<p class="klein"><b>Seit Ihrem Hinweis:</b> ${ev.length ? `${plural(ev.length, 'Versuch', 'Versuche')}, zuletzt ${EV_NAME[ev[ev.length - 1].e]}` : 'noch nicht wiederholt'}</p>`;
  };
  const karte = (id) => {
    const it = REG.items[id].it, r = p.items[id], g = REG.gruppen[REG.items[id].gruppe];
    const ev = (ereignisse[id] || []).map((x) => `<li class="proto-ev ev-${x.e}"><span class="proto-zeit">${esc(datumLesbar(x.t))} ${zeitKurz(x.t)}</span><span class="proto-art">${esc(EV_NAME[x.e])}</span><span class="proto-text">${x.a ? `<i>${esc(kuerzen(x.a, 200))}</i>` : ''}</span></li>`).join('');
    const c = (p.elternCheck || {})[id];
    return `<details class="karte eltern-aufgabe" data-id="${esc(id)}"><summary><b>${esc(kuerzen(it.frage, 100))}</b> <span class="klein leise">· ${r.x}× falsch, ${r.ok}× richtig${c && c.s ? ' · ' + (c.s === 'ok' ? '✓ geprüft' : '🔸 besprechen') : ''}</span></summary>
      <div style="display:grid;gap:10px;margin-top:10px"><p class="klein leise">${esc(MODUL[REG.items[id].modul].titel)}${g ? ' · ' + esc(g.titel) : ''} · Typ: ${esc(TYP_NAME[it.typ] || it.typ)}</p>
      <p><b>Aufgabe:</b> ${esc(aufgabeLesbar(it))}</p>
      <p><b>Richtig ist:</b> ${esc(it.typ === 'freitext' ? '(Freitext – siehe Tab „Texte“)' : loesungLesbar(it))}</p>
      <p class="klein"><b>Erklärung:</b> ${esc(ohneMarkup(it.erklaerung))}</p>
      ${ev ? `<div><b class="klein">Letzte Antworten Ihres Kindes</b><ul class="proto-liste">${ev}</ul></div>` : '<p class="klein leise">Keine Antworttexte protokolliert (die Aufgabe wurde vor dem Protokoll gelöst).</p>'}
      ${wiederholt(p, id, c)}
      ${elternSteuerung(p, id, true)}</div></details>`;
  };
  return `<p class="klein leise">Hier sehen Sie zu jeder bearbeiteten Aufgabe die Frage, die Antworten Ihres Kindes und die richtige Lösung – und können sie selbst abhaken oder zum Besprechen markieren.</p>
    <div class="zeile" role="group" aria-label="Filter">${chip('fehler', 'Mit Fehlern')}${chip('offen', 'Noch nicht von mir geprüft')}${chip('alle', `Alle bearbeiteten (${gesamt})`)}</div>
    ${ids.length ? ids.slice(0, n).map(karte).join('') : '<section class="karte"><p>Keine Aufgaben in dieser Auswahl.</p></section>'}
    ${ids.length > n ? `<button type="button" class="knopf knopf-zweit knopf-klein" data-act="eltern-tab" data-tab="aufgaben" data-f="${esc(f)}" data-n="${n + 30}" data-pid="${esc(p.id)}">Mehr zeigen (${ids.length - n})</button>` : ''}`;
}

function viewEltern(param) {
  if (!erwachseneOffen) return viewErwachsene();
  const prm = param || {};
  const p = DB.profile[prm.pid] || P();
  if (!p) return viewErwachsene();
  const tab = ['texte', 'protokoll', 'aufgaben'].includes(prm.tab) ? prm.tab : 'texte';
  const profile = Object.values(DB.profile);
  const inhalt = tab === 'texte' ? elternTexteTab(p) : tab === 'protokoll' ? elternProtokollTab(p, prm) : elternAufgabenTab(p, prm);
  return {
    titel: 'Texte & Protokoll',
    html: `<div class="modul-kopf" style="--farbe:var(--akzent)"><span class="labor-symbol" aria-hidden="true">🔍</span><div><h1>Nachvollziehen &amp; selbst prüfen</h1><p>Texte, Antworten und jeder Versuch von ${esc(p.avatar)} ${esc(p.name)}</p></div></div>
    ${profile.length > 1 ? `<div class="zeile" role="group" aria-label="Profil">${profile.map((q) => `<button type="button" class="kat-chip" aria-pressed="${q.id === p.id}" data-act="eltern-tab" data-tab="${tab}" data-pid="${esc(q.id)}">${esc(q.avatar)} ${esc(q.name)}</button>`).join('')}</div>` : ''}
    <section class="karte" style="display:grid;gap:10px"><h2 style="font-size:1.1rem">Mit Claude zusätzlich bewerten</h2>
      <p class="klein">${syncAktiv() ? `<b>Online abgelegt:</b> Texte, Aufgaben, Kriterien und das Protokoll liegen für Claude lesbar im privaten Speicher Ihres Kontos (Pfad <code>data/users/me/lese-labor/texte</code> und <code>…/protokoll</code>). In einer Claude-Code-Sitzung mit den Artifact-Werkzeugen kann Claude sie lesen und eine Bewertung zurückschreiben, die hier erscheint.${SYNC.dokFehler ? ' <b>' + esc(SYNC.dokFehler) + '</b>' : ''}` : 'Online-Speicher ist hier nicht aktiv (nur in der claude.ai-Fassung). Nutzen Sie den Markdown-Export für einen normalen Claude-Chat.'}</p>
      <div class="zeile"><button type="button" class="knopf knopf-klein" data-act="eltern-export-kopieren" data-pid="${esc(p.id)}">Als Markdown für Claude kopieren</button><button type="button" class="knopf knopf-zweit knopf-klein" data-act="eltern-export-datei" data-pid="${esc(p.id)}">Als Datei speichern</button><button type="button" class="knopf knopf-geist knopf-klein" data-act="eltern-prompt">Beispiel-Auftrag für Claude</button></div></section>
    <div class="zeile eltern-tabs" role="group" aria-label="Bereiche">${ELTERN_TABS.map(([k, t]) => `<button type="button" class="kat-chip" aria-pressed="${k === tab}" data-act="eltern-tab" data-tab="${k}" data-pid="${esc(p.id)}">${t}</button>`).join('')}</div>
    ${inhalt}
    <p style="text-align:center"><button type="button" class="knopf knopf-geist" data-nav="erwachsene">Zurück zum Erwachsenen-Bereich</button></p>`,
  };
}
const ELTERN_PROMPT = 'Lies mit ArtifactData im Artifact „Lese-Labor PROFI“ die Collection data/users/me/lese-labor/texte (und …/protokoll für die Versuche; …/hilfe/liesmich erklärt den Aufbau). Bewerte die neuen Texte meines Kindes (Klasse 4, Bayern) anhand der Aufgabe und der Bewertungskriterien im Dokument: Inhalt, roter Faden, Spannung, Rechtschreibung, Zeichensetzung. Schreibe je Text nur das Feld „claude“ (bewertung, punkte, max, datum, gesamt und anmerkungen mit zitat, art, kommentar als Hinweis statt Lösung, optional tipp und loesung; lies dazu hilfe/liesmich) zurück, beginne mit 2–3 Lob-Anmerkungen und nenne höchstens 8 Verbesserungen und fasse zum Schluss zusammen, was wir üben sollten.';
async function elternDatei(name, text) {
  try {
    if (window.claude && typeof window.claude.use === 'function') {
      if (!(await downloadsVerfuegbar())) { toast('Speichern als Datei ist hier nicht möglich. Nutzen Sie „Kopieren“.'); return; }
      const r = await downloadsNS.save({ filename: name, data: text });
      toast(r && r.status === 'saved' ? 'Datei gespeichert.' : 'Die Datei wurde nicht gespeichert.');
      return;
    }
    const url = URL.createObjectURL(new Blob([text], { type: 'text/markdown' }));
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  } catch (e) { toast('Die Datei wurde nicht gespeichert.'); }
}
