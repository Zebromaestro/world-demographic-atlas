# Learning Japanese: build scripts

The course itself is plain hand-written JavaScript in `docs/projects/japanese/js` (data in `js/data`). Nothing needs
building to change the text. These scripts check the Japanese readings and record the fallback audio clips.

1. **Check readings** after editing any Japanese text:
   `node build/japanese/readings.js > /tmp/readings.json && python build/japanese/check_readings.py /tmp/readings.json`
   Fix a wrong reading by correcting the romaji or Japanese, or with a speech-only replacement in `JP.SAY_FIX` (vocab.js).
2. **Record clips** for new or changed sentences:
   `node build/japanese/clip_list.js > /tmp/clips.json && python build/japanese/record_clips.py /tmp/clips.json MODEL_DIR`
   (see the script for the model files and Python packages).
3. Run `python3 build/stamp.py` so browsers fetch the new files.

Audio on the page: the device's own Japanese voice (Web Speech API) by default; the recorded clips when the device has
none, or when the learner picks “Recordings” in Settings. Sentences the builder makes up, and conjugated forms in the
word library, only use the device voice.
