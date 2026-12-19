/* ===== Überarbeiten mit Rückmeldung (Kind) und Anmerkungen verwalten (Eltern) ===== */
const AN_AUS_ELTERN = 'von deinen Eltern', AN_AUS_CLAUDE = 'von Claude';
const anVon = (a) => (a.von === 'claude' ? AN_AUS_CLAUDE : AN_AUS_ELTERN);

/** Hinweis-Band auf Start, Schreib-Labor und Schreibauftrag, solange Rückmeldungen offen sind. */
function rueckmeldungBanner(nurId = null) {
  const p = P(); if (!p) return '';
  const z = [];
  for (const [id, rs] of Object.entries(p.runden || {})) {
    if (nurId && id !== nurId) continue;
    const r = rs.filter((x) => x.freigegeben && !x.fertig).pop(), info = r && textInfo(p, id);
    if (!r || !info) continue;
    const n = offeneAnmerkungen(info.text, r).length;
    z.push(`<div class="banner rueckmeldung-band" role="status"><span>💬 <b>Neue Rückmeldung</b> zu „${esc(info.titel)}“: ${n ? plural(n, 'Hinweis wartet', 'Hinweise warten') : 'alles bearbeitet'} auf dich.</span>
      <span class="zeile" style="margin-left:auto"><button type="button" class="knopf knopf-klein" data-act="ue-start" data-id="${esc(id)}">Überarbeiten</button></span></div>`);
  }
  return (nurId ? '' : elternAufgabenBanner()) + z.join('');
}

/** Hinweis der Eltern zu einer normalen Aufgabe (nur wenn gesetzt). */
function elternHinweisFuer(id) { const p = P(), c = p && p.elternCheck && p.elternCheck[id]; return c && c.hinweis ? c.hinweis : ''; }
/** Band „Aufgaben von den Eltern“: markierte Aufgaben, die noch nicht richtig wiederholt wurden. */
function elternAufgabenBanner() {
  const p = P(); if (!p || !p.elternCheck) return '';
  const offen = Object.entries(p.elternCheck).filter(([id, c]) => REG.items[id] && REG.items[id].it.typ !== 'freitext' && (c.s === 'besprechen' || c.hinweis) && !Object.values(p.protokoll || {}).flat().some((x) => x.i === id && x.e === 'ok' && x.t > (c.datum || 0)));
  if (!offen.length) return '';
  return `<div class="banner rueckmeldung-band" role="status"><span>💬 Deine Eltern haben dir <b>${plural(offen.length, 'Aufgabe', 'Aufgaben')}</b> zum Wiederholen markiert.</span><span class="zeile" style="margin-left:auto"><button type="button" class="knopf knopf-klein" data-act="training-ids" data-ids="${offen.map(([id]) => esc(id)).join(',')}" data-titel="Von den Eltern markiert">Wiederholen</button></span></div>`;
}
function anLegende(anm) {
  const arten = [...new Set(anm.map((a) => a.art))];
  return `<div class="an-legende" aria-label="Farben">${arten.map((k) => `<span class="an-chip an-${k}">${AN_ARTEN[k].sym} ${esc(AN_ARTEN[k].name)}</span>`).join('')}</div>`;
}
function anZeile(text, a, { knopf = '' } = {}) {
  const st = anStatus(text, a), ar = AN_ARTEN[a.art];
  const sym = st === 'erledigt' || st === 'bestaetigt' ? '✅' : st === 'geaendert' ? '🔄' : ar.sym;
  return `<li class="an-zeile st-${st}"><button type="button" class="an-zeile-text" data-act="an-zeigen" data-aid="${esc(a.id)}"><span class="an-sym">${sym}</span><span><b>„${esc(kuerzen(a.zitat, 60))}“</b><br><span class="klein">${esc(a.kommentar)}</span>${st === 'geaendert' ? '<br><span class="klein leise">Du hast hier etwas geändert – passt es jetzt?</span>' : ''}</span></button>${knopf}</li>`;
}
function anBlase(text, a) {
  const ar = AN_ARTEN[a.art], st = anStatus(text, a);
  return `<aside class="an-blase an-${esc(a.art)}" role="status" aria-live="polite"><div class="zeile" style="justify-content:space-between"><b>${ar.sym} ${esc(ar.name)}</b><span class="klein leise">${esc(anVon(a))}</span></div>
    <p class="an-zitat">„${esc(a.zitat)}“</p><p>${esc(a.kommentar)}</p>${a.tipp ? `<p class="klein"><b>💡 Merke:</b> ${esc(a.tipp)}</p>` : ''}
    ${a.loesung ? (a.aufgedeckt ? `<p class="an-loesung"><b>So geht es:</b> ${esc(a.loesung)}</p>` : `<button type="button" class="knopf knopf-geist knopf-klein" data-act="an-loesung" data-aid="${esc(a.id)}">🔓 Erst selbst probieren – dann Lösung zeigen</button>`) : ''}
    ${a.art !== 'lob' ? `<div class="zeile"><button type="button" class="knopf knopf-klein" data-act="an-hier" data-aid="${esc(a.id)}">✏️ Hier verbessern</button>${st === 'erledigt' || st === 'bestaetigt' ? '<span class="klein">✅ erledigt</span>' : `<button type="button" class="knopf knopf-zweit knopf-klein" data-act="an-erledigt" data-aid="${esc(a.id)}">✓ Erledigt</button>`}</div>` : ''}</aside>`;
}

