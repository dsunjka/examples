/* ===== Sternenzeit: Spielzeit für „Sternentasten“ durch Lernen verdienen =====
   Didaktik: Spielen ist eine Belohnung für Anstrengung, nicht für Glück. Am meisten Zeit bringen die
   Bereiche, die am meisten Übung brauchen (Schreiben, Diktat), neu gelernte Aufgaben mehr als längst
   gekonnte. Ein Tageslimit (im Erwachsenen-Bereich) begrenzt das Verdienen und das Guthaben.
   Läuft die Zeit ab, darf das angefangene Lied noch zu Ende gespielt werden. */
const STERNENZEIT = {
  aufgabe: 30,      // Aufgabe neu gelernt (richtig ohne Hilfe)
  aufgabeHilfe: 15, // richtig mit Tipp oder im zweiten Versuch
  mission: 300,     // Tagesmission geschafft
  schreiben: 600,   // Schreibauftrag in voller Länge fertig
  schreibenKurz: 300,
  diktat: 120,      // Diktat mit mindestens 8 richtigen Wörtern
  blitz: 180,       // Blitz-Lesen beide Teile gespielt
};
const spielLimitSek = () => (Number(E().spielLimit) || 0) * 60;
function spielzeitStand(p = P()) {
  if (!p) return { sek: 0, heute: 0, tag: heute() };
  const z = p.spielzeit || (p.spielzeit = { sek: 0, heute: 0, tag: heute() });
  if (z.tag !== heute()) { z.tag = heute(); z.heute = 0; }
  return z;
}
/** Sternenzeit gutschreiben; gibt die wirklich gutgeschriebenen Sekunden zurück. */
function spielzeitDazu(sek, grund) {
  const p = P(), limit = spielLimitSek();
  if (!p || !limit || !(sek > 0)) return 0;
  const z = spielzeitStand(p);
  const plus = Math.min(sek, Math.max(0, limit - z.heute), Math.max(0, limit - z.sek));
  if (plus <= 0) return 0;
  z.sek += plus; z.heute += plus;
  if (plus >= 120 && grund) toastDanach(`🎹 +${Math.round(plus / 60)} Min Sternenzeit – ${grund}`);
  return plus;
}
const minSek = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/* ---------- Startseite: Band mit Guthaben ---------- */
function sternenzeitBand() {
  const limit = spielLimitSek(); if (!limit || !(window.LL_SPIEL || '').length) return '';
  const z = spielzeitStand(), kann = z.sek >= 60;
  return `<div class="spiel-band">
    <span class="spiel-band-sym" aria-hidden="true">🎹</span>
    <span class="spiel-band-text"><b>Sternentasten</b><span class="klein">${kann ? `Du hast <b>${minSek(z.sek)} Min</b> Sternenzeit verdient.` : `Sternenzeit: ${minSek(z.sek)} Min. Ab 1 Minute kannst du spielen.`} Heute verdient: ${Math.round(z.heute / 60)} von ${limit / 60} Min.</span></span>
    ${kann ? '<button type="button" class="knopf knopf-signal" data-act="spiel-start">Spielen</button>' : '<button type="button" class="knopf knopf-zweit knopf-klein" data-act="spiel-info">So verdienst du Zeit</button>'}</div>`;
}
async function spielInfo() {
  await dialog({ titel: 'So verdienst du Sternenzeit 🎹', html: `<ul style="margin:0;padding-left:20px;display:grid;gap:6px;line-height:1.45">
    <li><b>+10 Min</b> für eine fertige Geschichte in der Schreib-Werkstatt (in voller Länge)</li>
    <li><b>+5 Min</b> für die geschaffte Tagesmission</li>
    <li><b>+3 Min</b> für Blitz-Lesen, <b>+2 Min</b> für ein Diktat mit mindestens 8 richtigen Wörtern</li>
    <li><b>+30 Sek</b> für jede neu gelernte Aufgabe (mit Tipp: +15 Sek)</li></ul>
    <p class="klein leise" style="margin-top:10px">Am Tag kannst du höchstens ${spielLimitSek() / 60} Minuten verdienen.</p>`, knoepfe: [{ label: 'Los, lernen!', wert: true }] });
}

