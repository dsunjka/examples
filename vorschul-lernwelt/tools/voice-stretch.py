#!/usr/bin/env python3
"""Gedehnte Wörter („Mooond“, „Hör mal, ich spreche ganz langsam: Huuut.“, „Lammm“) aufnehmen.

Pocket TTS macht aus Buchstaben-Wiederholungen keine längeren Laute (oft sogar ein anderes Wort).
Darum: das NORMALE Wort aufnehmen („Mond.“) und den Laut im Nachgang zeitlich dehnen (WSOLA,
Tonhöhe bleibt). Welcher Laut gedehnt wird, steht im Text: drei gleiche Buchstaben hintereinander
(„Mooond“ → o in „Mond“, „Lammm“ → m am Ende von „Lam“, „Buchhh“ → ch am Ende von „Buch“).
Mitten im Wort ist das der erste Selbstlaut (Hörkönig), am Wortende der letzte Laut
(Schreibwerkstatt). Vorspann („Hör mal:“) und Nachsatz („… klingt komisch.“) werden normal
gesprochen: Nachsatz zusammen mit dem Wort, Vorspann als eigene Aufnahme mit kurzer Pause.

Ablauf (Arbeitsordner WORK, WAV-Ordner wie bei build-voice.js):
  python3 tools/voice-stretch.py plan --jobs jobs.json --work WORK
      jobs.json: [["Mooond", "wav/<hash>.wav"], …] (z. B. aus build-voice.js missing)
      → WORK/base-jobs.json (je normalem Text zwei Takes) und WORK/units.json
  python3 tools/tts_generate.py --jobs WORK/base-jobs.json --voice juergen
  python3 tools/voice-asr.py --jobs WORK/base-jobs.json --all --json WORK/base-asr.json
  python3 tools/voice-stretch.py build --work WORK
      → dehnt mit dem besseren Take (laut base-asr.json) und schreibt die Ziel-WAVs;
        WORK/check-jobs.json enthält je Satz die normale WAV als Vergleich
  python3 tools/voice-asr.py --jobs WORK/check-jobs.json      # Wort erkannt? mind. 1,4× so lang?
Auffällige Sätze: WAV löschen, mit dem anderen Take (--take b) oder neuen Takes neu bauen.
Benötigt numpy, soundfile, ffmpeg (nur zum Einlesen anderer Abtastraten).
"""
import argparse, json, os, re, subprocess, sys
import numpy as np
import soundfile as sf

SR = 24000
HOP = int(0.01 * SR)
WIN = int(0.025 * SR)
RUN = re.compile(r'([A-Za-zÄÖÜäöüß])\1\1', re.I)
WORD = re.compile(r'[A-Za-zÄÖÜäöüß]+')
DIPH = ('ei', 'ai', 'au', 'eu', 'äu')
# Wörter ohne Selbstlaut („Www“, „Trrr“): Anlaut aus einem echten Wort ausschneiden
NOVOWEL = {'w': ('Wal.', (0.15, 0.85)), 'tr': ('Traktor.', (0.5, 0.95))}


# ---------- Analyse ----------
def load(p):
    x, sr = sf.read(p, dtype='float32', always_2d=True)
    x = x.mean(axis=1)
    if sr != SR:
        raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'],
                             check=True, capture_output=True).stdout
        x = np.frombuffer(raw, dtype=np.float32).copy()
    return x