function viewUeberarbeiten(param) {
  const p = P(), id = param && param.id, r = p && id ? aktiveRunde(p, id) : null, info = r && textInfo(p, id);
  if (!r || !info) return { titel: 'Überarbeiten', schmal: true, html: '<section class="karte" style="display:grid;gap:12px"><h1 style="font-size:1.3rem">Gerade gibt es nichts zu überarbeiten</h1><p>Sobald deine Eltern eine Rückmeldung für dich freigegeben haben, erscheint sie hier.</p><div><button type="button" class="knopf" data-nav="start">Zur Startseite</button></div></section>' };
  const modus = param.modus === 'bearbeiten' ? 'bearbeiten' : 'lesen', text = info.text;
  const anm = r.anmerkungen.filter((a) => !a.weg), lob = anm.filter((a) => a.art === 'lob'), kor = anm.filter((a) => a.art !== 'lob');
  const offen = kor.filter((a) => ['offen', 'geaendert'].includes(anStatus(text, a))), sichtbar = param.alle ? offen : offen.slice(0, 5);
  const erledigt = kor.filter((a) => !offen.includes(a)), geschafft = erledigt.length;
  const zeigen = [...lob, ...sichtbar, ...erledigt];
  const sel = param.sel ? anm.find((a) => a.id === param.sel) : null;
  const balken = `<div class="balken" role="img" aria-label="${geschafft} von ${kor.length} Hinweisen bearbeitet" style="--farbe:var(--mint)"><i style="width:${pct(geschafft, kor.length)}%"></i></div>`;
  const liste = sichtbar.length ? `<ul class="an-liste">${sichtbar.map((a) => anZeile(text, a, modus === 'bearbeiten' ? { knopf: `<button type="button" class="knopf knopf-zweit knopf-klein" data-act="ue-stelle" data-aid="${esc(a.id)}">Zeig mir die Stelle</button>` } : {})).join('')}</ul>${offen.length > sichtbar.length ? `<p class="klein leise">Noch ${plural(offen.length - sichtbar.length, 'weiterer Hinweis', 'weitere Hinweise')} – erst die ersten schaffen!</p><button type="button" class="knopf knopf-geist knopf-klein" data-act="ue-alle">Alle Hinweise zeigen</button>` : ''}` : '<p>🎉 Du hast alle Hinweise bearbeitet! Drück auf „Fertig überarbeitet“.</p>';
  const lobBox = lob.length ? `<section class="karte an-lob-box"><h2 style="font-size:1.05rem">⭐ Das ist dir gut gelungen</h2><ul>${lob.map((a) => `<li><b>„${esc(kuerzen(a.zitat, 80))}“</b> – ${esc(a.kommentar)}</li>`).join('')}</ul></section>` : '';
  return {
    titel: 'Überarbeiten',
    html: `<div class="modul-kopf" style="--farbe:var(--m-schreiben)"><span class="labor-symbol" aria-hidden="true">🛠️</span><div><h1>Überarbeiten: ${esc(info.titel)}</h1><p>Runde ${r.nr} · Rückmeldung ${esc(anVon(r.anmerkungen[0] || { von: r.von }))}</p></div></div>
    <section class="karte" style="display:grid;gap:10px"><p>${r.gesamt ? esc(r.gesamt).replace(/\n/g, '<br>') : 'Deine Geschichte hat Rückmeldungen bekommen. Tippe auf eine farbige Stelle und verbessere sie selbst – du schaffst das!'}</p>${balken}<p class="klein leise">${geschafft} von ${kor.length} Hinweisen bearbeitet</p></section>
    ${lobBox}
    ${modus === 'lesen' ? `<section class="karte" style="display:grid;gap:12px"><h2 style="font-size:1.1rem">Dein Text mit Rückmeldungen</h2>${anLegende(zeigen)}<div class="an-text" id="an-text">${markierterText(text, zeigen, { aktiv: sel && sel.id })}</div>${sel ? anBlase(text, sel) : '<p class="klein leise">Tippe auf eine farbige Stelle.</p>'}</section>
      <section class="karte" style="display:grid;gap:10px"><h2 style="font-size:1.1rem">Deine Aufgaben</h2>${liste}</section>`
      : `<section class="karte" style="display:grid;gap:10px"><h2 style="font-size:1.1rem">Dein Text – verbessere ihn hier</h2><textarea class="schreibfeld" id="ue-text" data-act="ue-text" rows="14" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Dein Text">${esc(text)}</textarea><p class="klein leise">Dein Text wird automatisch gespeichert.</p></section>
      <section class="karte" style="display:grid;gap:10px"><h2 style="font-size:1.1rem">Deine Aufgaben</h2>${liste}</section>`}
    <div class="zeile aktionen">${modus === 'lesen' ? '<button type="button" class="knopf" data-act="ue-modus" data-m="bearbeiten">✏️ Jetzt überarbeiten</button>' : '<button type="button" class="knopf knopf-zweit" data-act="ue-modus" data-m="lesen">👀 Text mit Markierungen</button>'}
      <span class="rechts"><button type="button" class="knopf knopf-signal" data-act="ue-fertig">Fertig überarbeitet ✓</button></span></div>
    <p><button type="button" class="knopf knopf-geist" data-nav="start">Später weitermachen</button></p>`,
  };
}
function viewUeberarbeitet(param) {
  const p = P(), id = param && param.id, r = p && ((p.runden || {})[id] || []).find((x) => x.nr === param.nr);
  if (!r) return viewStart();
  const info = textInfo(p, id) || { titel: id }, d = r.fertig ? diffHTML(r.vorher, r.nachher || '') : null, z = param.ergebnis || {};
  return {
    titel: 'Geschafft', schmal: true,
    html: `<section class="karte ergebnis-kopf"><span class="daumen-gross" aria-hidden="true">🛠️</span><div style="display:grid;gap:8px"><h1 class="titel-urkunde">Gut überarbeitet!</h1>
      <p>${z.gesamt ? `Du hast <b>${z.erledigt} von ${z.gesamt}</b> Hinweisen bearbeitet.` : 'Dein Text ist überarbeitet.'}${z.punkte ? ` <b>+${z.punkte} Laborpunkte</b>` : ''}</p>
      ${r.check ? `<p>Schreib-Check: vorher <b>${r.check.vor.ok}</b>, jetzt <b>${r.check.nach.ok}</b> von ${r.check.nach.n} ${r.check.nach.ok > r.check.vor.ok ? '📈' : ''}</p>` : ''}
      <p class="klein leise">Deine Eltern sehen die neue Fassung und können sie noch einmal ansehen.</p>
      <div class="zeile"><button type="button" class="knopf" data-nav="start">Zur Startseite</button></div></div></section>
    ${d ? `<section class="karte" style="display:grid;gap:10px"><h2 style="font-size:1.1rem">Vorher → nachher: „${esc(info.titel)}“</h2><p class="klein leise"><del>durchgestrichen</del> = entfernt · <ins>grün</ins> = neu</p><div class="an-text diff">${d}</div></section>` : ''}`,
  };
}

