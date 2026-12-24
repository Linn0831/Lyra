# The song of the page: "Twinkle, Twinkle, Little Star" (melody: Ah! vous dirai-je, maman, 1761) into "Jingle Bells" (1857).
# Both tunes are in the public domain; the arrangement and every sound here are made by this script, with no samples and no recordings.
#   python3 song.py OUTDIR   ->  OUTDIR/twinkle.wav, OUTDIR/song.json (sections, chords, kicks, the melody's notes: what the picture follows)
import json, sys
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 44100
BPM = 160.0
B = 60 / BPM            # a beat
BAR = 4 * B
rng = np.random.default_rng(1224)

# ---------- the form, in bars
FORM = [('intro', 2), ('star', 16), ('build', 4), ('chorus', 16), ('ride', 16), ('hush', 8), ('build2', 4), ('final', 16), ('outro', 8)]
START, n = {}, 0
for k, b in FORM:
    START[k] = n; n += b
BARS = n
LEN = int((BARS * BAR + 4.5) * SR)
bar = lambda sec, b=0, beat=0: (START[sec] + b) * BAR + beat * B

bus = {k: np.zeros((LEN, 2), np.float64) for k in ('bell', 'lead', 'chord', 'pad', 'bass', 'drum', 'sleigh', 'fx')}
send = {k: np.zeros((LEN, 2), np.float64) for k in ('rev', 'dly')}
notes, kicks, claps = [], [], []

hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def filt(x, kind, f, order=2):
    return sosfilt(butter(order, np.array(f) / (SR / 2), kind, output='sos'), x, axis=0)
def put(name, t, x, gain=1.0, pan=0.0, rev=0.0, dly=0.0):
    if x.ndim == 1:
        a = (pan + 1) * np.pi / 4
        x = np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.2
    i = int(round(t * SR)); e = min(LEN, i + len(x))
    if e <= i or i < 0: return
    x = x[:e - i] * gain
    bus[name][i:e] += x
    if rev: send['rev'][i:e] += x * rev
    if dly: send['dly'][i:e] += x * dly
def tail(x, ms=12):
    k = min(len(x), int(ms * SR / 1000)); x[-k:] *= np.linspace(1, 0, k) if x.ndim == 1 else np.linspace(1, 0, k)[:, None]; return x

# ---------- the sounds
memo = {}
def cached(f):
    def g(*a):
        k = (f.__name__,) + a
        if k not in memo: memo[k] = f(*a)
        return memo[k]
    return g
@cached
def box(m, d=2.6):   # a music box tine: a pure tone, a soft octave, a quick glassy knock
    t = np.arange(int(d * SR)) / SR; f = hz(m); dk = 2.0 * (f / 520) ** 0.35
    x = np.exp(-t * dk) * np.sin(2 * np.pi * f * t) + .30 * np.exp(-t * dk * 1.9) * np.sin(2 * np.pi * 2.001 * f * t)
    x += .16 * np.exp(-t * 7) * np.sin(2 * np.pi * 3.0 * f * t) + .11 * np.exp(-t * 16) * np.sin(2 * np.pi * min(6.27 * f, 13000) * t)
    x += .05 * np.exp(-t * 90) * filt(rng.standard_normal(len(t)), 'bandpass', [2500, 7000])
    return tail(x * np.minimum(1, t / .0015), 40)
@cached
def glock(m, d=1.9):   # a glockenspiel bar, brighter than the box
    t = np.arange(int(d * SR)) / SR; f = hz(m)
    x = np.exp(-t * 3.0) * np.sin(2 * np.pi * f * t) + .22 * np.exp(-t * 6) * np.sin(2 * np.pi * 2.0 * f * t)
    x += .24 * np.exp(-t * 11) * np.sin(2 * np.pi * min(2.756 * f, 14000) * t) + .09 * np.exp(-t * 26) * np.sin(2 * np.pi * min(5.404 * f, 15000) * t)
    return tail(x * np.minimum(1, t / .001), 40)
