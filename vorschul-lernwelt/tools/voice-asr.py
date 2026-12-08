#!/usr/bin/env python3
"""Prüft neue Sprachaufnahmen, bevor sie in die App kommen.

1) Plausibilität (immer, ohne Zusatzpakete): Datei fehlt/leer, fast nur Stille,
   Dauer passt nicht zur Textlänge (Pocket TTS spricht etwa 12–16 Zeichen/s),
   lange Pausen mitten im Satz, Übersteuerung (Clipping).
2) Spracherkennung (wenn faster-whisper installiert ist: pip install faster-whisper):
   jede WAV wird auf Deutsch transkribiert und mit dem Text verglichen.
   Normalisiert werden Groß/klein, Satzzeichen, Bindestriche, ß/ss und Zahlen
   (5 → fünf). Gemeldet wird, wenn die Abweichung zu groß ist: Wortfehlerrate
   (bei kurzen Texten bis 3 Wörtern die Zeichenfehlerrate) über --max-err (0.35).

Aufruf:
  python3 tools/voice-asr.py --jobs jobs.json [--model small] [--max-err 0.35] [--json bericht.json]
  python3 tools/voice-asr.py --jobs jobs.json --no-asr        # nur Plausibilität
jobs.json wie bei tts_generate.py: [["Text", "pfad.wav"], ...]
Gedehnte Wörter („Mooond“, „Hör mal: Huuut.“ – ein Buchstabe 3× hintereinander):
  verglichen wird ohne Buchstaben-Wiederholungen (Mooond ≙ Mond). Steht als drittes
  Element die WAV des normal gesprochenen Worts dabei (["Mooond", "a.wav", "mond.wav"]),
  muss die gedehnte Aufnahme mindestens --min-stretch (1,4) mal so lang sein.
Das Modell (Standard „small“, ≈ 0,5 GB) lädt beim ersten Mal von Hugging Face.
Exit-Code 1, wenn etwas auffällt – auffällige Sätze neu erzeugen (WAV löschen,
tts_generate.py erneut starten; ggf. Text fürs Sprachmodell umformulieren) und erneut prüfen.
"""
import argparse, json, os, re, subprocess, sys

import numpy as np
import soundfile as sf

p = argparse.ArgumentParser()
p.add_argument('--jobs', required=True)
p.add_argument('--model', default='small')
p.add_argument('--max-err', type=float, default=0.35)
p.add_argument('--json', default=None, help='Bericht als JSON schreiben')
p.add_argument('--no-asr', action='store_true', help='nur Plausibilitätsprüfung')
p.add_argument('--all', action='store_true', help='auch unauffällige Sätze ausgeben')
p.add_argument('--min-stretch', type=float, default=1.4, help='gedehnt : normal (Sprechdauer), wenn die normale WAV angegeben ist')
a = p.parse_args()

ONES = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf',
        'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn']
TENS = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig']


def num_word(n):
    """Wie V.numWord in js/core/voice.js (0–100)."""
    if n < 20: return ONES[n]
    if n < 100:
        o, t = n % 10, TENS[n // 10]
        return (('ein' if o == 1 else ONES[o]) + 'und' + t) if o else t
    if n == 100: return 'hundert'
    return str(n)


def norm(text):
    t = text.lower()
    t = re.sub(r'\d+', lambda m: ' ' + num_word(int(m.group())) + ' ', t)
    t = t.replace('ß', 'ss').replace('-', ' ').replace('–', ' ')
    t = re.sub(r"[^a-zäöü0-9 ]+", ' ', t)
    return t.split()


def lev(x, y):
    prev = list(range(len(y) + 1))
    for i, xi in enumerate(x, 1):
        cur = [i]
        for j, yj in enumerate(y, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (xi != yj)))
        prev = cur
    return prev[-1]


STRETCHED = re.compile(r'([a-zäöüß])\1\1', re.I)


def collapse(words):
    return [re.sub(r'(.)\1+', r'\1', w) for w in words]


def error_rate(ref, hyp):
    r, h = norm(ref), norm(hyp)
    if STRETCHED.search(ref):  # gedehnt: Mooond ≙ Mond ≙ Moond
        r, h = collapse(r), collapse(h)
    if len(r) <= 3:  # kurze Texte: Zeichenfehler (ein falsches Wort wäre sonst gleich 33–100 %)
        rs, hs = ' '.join(r), ' '.join(h)
        return lev(rs, hs) / max(1, len(rs)), 'CER'
    return lev(r, h) / max(1, len(r)), 'WER'


def speech_secs(wav):
    """Sprechdauer ohne Stille vorn/hinten (20-ms-Fenster über −45 dB relativ zur Spitze)."""
    x, sr = sf.read(wav, dtype='float32', always_2d=True)
    x = x.mean(axis=1)
    win = max(1, int(sr * 0.02)); n = len(x) // win
    if not n: return len(x) / sr
    rms = np.sqrt(np.mean(x[: n * win].reshape(n, win) ** 2, axis=1))
    idx = np.flatnonzero(rms > max(float(np.max(np.abs(x))), 1e-6) * 10 ** (-45 / 20))
    return (idx[-1] - idx[0] + 1) * 0.02 if len(idx) else 0.0