/* ---------- Eltern: Runden und Anmerkungen ---------- */
function elternRundenHTML(p, d) {
  const id = d.id, rs = ((p.runden || {})[id] || []).slice().reverse(), text = d.text;
  const pid = esc(p.id), eid = esc(id);
  const offeneRunde = rs.find((r) => !r.fertig);
  const kopf = (r) => `<div class="zeile" style="justify-content:space-between"><b>Runde ${r.nr} · ${r.von === 'claude' ? '🤖 Claude' : '👪 Eltern'}</b><span class="zeile">${r.fertig ? '<span class="etikett">vom Kind überarbeitet ✓</span>' : r.freigegeben ? '<span class="etikett">freigegeben – Kind arbeitet</span>' : '<span class="etikett etikett-warn">noch nicht freigegeben</span>'}</span></div>`;
  const runde = (r) => {
    const aktiv = r === offeneRunde, anm = r.anmerkungen;
    const ctrl = r.fertig ? '' : `<div class="zeile">${r.freigegeben ? `<button type="button" class="knopf knopf-zweit knopf-klein" data-act="eltern-zurueck" data-id="${eid}" data-pid="${pid}" data-r="${r.nr}">Zurückziehen</button>` : `<button type="button" class="knopf knopf-klein" data-act="eltern-freigeben" data-id="${eid}" data-pid="${pid}" data-r="${r.nr}">📤 Ans Kind freigeben</button>`}<button type="button" class="knopf knopf-geist knopf-klein" data-act="eltern-runde-weg" data-id="${eid}" data-pid="${pid}" data-r="${r.nr}">Runde löschen</button></div>`;
    const diff = r.fertig ? diffHTML(r.vorher, r.nachher || '') : null;
    return `<div class="runde-karte">${kopf(r)}
      ${r.gesamt ? `<div class="feld"><label for="gs-${eid}-${r.nr}">Gesamtkommentar an das Kind</label><textarea id="gs-${eid}-${r.nr}" class="notiz-feld" rows="2" maxlength="1500" data-act="eltern-gesamt" data-id="${eid}" data-pid="${pid}" data-r="${r.nr}" ${r.fertig ? 'readonly' : ''}>${esc(r.gesamt)}</textarea></div>` : ''}
      ${aktiv ? `${anLegende(anm.filter((a) => !a.weg))}<div class="an-text" data-an-text="${eid}">${markierterText(text, anm, { klickbar: false })}</div>` : ''}
      <ul class="an-liste eltern-an">${anm.map((a) => { const st = a.weg ? 'weg' : anStatus(text, a), ar = AN_ARTEN[a.art];
        return `<li class="an-zeile st-${st}"><div class="zeile"><span class="an-chip an-${esc(a.art)}">${ar.sym} ${esc(ar.name)}</span><span class="klein leise">${a.von === 'claude' ? '🤖' : '👪'} · ${{ offen: 'offen', geaendert: 'Kind hat geändert', erledigt: 'vom Kind erledigt', bestaetigt: 'bestätigt', lob: 'Lob', weg: 'ausgeblendet' }[st]}</span></div>
          <p class="klein"><b>„${esc(a.zitat)}“</b>${findeStelle(text, a) ? '' : ' <i>(Stelle nicht mehr im Text)</i>'}</p>
          <textarea class="notiz-feld" rows="2" maxlength="500" aria-label="Kommentar" data-act="eltern-an-text" data-id="${eid}" data-pid="${pid}" data-r="${r.nr}" data-aid="${esc(a.id)}" ${r.fertig ? 'readonly' : ''}>${esc(a.kommentar)}</textarea>
          ${a.loesung ? `<p class="klein leise">Lösung (Kind darf aufdecken): ${esc(a.loesung)}${a.aufgedeckt ? ' – aufgedeckt' : ''}</p>` : ''}
          <div class="zeile">${a.art !== 'lob' ? `<button type="button" class="knopf knopf-zweit knopf-klein" data-act="eltern-an-ok" data-id="${eid}" data-pid="${pid}" data-r="${r.nr}" data-aid="${esc(a.id)}">${a.status === 'bestaetigt' ? '↩︎ Bestätigung entfernen' : '✓ Bestätigen'}</button>` : ''}${r.fertig ? '' : `<button type="button" class="knopf knopf-geist knopf-klein" data-act="eltern-an-weg" data-id="${eid}" data-pid="${pid}" data-r="${r.nr}" data-aid="${esc(a.id)}">${a.weg ? 'Wieder einblenden' : 'Ausblenden'}</button>`}</div></li>`; }).join('')}</ul>
      ${ctrl}
      ${diff ? `<details><summary>Änderungen des Kindes ansehen${r.check ? ` (Check ${r.check.vor.ok} → ${r.check.nach.ok} von ${r.check.nach.n})` : ''}</summary><div class="an-text diff">${diff}</div></details>` : ''}</div>`;
  };
  return `<div class="runden-block"><h4 style="margin:0">🛠️ Überarbeiten mit Rückmeldung</h4>
    <p class="klein leise">Anmerkungen von Claude erscheinen hier und gehen erst nach Ihrer Freigabe an das Kind. Sie können sie ändern, ausblenden oder ergänzen.</p>
    ${rs.map(runde).join('') || '<p class="klein leise">Noch keine Rückmeldungsrunde. Ergänzen Sie unten eine Anmerkung oder bitten Sie Claude um eine Bewertung.</p>'}
    <details class="an-neu"><summary><b>➕ Eigene Anmerkung zum Text</b></summary><div style="display:grid;gap:8px;margin-top:8px">
      ${offeneRunde ? '' : '<p class="klein leise">Daraus entsteht eine neue Runde.</p>'}
      ${offeneRunde ? '' : `<div class="an-text" data-an-text="${eid}">${esc(text)}</div>`}
      <p class="klein leise">Markieren Sie oben eine Textstelle und tippen Sie auf „Markierte Stelle übernehmen“ – oder tippen Sie das Zitat ein.</p>
      <div class="zeile"><input type="text" class="notiz-feld" style="flex:1;min-width:180px" id="an-z-${eid}" placeholder="Zitat aus dem Text" maxlength="200" data-nr="1" aria-label="Zitat"><button type="button" class="knopf knopf-zweit knopf-klein" data-act="eltern-an-uebernehmen" data-id="${eid}">Markierte Stelle übernehmen</button></div>
      <div class="zeile"><select id="an-a-${eid}" aria-label="Art">${Object.entries(AN_ARTEN).map(([k, v]) => `<option value="${k}">${v.sym} ${esc(v.name)}</option>`).join('')}</select></div>
      <textarea id="an-k-${eid}" class="notiz-feld" rows="2" maxlength="500" placeholder="Hinweis an das Kind (am besten eine Frage oder ein Tipp, nicht die Lösung)" aria-label="Hinweis"></textarea>
      <input type="text" class="notiz-feld" id="an-t-${eid}" maxlength="300" placeholder="Merksatz / Regel (optional)" aria-label="Merksatz">
      <input type="text" class="notiz-feld" id="an-l-${eid}" maxlength="200" placeholder="Richtige Lösung, die das Kind aufdecken darf (optional)" aria-label="Lösung">
      <div><button type="button" class="knopf knopf-klein" data-act="eltern-an-neu" data-id="${eid}" data-pid="${pid}">Anmerkung hinzufügen</button></div></div></details></div>`;
}