def feats(x):
    """Je 10-ms-Schritt: Pegel (dB), Nulldurchgangsrate, Energie 400–3000 Hz (dB)."""
    n = max(1, (len(x) - WIN) // HOP + 1)
    rms = np.zeros(n); zcr = np.zeros(n); band = np.zeros(n)
    w = np.hanning(WIN)
    bm = (np.fft.rfftfreq(WIN, 1 / SR) > 400) & (np.fft.rfftfreq(WIN, 1 / SR) < 3000)
    for i in range(n):
        f = x[i * HOP:i * HOP + WIN]
        if len(f) < WIN: f = np.pad(f, (0, WIN - len(f)))
        rms[i] = np.sqrt(np.mean(f ** 2) + 1e-12)
        zcr[i] = np.mean(np.abs(np.diff(np.sign(f))) > 0)
        band[i] = (np.abs(np.fft.rfft(f * w)) ** 2)[bm].sum() + 1e-12
    k = np.ones(3) / 3
    sm = lambda v: np.convolve(v, k, mode='same')
    return sm(20 * np.log10(rms + 1e-9)), sm(zcr), sm(10 * np.log10(band))


def runs(mask):
    out, s = [], None
    for i, m in enumerate(mask):
        if m and s is None: s = i
        if not m and s is not None: out.append((s, i)); s = None
    if s is not None: out.append((s, len(mask)))
    return out


def speech(db):
    rr = [r for r in runs(db > db.max() - 30) if r[1] - r[0] >= 3]
    if len(rr) > 1 and rr[0][0] <= 2 and rr[0][1] - rr[0][0] < 8 and rr[1][0] - rr[0][1] >= 3:
        rr = rr[1:]  # Knackser ganz am Anfang der TTS-Ausgabe
    return (rr[0][0], rr[-1][1]) if rr else (0, len(db))


def trim(x):
    db = feats(x)[0]
    s, e = speech(db)
    # leise Anlaute (h, f) und Ausklang nicht abschneiden: bis −45 dB erweitern
    while s > 0 and db[s - 1] > db.max() - 45: s -= 1
    while e < len(db) and db[e] > db.max() - 45: e += 1
    return x[max(0, s * HOP - int(0.02 * SR)): min(len(x), e * HOP + WIN + int(0.04 * SR))]


def classes(db, zcr, bdb, s0, e0):
    """v = Selbstlaut, s = stimmhafter Mitlaut/Ausklang, f = Reibelaut, x = Stille."""
    mb = bdb[s0:e0].max()
    c = np.full(len(db), 'x', dtype=object)
    for i in range(s0, e0):
        c[i] = 'f' if zcr[i] > 0.22 else 'v' if (bdb[i] > mb - 9 and zcr[i] < 0.15) else 's'
    return c


def segment(x, mode, diph=False, part=None, kind=None):
    """Abschnitt (a, b) in Samples, der gedehnt wird; cut: ab hier abschneiden (nur „initial“)."""
    db, zcr, bdb = feats(x)
    s0, e0 = speech(db)
    c = classes(db, zcr, bdb, s0, e0)
    cut = None
    if mode == 'first':
        rr = [r for r in runs(c == 'v') if r[1] - r[0] >= 4] or [r for r in runs(c == 'v') if r[1] - r[0] >= 2]
        if not rr:
            rr = sorted([r for r in runs((c != 'f') & (c != 'x')) if r[1] - r[0] >= 3], key=lambda r: r[0] - r[1])[:1] or [(s0, e0)]
        s, e = rr[0]
        L = e - s
        a, b = (s + 0.45 * L, s + 0.85 * L) if diph else (s + 0.2 * L, s + 0.75 * L)
    elif mode == 'final' and kind and [r for r in runs(c == kind) if r[1] - r[0] >= 3]:
        s, e = ([r for r in runs(c == kind) if r[1] - r[0] >= 5] or [r for r in runs(c == kind) if r[1] - r[0] >= 3])[-1]
        a, b = s + 0.25 * (e - s), s + 0.8 * (e - s)
    elif mode == 'final':
        e = e0
        while e > s0 and db[e - 1] < db[s0:e0].max() - 24: e -= 1
        k = c[max(s0, e - 3)]
        s = e - 1
        while s > s0 and c[s - 1] == k: s -= 1
        a, b = s + 0.25 * (e - s), s + 0.8 * (e - s)
        if b - a < 4: a, b = max(s0, e - 6), e - 1
    else:  # initial
        vv = [r for r in runs(c == 'v') if r[1] - r[0] >= 4]
        v = vv[0][0] if vv else (s0 + e0) // 2
        lo, hi = part or (0.2, 0.8)
        a, b = s0 + lo * (v - s0), s0 + hi * (v - s0)
        cut = int(v * HOP)
    return int(a * HOP + WIN // 2), int(b * HOP + WIN // 2), cut


# ---------- Dehnen ----------
def wsola(seg, factor):
    """Zeitdehnung um factor (WSOLA, Tonhöhe bleibt)."""
    N = int(0.03 * SR); Hs = N // 2; tol = int(0.008 * SR)
    Ha = Hs / factor
    w = np.hanning(N).astype(np.float32)
    x = np.concatenate([np.zeros(N, np.float32), seg.astype(np.float32), np.zeros(3 * N + 2 * tol, np.float32)])
    out_len = int(len(seg) * factor) + N
    y = np.zeros(out_len + 2 * N, np.float32); wsum = np.zeros_like(y)
    prev, k = None, 0
    while k * Hs < out_len:
        pos = k * Hs
        nominal = min(max(int(N + k * Ha - N // 2), 0), len(x) - 2 * N - 2 * tol - 1)
        best = nominal
        if prev is not None:
            target = x[prev + Hs: prev + Hs + N]
            lo, hi = max(0, nominal - tol), min(len(x) - N, nominal + tol)
            best = lo + int(np.argmax([np.dot(x[c:c + N], target) for c in range(lo, hi)]))
        y[pos:pos + N] += x[best:best + N] * w
        wsum[pos:pos + N] += w
        prev, k = best, k + 1
    wsum[wsum < 1e-3] = 1
    return (y / wsum)[N // 2: N // 2 + int(len(seg) * factor)]


def xfade_cat(parts, ms=8):
    n = int(ms / 1000 * SR); out = parts[0]
    for p in parts[1:]:
        if len(out) > n and len(p) > n:
            r = np.linspace(0, 1, n, dtype=np.float32)
            out = np.concatenate([out[:-n], out[-n:] * (1 - r) + p[:n] * r, p[n:]])
        else:
            out = np.concatenate([out, p])
    return out


def stretch_word(x, mode, diph=False, extra=0.5, part=None, kind=None):
    x = trim(x)
    a, b, cut = segment(x, mode, diph, part, kind)
    seg = x[a:b]
    L = len(seg) / SR
    st = wsola(seg, (L + extra) / max(L, 0.02))
    st = st * (np.sqrt(np.mean(seg ** 2) + 1e-12) / np.sqrt(np.mean(st ** 2) + 1e-12))
    return xfade_cat([x[:a], st, x[b:cut] if cut else x[b:]])


def build(parts):
    pieces = []
    for p in parts:
        if 'pause' in p:
            pieces.append(np.zeros(int(p['pause'] * SR), dtype=np.float32)); continue
        x = load(p['wav'])
        x = stretch_word(x, p['mode'], p.get('diph', False), p.get('extra', 0.5), p.get('part'), p.get('kind')) if p.get('mode') else trim(x)
        pieces.append(x.astype(np.float32))
    out = np.concatenate(pieces)
    return out / max(1.0, float(np.max(np.abs(out))) / 0.95)


# ---------- Planen ----------
def plan_unit(text):
    w = next((m for m in WORD.finditer(text) if RUN.search(m.group())), None)
    if not w: return None
    word = w.group(); r = RUN.search(word)
    base = word[:r.start()] + word[r.start() + 2:]
    final = r.start() + 3 == len(word)
    prefix, suffix = text[:w.start()].strip(), text[w.end():].strip()
    ch = r.group(1).lower()
    if not re.search(r'[aeiouäöüy]', base, re.I):
        src = NOVOWEL.get(base.lower())
        if not src: return None
        wd = {'tts': src[0], 'mode': 'initial', 'part': list(src[1]), 'extra': 0.5}
    else:
        idx = r.start()
        wd = {'tts': base + '.', 'mode': 'final' if final else 'first', 'extra': 0.5,
              'diph': idx > 0 and base[idx - 1:idx + 1].lower() in DIPH}
        if final: wd['kind'] = 'v' if ch in 'aeiouäöüy' else 's' if ch in 'mnlr' else 'f'
    if not prefix and suffix not in ('', '.') and wd['mode'] == 'first':
        parts = [{**wd, 'tts': f'{base} {suffix}'}]  # „Naaase klingt komisch.“ in einem Zug
    else:
        parts = ([{'tts': prefix}, {'pause': 0.22}] if prefix else []) + [wd] + ([{'pause': 0.08}, {'tts': suffix}] if suffix not in ('', '.') else [])
    return {'text': text, 'word': word, 'ref_tts': wd['tts'] if wd['mode'] != 'initial' else None, 'parts': parts}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('mode', choices=['plan', 'build'])
    ap.add_argument('--jobs'); ap.add_argument('--work', required=True)
    ap.add_argument('--take', default=None, help='Take erzwingen (a/b), sonst laut base-asr.json')
    ap.add_argument('--force', action='store_true')
    a = ap.parse_args()
    os.makedirs(a.work, exist_ok=True)
    if a.mode == 'plan':
        units, takes = [], {}
        for text, out in json.load(open(a.jobs, encoding='utf-8')):
            u = plan_unit(text)
            if not u: print('nicht dehnbar (übersprungen):', text, file=sys.stderr); continue
            u['out'] = out
            for p in u['parts']:
                if 'tts' in p and p['tts'] not in takes:
                    h = f'{len(takes):04d}'
                    takes[p['tts']] = [os.path.join(os.path.abspath(a.work), 'base', f'{h}_{k}.wav') for k in 'ab']
            units.append(u)
        json.dump([[t, p] for t, ps in takes.items() for p in ps], open(os.path.join(a.work, 'base-jobs.json'), 'w'), ensure_ascii=False)
        json.dump({'units': units, 'takes': takes}, open(os.path.join(a.work, 'units.json'), 'w'), ensure_ascii=False, indent=1)
        print(f'{len(units)} Sätze, {len(takes)} normale Texte ({2 * len(takes)} Takes) → {a.work}/base-jobs.json')
        return
    d = json.load(open(os.path.join(a.work, 'units.json'), encoding='utf-8'))
    asr = {}
    f = os.path.join(a.work, 'base-asr.json')
    if os.path.exists(f): asr = {r['wav']: r for r in json.load(open(f, encoding='utf-8'))['results']}
    score = lambda p: (asr[p].get('err', 9) + (0.5 if asr[p]['issues'] else 0)) if p in asr else 1
    pick = lambda t: [p for p in d['takes'][t] if p.endswith(f'_{a.take}.wav')][0] if a.take else min(d['takes'][t], key=score)
    check = []
    for u in d['units']:
        if os.path.exists(u['out']) and not a.force: continue
        parts = [p if 'pause' in p else {**p, 'wav': pick(p['tts'])} for p in u['parts']]
        os.makedirs(os.path.dirname(os.path.abspath(u['out'])), exist_ok=True)
        sf.write(u['out'], build(parts), SR)
        check.append([u['text'], u['out'], pick(u['ref_tts']) if u['ref_tts'] and len(u['parts']) == 1 and u['parts'][0]['tts'] == u['ref_tts'] else ''])
    json.dump(check, open(os.path.join(a.work, 'check-jobs.json'), 'w'), ensure_ascii=False)
    print(f'{len(check)} gedehnte Aufnahmen gebaut → prüfen: python3 tools/voice-asr.py --jobs {a.work}/check-jobs.json')


if __name__ == '__main__':
    main()