def plausibility(text, wav):
    issues = []
    if not os.path.exists(wav) or os.path.getsize(wav) < 100:
        return ['Datei fehlt oder ist leer'], None
    x, sr = sf.read(wav, dtype='float32', always_2d=True)
    x = x.mean(axis=1)
    dur = len(x) / sr
    if dur < 0.15:
        return [f'zu kurz ({dur:.2f} s)'], dur
    peak = float(np.max(np.abs(x)))
    if peak < 0.01:
        issues.append(f'fast nur Stille (Spitze {peak:.4f})')
    clip = float(np.mean(np.abs(x) >= 0.999))
    if clip > 0.001:
        issues.append(f'Übersteuerung ({clip * 100:.2f} % der Werte am Anschlag)')
    # Pausen: 20-ms-Fenster unter −45 dB relativ zur Spitze
    win = max(1, int(sr * 0.02))
    n = len(x) // win
    if n:
        rms = np.sqrt(np.mean(x[: n * win].reshape(n, win) ** 2, axis=1))
        voiced = rms > max(peak, 1e-6) * 10 ** (-45 / 20)
        idx = np.flatnonzero(voiced)
        if len(idx):
            inner = voiced[idx[0]: idx[-1] + 1]
            longest = cur = 0
            for v in inner:
                cur = 0 if v else cur + 1
                longest = max(longest, cur)
            if longest * 0.02 > 1.2:
                issues.append(f'lange Pause mitten im Satz ({longest * 0.02:.1f} s)')
            speech = (idx[-1] - idx[0] + 1) * 0.02
        else:
            speech = 0.0
    else:
        speech = dur
    chars = len(re.sub(r'\s+', ' ', text).strip())
    expect = chars / 14.0
    if speech < 0.35 * expect - 0.2:
        issues.append(f'zu kurz für den Text ({speech:.1f} s Sprache, erwartet ≈ {expect:.1f} s)')
    if speech > 2.5 * expect + 1.0:
        issues.append(f'zu lang für den Text ({speech:.1f} s Sprache, erwartet ≈ {expect:.1f} s)')
    return issues, dur


def load16k(wav):
    """WAV → Mono float32 mit 16 kHz (per ffmpeg; umgeht PyAV-Versionsprobleme von faster-whisper)."""
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', wav, '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


jobs = json.load(open(a.jobs, encoding='utf-8'))
model = None
asr_note = ''
if not a.no_asr:
    try:
        from faster_whisper import WhisperModel
        model = WhisperModel(a.model, device='cpu', compute_type='int8')
    except Exception as e:  # Paket fehlt oder Modell nicht ladbar
        asr_note = f'Spracherkennung nicht verfügbar ({type(e).__name__}: {e}) – nur Plausibilitätsprüfung.'
        print(asr_note, file=sys.stderr)

report = []
for job in jobs:
    text, wav = job[0], job[1]
    issues, dur = plausibility(text, wav)
    r = {'text': text, 'wav': wav, 'duration': round(dur, 2) if dur else dur, 'issues': issues}
    if len(job) > 2 and job[2] and dur and os.path.exists(job[2]):
        ratio = speech_secs(wav) / max(0.05, speech_secs(job[2]))
        r['stretch'] = round(ratio, 2)
        if ratio < a.min_stretch:
            issues.append(f'kaum gedehnt ({ratio:.2f}× so lang wie das normale Wort, mindestens {a.min_stretch}×)')
    if model is not None and dur and dur >= 0.15:
        segs, _ = model.transcribe(load16k(wav), language='de', beam_size=5, vad_filter=False, condition_on_previous_text=False)
        hyp = ' '.join(s.text.strip() for s in segs).strip()
        err, kind = error_rate(text, hyp)
        r.update({'asr': hyp, 'err': round(err, 3), 'metric': kind})
        if err > a.max_err:
            issues.append(f'Spracherkennung weicht ab ({kind} {err:.0%}): „{hyp}“')
    r['ok'] = not issues
    report.append(r)
    if issues or a.all:
        print(('✗ ' if issues else '✓ ') + text + (f'  [{r.get("metric")} {r["err"]:.0%}: „{r["asr"]}“]' if 'asr' in r and not issues else ''))
        for i in issues:
            print('    – ' + i)

bad = [r for r in report if not r['ok']]
print(f'{len(report)} Aufnahmen geprüft ({"mit Spracherkennung „" + a.model + "“" if model else "nur Plausibilität"}): {len(bad)} auffällig.')
if a.json:
    with open(a.json, 'w', encoding='utf-8') as f:
        json.dump({'asr': bool(model), 'model': a.model if model else None, 'note': asr_note, 'max_err': a.max_err, 'results': report}, f, ensure_ascii=False, indent=1)
sys.exit(1 if bad else 0)