def saws(f, n, voices, spread, seed):   # a few detuned band-limited saws, stereo
    r = np.random.default_rng(seed); t = np.arange(n) / SR; out = np.zeros((n, 2)); K = min(28, int(9000 / f))
    for v in range(voices):
        u = (v / (voices - 1) * 2 - 1) if voices > 1 else 0; ff = f * 2 ** (u * spread / 1200); p0 = r.random(); ph = 2 * np.pi * (ff * t + p0); y = np.zeros(n)
        for k in range(1, K + 1): y += np.sin(k * ph) / k * np.exp(-(k / K) ** 2 * 1.2)
        a = (u * .8 + 1) * np.pi / 4; out[:, 0] += y * np.cos(a); out[:, 1] += y * np.sin(a)
    return out / voices ** .6
@cached
def chordtone(m, ms, cut):   # one voice of the chorus chords
    n = int(ms / 1000 * SR); x = saws(hz(m), n, 5, 15, m); t = np.arange(n) / SR
    env = np.minimum(1, t / .006) * (.62 + .38 * np.exp(-t * 9)) * np.minimum(1, (n / SR - t) / .03)
    return filt(x * env[:, None], 'lowpass', cut)
@cached
def padtone(m, ms):   # strings, far away
    n = int(ms / 1000 * SR) + int(.9 * SR); x = saws(hz(m), n, 4, 11, m + 500); t = np.arange(n) / SR; d = ms / 1000
    env = np.minimum(1, t / .55) ** 1.4 * np.where(t < d, 1, np.exp(-(t - d) * 5))
    return tail(filt(x * env[:, None], 'lowpass', 1500), 60)
@cached
def choir(m, ms):   # a soft "ooh"
    n = int(ms / 1000 * SR) + int(.7 * SR); t = np.arange(n) / SR; d = ms / 1000; out = np.zeros((n, 2)); f = hz(m)
    for v in range(4):
        vib = 1 + .0035 * np.sin(2 * np.pi * (4.7 + .3 * v) * t + v * 2) * np.minimum(1, t / .5); ph = 2 * np.pi * np.cumsum(f * 2 ** ((v - 1.5) * 5 / 1200) * vib) / SR
        y = np.sin(ph) + .34 * np.sin(2 * ph) + .10 * np.sin(3 * ph) + .04 * np.sin(4 * ph); a = ((v - 1.5) / 2 + 1) * np.pi / 4
        out[:, 0] += y * np.cos(a); out[:, 1] += y * np.sin(a)
    env = np.minimum(1, t / .22) ** 1.2 * np.where(t < d, 1, np.exp(-(t - d) * 6))
    return tail(out * env[:, None] / 4, 60)
@cached
def lead(m, ms):   # the chorus tune: a round, slightly wobbling whistle-synth
    n = int(ms / 1000 * SR) + int(.12 * SR); t = np.arange(n) / SR; d = ms / 1000; f = hz(m)
    vib = 1 + .0045 * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - .12) / .2, 0, 1); glide = 2 ** (-.7 * np.exp(-t * 70) / 12); out = np.zeros((n, 2))
    for v, (det, pan) in enumerate([(-7, -.6), (0, 0), (7, .6)]):
        ph = 2 * np.pi * np.cumsum(f * 2 ** (det / 1200) * vib * glide) / SR + v
        y = np.sin(ph) + .30 * np.sin(2 * ph) + .28 * np.sin(3 * ph) + .10 * np.sin(4 * ph) + .11 * np.sin(5 * ph) + .05 * np.sin(7 * ph)
        a = (pan + 1) * np.pi / 4; out[:, 0] += y * np.cos(a); out[:, 1] += y * np.sin(a)
    env = np.minimum(1, t / .008) * (.72 + .28 * np.exp(-t * 7)) * np.where(t < d, 1, np.exp(-(t - d) * 40))
    return tail(filt(out * env[:, None] / 2, 'lowpass', 6500))
@cached
def pluck(m):   # a small wooden pluck (a toy marimba)
    t = np.arange(int(.7 * SR)) / SR; f = hz(m)
    x = np.exp(-t * 8) * np.sin(2 * np.pi * f * t) + .35 * np.exp(-t * 20) * np.sin(2 * np.pi * 3.93 * f * t) + .10 * np.exp(-t * 40) * np.sin(2 * np.pi * min(9.2 * f, 12000) * t)
    return tail(x * np.minimum(1, t / .0012), 40)
@cached
def basstone(m, ms):
    n = int(ms / 1000 * SR); t = np.arange(n) / SR; f = hz(m)
    x = np.sin(2 * np.pi * f * t) + .42 * np.sin(4 * np.pi * f * t) * np.exp(-t * 4) + .20 * np.sin(6 * np.pi * f * t) * np.exp(-t * 7) + .08 * np.sin(8 * np.pi * f * t) * np.exp(-t * 9)
    return x * np.minimum(1, t / .006) * np.minimum(1, (n / SR - t) / .025) * (.75 + .25 * np.exp(-t * 6))
