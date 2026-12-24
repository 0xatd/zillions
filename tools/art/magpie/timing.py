"""Extract the mouth controls and editorial marks from current campaign dialogue."""

import json
from pathlib import Path
import subprocess

import numpy as np

root = Path(__file__).resolve().parents[3]
script = """
import {scenes} from './src/crown/film.js';
import {reelCut} from './src/crown/film-motion.js';
import {takeId,takeURL} from './src/crown/spoken.js';
const [film]=scenes({route:[],companion:'turtle'},['dawn']);
const shots={};
for(const shot of film.shots){
  const cut=reelCut(film,shot);
  if(!cut || shot.id==='sail')continue;
  const id=takeId(shot);
  shots[shot.id]={frames:Math.round(cut.duration*24),voice:id??undefined,file:id?takeURL(id):undefined};
}
console.log(JSON.stringify(shots));
"""
shots = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", script], cwd=root))
for name, shot in shots.items():
    if "file" not in shot:
        continue
    file = root / shot.pop("file")
    samples = np.frombuffer(
        subprocess.check_output(
            ["ffmpeg", "-loglevel", "error", "-i", str(file), "-ar", "24000", "-ac", "1", "-f", "f32le", "-"]
        ),
        dtype=np.float32,
    )
    if len(samples) / 24000 + 0.26 > shot["frames"] / 24:
        raise ValueError(f"Extend {name} to fit voice")
    controls = []
    for i in range(shot["frames"]):
        center = round((i / 24 - 0.13) * 24000)
        x = samples[max(0, center - 750) : max(0, center + 750)]
        if len(x) > 300:
            rms = float(np.mean(x**2) ** 0.5)
            high = float(np.mean(np.diff(x) ** 2) ** 0.5)
            controls.append((min(1, max(0, (rms * 3.35) ** 0.72 - 0.067)), min(1, high / (0.008 + rms) * 1.6)))
        else:
            controls.append((0, 0))
    shot["speech"] = controls
Path(__file__).with_name("timeline.json").write_text(json.dumps(shots) + "\n")
