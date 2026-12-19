/* ===== Überarbeitungsrunden: Anmerkungen von Eltern und Claude, Überarbeiten durch das Kind =====
   p.runden[textId] = [ { nr, von, quelle, datum, freigegeben, fertig, fertigDatum, vorher, nachher, gesamt, check:{vor,nach},
                          anmerkungen:[ { id, von, zitat, nr, art, kommentar, tipp, loesung, status, aufgedeckt, weg } ] } ]
   Eine Anmerkung hängt an einem Zitat (nicht an einer Zeichenposition) und findet sich nach dem Umschreiben wieder.
   Das Kind sieht nur freigegebene Runden. DOM-frei; Ansichten in 06c-ueberarbeiten.js. */
const MAX_RUNDEN = 6, MAX_ANM = 40;

/** Alles Wichtige zu einem Text (Freitext-Aufgabe oder Schreibauftrag). */
function textInfo(p, id) {
  const st = (p.texte || {})[id], m = (p.mappe || {})[id];
  const a = ((typeof INHALT !== 'undefined' && INHALT.schreiben && INHALT.schreiben.auftraege) || []).find((x) => x.id === id);
  if (a && st && String(st.text || '').trim()) return { art: 'auftrag', id, titel: a.titel, aufgabe: ohneMarkup(a.auftrag), text: st.text, a };
  if (m && REG.items[id] && String(m.text || '').trim()) { const g = REG.gruppen[REG.items[id].gruppe]; return { art: 'freitext', id, titel: g ? g.titel : 'Freitext', aufgabe: ohneMarkup(REG.items[id].it.frage), text: m.text, it: REG.items[id].it }; }
  return null;
}
const textAktuell = (p, id) => { const i = textInfo(p, id); return i ? i.text : ''; };
function textSetzen(p, id, text) {
  text = String(text).slice(0, 20000);
  if (p.texte[id] && (textInfo(p, id) || {}).art === 'auftrag') { p.texte[id].text = text; p.texte[id].datum = Date.now(); }
  else if (p.mappe[id]) { p.mappe[id].text = text.slice(0, 5000); p.mappe[id].datum = Date.now(); }
}
/** Auto-Check-Werte {ok, n} für einen Text. */
function checkWerte(p, id, text) {
  const i = textInfo(p, id); if (!i) return null;
  try {
    if (i.art === 'freitext') { const e = ftPruefen(i.it, text); return { ok: e.richtigAnz || 0, n: e.gesamt || 0 }; }
    if (istGeschichte(i.a)) { const e = geschichteCheck(text, i.a); return { ok: e.ok, n: e.gesamt }; }
    const l = schreibAnalyse(text, i.a); return { ok: l.filter((x) => x.gut).length, n: l.length };
  } catch (e) { return null; }
}
/** Neue Fassung festhalten (nach einer Überarbeitung). */
function fassungSichern(p, id, grund, extra = {}) {
  const i = textInfo(p, id); if (!i) return;
  const c = checkWerte(p, id, i.text);
  if (i.art === 'auftrag') {
    const st = p.texte[id], v = Array.isArray(st.versionen) ? st.versionen : (st.versionen = []);
    v.push({ t: Date.now(), text: st.text, grund, ...extra, ...(c ? { ok: c.ok, n: c.n } : {}) });
    if (v.length > 5) st.versionen = v.slice(-5);
    if (c && istGeschichte(i.a)) st.punkte = { ok: c.ok, n: c.n, best: Math.max(c.ok, (st.punkte && st.punkte.n === c.n && st.punkte.best) || 0) };
  } else {
    p.mappe[id].versionen.push({ t: Date.now(), text: p.mappe[id].text, ok: c ? c.ok : null, n: c ? c.n : null, status: 'ueberarbeitet', runde: extra.runde });
    if (p.mappe[id].versionen.length > MAPPE_VERSIONEN) p.mappe[id].versionen = p.mappe[id].versionen.slice(-MAPPE_VERSIONEN);
    p.mappe[id].status = 'ueberarbeitet';
  }
}

