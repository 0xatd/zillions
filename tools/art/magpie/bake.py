"""Bake the sampled performance to ordinary Blender animation data.
The resulting .blend needs no Python handlers, external textures or add-ons.
"""

import os
from collections import defaultdict
from pathlib import Path

import bpy
import numpy as np


def bake(scene, cam, timeline, anim, fen, rill):
    cast = (fen, rill)
    N = sum(p["frames"] for k, p in timeline.items() if k not in ("hunt", "break"))
    scene.frame_start = 1
    scene.frame_end = N
    scene.render.fps = 24
    scene.render.filepath = "//frames/"
    scene.sync_mode = "AUDIO_SYNC"
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                area.spaces.active.overlay.show_overlays = False
                area.spaces.active.region_3d.view_perspective = "CAMERA"
                area.spaces.active.shading.color_type = "MATERIAL"
    # Store only data channels that change between samples.
    mats = defaultdict(list)
    poses = {obj: [] for g in cast for obj in g.lips}
    sail = next(o for o in bpy.data.objects if "Burgundy mainsail" in o.name)
    poses[sail] = []
    extra = [
        o
        for o in bpy.data.objects
        if o.type in ("LIGHT", "EMPTY", "CAMERA")
        or o.parent is None
        or o == sail
        or o in [w[0] for g in cast for w in g.drips + g.hoops]
    ]
    n = 0
    for name, seq in timeline.items():
        if name in ("hunt", "break"):
            continue
        scene.timeline_markers.new(name.title(), frame=n + 1)
        start = (91 + n) / 24
        for i in range(seq["frames"]):
            anim(name, i, start + i / 24, seq)
            n += 1
            for o in extra:
                for prop in ("location", "rotation_euler", "scale"):
                    mats[o, prop].append(tuple(getattr(o, prop)))
                if o.type == "LIGHT":
                    mats[o.data, "energy"].append(o.data.energy)
            for obj, history in poses.items():
                coords = np.empty(len(obj.data.vertices) * 3, dtype=np.float32)
                obj.data.vertices.foreach_get("co", coords)
                history.append(coords)
            for g in cast:
                mats[g.skull, "jaw"].append(
                    seq["speech"][i][0] if (name in ("boat", "shoal", "home", "helm")) == g.r else 0.0
                )
            mats[cam.data, "lens"].append(cam.data.lens)
            mats[cam.data, "dof.focus_distance"].append(cam.data.dof.focus_distance)
            mats[cam.data, "dof.aperture_fstop"].append(cam.data.dof.aperture_fstop)
        print(name, n, flush=True)
    for g in cast:
        obj = g.skull
        for level in (0, 1):
            key = obj.shape_key_add(name="Jaw open" if level else "Rest", from_mix=False)
            coords = g.rest.copy()
            coords[:, 2] -= level * 0.046 * np.clip((-0.148 - coords[:, 2]) / 0.162, 0, 1)
            key.data.foreach_set("co", coords.astype("f").ravel())
        for i, v in enumerate(mats.pop((obj, "jaw"))):
            key.value = v
            key.keyframe_insert(data_path="value", frame=i + 1)
    for obj, coords in poses.items():
        for i, shape in enumerate(coords):
            key = obj.shape_key_add(name=f"Frame {i + 1:04d}", from_mix=False)
            keys = obj.data.shape_keys
            keys.use_relative = False
            key.interpolation = "KEY_LINEAR"
            key.data.foreach_set("co", shape)
        for i in [0, N - 1]:
            keys.eval_time = keys.key_blocks[i].frame
            keys.keyframe_insert(data_path="eval_time", frame=i + 1)
        action = keys.animation_data.action
        for layer in action.layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    for curve in bag.fcurves:
                        for point in curve.keyframe_points:
                            point.interpolation = "LINEAR"
    for (obj, prop), values in mats.items():
        if len(set(values)) == 1:
            continue
        for i, v in enumerate(values):
            if prop.startswith("dof."):
                setattr(obj.dof, prop[4:], v)
            else:
                setattr(obj, prop, v)
            obj.keyframe_insert(data_path=prop, frame=i + 1)
    audio = Path("deck-sound.wav").resolve()
    if audio.exists():
        scene.sequence_editor_create().strips.new_sound("The Magpie", str(audio), 1, 1)
        bpy.ops.file.pack_all()
    scene.frame_set(1)
    path = Path(os.environ.get("BAKE", "The-Magpie.blend")).resolve()
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)