@cached
def kick(soft):
    t = np.arange(int(.32 * SR)) / SR; f = 47 + 105 * np.exp(-t * 34) + 60 * np.exp(-t * 160); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * (11 if not soft else 14))
    x += .10 * np.exp(-t * 300) * rng.standard_normal(len(t)); return tail(np.tanh(x * 1.25) * np.minimum(1, t / .001))
@cached
def clap():
    t = np.arange(int(.3 * SR)) / SR; e = sum(np.where(t >= d, np.exp(-(t - d) * 160), 0) for d in (0, .010, .021)) * .5 + np.where(t >= .028, np.exp(-(t - .028) * 21), 0)
    a = filt(rng.standard_normal((len(t), 2)), 'bandpass', [900, 7500]); return tail(a * e[:, None] * .5)
@cached
def snare():
    t = np.arange(int(.16 * SR)) / SR; a = filt(rng.standard_normal((len(t), 2)), 'bandpass', [1200, 9000]) * np.exp(-t * 34)[:, None] * .5
    return tail(a + (np.sin(2 * np.pi * 205 * t) * np.exp(-t * 40) * .35)[:, None])
@cached
def hat(v):
    t = np.arange(int(.09 * SR)) / SR; return tail(filt(rng.standard_normal((len(t), 2)), 'highpass', 8200) * np.exp(-t * (60 + 6 * v))[:, None] * .4)
@cached
def jingle(v):   # a shake of sleigh bells: many small high bells, not quite together
    r = np.random.default_rng(700 + v); t = np.arange(int(.42 * SR)) / SR; out = np.zeros((len(t), 2))
    for i in range(34):
        f = r.uniform(3800, 9800) * (1 if i % 4 else .72); d0 = r.uniform(0, .034) + (.055 if i % 3 == 0 else 0); a = (r.uniform(-.8, .8) + 1) * np.pi / 4
        y = np.where(t >= d0, np.exp(-(t - d0) * r.uniform(12, 30)), 0) * np.sin(2 * np.pi * f * t + r.uniform(0, 6)) * r.uniform(.3, 1)
        out[:, 0] += y * np.cos(a); out[:, 1] += y * np.sin(a)
    return tail(out / 9)
def chimes(t0, dur, lo=84, hi=108, up=False, gain=.05):   # a run of tiny chimes
    sc = [m for m in range(lo, hi + 1) if (m - KEY) % 12 in (0, 2, 4, 7, 9)]; sc = sc if up else sc[::-1]
    for i, m in enumerate(sc): put('fx', t0 + dur * (i / len(sc)) ** .9, box(m, 1.6), gain * (.7 + .3 * rng.random()), np.sin(i * 1.7) * .7, .7, .2)
def riser(t0, d, gain=.12):
    n = int(d * SR); u = np.arange(n) / n; x = rng.standard_normal((n, 2)); y = np.zeros_like(x); step = 2048
    for k in range(4): y += filt(x, 'bandpass', [600 * 2 ** k, 900 * 2 ** k]) * np.exp(-((u * 4.2 - k) / .9) ** 2)[:, None] * 1.4
    put('fx', t0, tail(y * (u ** 2)[:, None]), gain, 0, .4)
def boom(t0, gain=.5):
    t = np.arange(int(1.6 * SR)) / SR; put('fx', t0, tail(np.sin(2 * np.pi * np.cumsum(36 + 40 * np.exp(-t * 14)) / SR) * np.exp(-t * 3.4)), gain)
    c = filt(rng.standard_normal((int(2.6 * SR), 2)), 'highpass', 3800); tt = np.arange(len(c)) / SR; put('fx', t0, tail(c * np.exp(-tt * 2.6)[:, None], 60), gain * .11, 0, .5)

