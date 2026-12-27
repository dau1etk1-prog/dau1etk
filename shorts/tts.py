"""Озвучка: python tts.py <папка ролика> <папка голоса piper>. Пишет voice.wav и timing.json."""
import glob, json, sys
import numpy as np, sherpa_onnx, soundfile as sf

proj, vdir = sys.argv[1], sys.argv[2]
GAP, LEAD, TAIL = 0.28, 0.15, 1.3
tts = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(
    vits=sherpa_onnx.OfflineTtsVitsModelConfig(model=glob.glob(f"{vdir}/*.onnx")[0],
        tokens=f"{vdir}/tokens.txt", data_dir=f"{vdir}/espeak-ng-data"), num_threads=4)))
sr = tts.sample_rate
parts, t, timing = [np.zeros(int(LEAD * sr))], LEAD, []
for line in json.load(open(f"{proj}/script.json")):
    a = np.array(tts.generate(line["say"], sid=0, speed=1.08).samples)
    loud = np.where(np.abs(a) > 0.01)[0]
    a = a[max(0, loud[0] - 400): loud[-1] + 1200]
    d = len(a) / sr
    timing.append({**line, "start": round(t, 3), "end": round(t + d, 3)})
    parts += [a, np.zeros(int(GAP * sr))]
    t += d + GAP
parts.append(np.zeros(int(TAIL * sr)))
wav = np.concatenate(parts)
sf.write(f"{proj}/voice.wav", wav, sr)
json.dump({"duration": round(len(wav) / sr, 3), "lines": timing}, open(f"{proj}/timing.json", "w"), ensure_ascii=False, indent=1)
print(len(wav) / sr)
for x in timing: print(x["id"], x["start"], x["end"])
