/* ===== Geräteübergreifend speichern (nur in der claude.ai-Fassung) =====
   Profile, Fortschritt und Einstellungen liegen zusätzlich im privaten Bereich des angemeldeten
   claude.ai-Kontos (db-Pfad data/users/<id>/…). Diesen Bereich kann niemand sonst lesen – auch nicht
   der Besitzer der Seite. Jedes Gerät, das die Seite mit demselben Konto öffnet, bekommt denselben Stand.
   Regel: pro Profil gewinnt der zuletzt geänderte Stand. Ohne Konto (eigenständige Datei) bleibt alles
   wie bisher nur auf dem Gerät. */
const SYNC_KEY = 'lese-labor-profi:sync';
const SYNC = { db: null, uid: null, bereit: false, laeuft: false, nochmal: false, timer: null, fehler: '', zuletzt: 0 };
let syncInfo = (() => { try { const x = JSON.parse(localStorage.getItem(SYNC_KEY) || '{}'); return x && typeof x === 'object' ? x : {}; } catch (e) { return {}; } })();
syncInfo.stand = syncInfo.stand && typeof syncInfo.stand === 'object' ? syncInfo.stand : {};
syncInfo.docs = syncInfo.docs && typeof syncInfo.docs === 'object' ? syncInfo.docs : {};
syncInfo.geloescht = Array.isArray(syncInfo.geloescht) ? syncInfo.geloescht.filter((x) => typeof x === 'string').slice(-200) : [];
function syncInfoSichern() { try { localStorage.setItem(SYNC_KEY, JSON.stringify(syncInfo)); } catch (e) { /* egal */ } }
function streuwert(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return s.length + ':' + h.toString(36); }
/** Inhalt eines Profils ohne Zeitstempel – daran erkennt man echte Änderungen. */
function profilInhalt(p) { const { geaendert, ...rest } = p; return JSON.stringify(rest); }
const syncAktiv = () => !!(SYNC.db && SYNC.uid);
const metaRef = () => SYNC.db.doc(`data/users/${SYNC.uid}/lese-labor`);
const profilRef = (pid) => metaRef().collection('profile').doc(pid);

async function syncStarten() {
  try {
    if (!(window.claude && typeof window.claude.use === 'function')) return;
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    const uid = user && typeof user.id === 'function' ? await user.id() : null;
    if (!db || !uid) return;
    SYNC.db = db; SYNC.uid = uid;
    await syncAbgleich();
    // Hinweise auf „geräteübergreifend“ umstellen – aber keine angefangene Eingabe wegwerfen
    if (['profile', 'start', 'erwachsene', 'info'].includes(ANSICHT.name) && !(document.activeElement && document.activeElement.matches('input, textarea, select'))) zeige(ANSICHT.name, ANSICHT.param);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) syncAbgleich(); });
    setInterval(() => { if (!document.hidden) syncAbgleich(); }, 120000);
  } catch (e) { SYNC.fehler = 'nicht erreichbar'; }
}
/** Nach jedem Speichern: kurz warten, dann hochladen (mehrere Änderungen werden gebündelt). */
function syncPlanen() {
  // Echte Änderungen bekommen sofort ihren Zeitstempel – so gewinnt beim Abgleich der neueste Stand.
  const p = typeof P === 'function' ? P() : null;
  if (p && syncAktiv()) { try { if (syncInfo.stand[p.id] !== streuwert(profilInhalt(p))) p.geaendert = Date.now(); } catch (e) { /* egal */ } }
  if (!syncAktiv() || !SYNC.bereit) return;
  clearTimeout(SYNC.timer);
  SYNC.timer = setTimeout(() => syncAbgleich(), 2500);
}
function syncGeloescht(pid) {
  if (!syncInfo.geloescht.includes(pid)) syncInfo.geloescht.push(pid);
  delete syncInfo.stand[pid]; syncInfoSichern();
  if (syncAktiv()) { profilRef(pid).delete().catch(() => {}); syncDokumenteLoeschen(pid); }
  syncPlanen();
}
function syncEinstellungGeaendert() { syncInfo.einstGeaendert = Date.now(); syncInfoSichern(); syncPlanen(); }
/** Cloud-Kopie klein halten (höchstens 256 KiB je Dokument). Das volle Protokoll liegt zusätzlich in eigenen Dokumenten. */
function profilFuerCloud(p) {
  let x = JSON.parse(JSON.stringify(p)), s = JSON.stringify(x);
  const schritte = [
    () => { const t = Object.keys(x.protokoll || {}).sort(); for (const k of t.slice(0, Math.max(0, t.length - 14))) delete x.protokoll[k]; },
    () => { x.pruefungen = (x.pruefungen || []).map((e, i, a) => (i < a.length - 5 ? { ...e, antworten: {}, perms: {} } : e)); },
    () => { const t = Object.keys(x.protokoll || {}).sort(); for (const k of t.slice(0, Math.max(0, t.length - 3))) delete x.protokoll[k]; },
    () => { for (const m of Object.values(x.mappe || {})) m.versionen = (m.versionen || []).slice(-1); for (const t of Object.values(x.texte || {})) delete t.versionen; },
    () => { delete x.laufend; },
    () => { x.protokoll = {}; },
  ];
  for (const f of schritte) { if (s.length <= 230000) break; f(); s = JSON.stringify(x); }
  return s.length > 250000 ? null : s;
}