# ---------- writing it down
KEY = 60
def mel(t, m, d, v=1.0, kind='star'): notes.append([round(t, 4), int(m), round(d, 3), round(v, 2), kind])
def tune(sec, b0, text, unit, inst, key=0, kind='bells'):   # "E4:1 E4:1 G4:2 -:1": pitch and length in units
    names = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}; t = bar(sec, b0)
    for w in text.split():
        p, _, d = w.partition(':'); d = float(d or 1) * unit
        if p != '-':
            m = 12 * (int(p[-1]) + 1) + names[p[0]] + (1 if '#' in p else 0) + key; inst(t, m, d); mel(t, m, d, 1, kind)
        t += d
CH = {'C': [0, 4, 7], 'C9': [0, 4, 7, 14], 'Cmaj7': [0, 4, 7, 11], 'C/E': [0, 4, 7], 'C7': [0, 4, 7, 10], 'Em7': [4, 7, 11, 14], 'F': [5, 9, 12], 'Fmaj7': [5, 9, 12, 16], 'Fm6': [5, 8, 12, 14], 'Dm7': [2, 5, 9, 12], 'Dm9': [2, 5, 9, 12, 16],
      'D7': [2, 6, 9, 12], 'Am7': [9, 12, 16, 19], 'G': [7, 11, 14], 'G7': [7, 11, 14, 17], 'Gsus': [7, 12, 14, 17], 'G/B': [7, 11, 14], 'A7sus': [9, 14, 16, 19], 'A7': [9, 13, 16, 19]}
LOW = {'C/E': 4, 'G/B': 11}
def voice(c, key, lo, k=4):   # the chord's notes folded into the octave above lo
    s = sorted({lo + ((60 + p + key - lo) % 12) for p in CH[c]}); return s[:k] if len(s) > k else s
root = lambda c, key: 36 + ((LOW.get(c, CH[c][0]) + key) % 12)
chords = []
def pads(sec, b0, seq, key=0, gain=.05, each=1, top=True):
    for i, c in enumerate(seq):
        t = bar(sec, b0 + i * each); chords.append([round(t, 4), c, key])
        for j, m in enumerate(voice(c, key, 55)): put('pad', t, padtone(m, int(BAR * each * 1000)), gain, 0, .5)
        put('bass', t, basstone(root(c, key) + (12 if root(c, key) < 40 else 0), int(BAR * each * 990)), gain * 1.9)

# the opening: a few chimes out of the dark
KEY = 60
for i, m in enumerate([84, 91, 88, 96, 91, 100, 96, 103]): put('bell', bar('intro', 0, i), box(m), .085 * (.5 + .5 * i / 7), (-1) ** i * .4, .8, .35)
# Twinkle, twinkle: the box alone, two of our beats to each of its notes
def boxline(t, m, d): put('bell', t, box(m), .27, .05, .5, .22); put('bell', t + .004, box(m + 12), .055, -.3, .6, .2)
A1 = 'C5 C5 G5 G5 A5 A5 G5:2 F5 F5 E5 E5 D5 D5 C5:2'; B1 = 'G5 G5 F5 F5 E5 E5 D5:2 G5 G5 F5 F5 E5 E5 D5:2'
tune('star', 0, A1, 2 * B, boxline, 0, 'star'); tune('star', 8, B1, 2 * B, boxline, 0, 'star')
SA = ['C9', 'Em7', 'Fmaj7', 'C/E', 'Dm9', 'Am7', 'Gsus', 'C9']; SB = ['C/E', 'Dm7', 'Cmaj7', 'G/B', 'Am7', 'Fm6', 'C/E', 'G7']
def boxchords(sec, b0, seq, key, gain, pat=(0, 1, 2, 3, 2, 3, 1, 2)):   # the box's own broken chords under the tune
    for i, c in enumerate(seq):
        v = voice(c, key, 60); v = v + [v[0] + 12]
        for k, p in enumerate(pat): put('bell', bar(sec, b0 + i, k * .5), box(v[p % len(v)], 1.6), gain * (1.15 if k == 0 else .8 + .2 * rng.random()), np.sin(k * 1.3 + i) * .55, .55, .12)
boxchords('star', 0, SA, 0, .062); boxchords('star', 8, SB, 0, .070)
pads('star', 0, SA, 0, .016); pads('star', 8, SB, 0, .038)
for i in range(8):   # from the second half: sleigh bells, far off, and a slow heartbeat
    for k in range(8): put('sleigh', bar('star', 8 + i, k * .5), jingle(k % 4), (.055 if k % 2 == 0 else .030) * (.35 + .65 * i / 7), 0, .5)
    if i >= 4: t = bar('star', 8 + i); put('drum', t, kick(1), .34); kicks.append(t)
    for j, m in enumerate(voice(SB[i], 0, 67, 3)): put('pad', bar('star', 8 + i), choir(m, int(BAR * 980)), .030, 0, .7)