/* ---------- Anmerkungen finden und darstellen ---------- */
const einsZuEins = (s) => s.replace(/[„“”"»«]/g, '"').replace(/[‘’‚']/g, "'").replace(/\u00a0/g, ' ');
/** Stelle eines Zitats im Text (n-tes Vorkommen); Anführungszeichen und Groß-/Kleinschreibung werden toleriert. */
function findeStelle(text, a) {
  const z0 = String(a.zitat || '').trim(); if (!z0) return null;
  const n = Math.max(1, Number(a.nr) || 1);
  const sucheIn = (t, z) => { let from = 0, idx = -1; for (let i = 0; i < n; i++) { idx = t.indexOf(z, from); if (idx < 0) return -1; from = idx + 1; } return idx; };
  let t = text, z = z0, i = sucheIn(t, z);
  if (i < 0) { t = einsZuEins(text); z = einsZuEins(z0); i = sucheIn(t, z); }
  if (i < 0) { i = sucheIn(t.toLowerCase(), z.toLowerCase()); }
  if (i < 0 && n > 1) { i = t.toLowerCase().indexOf(z.toLowerCase()); }
  return i < 0 ? null : { start: i, end: i + z.length };
}
function anStatus(text, a) {
  if (a.status === 'bestaetigt' || a.status === 'erledigt') return a.status;
  if (a.art === 'lob') return 'lob';
  return findeStelle(text, a) ? 'offen' : 'geaendert';
}
/** Text als HTML mit farbigen Markierungen. klickbar: Marken lösen an-zeigen aus (Kind). */
function markierterText(text, anms, { aktiv = null, klickbar = true, mitWeg = false } = {}) {
  const r = [];
  for (const a of anms) { if (a.weg && !mitWeg) continue; const s = findeStelle(text, a); if (s) r.push({ ...s, a }); }
  r.sort((x, y) => x.start - y.start || y.end - x.end);
  let html = '', pos = 0;
  for (const m of r) {
    if (m.start < pos) continue; // überlappende Marken: nur die erste
    html += esc(text.slice(pos, m.start));
    const st = anStatus(text, m.a), ar = AN_ARTEN[m.a.art] || AN_ARTEN.inhalt;
    html += `<mark class="an an-${esc(m.a.art)} st-${st}${aktiv === m.a.id ? ' sel' : ''}" ${klickbar ? `data-act="an-zeigen" data-aid="${esc(m.a.id)}" tabindex="0" role="button"` : ''} title="${esc(ar.name)}: ${esc(m.a.kommentar)}" aria-label="${esc(ar.name)}: ${esc(m.a.kommentar)}">${esc(text.slice(m.start, m.end))}</mark>`;
    pos = m.end;
  }
  return html + esc(text.slice(pos));
}
/** Unterschiede zwischen zwei Fassungen (Wort für Wort). */
function diffHTML(alt, neu) {
  const A = String(alt).match(/\s+|[^\s]+/g) || [], B = String(neu).match(/\s+|[^\s]+/g) || [];
  if (A.length * B.length > 4000000) return null;
  const w = B.length + 1, L = new Uint16Array((A.length + 1) * w);
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) L[i * w + j] = A[i] === B[j] ? L[(i + 1) * w + j + 1] + 1 : Math.max(L[(i + 1) * w + j], L[i * w + j + 1]);
  let i = 0, j = 0, out = '', del = '', ins = '';
  const raus = () => { if (del) out += `<del>${esc(del)}</del>`; if (ins) out += `<ins>${esc(ins)}</ins>`; del = ins = ''; };
  while (i < A.length || j < B.length) {
    if (i < A.length && j < B.length && A[i] === B[j]) { raus(); out += esc(A[i]); i++; j++; }
    else if (j < B.length && (i >= A.length || L[i * w + j + 1] >= L[(i + 1) * w + j])) ins += B[j++];
    else del += A[i++];
  }
  raus();
  return out;
}