/* ---------- Spielen ---------- */
let SPIEL = null;
function spielStart() {
  const z = spielzeitStand(); if (z.sek < 60) { spielInfo(); return; }
  SPIEL = { laeuft: false, letztes: false, ueberzug: 0, timer: null };
  zeige('spiel');
}
function renderSpiel() {
  if (!SPIEL) { zeige('start'); return; }
  const p = P(), z = spielzeitStand(p);
  $('#app').innerHTML = `<div class="sitzung spiel-sitzung">
    <header class="sitzung-kopf"><button type="button" class="rund-knopf" data-act="spiel-ende" aria-label="Zurück zum Lernen">${icon('zurueck')}</button>
      <div class="sitzung-titel"><b>🎹 Sternentasten</b><span id="spiel-hinweis">Viel Spaß! Die Zeit läuft nur, solange das Spiel offen ist.</span></div>
      <span class="uhr" id="spiel-uhr" role="timer" aria-label="Verbleibende Sternenzeit">${icon('uhr')}<span>${minSek(z.sek)}</span></span></header>
    <div class="spiel-rahmen-huelle"><iframe id="spiel-rahmen" title="Sternentasten" allow="autoplay"></iframe></div></div>`;
  const init = `<script>window.LL_SPIEL_KEY=${JSON.stringify('sternentasten-' + p.id)};window.LL_SPIEL_STAND=${JSON.stringify(p.spielstand || null).replace(/</g, '\\u003c')};<\/script>`;
  const html = String(window.LL_SPIEL || ''), i = html.indexOf('<script>');
  $('#spiel-rahmen').srcdoc = i >= 0 ? html.slice(0, i) + init + html.slice(i) : init + html;
  clearInterval(SPIEL.timer);
  SPIEL.timer = setInterval(spielTick, 1000);
}
function spielTick() {
  if (!SPIEL || ANSICHT.name !== 'spiel' || document.hidden) return;
  const z = spielzeitStand();
  if (z.sek > 0) z.sek = Math.max(0, z.sek - 1);
  const u = $('#spiel-uhr span'); if (u) u.textContent = minSek(z.sek);
  $('#spiel-uhr')?.classList.toggle('knapp', z.sek <= 60);
  if (z.sek % 15 === 0) speichern();
  if (z.sek > 0) return;
  if (SPIEL.laeuft && SPIEL.ueberzug < 300) {
    // Das angefangene Lied darf zu Ende gespielt werden (höchstens 5 Minuten).
    SPIEL.ueberzug++;
    if (!SPIEL.letztes) { SPIEL.letztes = true; const h = $('#spiel-hinweis'); if (h) h.textContent = 'Die Sternenzeit ist um – spiel dein Lied noch zu Ende!'; sagAn('Die Sternenzeit ist um. Spiel dein Lied noch zu Ende.'); }
    return;
  }
  spielVorbei();
}
function spielStoppen() { if (SPIEL) clearInterval(SPIEL.timer); speichern(true); }
function spielVorbei() {
  spielStoppen();
  SPIEL = null;
  zeige('spiel-ende');
}
function viewSpielEnde() {
  return {
    titel: 'Sternenzeit vorbei', schmal: true,
    html: `<section class="karte ergebnis-kopf"><span class="daumen-gross" aria-hidden="true">🌙</span>
      <div style="display:grid;gap:8px"><h1 class="titel-urkunde">Die Sternenzeit ist um!</h1>
      <p>Gut gespielt! Neue Sternenzeit verdienst du mit Lernen – am meisten mit einer fertigen Geschichte in der Schreib-Werkstatt.</p>
      <div class="zeile"><button type="button" class="knopf" data-nav="schreiben">Zur Schreib-Werkstatt</button><button type="button" class="knopf knopf-zweit" data-nav="start">Zur Übersicht</button></div></div></section>`,
  };
}
window.addEventListener('message', (ev) => {
  const d = ev.data, f = document.getElementById('spiel-rahmen');
  if (!d || d.sternentasten !== true || !f || ev.source !== f.contentWindow) return;
  const p = P(); if (!p) return;
  if (typeof d.stand === 'string' && d.stand.length < 60000) { p.spielstand = d.stand; speichern(); }
  if (d.lied === 'start' && SPIEL) SPIEL.laeuft = true;
  if (d.lied === 'ende' && SPIEL) { SPIEL.laeuft = false; if (SPIEL.letztes) spielVorbei(); }
});
