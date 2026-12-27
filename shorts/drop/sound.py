"""Синтез музыки и эффектов + голос -> mix.wav. Чужих звуков нет. Моменты совпадают с main.js."""
import json, os
import numpy as np, soundfile as sf
D = os.path.dirname(os.path.abspath(__file__)); sr = 48000
v, sr0 = sf.read(f"{D}/voice.wav"); tm = json.load(open(f"{D}/timing.json"))
n = int(tm["duration"] * sr); t = np.arange(n) / sr
v = np.interp(t, np.arange(len(v)) / sr0, v); v /= abs(v).max()
L = {l["id"]: l for l in tm["lines"]}; K = {k: l["start"] - .14 for k, l in L.items()}
click, light = L["socket"]["end"] - .42, L["socket"]["end"] + .32
rng = np.random.default_rng(3); m = np.zeros(n)
def add(at, s, g):
    i = max(0, int(at * sr)); s = s[: max(0, n - i)]; m[i:i + len(s)] += s * g
ax = lambda d: np.arange(int(d * sr)) / sr
def tone(f, d, dec): x = ax(d); return np.sin(2 * np.pi * f * x) * np.exp(-x * dec) * np.minimum(1, x * 300)
def noise(d, k):
    w = rng.normal(size=int(d * sr)); return np.convolve(w, np.ones(k) / k, "same") * np.sqrt(k)
def env(a, b, f=.15): return np.clip((t - a) / f, 0, 1) * np.clip((b - t) / f, 0, 1)
def whoosh(at, d=.5, g=.1): x = ax(d); add(at - d * .6, noise(d, 10) * np.sin(np.pi * x / d) ** 2, g)
def ding(at, f=880, g=.16): add(at, tone(f, 1.2, 4) + .5 * tone(f * 1.5, 1.2, 5) + .25 * tone(f * 2.01, 1.2, 7), g)
# музыка: бас и арпеджио, плотнее после рождения тока
beat = .25; ch = [[220, 261.6, 329.6], [174.6, 220, 261.6], [130.8, 196, 261.6], [196, 246.9, 293.7]]
for i in range(int(tm["duration"] / beat)):
    at = i * beat; c = ch[(i // 8) % 4]; hot = at > K["birth"]
    if at > light: break
    add(at, tone(c[i % 3] * (2 if i % 6 > 2 else 1), .5, 9), .05 if not hot else .065)
    if i % 2 == 0: add(at, tone(c[0] / 4, .4, 8), .16)
    if at > K["turbine"] and i % 4 == 0: x = ax(.25); add(at, np.sin(2 * np.pi * (45 * x + 5 * (1 - np.exp(-x * 30)))) * np.exp(-x * 14), .28)
    if hot and i % 2: add(at, np.diff(noise(.05, 1), prepend=0) * np.exp(-ax(.05) * 70), .02)
for k in ("pipe", "turbine", "up", "line", "down", "socket"): whoosh(K[k])
# вода
x = ax(.16); add(2.0, np.sin(2 * np.pi * (500 * x + 3200 * x ** 2)) * np.exp(-x * 16), .3); add(2.02, noise(.8, 6) * np.exp(-ax(.8) * 6), .13)
a, b = K["pipe"], K["turbine"]; m += noise(n / sr, 14)[:n] * env(a, b) * (.02 + .07 * np.clip((t - a) / (b - a), 0, 1) ** 2)
m += noise(n / sr, 30)[:n] * env(b, K["birth"], .5) * .035
hit = b + .62; add(hit, tone(52, .9, 5), .5); add(hit, noise(.6, 5) * np.exp(-ax(.6) * 8), .16)
# турбина и генератор: тон растёт вместе с оборотами
f = 30 + 70 * (1 - np.exp(-np.clip(t - hit, 0, None) * .7)); ph = 2 * np.pi * np.cumsum(f) / sr
m += (np.sin(ph) + .5 * np.sin(2 * ph) + .3 * np.sin(3 * ph)) * env(hit, K["up"], .4) * .04
def zap(at, d=.5, g=.1): x = ax(d); add(at, noise(d, 1) * (np.sin(2 * np.pi * 100 * x) > .2) * np.exp(-x * 6), g)
born = b + (K["birth"] - b) + 2.1; zap(born, .7, .12); ding(born, 660)
for a, b in (("up", "line"), ("down", "socket")):
    d = K[b] - K[a]; m += sum(np.sin(2 * np.pi * 100 * k * t) / k for k in (1, 2, 3)) * env(K[a], K[b]) * .03; zap(K[a] + .3, .3, .06)
    ding(K[a] + .56 * d + .1, 990 if a == "up" else 740)
for i in range(4): whoosh(K["line"] + .5 + i * .7, .4, .06)
add(click, noise(.03, 2) * np.exp(-ax(.03) * 150), .5); add(click, tone(180, .12, 40), .4)
for q, fr in enumerate((261.6, 329.6, 392, 523.3, 784)): add(light + q * .045, tone(fr, 3, 1.1), .1)
add(light, tone(65.4, 2, 2), .3)
m[-int(.4 * sr):] *= np.linspace(1, 0, int(.4 * sr))
# музыка тише под голосом
e = np.convolve(np.abs(v), np.ones(4800) / 4800, "same"); duck = 1 - .45 * np.clip(e / .06, 0, 1)
mix = v * .85 + m * duck; sf.write(f"{D}/mix.wav", mix / max(1, abs(mix).max() / .95), sr)