/* Auswahl im Text merken (Button-Tipps lösen die Auswahl sonst teils auf) */
let AN_AUSWAHL = null;
document.addEventListener('selectionchange', () => {
  const s = window.getSelection && window.getSelection(); if (!s || s.isCollapsed || !s.rangeCount) return;
  const n = s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement), box = n && n.closest && n.closest('[data-an-text]');
  if (!box) return;
  const rg = s.getRangeAt(0), pre = document.createRange(); pre.selectNodeContents(box); pre.setEnd(rg.startContainer, rg.startOffset);
  const start = pre.toString().length, t = s.toString(), voll = box.textContent;
  if (!t.trim()) return;
  let nr = 1, i = -1; while ((i = voll.indexOf(t, i + 1)) >= 0 && i < start) nr++;
  AN_AUSWAHL = { id: box.dataset.anText, text: t.trim().slice(0, 200), nr: Math.min(nr, 20) };
});

/* ---------- Aktionen ---------- */
function ueAnm(aid) { const p = P(), id = ANSICHT.param && ANSICHT.param.id, r = p && id ? aktiveRunde(p, id) : null; return { p, id, r, a: r ? r.anmerkungen.find((x) => x.id === aid) : null }; }
function ueNeu(extra = {}, behalteScroll = true) { const y = window.scrollY; zeige(ANSICHT.name, { ...ANSICHT.param, ...extra }); if (behalteScroll) window.scrollTo(0, y); }
function ueStelleWaehlen(aid) {
  const { p, id, a } = ueAnm(aid), f = $('#ue-text'); if (!a || !f) return;
  const s = findeStelle(f.value, a); f.focus({ preventScroll: true });
  if (s) { try { f.setSelectionRange(s.start, s.end); } catch (e) { /* egal */ } const zeilen = f.value.slice(0, s.start).split('\n').length; f.scrollTop = Math.max(0, (zeilen - 3) * 24); }
  f.scrollIntoView({ block: 'center', behavior: sanft() });
}
async function ueAktion(act, ds) {
  const p = P();
  switch (act) {
    case 'ue-start': zeige('ueberarbeiten', { id: ds.id, modus: 'lesen' }); return;
    case 'ue-modus': zeige('ueberarbeiten', { ...ANSICHT.param, modus: ds.m, sel: null }); return;
    case 'ue-alle': ueNeu({ alle: true }); return;
    case 'an-zeigen': { const y = window.scrollY; zeige('ueberarbeiten', { ...ANSICHT.param, sel: ds.aid }); window.scrollTo(0, y); const b = $('.an-blase'); if (b && b.scrollIntoView) b.scrollIntoView({ block: 'nearest', behavior: sanft() }); return; }
    case 'an-hier': zeige('ueberarbeiten', { ...ANSICHT.param, modus: 'bearbeiten', sel: null }); ueStelleWaehlen(ds.aid); return;
    case 'ue-stelle': ueStelleWaehlen(ds.aid); return;
    case 'an-loesung': { const { a, id } = ueAnm(ds.aid); if (a) { a.aufgedeckt = true; logge({ e: 'aufgedeckt', i: id, m: 'schreiben', s: 'ueberarbeiten', k: `Lösung aufgedeckt: „${kuerzen(a.zitat, 40)}“` }); speichern(true); ueNeu({ sel: a.id }); } return; }
    case 'an-erledigt': { const { a } = ueAnm(ds.aid); if (a) { a.status = 'erledigt'; speichern(true); toast('Prima, erledigt!'); ueNeu({ sel: null }); } return; }
    case 'ue-fertig': {
      const { p: pp, id, r } = ueAnm(''); if (!r) return;
      if (ANSICHT.param.modus === 'bearbeiten') { const f = $('#ue-text'); if (f) textSetzen(pp, id, f.value); }
      const text = textAktuell(pp, id), offen = r.anmerkungen.filter((a) => !a.weg && a.art !== 'lob' && a.status === 'offen' && findeStelle(text, a)).length;
      if (offen) { const ok = await dialog({ titel: 'Schon fertig?', text: `Zu ${plural(offen, 'Hinweis', 'Hinweisen')} hast du noch nichts geändert. Wenn du fertig bist, tippe auf „Fertig“.`, knoepfe: [{ label: 'Weiter überarbeiten', wert: false, stil: 'knopf-zweit' }, { label: 'Fertig', wert: true, stil: 'knopf-signal' }] }); if (!ok) return; }
      const ergebnis = rundeAbschliessen(pp, id, r);
      pruefeAbzeichen(); sternenregen(30); ton('fanfare');
      zeige('ueberarbeitet', { id, nr: r.nr, ergebnis });
      return;
    }
    /* Eltern */
    case 'eltern-freigeben': { rundeFreigeben(DB.profile[ds.pid] || p, ds.id, Number(ds.r), true); speichern(true); toast('Freigegeben – dein Kind sieht die Rückmeldung jetzt auf der Startseite.', 3600); ueNeu(); return; }
    case 'eltern-zurueck': { rundeFreigeben(DB.profile[ds.pid] || p, ds.id, Number(ds.r), false); speichern(true); ueNeu(); return; }
    case 'eltern-runde-weg': {
      const pp = DB.profile[ds.pid] || p, ok = await dialog({ titel: 'Runde löschen?', text: 'Alle Anmerkungen dieser Runde werden entfernt.', knoepfe: [{ label: 'Abbrechen', wert: false, stil: 'knopf-zweit' }, { label: 'Löschen', wert: true, stil: 'knopf-gefahr' }] });
      if (ok) { pp.runden[ds.id] = (pp.runden[ds.id] || []).filter((x) => x.nr !== Number(ds.r) || x.fertig); speichern(true); ueNeu(); }
      return;
    }
    case 'eltern-an-ok': case 'eltern-an-weg': {
      const r = (((DB.profile[ds.pid] || p).runden || {})[ds.id] || []).find((x) => x.nr === Number(ds.r)), a = r && r.anmerkungen.find((x) => x.id === ds.aid); if (!a) return;
      if (act === 'eltern-an-ok') a.status = a.status === 'bestaetigt' ? 'erledigt' : 'bestaetigt'; else a.weg = !a.weg;
      speichern(true); ueNeu(); return;
    }
    case 'eltern-an-uebernehmen': {
      if (!AN_AUSWAHL || AN_AUSWAHL.id !== ds.id) { toast('Markieren Sie zuerst eine Stelle im Text.'); return; }
      const z = $(`#an-z-${CSS.escape(ds.id)}`); if (z) { z.value = AN_AUSWAHL.text; z.dataset.nr = AN_AUSWAHL.nr; }
      return;
    }
    case 'eltern-an-neu': {
      const pp = DB.profile[ds.pid] || p, g = (k) => ($(`#an-${k}-${CSS.escape(ds.id)}`) || {}).value || '';
      const zitat = g('z').trim(), kommentar = g('k').trim(), z = $(`#an-z-${CSS.escape(ds.id)}`);
      if (!zitat || !kommentar) { toast('Bitte Zitat und Hinweis ausfüllen.'); return; }
      const text = textAktuell(pp, ds.id), neu = { zitat, nr: Number(z && z.dataset.nr) || 1, art: g('a'), kommentar, tipp: g('t'), loesung: g('l') };
      if (!findeStelle(text, neu)) { toast('Diese Stelle steht nicht im Text. Bitte genau abschreiben oder markieren.', 3600); return; }
      const rs = rundenVon(pp, ds.id);
      let r = rs.filter((x) => x.von === 'eltern' && !x.freigegeben && !x.fertig).pop();
      if (!r) r = rundeAnlegen(pp, ds.id, { von: 'eltern', quelle: 'eltern', anmerkungen: [] });
      const i = anmerkungenSauber([neu], 'eltern', 'r' + r.nr)[0]; if (!i) return;
      i.id = `r${r.nr}-e${r.anmerkungen.length + 1}`; r.anmerkungen.push(i);
      speichern(true); toast('Anmerkung hinzugefügt. Zum Weitergeben an das Kind: „Ans Kind freigeben“.', 3600); ueNeu(); return;
    }
    default:
  }
}
function elternRundeAendern(ds, feld, wert) {
  const r = (((DB.profile[ds.pid] || P()).runden || {})[ds.id] || []).find((x) => x.nr === Number(ds.r)); if (!r) return;
  if (feld === 'gesamt') r.gesamt = String(wert).slice(0, 1500);
  else { const a = r.anmerkungen.find((x) => x.id === ds.aid); if (a && String(wert).trim()) a.kommentar = String(wert).trim().slice(0, 500); }
  speichern(true); toast('Gespeichert.');
}
