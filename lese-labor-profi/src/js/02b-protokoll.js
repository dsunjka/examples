/* ===== Protokoll, Texte-Mappe und Aufbereitung für Eltern und Claude =====
   - Protokoll: jede Antwort, jeder Versuch, jeder Tipp und jede angezeigte Lösung wird mit Uhrzeit festgehalten
     (p.protokoll[Tag] = Liste kurzer Ereignisse).
   - Mappe: alle freien Texte des Kindes (Freitext-Aufgaben) mit den letzten Fassungen (p.mappe[aufgabenId]).
   - Eltern-Prüfung: p.elternCheck[id] = { s: 'ok'|'besprechen', p: 0–2, notiz, datum }.
   - Claude-Rückmeldung: p.claude[id] = { bewertung, punkte, max, datum } – wird aus dem Online-Speicher übernommen.
   Alles hier ist DOM-frei; die Ansicht steht in 06b-eltern.js, der Abgleich in 07d-sync.js. */
const PROTO_MAX_TAGE = 60, PROTO_MAX_TAG = 500, MAPPE_VERSIONEN = 6;

const ohneMarkup = (s) => String(s == null ? '' : s).replace(/\*\*|__|<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const kuerzen = (s, n = 160) => { s = ohneMarkup(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

/** Antwort des Kindes (oder eine Musterlösung) als lesbarer Text – für alle neun Aufgabentypen. */
function antwortLesbar(it, a, max = 600) {
  if (!it) return '';
  const o = (i) => ohneMarkup((it.optionen || [])[i] && it.optionen[i].text);
  let s = '';
  try {
    switch (it.typ) {
      case 'single': s = a == null ? '' : o(a); break;
      case 'multi': s = (a || []).map(o).join(' | '); break;
      case 'matrix': { const sp = it.spalten && it.spalten.length === 2 ? it.spalten : ['richtig', 'falsch']; s = (it.aussagen || []).map((x, z) => `${kuerzen(x.text, 70)} → ${a && a[z] != null ? sp[a[z]] : '–'}`).join(' | '); break; }
      case 'luecke': s = (it.teile || []).filter((t) => t.wahl).map((t, i) => (a && a[i] != null ? ohneMarkup(t.wahl[a[i]]) : '–')).join(' / '); break;
      case 'markieren': s = (a || []).map((k) => ohneMarkup(it.teile[k] && it.teile[k].t)).join(' | '); break;
      case 'zuordnen': s = (it.elemente || []).map((e, i) => `${ohneMarkup(e.t)} → ${a && a[i] >= 0 ? ohneMarkup(it.gruppen[a[i]]) : '–'}`).join(' | '); break;
      case 'reihenfolge': s = a && a.ordnung ? a.ordnung.map((ri) => kuerzen(it.reihe[ri], 60)).join(' › ') + (a.beruehrt ? '' : ' (Reihenfolge nicht angefasst)') : ''; break;
      case 'eingabe': case 'freitext': s = String(a == null ? '' : a); break;
      default: s = '';
    }
  } catch (e) { s = ''; }
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
}
/** Die richtige Antwort in der Form einer Kinder-Antwort. */
function loesungAntwort(it) {
  switch (it.typ) {
    case 'single': return (it.optionen || []).findIndex((x) => x.richtig);
    case 'multi': return (it.optionen || []).map((x, i) => (x.richtig ? i : -1)).filter((i) => i >= 0);
    case 'matrix': return (it.aussagen || []).map((x) => (x.richtig ? 0 : 1));
    case 'luecke': return (it.teile || []).filter((t) => t.wahl).map((t) => t.loesung);
    case 'markieren': return (it.teile || []).map((t, k) => (t.ziel ? k : -1)).filter((k) => k >= 0);
    case 'zuordnen': return (it.elemente || []).map((e) => e.g);
    case 'reihenfolge': return { ordnung: (it.reihe || []).map((_, i) => i), beruehrt: true };
    case 'eingabe': return (it.loesungen || []).join(' / ');
    case 'freitext': return it.muster || '';
    default: return null;
  }
}
const loesungLesbar = (it, max = 800) => antwortLesbar(it, loesungAntwort(it), max);
/** Aufgabenstellung als Text (Frage, Vorgabe, Optionen), damit sie ohne die App verständlich ist. */
function aufgabeLesbar(it) {
  let s = ohneMarkup(it.frage);
  if (it.vorgabe) s += ' ' + ohneMarkup(it.vorgabe);
  if (it.typ === 'single' || it.typ === 'multi') s += ' Optionen: ' + (it.optionen || []).map((x, i) => `(${String.fromCharCode(65 + i)}) ${ohneMarkup(x.text)}`).join(' ');
  if (it.typ === 'luecke') s += ' Text: ' + (it.teile || []).map((t) => (t.wahl ? `[${t.wahl.map(ohneMarkup).join(' / ')}]` : ohneMarkup(t.t))).join('');
  if (it.typ === 'markieren') s += ' Text: ' + (it.teile || []).map((t) => ohneMarkup(t.t)).join(' ');
  if (it.typ === 'matrix') s += ' Aussagen: ' + (it.aussagen || []).map((x) => ohneMarkup(x.text)).join(' | ');
  if (it.typ === 'zuordnen') s += ` Gruppen: ${(it.gruppen || []).map(ohneMarkup).join(', ')}. Elemente: ${(it.elemente || []).map((e) => ohneMarkup(e.t)).join(', ')}`;
  if (it.typ === 'reihenfolge') s += ' Elemente: ' + (it.reihe || []).map((x, i) => `${i + 1}. ${kuerzen(x, 80)}`).join(' | ');
  return s;
}

/* ---------- Protokoll ---------- */
/** Ereignis festhalten. Felder: e (ok|teil|falsch|tipp|loesung|…), i (Aufgabe), m (Labor), s (Übungsart), n (Versuch), a (Antwort), k (Hinweis). */
function logge(ev) {
  try {
    const p = typeof P === 'function' ? P() : null; if (!p) return;
    const tag = heute();
    if (!istObj(p.protokoll)) p.protokoll = {};
    const liste = p.protokoll[tag] || (p.protokoll[tag] = []);
    liste.push({ t: Date.now(), ...ev });
    if (liste.length > PROTO_MAX_TAG) liste.splice(0, liste.length - PROTO_MAX_TAG);
    const tage = Object.keys(p.protokoll).sort();
    while (tage.length > PROTO_MAX_TAGE) delete p.protokoll[tage.shift()];
    speichern();
  } catch (e) { /* Das Protokoll darf nie die Übung stören */ }
}
const sitzArt = () => (typeof SITZ !== 'undefined' && SITZ ? (SITZ.art === 'pruefung' ? 'pruefung:' + (SITZ.pruefArt || 'test') : SITZ.art) : '');
function logAufgabe(id, e, extra = {}) {
  const info = REG.items[id]; if (!info) return;
  logge({ e, i: id, m: info.modul, s: sitzArt(), ...extra });
}
/** Zusammenfassung aller Ereignisse (optional nur ab einem Tag). */
function protokollStatistik(p, abTag = '') {
  const proItem = {}, proModul = {};
  let versuche = 0, falsch = 0, teil = 0, tipps = 0, loesungen = 0, richtig = 0;
  for (const [tag, liste] of Object.entries(p.protokoll || {})) {
    if (tag < abTag) continue;
    for (const x of liste) {
      if (!x.i || !REG.items[x.i]) continue;
      const m = x.m || REG.items[x.i].modul;
      const a = proItem[x.i] || (proItem[x.i] = { versuche: 0, falsch: 0, teil: 0, tipps: 0, loesungen: 0, richtig: 0, letzte: 0 });
      const mm = proModul[m] || (proModul[m] = { versuche: 0, falsch: 0, tipps: 0, loesungen: 0, richtig: 0 });
      a.letzte = Math.max(a.letzte, x.t);
      if (x.e === 'ok') { a.versuche++; a.richtig++; mm.versuche++; mm.richtig++; versuche++; richtig++; }
      else if (x.e === 'falsch' || x.e === 'teil') { a.versuche++; mm.versuche++; versuche++; a[x.e === 'falsch' ? 'falsch' : 'teil']++; if (x.e === 'falsch') { mm.falsch++; falsch++; } else teil++; }
      else if (x.e === 'tipp') { a.tipps++; mm.tipps++; tipps++; }
      else if (x.e === 'loesung') { a.loesungen++; mm.loesungen++; loesungen++; }
    }
  }
  return { proItem, proModul, versuche, falsch, teil, tipps, loesungen, richtig };
}
/** Die Aufgaben mit den meisten Fehlversuchen. */
function haeufigeFehler(p, n = 10) {
  const st = protokollStatistik(p);
  return Object.entries(st.proItem).map(([id, a]) => ({ id, ...a })).filter((a) => a.falsch + a.teil > 0).sort((a, b) => (b.falsch + b.teil * 0.5 + b.loesungen) - (a.falsch + a.teil * 0.5 + a.loesungen)).slice(0, n);
}

/* ---------- Mappe: freie Texte ---------- */
function mappeNotiere(id, text, erg, status) {
  const p = P(); if (!p || !REG.items[id] || REG.items[id].it.typ !== 'freitext') return;
  text = String(text || '').slice(0, 5000);
  if (!text.trim()) return;
  if (!istObj(p.mappe)) p.mappe = {};
  const m = p.mappe[id] || (p.mappe[id] = { text: '', datum: 0, versionen: [] });
  m.text = text; m.datum = Date.now();
  if (status) m.status = status;
  const letzte = m.versionen[m.versionen.length - 1];
  const v = { t: Date.now(), text, ok: erg ? erg.richtigAnz || 0 : null, n: erg ? erg.gesamt || 0 : null, status: status || (erg && erg.status) || 'entwurf' };
  if (letzte && letzte.text === text) { if (erg) { letzte.ok = v.ok; letzte.n = v.n; letzte.status = v.status; letzte.t = v.t; } }
  else m.versionen.push(v);
  if (m.versionen.length > MAPPE_VERSIONEN) m.versionen = m.versionen.slice(-MAPPE_VERSIONEN);
  speichern();
}
/** Angefangene, noch ungeprüfte Texte einer Übung in die Mappe legen (beim Verlassen). */
function mappeAusSitzung(s) {
  if (!s || !s.ids) return;
  for (const id of s.ids) {
    const info = REG.items[id]; if (!info || info.it.typ !== 'freitext') continue;
    const t = s.antworten && s.antworten[id];
    if (typeof t === 'string' && t.trim()) { const p = P(); const m = p && p.mappe && p.mappe[id]; if (!m || m.text !== t) mappeNotiere(id, t, null, 'entwurf'); }
  }
}
function elternSetze(id, feld, wert, pid) {
  const p = DB.profile[pid] || P(); if (!p || !ID_OK.test(id)) return;
  if (!istObj(p.elternCheck)) p.elternCheck = {};
  const c = p.elternCheck[id] || (p.elternCheck[id] = {});
  if (feld === 'notiz') c.notiz = kurztext(wert, 1000); else if (feld === 'hinweis') c.hinweis = kurztext(wert, 300); else if (feld === 's') c.s = c.s === wert ? undefined : wert; else if (feld === 'p') c.p = c.p === wert ? undefined : wert;
  c.datum = Date.now();
  if (c.s === undefined && c.p === undefined && !c.notiz && !c.hinweis) delete p.elternCheck[id];
  speichern(true);
}

/* ---------- Aufbereitung für Claude: Aufgabe + Bewertungskriterien + Text ---------- */
const DOC_ID_OK = /^[A-Za-z0-9_\-.~:@+]{1,200}$/;
const ftKriterienListe = (it) => (it.kriterien || []).map((k) => ({ text: ftKriterium(k, '').text.replace(/ \((jetzt|gefunden)[^)]*\)/, '') }));
/** Alle freien Texte eines Profils als Dokumente: Freitext-Aufgaben (Mappe) und Schreibaufträge (Geschichten). */
function claudeTextDokumente(p) {
  const docs = {};
  const e = (id) => (p.elternCheck || {})[id] || null, c = (id) => (p.claude || {})[id] || null;
  for (const [id, m] of Object.entries(p.mappe || {})) {
    const info = REG.items[id]; if (!info || !m || !m.text) continue;
    const it = info.it, g = REG.gruppen[info.gruppe];
    const auto = ftPruefen(it, m.text);
    docs[`${p.id}__${id}`] = {
      art: 'freitext', pid: p.id, profil: p.name, id, titel: g ? g.titel : '', labor: info.modul,
      aufgabe: ohneMarkup(it.frage), ausgangstext: ohneMarkup(it.ausgangstext || ''),
      kriterien: auto.kriterien.map((k) => ({ text: k.text, erfuellt: !!k.ok })),
      muster: ohneMarkup(it.muster || ''), text: m.text, status: m.status || '', geaendert: m.datum,
      versionen: (m.versionen || []).map((v) => ({ zeit: new Date(v.t).toISOString(), text: v.text, kriterienErfuellt: v.ok, kriterienGesamt: v.n, runde: v.runde ?? null })),
      ueberarbeitung: rundenFuerDoc(p, id),
      autoPunkte: { erfuellt: auto.richtigAnz, gesamt: auto.gesamt },
      eltern: e(id) ? { bewertung: e(id).p ?? null, status: e(id).s || null, notiz: e(id).notiz || '' } : null,
      claude: c(id) || null,
    };
  }
  const auftraege = (typeof INHALT !== 'undefined' && INHALT.schreiben && INHALT.schreiben.auftraege) || [];
  for (const [id, t] of Object.entries(p.texte || {})) {
    const a = auftraege.find((x) => x.id === id); if (!a || !t || !String(t.text || '').trim()) continue;
    const gs = istGeschichte(a);
    const auto = gs ? geschichteCheck(t.text, a) : null;
    docs[`${p.id}__${id}`] = {
      art: 'auftrag', pid: p.id, profil: p.name, id, titel: a.titel, labor: 'schreiben', textsorte: a.textsorte, aufgabe: ohneMarkup(a.auftrag),
      planungsfragen: (a.planung || []).map(ohneMarkup), checkliste: (a.checkliste || []).map(ohneMarkup), mindestWoerter: a.minWoerter,
      kriterien: auto ? auto.kriterien.map((k) => ({ name: k.name, erfuellt: !!k.ok, hinweis: k.t })) : [],
      elternBogen: gs ? ELTERN_BOGEN.map((k, i) => ({ kriterium: k, punkte: ((t.eltern || [])[i]) ?? null, max: 2 })) : [],
      muster: ohneMarkup(a.muster || ''), text: t.text, ueberarbeitung: rundenFuerDoc(p, id), versionen: (t.versionen || []).map((v) => ({ zeit: new Date(v.t).toISOString(), text: v.text, grund: v.grund, runde: v.runde ?? null, kriterienErfuellt: v.ok ?? null, kriterienGesamt: v.n ?? null })), planung: (t.notizen || []).map(ohneMarkup), fertig: !!t.fertig, geaendert: t.fertigDatum || t.datum || 0,
      autoPunkte: auto ? { erfuellt: auto.ok, gesamt: auto.gesamt } : null,
      eltern: e(id) ? { bewertung: e(id).p ?? null, status: e(id).s || null, notiz: e(id).notiz || '' } : null,
      claude: c(id) || null,
    };
  }
  return docs;
}
/** Überarbeitungsrunden samt Status für Claude (ohne die langen Texte). */
function rundenFuerDoc(p, id) {
  const text = textAktuell(p, id);
  return ((p.runden || {})[id] || []).map((r) => ({
    runde: r.nr, von: r.von, freigegebenAnKind: r.freigegeben, vomKindAbgeschlossen: r.fertig, check: r.check || null,
    anmerkungen: r.anmerkungen.map((a) => ({ zitat: a.zitat, art: a.art, kommentar: a.kommentar, von: a.von, status: a.weg ? 'von Eltern entfernt' : anStatus(text, a), loesungAufgedeckt: !!a.aufgedeckt })),
  }));
}
/** Ein Protokolltag als Dokument – samt Aufgabentext und richtiger Lösung der betroffenen Aufgaben. */
function claudeProtokollDokument(p, tag) {
  const liste = (p.protokoll || {})[tag] || [];
  const aufgaben = {};
  for (const x of liste) {
    if (!x.i || aufgaben[x.i] || !REG.items[x.i]) continue;
    const it = REG.items[x.i].it;
    aufgaben[x.i] = { aufgabe: kuerzen(aufgabeLesbar(it), 700), richtig: it.typ === 'freitext' ? '(Freitext – siehe Kriterien in den Text-Dokumenten)' : loesungLesbar(it, 400) };
  }
  const st = protokollStatistik({ protokoll: { [tag]: liste } });
  return {
    pid: p.id, profil: p.name, tag, ereignisse: liste.map((x) => ({ zeit: new Date(x.t).toISOString().slice(11, 19), ...x, t: undefined })),
    zusammenfassung: { versuche: st.versuche, richtig: st.richtig, falsch: st.falsch, tipps: st.tipps, loesungenGezeigt: st.loesungen }, aufgaben,
    legende: { e: 'ok = richtig, teil = teilweise, falsch, tipp = Tipp geöffnet, loesung = Lösung angezeigt, …', i: 'Aufgaben-ID', s: 'Übungsart', n: 'Versuchsnummer', a: 'Antwort des Kindes' },
  };
}

/* ---------- Markdown für einen Claude-Chat (ohne Zugriff auf den Online-Speicher) ---------- */
function elternExportMarkdown(p) {
  const z = []; const tagStr = (ts) => new Date(ts).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
  z.push(`# Lese-Labor PROFI – Texte und Protokoll`, '', `Stand: ${tagStr(Date.now())} · Klasse 4 Deutsch (Bayern, BYLET-D/BYLES).`, '',
    'Bitte lies die Texte unten und bewerte sie als freundlicher, genauer Deutschlehrer: Inhalt, roter Faden, Spannung, Wortwahl, Rechtschreibung, Zeichensetzung, Grammatik. Prüfe auch die automatischen Kriterien kritisch. Gib am Ende je Text eine kurze Rückmeldung für das Kind (3 Sätze, kindgerecht) und eine für die Eltern (Stärken, 2 konkrete Übungsvorschläge).', '');
  const docs = Object.values(claudeTextDokumente(p));
  z.push(`## Texte (${docs.length})`, '');
  if (!docs.length) z.push('_Noch keine Texte._', '');
  for (const d of docs) {
    z.push(`### ${d.titel || d.id} (${d.art === 'auftrag' ? 'Schreibauftrag ' + d.textsorte : 'Freitext-Aufgabe'}, ID ${d.id})`, '', `**Aufgabe:** ${d.aufgabe}`, '');
    if (d.ausgangstext) z.push(`**Ausgangstext:** ${d.ausgangstext}`, '');
    if (d.kriterien.length) z.push('**Bewertungskriterien (automatisch geprüft):**', ...d.kriterien.map((k) => `- [${k.erfuellt ? 'x' : ' '}] ${k.name ? k.name + ': ' : ''}${k.hinweis || k.text || ''}`), '');
    if (d.checkliste && d.checkliste.length) z.push('**Checkliste fürs Kind:** ' + d.checkliste.join(' · '), '');
    if (d.autoPunkte) z.push(`**Automatisch:** ${d.autoPunkte.erfuellt} von ${d.autoPunkte.gesamt} Kriterien erfüllt.`, '');
    z.push('**Text des Kindes:**', '', ...d.text.split('\n').map((l) => '> ' + l), '');
    if (d.versionen && d.versionen.length > 1) z.push(`_Es gibt ${d.versionen.length} Fassungen; oben die letzte._`, '');
    if (d.elternBogen && d.elternBogen.some((x) => x.punkte != null)) z.push('**Eltern-Bogen:** ' + d.elternBogen.map((x) => `${x.kriterium} ${x.punkte ?? '–'}/2`).join(' · '), '');
    if (d.eltern) z.push(`**Eltern:** ${d.eltern.bewertung != null ? d.eltern.bewertung + '/2 ' : ''}${d.eltern.status || ''} ${d.eltern.notiz ? '– ' + d.eltern.notiz : ''}`, '');
    for (const r of d.ueberarbeitung || []) z.push(`**Überarbeitungsrunde ${r.runde} (${r.von}${r.vomKindAbgeschlossen ? ', vom Kind überarbeitet' : ''}):** ` + r.anmerkungen.map((a) => `„${a.zitat}“ [${a.art}, ${a.status}] ${a.kommentar}`).join(' · '), '');
    if (d.muster) z.push(`<details><summary>Mustertext der App</summary>\n\n${d.muster}\n\n</details>`, '');
  }
  const st = protokollStatistik(p);
  z.push('## Protokoll (letzte 60 Tage)', '', `Versuche: ${st.versuche} · richtig: ${st.richtig} · falsch: ${st.falsch} · Tipps: ${st.tipps} · Lösung gezeigt: ${st.loesungen}`, '');
  const fe = haeufigeFehler(p, 12);
  if (fe.length) {
    z.push('| Aufgabe | falsch | teilweise | Tipps | Lösung gezeigt | Aufgabentext | richtig wäre |', '|---|---|---|---|---|---|---|');
    for (const f of fe) { const it = REG.items[f.id].it; z.push(`| ${f.id} | ${f.falsch} | ${f.teil} | ${f.tipps} | ${f.loesungen} | ${kuerzen(aufgabeLesbar(it), 120).replace(/\|/g, '/')} | ${(it.typ === 'freitext' ? '–' : loesungLesbar(it, 120)).replace(/\|/g, '/')} |`); }
    z.push('');
  }
  const tage = Object.keys(p.protokoll || {}).sort().slice(-14).reverse();
  for (const tag of tage) {
    z.push(`### ${tag}`, '');
    for (const x of p.protokoll[tag]) {
      if (!x.i) { z.push(`- ${new Date(x.t).toISOString().slice(11, 16)} ${x.e}${x.k ? ' – ' + x.k : ''}`); continue; }
      z.push(`- ${new Date(x.t).toISOString().slice(11, 16)} ${x.i} · ${x.e}${x.n ? ' (Versuch ' + x.n + ')' : ''}${x.a ? ' – Antwort: ' + kuerzen(x.a, 140).replace(/\n/g, ' ') : ''}`);
    }
    z.push('');
  }
  return z.join('\n');
}
