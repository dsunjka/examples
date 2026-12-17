/* ===== Freitext: kurze Schreibaufgaben mit Kriterien-Check =====
   Ein Kind formuliert selbst (2–8 Sätze). Geprüft werden konkrete, beobachtbare Kriterien
   (z. B. „mindestens 3 Sinne“, „Präteritum“, „ohne das Wort Angst“). Danach sieht es einen Mustertext.
   Das Modul ist rein (kein DOM) – tools/freitext-pruefen.mjs nutzt es, um jeden Mustertext zu prüfen. */
const FT = {
  woerter: (t) => String(t).match(/[A-Za-zÄÖÜäöüß]+(?:-[A-Za-zÄÖÜäöüß]+)*/g) || [],
  saetze: (t) => (String(t).replace(/\n+/g, ' ').match(/[^.!?]+[.!?]+["“”»«]?/g) || []).map((s) => s.trim()).filter((s) => /[A-Za-zÄÖÜäöüß]/.test(s)),
  ohneRede: (t) => String(t).toLowerCase().replace(/[„"»“«][^„"»“«]*[“"«»”]/g, ' '),
  stamm: (w) => String(w).toLowerCase().replace(/(en|n|e)$/, ''),
  ANGST: [
    /herz\w*[^.!?]{0,40}(hose|hals|raste|rast|klopf|poch|hämmer|stehen|still|schlug|bummer)/, /zitterte[^.!?]{0,20}(ganzen körper|wie)/, /schweißnass/, /gänsehaut/, /schauer[^.!?]{0,40}(rücken|lief|jagte|kroch)/,
    /knie[^.!?]{0,30}(weich|zitter|pudding|schlotter)/, /haare[^.!?]{0,30}(berge|stellten sich)/, /blut[^.!?]{0,30}(gefr|stock|adern)/,
    /angewurzelt/, /(atem|luft)[^.!?]{0,20}(stockte|anhielt|weg)|(hielt|stockte)[^.!?]{0,15}(atem|luft)/, /espenlaub/, /(kalter|angst)schweiß|schweiß[^.!?]{0,25}(stirn|ausbrach|brach)/,
    /kloß im hals/, /(heiß und kalt|mulmig|flau im magen)/, /starr vor|wie gelähmt|zur salzsäule/, /(zähne[^.!?]{0,20}klapper|klapper[^.!?]{0,20}zähne)/,
  ],
  ERLEICHTERUNG: [/stein[^.!?]{0,25}herzen/, /atmete[^.!?]{0,20}auf|aufgeatmet|aufatmen/, /erleichter/, /angst[^.!?]{0,20}(weg|verflog|verschwand|weggeblasen)/, /puh\b/],
  SINNE: {
    hören: /(^|[^a-zäöüß])hör|knarr|quietsch|knack|raschel|heult|heulte|flüster|polter|klirr|tropf|summ|kratz|pfiff|rauscht|wimmer|krach|stille|geräusch|klopf|ächz|knister|zwitscher|brumm/,
    sehen: /(^|[^a-zäöüß])(sah|sahen|seh|sieh|sieht)(?!r)|schatten|finster|flacker|glitzer|leucht|blitz|schimmer|nebel|umriss|gestalt|funkel|dämmer|grau|schwarz|bunt|(^|[^a-zäöüß])hell|dunkel|golden|(^|[^a-zäöüß])rot(e|er|en|es)?(?![a-zäöüß])|(^|[^a-zäöüß])blau|(^|[^a-zäöüß])grün/,
    riechen: /(^|[^a-zäöüß])roch|duft|gestank|(^|[^a-zäöüß])stank|modrig|muffig|riech|faulig|schimmel|(^|[^a-zäöüß])rauch/,
    fühlen: /kalt|eisig|feucht|klebrig|(^|[^a-zäöüß])rau(e|er|en)?(?![a-zäöüß])|glitschig|spürte|fühlte|zitter|gänsehaut|schauer|berühr|nass|frier|fror|weich|(^|[^a-zäöüß])warm|heiß|staubig|kitzel/,
    schmecken: /schmeck|geschmack|bitter|salzig|(^|[^a-zäöüß])süß|(^|[^a-zäöüß])sauer|auf der zunge/,
  },
  PRAESENS: /^(ist|sind|bin|hat|habe|geht|gehe|sieht|sehe|hört|höre|kommt|komme|macht|mache|steht|stehe|sagt|sage|läuft|laufe|gibt|rennt|renne|schaut|schaue|denkt|denke|weiß|will|kann|muss|liegt|sitzt|öffnet|öffne|springt|schreit|ruft|fällt|knarrt|quietscht|schleiche|schleicht|bekomme|bekommt|merke|merkt|spüre|spürt|wird|werde|fliegt|fahre|fährt|isst|esse|nimmt|nehme)$/i,
};
/** Ein Kriterium prüfen → { ok, text } (text ist kindgerecht). */
function ftKriterium(k, text) {
  const t = String(text || ''), klein = t.toLowerCase(), ohne = FT.ohneRede(t), w = FT.woerter(t), s = FT.saetze(t);
  switch (k.art) {
    case 'woerter': return { ok: w.length >= k.min, text: k.text || `mindestens ${k.min} Wörter (jetzt ${w.length})` };
    case 'hoechstens': return { ok: w.length > 0 && w.length <= k.max, text: k.text || `höchstens ${k.max} Wörter (jetzt ${w.length})` };
    case 'saetze': { const n = s.length; return { ok: n >= (k.min || 0) && n <= (k.max || 99), text: k.text || (k.max ? `${k.min || 1}–${k.max} Sätze (jetzt ${n})` : `mindestens ${k.min} Sätze (jetzt ${n})`) }; }
    case 'enthaelt': { const n = (k.woerter || []).filter((x) => { const s = FT.stamm(x); return /^[^a-zäöüß]/.test(s) ? klein.includes(s) : new RegExp(`(^|[^a-zäöüß])${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(klein); }).length, min = k.min || k.woerter.length; return { ok: n >= min, text: k.text || `benutze ${min === k.woerter.length ? '' : `mindestens ${min} von diesen: `}${k.woerter.map((x) => `„${x}“`).join(', ')}` }; }
    case 'nicht': { const treffer = (k.woerter || []).filter((x) => new RegExp(`(^|[^a-zäöüß])${FT.stamm(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!schweiß)`, 'i').test(klein)); return { ok: treffer.length === 0, text: k.text || `ohne die Wörter ${k.woerter.map((x) => `„${x}“`).join(', ')}` }; }
    case 'angst': { const n = FT.ANGST.filter((r) => r.test(klein)).length; return { ok: n >= (k.min || 1), text: k.text || `mindestens ${k.min || 1} Redewendung für Angst (gefunden: ${n})` }; }
    case 'erleichterung': { const n = FT.ERLEICHTERUNG.filter((r) => r.test(klein)).length; return { ok: n >= (k.min || 1), text: k.text || 'eine Redewendung für Erleichterung' }; }
    case 'sinne': { const n = Object.values(FT.SINNE).filter((r) => r.test(ohne)).length; return { ok: n >= (k.min || 3), text: k.text || `mindestens ${k.min || 3} verschiedene Sinne (gefunden: ${n})` }; }
    case 'rede': { const n = (t.match(/[„»]|(^|[\s(])"(?=\S)/g) || []).length; return { ok: n >= (k.min || 1), text: k.text || `mindestens ${k.min || 1} wörtliche Rede mit „…“` }; }
    case 'praeteritum': { const p = [...new Set(FT.woerter(ohne).filter((x) => FT.PRAESENS.test(x)))]; return { ok: p.length === 0, text: k.text || (p.length ? `im Präteritum erzählen (im Präsens: ${p.slice(0, 3).join(', ')})` : 'im Präteritum erzählen') }; }
    case 'praesens': { const n = FT.woerter(ohne).filter((x) => FT.PRAESENS.test(x)).length; return { ok: n >= 1, text: k.text || 'im Präsens schreiben' }; }
    case 'ichform': { const n = (ohne.match(/\b(ich|mich|mir|mein\w*)\b/g) || []).length, fremd = /\b(er|sie) (ging|lief|sah|hörte|dachte)\b/.test(ohne); return { ok: n >= (k.min || 2) && !fremd, text: k.text || 'in der Ich-Form erzählen' }; }
    case 'satzanfaenge': {
      const anf = s.map((x) => (FT.woerter(x)[0] || '').toLowerCase()).filter(Boolean);
      const doppelt = anf.some((a, i) => i && a === anf[i - 1]), verschieden = new Set(anf).size;
      return { ok: !doppelt && verschieden >= Math.min(anf.length, k.min || 3), text: k.text || 'abwechslungsreiche Satzanfänge (nie zweimal hintereinander gleich)' };
    }
    case 'frage': return { ok: /\?/.test(t), text: k.text || 'mindestens eine Frage' };
    default: return { ok: false, text: 'unbekanntes Kriterium' };
  }
}
function ftPruefen(it, text) {
  const liste = (it.kriterien || []).map((k) => ftKriterium(k, text));
  const ok = liste.filter((x) => x.ok).length, n = liste.length;
  const status = !String(text || '').trim() ? 'leer' : ok === n ? 'richtig' : ok >= Math.ceil(n / 2) ? 'teilweise' : 'falsch';
  return { status, kriterien: liste, richtigAnz: ok, gesamt: n };
}
