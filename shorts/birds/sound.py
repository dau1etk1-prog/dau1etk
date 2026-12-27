"""Синтез фона и эффектов + голос -> mix.wav (всё сгенерировано, чужой музыки нет)."""
import json, os
import numpy as np, soundfile as sf
D = os.path.dirname(os.path.abspath(__file__))
v, sr0 = sf.read(f"{D}/voice.wav"); sr = 48000
tm = json.load(open(f"{D}/timing.json")); n = int(tm["duration"] * sr); t = np.arange(n) / sr
v = np.interp(t, np.arange(len(v)) / sr0, v); v /= abs(v).max()
S = {l["id"]: l["start"] - 0.14 for l in tm["lines"]}; S["hook"] = 0
rng = np.random.default_rng(1); m = np.zeros(n)
def add(at, s, g):
    i = int(at * sr); s = s[: max(0, n - i)]; m[i:i + len(s)] += s * g
def tone(f, d, dec): x = np.arange(int(d * sr)) / sr; return np.sin(2 * np.pi * f * x) * np.exp(-x * dec) * np.minimum(1, x * 400)
# тихий пульс: щипковые ноты ля минор
notes = [220, 261.6, 329.6, 440, 329.6, 261.6, 174.6, 220, 261.6, 349.2, 261.6, 220]
for i in range(int(tm["duration"] / 0.3)):
    f = notes[i % len(notes)]; add(i * 0.3, tone(f, .9, 6) + .4 * tone(f * 2, .9, 9), .075)
    if i % 4 == 0: add(i * 0.3, tone(55, .6, 7), .2)
# гул 50 Гц там, где в кадре провод крупно
hum = sum(np.sin(2 * np.pi * 50 * k * t) / k for k in (2, 3, 4, 6))
env = np.zeros(n)
for a, b in (("volts", "rule"), ("feet", "danger")): env[int(S[a] * sr):int(S[b] * sr)] = 1
m += hum * np.convolve(env, np.ones(4800) / 4800, "same") * .025
def pop(at): add(at, tone(620, .18, 28) + .5 * tone(930, .18, 35), .22)
def whoosh(at):
    x = np.arange(int(.3 * sr)) / sr; add(at - .12, np.convolve(rng.normal(size=len(x)), np.ones(12) / 12, "same") * np.sin(np.pi * x / .3) ** 2, .16)
for k in list(S)[1:]: whoosh(S[k])
for k, d in (("hook", .75), ("rule", 1.1), ("feet", .5), ("feet", .75), ("feet", 1.95), ("human", 1.9), ("safety", 1.5), ("safety", 2.75)): pop(S[k] + d)
x = np.arange(int(1.2 * sr)) / sr  # разряд
z = rng.normal(size=len(x)) * (.4 + .6 * (np.sin(2 * np.pi * 100 * x) > 0)) * np.exp(-x * 2.6)
add(S["danger"] + 1.85, z, .22); add(S["danger"] + 1.85, tone(48, 1, 5), .5)
m[-int(.5 * sr):] *= np.linspace(1, 0, int(.5 * sr))
mix = v * .8 + m; sf.write(f"{D}/mix.wav", mix / max(1, abs(mix).max() / .95), sr)