def build(sec, key, seq):   # twice as fast now, and quicker drums under it
    q = 'C5 C5 G5 G5 A5 A5 G5:2 F5 F5 E5 E5 D5 D5 D5 -'
    def both(t, m, d): put('bell', t, box(m), .24, 0, .45, .15); put('bell', t, glock(m + 12), .07, .2, .5, .15); put('lead', t, lead(m, int(d * 900)), .035, 0, .3)
    tune(sec, 0, q, B, both, key, 'star')
    pads(sec, 0, seq, key, .036)
    for i in range(4):
        for k in range(8 if i < 3 else 6): put('sleigh', bar(sec, i, k * .5), jingle(k % 4), .06 + .05 * i / 3, 0, .35)
        for k in range(4 if i < 3 else 3): t = bar(sec, i, k); put('drum', t, kick(1), .38 + .05 * i); kicks.append(t)
        steps = [4, 4, 8, 12][i]; 
        for k in range(steps): put('drum', bar(sec, i, k * (4 / [4, 4, 8, 16][i])), snare(), (.05 + .16 * ((i + k / steps) / 4) ** 1.5), (.2 if k % 2 else -.2), .25)
    riser(bar(sec, 0), 3.75 * BAR, .10); chimes(bar(sec, 3, 1.5), 1.6 * B, 84, 103, True, .035)
    put('sleigh', bar(sec, 3, 3), jingle(1), .16, 0, .5); put('sleigh', bar(sec, 3, 3.5), jingle(2), .13, 0, .5)
build('build', 0, ['C/E', 'Fmaj7', 'Dm7', 'G7'])

# Jingle bells: all of it at once
J = ('E5 E5 E5:2 E5 E5 E5:2 E5 G5 C5:1.5 D5:.5 E5:4 F5 F5 F5:1.5 F5:.5 F5 E5 E5 E5:.5 E5:.5 E5 D5 D5 E5 D5:2 G5:2 '
     'E5 E5 E5:2 E5 E5 E5:2 E5 G5 C5:1.5 D5:.5 E5:4 F5 F5 F5:1.5 F5:.5 F5 E5 E5 E5:.5 E5:.5 G5 G5 F5 D5 C5:4')