/* ---------- Texte, Aufgaben, Kriterien und Protokoll als eigene Dokumente (für Claude lesbar) ----------
   data/users/<id>/lese-labor/texte/<profil>__<aufgabe>      Text + Aufgabe + Kriterien + Auto-Check + Eltern-Urteil
   data/users/<id>/lese-labor/protokoll/<profil>__<tag>      alle Versuche eines Tages samt Aufgabentext und Lösung
   data/users/<id>/lese-labor/hilfe/liesmich                 Beschreibung, wie Claude Bewertungen zurückschreibt
   Schreibt Claude in einem Text-Dokument das Feld „claude“, übernimmt die App es als „Rückmeldung von Claude“. */
const LIESMICH_VERSION = 3;
const LIESMICH = {
  version: LIESMICH_VERSION,
  zweck: 'Lese-Labor PROFI (Deutsch, Klasse 4, Bayern): Texte, die das Kind selbst geschrieben hat, samt Aufgabe und Bewertungskriterien, sowie ein Protokoll aller Versuche. Diese Dokumente sind für Eltern gedacht, die die Texte zusätzlich mit Claude bewerten wollen.',
  sammlungen: {
    texte: 'Ein Dokument je Text. Felder: art (freitext|auftrag), titel, aufgabe, ausgangstext, kriterien (automatisch geprüfte Bewertungskriterien mit erfuellt), elternBogen (nur Geschichten, 0–2 je Kriterium), muster (Beispieltext der App), text (der Text des Kindes), versionen (letzte Fassungen), autoPunkte, eltern (Urteil der Eltern), claude (siehe unten).',
    protokoll: 'Ein Dokument je Tag. ereignisse: e=ok|teil|falsch|tipp|loesung|check|fertig…, i=Aufgaben-ID, s=Übungsart, n=Versuchsnummer, a=Antwort des Kindes, k=Hinweis. aufgaben[id] enthält Aufgabentext und richtige Lösung. zusammenfassung zählt Versuche, Fehler, Tipps.',
  },
  bewertungAnleitung: 'Bewerte als freundlicher, genauer Deutschlehrer: Inhalt und roter Faden, Spannung/Wortwahl, Rechtschreibung, Zeichensetzung, Grammatik; prüfe die automatischen Kriterien kritisch. Schreibe dann NUR in das Feld „claude“ des Text-Dokuments (andere Felder überschreibt die App beim nächsten Abgleich): {bewertung: "kurze, kindgerechte Rückmeldung + 2 Tipps für die Eltern (max. 1500 Zeichen)", punkte: Zahl, max: Zahl, datum: "<ISO-Datum>"}. Die App zeigt es im Eltern-Bereich unter „Rückmeldung von Claude“. ANMERKUNGEN IM TEXT (empfohlen): Ergänze im Feld „claude“ eine Liste anmerkungen: [{zitat: "wörtliche Textstelle (max. 200 Zeichen, genau so wie im Text)", nr: n-tes Vorkommen (Standard 1), art: lob|rechtschreibung|zeichensetzung|grammatik|wortwahl|inhalt|idee, kommentar: "kindgerechter HINWEIS, der zum Selbstverbessern führt, nicht die Lösung", tipp: "optional: Regel oder Merksatz", loesung: "optional: richtige Schreibweise, das Kind darf sie auf Wunsch aufdecken"}] sowie gesamt: "kurzer Gesamtkommentar an das Kind (max. 500 Zeichen)". Beginne mit 2–3 Lob-Anmerkungen, danach höchstens 8 Verbesserungen, die wichtigsten zuerst. Die Eltern sehen die Anmerkungen zuerst und geben sie frei; danach überarbeitet das Kind seinen Text. Den Stand der Überarbeitung (je Anmerkung offen/erledigt/bestaetigt, neue Fassung unter versionen) schreibt die App in das Feld „ueberarbeitung“ und „text“; lies es für die nächste Runde und schreibe dann ein NEUES „claude“ mit neuer datum.',
  datenschutz: 'Die Daten liegen im privaten Bereich des claude.ai-Kontos (data/users/<id>/…). Den Pfad-Platzhalter „me“ löst ArtifactData im Kontext des angemeldeten Nutzers auf.',
};
const texteCol = () => metaRef().collection('texte');
const protoCol = () => metaRef().collection('protokoll');
const dokHash = (d) => streuwert(JSON.stringify(d));
async function syncDokumenteLoeschen(pid) {
  try {
    for (const [vor, col] of [['t:', texteCol()], ['p:', protoCol()]]) {
      const snap = await col.get();
      for (const d of snap.docs) if (d.id.startsWith(pid + '__')) { await col.doc(d.id).delete(); delete syncInfo.docs[vor + d.id]; }
    }
    for (const k of Object.keys(syncInfo.docs)) if (k.slice(2).startsWith(pid + '__')) delete syncInfo.docs[k];
    syncInfoSichern();
  } catch (e) { /* beim nächsten Löschen erneut versucht */ }
}
/** Dokumente abgleichen. Liefert true, wenn eine neue Rückmeldung von Claude übernommen wurde. */
async function syncClaudeDokumente() {
  let neu = false;
  const cloud = {};
  const snap = await texteCol().get();
  for (const d of snap.docs) if (d.exists) cloud[d.id] = d.data();
  // 1) Rückmeldungen von Claude übernehmen (Gesamturteil und Anmerkungen im Text)
  for (const x of Object.values(cloud)) {
    const c = x && x.claude, p = x && DB.profile[x.pid];
    if (!p || !c || typeof c !== 'object' || !ID_OK.test(String(x.id || ''))) continue;
    const anm = Array.isArray(c.anmerkungen) ? c.anmerkungen : [];
    if (!String(c.bewertung || '').trim() && !anm.length) continue;
    const sig = streuwert(JSON.stringify([c.bewertung, c.punkte, c.max, c.gesamt, anm]));
    const alt = (p.claude || {})[x.id];
    if (alt && alt.sig === sig) continue;
    const ts = typeof c.datum === 'number' ? c.datum : (Date.parse(c.datum) || 0);
    if (!istObj(p.claude)) p.claude = {};
    const o = { bewertung: kurztext(c.bewertung, 4000), datum: ts || Date.now(), sig };
    if (c.gesamt) o.gesamt = kurztext(c.gesamt, 1500);
    if (c.punkte != null && Number.isFinite(Number(c.punkte))) o.punkte = zahl(c.punkte, 100);
    if (c.max != null && Number.isFinite(Number(c.max))) o.max = zahl(c.max, 100);
    p.claude[x.id] = o;
    if (anm.length && textInfo(p, x.id)) { const r = rundeAnlegen(p, x.id, { von: 'claude', quelle: sig, gesamt: c.gesamt || '', anmerkungen: anm }); if (r.anmerkungen.length) logge({ e: 'rueckmeldung', i: x.id, m: 'schreiben', k: `Claude: ${r.anmerkungen.length} Anmerkungen (noch nicht freigegeben)` }); }
    p.geaendert = Date.now(); neu = true;
  }
  // 2) Texte hochladen (nur Geändertes)
  for (const p of Object.values(DB.profile)) {
    for (const [did, d] of Object.entries(claudeTextDokumente(p))) {
      if (!DOC_ID_OK.test(did)) continue;
      const c = cloud[did];
      if (c && c.claude) d.claude = c.claude;
      const h = dokHash(d);
      if (c && syncInfo.docs['t:' + did] === h) continue;
      await texteCol().doc(did).set(d);
      syncInfo.docs['t:' + did] = h;
    }
  }
  // 3) Protokoll hochladen (höchstens 30 Tage je Durchgang)
  let n = 0;
  for (const p of Object.values(DB.profile)) {
    for (const tag of Object.keys(p.protokoll || {}).sort().reverse()) {
      const did = `${p.id}__${tag}`, d = claudeProtokollDokument(p, tag), h = dokHash(d);
      if (syncInfo.docs['p:' + did] === h) continue;
      if (n >= 30) { SYNC.nochmal = true; break; }
      await protoCol().doc(did).set(d);
      syncInfo.docs['p:' + did] = h; n++;
    }
  }
  if (syncInfo.liesmich !== LIESMICH_VERSION) { await metaRef().collection('hilfe').doc('liesmich').set(LIESMICH); syncInfo.liesmich = LIESMICH_VERSION; }
  return neu;
}

