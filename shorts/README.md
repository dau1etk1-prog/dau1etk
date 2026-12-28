# Shorts кодом

Каждый ролик лежит в своей папке: `script.json` (текст), `scene.html` (анимация), `sound.py` (звуки), `video.mp4` (результат).

```
pip install "sherpa-onnx<2" soundfile numpy
# голос (CC0): github.com/k2-fsa/sherpa-onnx, релиз tts-models, vits-piper-ru_RU-dmitri-medium
python tts.py birds <папка голоса>     # voice.wav + timing.json
python birds/sound.py                  # mix.wav
node render.js birds                   # video.mp4, нужны playwright, ffmpeg и шрифт Inter
```

Анимация и субтитры подстраиваются под `timing.json`. Поле `cap` задаёт текст субтитров, если он отличается от речи (`112.~сто_двенадцать.`).

## 3D-ролик `drop` (путь капли)

Сцены на three.js лежат в `drop/main.js`, графический движок (PBR, лес, отражения, bloom, объёмный свет, цветокоррекция) в `fx.js`. Перед рендером её нужно собрать:

```
npm install
npx esbuild drop/main.js --bundle --minify --outfile=drop/bundle.js
python tts.py drop <папка голоса> && python drop/sound.py && node render.js drop
```