JC = ['C', 'C/E', 'Am7', 'C7', 'Fmaj7', 'C/E', 'D7', 'G7', 'C', 'C/E', 'Am7', 'C7', ('F', 'Fm6'), 'C/E', ('Dm7', 'G7'), 'C']
def chorus(sec, key, big):
    def L(t, m, d):
        put('lead', t, lead(m, int(d * 900)), .125, 0, .22, .10); put('bell', t, glock(m + 12), .105, .1, .4, .16); put('bell', t, box(m), .10, -.1, .3)
        if big: put('lead', t, lead(m + 12, int(d * 880)), .030, .3, .35, .1)
    tune(sec, 0, J, B, L, key)
    for i, c in enumerate(JC):
        for h, (cc, t, beats) in enumerate([(c, bar(sec, i), 4)] if isinstance(c, str) else [(c[0], bar(sec, i), 2), (c[1], bar(sec, i, 2), 2)]):
            chords.append([round(t, 4), cc, key]); v = voice(cc, key, 57); r = root(cc, key)
            hits = [(0, 1.4), (1.5, .45), (2, .9), (3, .45), (3.5, .45)] if beats == 4 else [(0, .9), (1, .45), (1.5, .45)]
            for bt, ln in hits:
                for m in v: put('chord', t + bt * B, chordtone(m, int(ln * B * 1000), 5200 if big else 4400), .040 if bt == 0 else .031, 0, .16)
            for m in v: put('pad', t, padtone(m + 12, int(beats * B * 1000)), .013, 0, .4)
            for k in range(beats * 2): put('bass', t + k * .5 * B, basstone(r + (12 if k % 2 else 0), int(.46 * B * 1000)), .15 if k % 2 == 0 else .10)   # the oom-pah of it
            arp = [x + 12 for x in v] + [v[0] + 24, v[1] + 24]
            for k in range(beats * 2): put('bell', t + k * .5 * B, pluck(arp[(k * 2 + i) % len(arp)]), .045, .6 if k % 2 else -.6, .3, .2)
            if big:
                for j, m in enumerate(voice(cc, key, 69, 3)): put('pad', t, choir(m, int(beats * B * 960)), .042, 0, .5)
        for k in range(4):
            t = bar(sec, i, k)
            if k % 2 == 0: put('drum', t, kick(0), .62); kicks.append(t)
            else: put('drum', t, clap(), .30, 0, .22); claps.append(t)
        if i % 4 == 3: t = bar(sec, i, 3.5); put('drum', t, kick(0), .42); kicks.append(t)
        for k in range(8): put('sleigh', bar(sec, i, k * .5), jingle(k % 4), [.17, .09, .13, .09][k % 4], 0, .16)
        for k in range(8 if not big else 16):
            if big or k % 2: put('drum', bar(sec, i, k * (.5 if not big else .25)), hat(k % 3), .055 if k % 2 else .035, .15)
        if i % 8 == 7: 
            for k in range(6): put('drum', bar(sec, i, 2.5 + k * .25), snare(), .07 + .025 * k, 0, .2)
    boom(bar(sec, 0), .34); boom(bar(sec, 8), .18); chimes(bar(sec, 0), 1.4, 84, 108, False, .045); chimes(bar(sec, 8), 1.4, 84, 108, False, .035)
    if big: # a descant of bells over the last time round
        D = 'G5:2 E5 G5 C6:3 -:1 A5:2 G5:2 A#5:2 C6:2 A5:2 C6:2 G5:2 E5:2 F#5:2 A5:2 B5 C6 D6 B5 G5:2 E5 G5 C6:3 -:1 A5:2 G5:2 A#5:2 C6:2 A5:2 G#5:2 G5:2 C6:2 F5 A5 B5 D6 E6:4'
        names = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}; t = bar(sec, 0)
        for w in D.split():
            p, _, d = w.partition(':'); d = float(d or 1) * B
            if p != '-': put('bell', t, box(12 * (int(p[-1]) + 1) + names[p[0]] + ('#' in p) + key), .060, .45, .6, .3)
            t += d
chorus('chorus', 0, False)

# Dashing through the snow: lighter, on wooden plucks
R = ('G4 E5 D5 C5 G4:3 G4:.5 G4:.5 G4 E5 D5 C5 A4:4 A4 F5 E5 D5 B4:4 G5 G5 F5 D5 E5:4 '
     'G4 E5 D5 C5 G4:3 G4 G4 E5 D5 C5 A4:3 A4 A4 F5 E5 D5 G5 G5 G5 G5 A5 G5 F5 D5 C5:4')
RC = ['C', 'Am7', 'Em7', 'Fmaj7', 'Dm7', 'G7', 'Gsus', 'C', 'C', 'Am7', 'Em7', 'Fmaj7', 'Dm7', 'G', 'G7', 'C']
def rideline(t, m, d): put('bell', t, pluck(m), .30, 0, .3, .16); put('bell', t, box(m + 12, 1.6), .10, .2, .45, .2); put('lead', t, lead(m, int(d * 800)), .030, 0, .3)
tune('ride', 0, R, B, rideline, 0, 'ride')
for i, c in enumerate(RC):
    t = bar('ride', i); chords.append([round(t, 4), c, 0]); v = voice(c, 0, 60); r = root(c, 0) + (12 if root(c, 0) < 40 else 0)
    for bt in (1, 3): 
        for m in v: put('bell', t + bt * B, pluck(m), .075, .35 if bt == 1 else -.35, .3)
    for bt in (0, 2): put('bass', t + bt * B, basstone(r if bt == 0 else r + 7 if r < 45 else r - 5, int(.8 * B * 1000)), .16)
    for m in v: put('pad', t, padtone(m, int(BAR * 1000)), .011 + .008 * (i >= 8), 0, .4)
    for k in range(8): put('sleigh', t + k * .5 * B, jingle(k % 4), [.13, .055, .095, .055][k % 4], 0, .2)
    for k in (0, 2): put('drum', t + k * B, kick(1), .40); kicks.append(t + k * B)
    if i >= 8:
        for k in (1, 3): put('drum', t + k * B, clap(), .13, 0, .3)
        for k in range(4): put('drum', t + (k + .5) * B, hat(1), .04)
        if i % 4 == 3: chimes(t, 1.0, 84, 100, True, .022)