async function syncAbgleich() {
  if (!syncAktiv()) return;
  if (SYNC.laeuft) { SYNC.nochmal = true; return; }
  SYNC.laeuft = true;
  try {
    if (typeof allesSichern === 'function') allesSichern();
    let geaendertLokal = false;
    // 1) Einstellungen und Löschliste
    const meta = await metaRef().get();
    const m = meta.exists ? meta.data() : {};
    const cloudGeloescht = Array.isArray(m.geloescht) ? m.geloescht.filter((x) => typeof x === 'string') : [];
    for (const pid of cloudGeloescht) {
      if (DB.profile[pid] && !(typeof SITZ !== 'undefined' && SITZ && DB.aktivesProfil === pid)) { delete DB.profile[pid]; geaendertLokal = true; }
      if (!syncInfo.geloescht.includes(pid)) syncInfo.geloescht.push(pid);
    }
    if (m.einstellungen && typeof m.einstellungen === 'string' && (Number(m.einstGeaendert) || 0) > (syncInfo.einstGeaendert || 0)) {
      try { DB.einstellungen = pruefeEinstellungen(JSON.parse(m.einstellungen)); syncInfo.einstGeaendert = Number(m.einstGeaendert); geaendertLokal = true; } catch (e) { /* kaputte Kopie ignorieren */ }
    }
    // 2) Profile aus der Cloud holen – neuerer Stand gewinnt
    const snap = await metaRef().collection('profile').get();
    const inCloud = {};
    for (const d of snap.docs) {
      const x = d.exists ? d.data() : null; if (!x || typeof x.json !== 'string') continue;
      inCloud[d.id] = Number(x.geaendert) || 0;
      if (syncInfo.geloescht.includes(d.id)) continue;
      const lokal = DB.profile[d.id];
      const lokalStand = lokal ? (Number(lokal.geaendert) || 0) : -1;
      const lokalUngesendet = lokal && syncInfo.stand[d.id] !== streuwert(profilInhalt(lokal));
      if (x.streu !== syncInfo.stand[d.id] || !lokal) {
        if (lokal && lokalUngesendet && lokalStand >= inCloud[d.id]) continue; // hier neuer geändert
        // Eine hier laufende Prüfung nicht unter den Füßen wegziehen
        if (typeof SITZ !== 'undefined' && SITZ && DB.aktivesProfil === d.id && lokal) continue;
        let roh; try { roh = JSON.parse(x.json); } catch (e) { continue; }
        const sauber = bereinigeProfil(roh, { mitLaufend: true });
        if (!sauber || sauber.id !== d.id) continue;
        sauber.geaendert = inCloud[d.id];
        if (lokal && lokal.laufend && !sauber.laufend) sauber.laufend = lokal.laufend;
        DB.profile[d.id] = sauber;
        syncInfo.stand[d.id] = streuwert(profilInhalt(sauber));
        geaendertLokal = true;
      }
    }
    // 3) Eigene Änderungen hochladen (ein Dokument nach dem anderen)
    for (const [pid, p] of Object.entries(DB.profile)) {
      const streu = streuwert(profilInhalt(p));
      if (syncInfo.stand[pid] === streu && inCloud[pid] !== undefined) continue;
      if (!p.geaendert) p.geaendert = Date.now();
      const json = profilFuerCloud(p);
      if (!json) { SYNC.fehler = 'Ein Profil ist zu groß für den Online-Speicher.'; continue; }
      await profilRef(pid).set({ json, geaendert: p.geaendert || Date.now(), streu });
      syncInfo.stand[pid] = streu;
    }
    try { if (await syncClaudeDokumente()) { geaendertLokal = true; SYNC.nochmal = true; } SYNC.dokFehler = ''; } catch (e) { SYNC.dokFehler = 'Texte für Claude konnten gerade nicht abgelegt werden.'; }
    const metaNeu = { einstellungen: JSON.stringify(DB.einstellungen), einstGeaendert: syncInfo.einstGeaendert || 0, geloescht: syncInfo.geloescht.slice(-200) };
    if (!meta.exists || m.einstellungen !== metaNeu.einstellungen || (Number(m.einstGeaendert) || 0) !== metaNeu.einstGeaendert || JSON.stringify(cloudGeloescht) !== JSON.stringify(metaNeu.geloescht)) await metaRef().set(metaNeu);
    syncInfoSichern();
    SYNC.bereit = true; SYNC.fehler = ''; SYNC.zuletzt = Date.now();
    if (geaendertLokal) {
      if (DB.aktivesProfil && !DB.profile[DB.aktivesProfil]) DB.aktivesProfil = Object.keys(DB.profile)[0] || null;
      if (!DB.aktivesProfil) DB.aktivesProfil = Object.keys(DB.profile)[0] || null;
      try { localStorage.setItem(SPEICHER_KEY, JSON.stringify(DB)); } catch (e) { /* egal */ }
      wendeEinstellungenAn();
      // Nur ruhige Ansichten neu zeichnen – laufende Übungen nicht stören
      if (['start', 'profile', 'fortschritt', 'erwachsene', 'byles', 'digital', 'lesen', 'tempo', 'rechtschreibung', 'grammatik', 'schreiben'].includes(ANSICHT.name)) zeige(P() ? (ANSICHT.name === 'profile' ? 'start' : ANSICHT.name) : 'profile', ANSICHT.param);
    }
  } catch (e) {
    SYNC.fehler = 'Online-Speicher gerade nicht erreichbar – gespeichert wird auf diesem Gerät.';
  } finally {
    SYNC.laeuft = false;
    if (SYNC.nochmal) { SYNC.nochmal = false; syncPlanen(); }
  }
}
function syncStatusHTML() {
  if (syncAktiv()) return `<p class="info-box" style="--farbe:var(--mint)"><b>Geräteübergreifend gespeichert.</b> Profile und Fortschritt liegen zusätzlich im privaten Speicher Ihres claude.ai-Kontos. Öffnen Sie diese Seite auf einem anderen Gerät mit demselben Konto, ist alles da.${SYNC.zuletzt ? ` Zuletzt abgeglichen: ${new Date(SYNC.zuletzt).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr.` : ''}${SYNC.fehler ? ` <br>${esc(SYNC.fehler)}` : ''}</p>`;
  return '<p class="info-box" style="--farbe:var(--signal)"><b>Nur auf diesem Gerät gespeichert.</b> Geräteübergreifend wird gespeichert, wenn Sie die App über claude.ai mit Ihrem Konto öffnen. Sonst übertragen Sie den Stand mit „Sichern“ und „Wiederherstellen“.</p>';
}
