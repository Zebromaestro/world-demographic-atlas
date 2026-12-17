"""Record the Japanese course's fallback audio clips with Kokoro-82M, for devices that have no Japanese voice.

    node build/japanese/clip_list.js > clips.json
    python build/japanese/record_clips.py clips.json MODEL_DIR

MODEL_DIR holds kokoro-v1.0.int8.onnx and voices-v1.0.bin (Apache 2.0; from the kokoro-onnx releases on GitHub).
Needs: pip install kokoro-onnx "misaki[ja]" pyopenjtalk-plus soundfile, and ffmpeg.
Clips go to docs/projects/japanese/audio/<hash>.mp3 (mono, 24 kHz, 32 kbps); existing clips are kept, clips no longer
used are removed, and js/data/clips.js is rewritten with the list of clips. Voices: jf_alpha (female) and jm_kumo (male).
The text is first read with OpenJTalk, whose readings check_readings.py compares with the course romaji: misaki's own
reader gets common words wrong (私 as watakushi, 明日 as asu, 曜日 as yōhi)."""
import io, json, os, pathlib, subprocess, sys
import pyopenjtalk
import soundfile as sf
from kokoro_onnx import Kokoro
from misaki import ja

ROOT = pathlib.Path(__file__).resolve().parents[2] / 'docs/projects/japanese'
OUT = ROOT / 'audio'
VOICE = {'f': 'jf_alpha', 'm': 'jm_kumo'}

items = json.load(open(sys.argv[1]))
model = pathlib.Path(sys.argv[2])
OUT.mkdir(exist_ok=True)
g2p = ja.JAG2P()
kokoro = Kokoro(str(model / 'kokoro-v1.0.int8.onnx'), str(model / 'voices-v1.0.bin'))
made = 0
for n, it in enumerate(items):
    path = OUT / (it['h'] + '.mp3')
    if path.exists():
        continue
    kana = pyopenjtalk.g2p(it['say'], kana=True)
    r = g2p(kana)
    phonemes = r[0] if isinstance(r, tuple) else r
    audio, rate = kokoro.create(phonemes, voice=VOICE[it['v']], speed=0.95, lang='ja', is_phonemes=True)
    wav = io.BytesIO()
    sf.write(wav, audio, rate, format='WAV')
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'wav', '-i', 'pipe:0', '-ac', '1', '-ar', '24000',
                    '-codec:a', 'libmp3lame', '-b:a', '32k', str(path)], input=wav.getvalue(), check=True)
    made += 1
    if made % 100 == 0:
        print(made, 'recorded', flush=True)
wanted = {it['h'] for it in items}
for f in OUT.glob('*.mp3'):
    if f.stem not in wanted:
        f.unlink()
have = sorted(f.stem for f in OUT.glob('*.mp3'))
(ROOT / 'js/data/clips.js').write_text(
    '/* Recorded audio clips (audio/<name>.mp3): written by build/japanese/record_clips.py. A name is the FNV-1a hash of\n'
    '   "voice|text" (see JP.fnv in core.js); the page plays a clip only when its name is listed here. */\n'
    "window.JP = window.JP || {};\nJP.CLIPS = '" + ' '.join(have) + "';\n", encoding='utf-8')
print('recorded', made, '· clips', len(have))
