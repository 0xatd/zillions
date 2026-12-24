# The Magpie

These Blender 5.3 scripts generate the original ship, characters, expressions, clothing, deck, lighting and weather for [Eight Names](../../../assets/crown/motion/README.md). Run from this folder. Each process starts with a fresh scene.

```sh
blender -b --factory-startup --python-exit-code 1 -P sail.py -- sail 0 96 1600 6
blender -b --factory-startup --python-exit-code 1 -P magpie.py -- hunt 0 91 1600 10
blender -b --factory-startup --python-exit-code 1 -P director.py
blender -b --factory-startup --python-exit-code 1 -P magpie.py -- break 0 90 1600 10
```

The director samples 623 frames at 24 fps. For camera review, set `SHOT='boat/42 helm/75' W=960 S=5` before the Blender command. Proof frames go in `proof/`. A full render resumes from existing JPEGs in `frames/`. Use an empty `OUT` directory for a fresh pass.

To generate an editable scene, run `BAKE=Deck.blend blender -b --factory-startup --python-exit-code 1 -P director.py`. This bakes the deck cameras, lights, transforms, sail and face shapes into ordinary Blender keyframes. If a 623-frame dialogue mix is present as `deck-sound.wav` it is packed as well. No external scripts are needed when reopening the file.

After a dialogue edit, regenerate `timeline.json` with `python timing.py` using NumPy, Node and FFmpeg. This analyzes the recorded line for jaw travel and lip width. Brow, gaze, head and reach cues are directed independently in `director.py`. Changing edit points also requires retiming both score stems.

Export each shot without audio. Replace `boat` with the shot name. The three exterior frame directories are at the top level.

```sh
ffmpeg -framerate 24 -i frames/boat/%04d.jpg -an \
  -vf scale=w=1440:h=720:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p \
  -c:v libx264 -preset slow -crf 21 -maxrate 5100k -bufsize 6600k -g 24 \
  -color_primaries bt709 -colorspace bt709 -color_trc bt709 -movflags +faststart \
  ../../../assets/crown/motion/boat.mp4
```

From the repository root, run `node --test tests/crown-motion.test.mjs` for the edit and take checks. Run `CHROME_PATH=/usr/bin/chromium node scripts/crown-motion-browser.mjs` with a browser build that decodes H.264 to exercise playback and fallbacks.