/* ---------- Runden verwalten ---------- */
function rundenVon(p, id) { if (!istObj(p.runden)) p.runden = {}; return p.runden[id] || (p.runden[id] = []); }
function anmerkungenSauber(liste, von, prefix) {
  const out = [];
  for (const x of (Array.isArray(liste) ? liste : []).slice(0, MAX_ANM)) {
    if (!istObj(x)) continue;
    const zitat = String(x.zitat || '').trim().slice(0, 200), kommentar = String(x.kommentar || '').trim().slice(0, 500);
    if (!zitat || !kommentar) continue;
    const o = { id: `${prefix}-${out.length + 1}`, von, zitat, nr: Math.min(20, Math.max(1, Math.round(Number(x.nr) || 1))), art: AN_ARTEN[x.art] ? x.art : 'inhalt', kommentar, status: 'offen' };
    if (x.tipp) o.tipp = String(x.tipp).trim().slice(0, 300);
    if (x.loesung) o.loesung = String(x.loesung).trim().slice(0, 200);
    out.push(o);
  }
  return out;
}
/** Neue Runde anlegen. Eine noch nicht freigegebene Runde derselben Quelle wird ersetzt. */
function rundeAnlegen(p, id, { von, quelle, gesamt, anmerkungen }) {
  const rs = rundenVon(p, id), text = textAktuell(p, id);
  const alt = rs.findIndex((r) => r.von === von && r.quelle !== undefined && !r.freigegeben && !r.fertig && von === 'claude');
  const nr = alt >= 0 ? rs[alt].nr : (rs.length ? Math.max(...rs.map((r) => r.nr)) + 1 : 1);
  const r = { nr, von, quelle: String(quelle || ''), datum: Date.now(), freigegeben: false, fertig: false, vorher: text.slice(0, 20000), gesamt: String(gesamt || '').slice(0, 1500), anmerkungen: anmerkungenSauber(anmerkungen, von, 'r' + nr) };
  if (alt >= 0) rs[alt] = r; else rs.push(r);
  if (rs.length > MAX_RUNDEN) p.runden[id] = rs.slice(-MAX_RUNDEN);
  return r;
}
/** Die Runde, an der das Kind gerade arbeitet (freigegeben, noch nicht abgeschlossen). */
const aktiveRunde = (p, id) => ((p.runden || {})[id] || []).filter((r) => r.freigegeben && !r.fertig).pop() || null;
function rundeFreigeben(p, id, nr, ja) {
  const rs = rundenVon(p, id), r = rs.find((x) => x.nr === nr); if (!r || r.fertig) return;
  if (!ja) { r.freigegeben = false; return; }
  const offen = rs.find((x) => x !== r && x.freigegeben && !x.fertig);
  if (offen) { // eine gemeinsame Liste für das Kind
    for (const a of r.anmerkungen) offen.anmerkungen.push({ ...a, id: `${offen.id || 'r' + offen.nr}-${offen.anmerkungen.length + 1}` });
    if (r.gesamt) offen.gesamt = (offen.gesamt ? offen.gesamt + '\n' : '') + r.gesamt;
    p.runden[id] = rs.filter((x) => x !== r);
  } else r.freigegeben = true;
  const t = textAktuell(p, id);
  logge({ e: 'freigabe', i: id, m: 'schreiben', k: `Rückmeldung freigegeben (${r.anmerkungen.length} Anmerkungen)` });
  return t;
}
function offeneAnmerkungen(text, r) { return r.anmerkungen.filter((a) => !a.weg && a.art !== 'lob' && ['offen', 'geaendert'].includes(anStatus(text, a))); }
/** Das Kind ist fertig mit dem Überarbeiten. Liefert eine Zusammenfassung. */
function rundeAbschliessen(p, id, r) {
  const text = textAktuell(p, id);
  const vor = checkWerte(p, id, r.vorher || '');
  let erledigt = 0;
  for (const a of r.anmerkungen) {
    if (a.weg || a.art === 'lob') continue;
    if (a.status === 'offen' && !findeStelle(text, a)) a.status = 'erledigt';
    if (a.status !== 'offen') erledigt++;
  }
  r.nachher = text.slice(0, 20000); r.fertig = true; r.fertigDatum = Date.now();
  fassungSichern(p, id, 'revision', { runde: r.nr });
  const nach = checkWerte(p, id, text);
  if (vor && nach) r.check = { vor, nach };
  const gesamt = r.anmerkungen.filter((a) => !a.weg && a.art !== 'lob').length;
  const pkt = erledigt * 5 + (r.vorher !== text ? 10 : 0);
  punkteDazu(pkt);
  logge({ e: 'revision', i: id, m: 'schreiben', s: 'ueberarbeiten', n: r.nr, k: `Überarbeitet: ${erledigt} von ${gesamt} Hinweisen bearbeitet${r.check ? `, Check ${r.check.vor.ok}→${r.check.nach.ok} von ${r.check.nach.n}` : ''}` });
  speichern(true);
  return { erledigt, gesamt, punkte: pkt };
}
