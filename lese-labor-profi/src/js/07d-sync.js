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
  if (syncAktiv()) profilRef(pid).delete().catch(() => {});
  syncPlanen();
}
function syncEinstellungGeaendert() { syncInfo.einstGeaendert = Date.now(); syncInfoSichern(); syncPlanen(); }
/** Cloud-Kopie klein halten (höchstens 256 KiB je Dokument): alte Prüfungsantworten weglassen. */
function profilFuerCloud(p) {
  let x = JSON.parse(JSON.stringify(p)), s = JSON.stringify(x);
  if (s.length > 230000) { x.pruefungen = (x.pruefungen || []).map((e, i, a) => (i < a.length - 5 ? { ...e, antworten: {}, perms: {} } : e)); s = JSON.stringify(x); }
  if (s.length > 230000) { delete x.laufend; s = JSON.stringify(x); }
  return s.length > 250000 ? null : s;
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