# hush: only the box again, and voices
def hushline(t, m, d): put('bell', t, box(m), .25, 0, .8, .35); put('bell', t + .005, box(m + 12), .05, -.3, .9, .3)
HC = ['C9', 'Em7', 'Fmaj7', 'C/E', 'Dm9', 'Am7', 'Fm6', 'C9']
tune('hush', 0, A1, 2 * B, hushline, 0, 'star'); boxchords('hush', 0, HC, 0, .045); pads('hush', 0, HC, 0, .030)
for i, c in enumerate(HC):
    for m in voice(c, 0, 64, 3): put('pad', bar('hush', i), choir(m, int(BAR * 990)), .050, 0, .8)
boom(bar('hush'), .16)
KEY = 62
build('build2', 2, ['C/E', 'Fmaj7', 'Dm7', 'G7'])
chorus('final', 2, True)
# the end: the box winds down
def endline(t, m, d): put('bell', t, box(m, 3.2), .26, 0, .8, .35); put('bell', t + .005, box(m + 12), .06, .3, .9, .3)
tune('outro', 0, 'F5 F5 E5 E5 D5 D5 C5:2', 2 * B, endline, 2, 'star'); OC = ['Fmaj7', 'C/E', 'Dm7', 'C9']
boxchords('outro', 0, OC, 2, .055); pads('outro', 0, OC, 2, .034)
for i in range(4):
    for k in range(8): put('sleigh', bar('outro', i, k * .5), jingle(k % 4), (.07 if k % 2 == 0 else .035) * (1 - i / 4.2), 0, .5)
t = bar('outro', 4)
for j, m in enumerate([50, 57, 62, 66, 69, 74, 76, 81, 86]): put('bell', t + j * .055, box(m + 12 if m < 60 else m, 4.0), .13 - .006 * j, np.sin(j) * .5, .9, .3)
pads('outro', 4, ['C9'], 2, .034, 2); chimes(t + .5, 2.4, 86, 110, True, .028); put('sleigh', bar('outro', 5, 2), jingle(0), .10, 0, .7)
notes.append([round(t, 4), 74, 4.0, 1, 'star'])

# ---------- the mix
t = np.arange(LEN) / SR; duck = np.ones(LEN)   # the kick leans on the chords, the pads and the bass, as in dance music
for k in kicks:
    i = int(k * SR); m = min(LEN - i, int(.30 * SR)); deep = .55 if START['chorus'] * BAR <= k < START['ride'] * BAR or START['final'] * BAR <= k < START['outro'] * BAR else .25
    u = np.arange(m) / SR; duck[i:i + m] = np.minimum(duck[i:i + m], 1 - deep * np.exp(-u / .085) * np.minimum(1, u / .005))
for k, a in (('chord', 1), ('pad', .8), ('bass', .9)): bus[k] *= (1 - a * (1 - duck))[:, None]
# the room: noise that dies away, darker as it goes
n = int(2.6 * SR); u = np.arange(n) / SR; ir = rng.standard_normal((n, 2)); ir = filt(ir, 'lowpass', 7000) * np.exp(-u * 3.6)[:, None] * .55 + filt(ir, 'lowpass', 2200) * np.exp(-u * 2.2)[:, None] * .6
ir[:int(.018 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(0)); rv = np.stack([fftconvolve(send['rev'][:, c], ir[:, c])[:LEN] for c in (0, 1)], 1); rv = filt(rv, 'highpass', 220)
d = int(.75 * B * SR); dl = np.zeros((LEN, 2)); src = filt(send['dly'], 'bandpass', [350, 6000])
for k in range(1, 6): dl[k * d:] += (src if k % 2 else src[:, ::-1])[:LEN - k * d] * .46 ** k * (np.array([1, .45]) if k % 2 else np.array([.45, 1]))
def ride_level(points):   # a fader moved by hand: (section, level in dB), half a bar to get there
    x, y = [0], [points[0][1]]
    for k, v in points[1:]: s = START[k] * BAR; x += [s - .12 * BAR, s]; y += [y[-1], v]
    return 10 ** (np.interp(t, x, y) / 20)[:, None]
LEVEL = {   # each group's level in the mix, then how it moves with the form
    'bell': (2.0, [('intro', -2), ('star', -6), ('build', -5), ('chorus', -2.5), ('ride', -2), ('hush', -6), ('build2', -5), ('final', -2.5), ('outro', -4)]),
    'lead': (6.5, None), 'chord': (10.5, None), 'pad': (3, [('intro', 0), ('star', -3), ('build', -2), ('chorus', 3), ('ride', 0), ('hush', -7), ('build2', -2), ('final', 1), ('outro', -4)]),
    'bass': (3.5, [('intro', 0), ('star', -3), ('build', -2), ('chorus', 0), ('ride', -1), ('hush', -6), ('build2', -1), ('final', 0), ('outro', -2)]), 'drum': (-1, [('intro', 0), ('star', -3), ('build', -2), ('chorus', 0), ('ride', -1.5), ('hush', 0), ('build2', -2), ('final', 0), ('outro', 0)]), 'sleigh': (14, [('intro', 0), ('star', 0), ('build', -1), ('chorus', 0), ('ride', -1), ('hush', 0), ('build2', -1), ('final', 0), ('outro', 0)]), 'fx': (0, None)}
stem = lambda k: bus[k] * 10 ** (LEVEL[k][0] / 20) * (ride_level(LEVEL[k][1]) if LEVEL[k][1] else 1)
dry = sum(stem(k) for k in LEVEL)
rms = lambda x, a, b: np.sqrt((x[int(a * SR):int(b * SR)] ** 2).mean()) + 1e-9
def under(x, room):   # how far below the dry sound an echo sits, section by section (in dB)
    return x * ride_level([(k, 20 * np.log10(rms(dry, START[k] * BAR, (START[k] + b) * BAR) / rms(x, START[k] * BAR, (START[k] + b) * BAR)) - room[k]) for k, b in FORM])
mix = dry + under(rv, dict(intro=5, star=8, build=11, chorus=15, ride=12, hush=5, build2=11, final=14, outro=6)) + under(dl, dict(intro=10, star=14, build=17, chorus=20, ride=17, hush=12, build2=17, final=19, outro=12))
mix = filt(mix, 'highpass', 28)
# up to level, then a soft ceiling
MASTER = 3.0
mix *= 10 ** (MASTER / 20); print('peak before the ceiling', round(20 * np.log10(np.abs(mix).max()), 2), 'dB')
mix = np.where(np.abs(mix) > .6, np.sign(mix) * (.6 + .4 * np.tanh((np.abs(mix) - .6) / .4 * .8)), mix)   # rounds off the kicks' tips
over = np.maximum(1, np.abs(mix).max(1) / .84); w = int(.004 * SR); from_ = np.lib.stride_tricks.sliding_window_view(np.pad(over, (w, w)), 2 * w + 1).max(1)
gain = 1 / fftconvolve(np.pad(from_, (w, w), 'edge'), np.hanning(2 * w + 1) / np.hanning(2 * w + 1).sum(), 'valid'); mix *= gain[:, None]   # a look-ahead limiter
fade = int(1.8 * SR); mix[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 1.5
out = sys.argv[1] if len(sys.argv) > 1 else '.'
from scipy.io import wavfile
wavfile.write(out + '/twinkle.wav', SR, (np.clip(mix, -1, 1) * 32767).astype(np.int16))
sections = [[k, round(START[k] * BAR, 3), round((START[k] + b) * BAR, 3)] for k, b in FORM]
json.dump({'bpm': BPM, 'len': round(LEN / SR, 3), 'sections': sections, 'notes': sorted(notes), 'kicks': [round(k, 3) for k in sorted(set(kicks))], 'claps': [round(k, 3) for k in claps]}, open(out + '/song.json', 'w'), separators=(',', ':'))
print('length', round(LEN / SR, 1), 's; peak', round(20 * np.log10(np.abs(mix).max()), 2), 'dBFS'); print(sections)
print('each group in the mix, dB rms'); print('        ', *[k.rjust(7) for k, _, _ in sections])
for k in bus: x = stem(k); print(k.ljust(8), *[('%.1f' % (20 * np.log10(rms(x, a, b)))).rjust(7) for _, a, b in sections])
for k, a, b in sections: x = mix[int(a * SR):int(b * SR)]; print(k.ljust(8), 'rms', round(20 * np.log10(np.sqrt((x ** 2).mean())), 1), 'dB, limiter min', round(20 * np.log10(gain[int(a * SR):int(b * SR)].min()), 1))
