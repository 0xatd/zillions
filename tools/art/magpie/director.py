"""Eight Names • sampled motion director and renderer, 24 fps."""

import json
import os
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
os.chdir(sys.path[0])
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
from actors import (
    Actor,
    O,
    V,
    add,
    ball,
    brass,
    cos,
    gauss,
    gold,
    lathe,
    mat,
    mesh,
    pi,
    ring,
    sin,
    tau,
)
from deck import build_deck

scene = bpy.context.scene
R = scene.render
R.engine = "CYCLES"
R.fps = 24
R.resolution_x = int(os.environ.get("W", "1600"))
R.resolution_y = R.resolution_x // 2
R.resolution_percentage = 100
R.image_settings.file_format = "JPEG"
R.image_settings.quality = 97
R.use_persistent_data = True
prefs = bpy.context.preferences.addons["cycles"].preferences
c = scene.cycles
try:
    prefs.compute_device_type = "OPTIX"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == "OPTIX"
    if any(d.use for d in prefs.devices):
        c.device = "GPU"
except (TypeError, RuntimeError):
    c.device = "CPU"
c.samples = int(os.environ.get("S", "8"))
c.use_adaptive_sampling = False
c.use_denoising = True
c.denoiser = "OPTIX"
c.max_bounces = 2
c.diffuse_bounces = 1
c.glossy_bounces = 2
c.use_light_tree = True
c.sample_clamp_indirect = 2.4
scene.view_settings.look = "AgX - Medium High Contrast"
scene.world = bpy.data.worlds.new("Stormlight")
scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.025, 0.064, 0.183, 1)
cam = scene.camera = add(None, "Lens", bpy.data.cameras.new("Lens"))
cam.data.dof.use_dof = True
cam.data.dof.aperture_fstop = 2.7


def area(loc, power, color, size, tar=(0, -0.16, 1.8)):
    d = bpy.data.lights.new("Window", "AREA")
    d.energy = power
    d.size = size
    d.color = color
    o = add(None, "Light", d, loc)
    o.rotation_euler = (V(tar) - o.location).to_track_quat("-Z", "Y").to_euler()
    return d


key = area((-0.21, -2.41, 3.51), 213, (1, 0.67, 0.434), 1.7)
rim = area((1.57, 1.35, 3.39), 657, (0.15, 0.56, 1), 1.64)
goldrim = area((-2.25, 0.41, 2.45), 184, (1, 0.423, 0.142), 1.23)
area((2.32, -1.28, 2.53), 72, (0.215, 0.505, 1), 1.4)
area((0, -1.8, 0.53), 17, (1, 0.35, 0.129), 1.9)
bolt = area((0.15, 0.21, 5.63), 645, (0.187, 0.53, 1), 3.7)
deck_tick = build_deck()
rill = Actor(True)
fen = Actor(False)
wheel = add(None, "The Magpie", pos=(0, -0.754, 0.787))
wood = mat("622719", 0.12, 0.31, grain=81)
for rad, b, col, y in [
    (0.721, 0.066, wood, 0),
    (0.778, 0.016, brass, -0.037),
    (0.676, 0.013, gold, -0.043),
    (0.72, 0.011, brass, -0.061),
    (0.15, 0.038, gold, -0.03),
]:
    ring(wheel, col, (0, y, 0), rad, b, pi / 2)
ball(wheel, wood, O, (0.161, 0.134, 0.161))
ball(wheel, brass, (0, -0.129, 0), (0.089, 0.03, 0.089))
for i in range(10):
    p = add(wheel, "Spindle")
    p.rotation_euler.y = (i + 0.5) * tau / 10
    lathe(
        p,
        wood,
        [
            (0.13, 0.046),
            (0.213, 0.069),
            (0.265, 0.038),
            (0.48, 0.026),
            (0.585, 0.053),
            (0.642, 0.046),
            (0.721, 0.067),
            (0.80, 0.055),
            (0.927, 0.046),
            (0.984, 0.062),
            (1.014, 0.056),
            (1.033, 0.001),
        ],
    )
    for z, r in [(0.2, 0.065), (0.575, 0.053), (0.636, 0.051), (0.796, 0.052), (0.961, 0.058)]:
        ring(p, gold, (0, 0, z), r, 0.009)
    ball(p, brass, (0, -0.071, 0.723), (0.037, 0.015, 0.037), 12)
    ball(p, gold, (0, 0, 1.008), (0.061, 0.061, 0.035))
# streaks of rain set on a periodic field
random.seed(42)
rnd = random.uniform
rain = []
for k in range(3):
    m = mat(["6992af", "a7c9dc", "518acc"][k], 0.1, 0.39, [0.28, 0.73, 0.99][k])
    for count in range(4):
        v = []
        f = []
        for i in range(212):
            x, y, z = rnd(-3, 3), rnd(-1.57, 3.6), rnd(-1.2, 6.7)
            a = rnd(0.00032, 0.00084)
            l = rnd(0.065, 0.243)
            j = len(v)
            v.extend(
                [
                    (x - a, y, z),
                    (x + a, y, z),
                    (x + l * 0.27 + 0.0003, y, z + l),
                    (x + l * 0.27 - 0.0003, y, z + l),
                ]
            )
            f.append((j, j + 1, j + 2, j + 3))
        rain.append(mesh(None, m, v, f, False))


def ease(x):
    x = min(1, max(0, x))
    return x * x * (3 - 2 * x)


def beat(u, x, w=0.065):
    return gauss((u - x) / w)


def anim(name, i, t, seq):
    n = seq["frames"]
    u = i / (n - 1)

    def cue(x, y):
        return ease((u - x) / (y - x))

    both = name == "helm"
    talkR = name in ["boat", "shoal", "home", "helm"]
    isR = talkR
    s = 1 if isR else -1
    pull = cue(0.419, 0.685)
    jolt = beat(u, 0.67, 0.053) if both else 0
    angle = 0.048 * sin(3 * t) + 0.025 * sin(5.27 * t)
    if both:
        angle += 0.048 * cue(0.23, 0.41) - 0.419 * pull - 0.059 * jolt
    wheel.rotation_euler.y = angle
    bolt.energy = (
        540
        + 195 * sin(t * 4)
        + 2650 * (gauss((t % 6.1 - 1.5) / 0.083) + 0.6 * gauss((t % 6.1 - 1.69) / 0.07))
        + jolt * 950
    )
    key.energy = 129 + 13 * sin(t * 12) + 10 * cos(t * 6.14)
    deck_tick(t)
    for h, o in enumerate(rain):
        shift = (t * 6.244 + h * 2.49) % 3.12
        o.location = (-0.27 * shift, 0, -shift)
    for guy in [rill, fen]:
        r = guy.r
        d = guy.side
        speaking = isR == r
        amt, width = seq["speech"][i] if speaking else (0, 0)
        yaw = 0.06
        pitch = 0.018
        tilt = 0.014
        look = 0.24
        down = 0.05
        furrow = 0.86
        sad = 0.05
        lean = 0
        dip = 0
        shut = beat(u, 0.712 if r else 0.174, 0.022)
        if name == "boat":
            yaw = -0.566 + 0.951 * cue(0.146, 0.393)
            pitch = -0.141 + 0.232 * cue(0.21, 0.422) - 0.145 * beat(u, 0.54, 0.138)
            look = -0.09 + 0.7 * cue(0.102, 0.221)
            furrow = 0.45 + 0.61 * cue(0.258, 0.63)
            sad = 0.159
            shut = beat(u, 0.224, 0.024) + beat(u, 0.884, 0.021)
            tilt = 0.077 * sin(t * 3.5)
        elif name == "refuse":
            yaw = -0.395 + 0.262 * cue(0.476, 0.71)
            pitch = 0.161 - 0.18 * cue(0.23, 0.549) + 0.115 * beat(u, 0.648, 0.134)
            look = -0.257 + 0.836 * cue(0.497, 0.558)
            tilt = -0.105
            furrow = 0.784
            shut = beat(u, 0.532, 0.03)
        elif name == "shoal":
            yaw = 0.392 - 0.611 * cue(0.082, 0.291) + 0.686 * cue(0.292, 0.526) - 0.097 * cue(0.72, 0.9)
            look = 0.46 - 0.91 * cue(0.056, 0.094) + 1.18 * cue(0.258, 0.34)
            pitch = -0.052 + 0.148 * beat(u, 0.277, 0.156) - 0.138 * beat(u, 0.581, 0.16)
            furrow = 0.624 - 0.359 * cue(0.225, 0.465)
            sad = 0.788 * cue(0.241, 0.531)
            shut = beat(u, 0.356, 0.035)
            tilt = -0.067 * cue(0.464, 0.722)
        elif name == "walk":
            yaw = -0.083 + 0.446 * cue(0.022, 0.299)
            look = 0.55
            pitch = 0.078 - 0.178 * beat(u, 0.402, 0.132)
            tilt = 0.059
            sad = 0.37
            shut = beat(u, 0.176, 0.032) + beat(u, 0.851, 0.025)
        elif name == "home":
            yaw = 0.28 - 0.476 * cue(0.003, 0.225) - 0.036 * cue(0.55, 0.788)
            pitch = (
                -0.017 - 0.329 * cue(0.008, 0.298) + 0.068 * beat(u, 0.478, 0.161) + 0.27 * cue(0.689, 0.962)
            )
            look = 0.364 + 0.02 * cue(0.216, 0.284)
            down = -0.66 + 0.554 * cue(0.724, 0.803)
            tilt = 0.076
            furrow = 0.204
            sad = 0.77
            dip = 0.09 * cue(0.008, 0.322)
            shut = beat(u, 0.084, 0.021) + beat(u, 0.446, 0.036) + beat(u, 0.816, 0.048)
        elif name == "sorry":
            yaw = 0.423 - 0.248 * cue(0.233, 0.566)
            pitch = 0.021 - 0.292 * cue(0.12, 0.527) + 0.164 * cue(0.627, 0.934)
            look = 0.319
            down = -0.49 * cue(0.166, 0.324) + 0.764 * cue(0.676, 0.766)
            tilt = 0.062
            furrow = 0.217
            sad = 0.896
            shut = beat(u, 0.439, 0.053)
        elif both:
            yaw = (0.394 if r else 0.272) - (0.91 if r else 0.827) * cue(
                0.032 if r else 0.138, 0.34 if r else 0.4
            )
            look = 0.522 - 0.725 * cue(0.035, 0.223)
            pitch = (
                -0.23 * beat(u, 0.368, 0.143)
                + 0.15 * beat(u, 0.487, 0.106)
                - 0.316 * beat(u, 0.674, 0.114)
                + 0.224 * cue(0.715, 0.88)
            )
            tilt = 0.196 * beat(u, 0.636, 0.162) * d
            furrow = 1.04
            dip = 0.201 * beat(u, 0.638, 0.162)
            lean = -0.168 * beat(u, 0.601, 0.189)
            shut = beat(u, 0.643, 0.052)
        guy.base.location.z = (
            (0.87 if r else 0.97) + 0.039 * sin(t * 2.61 + d * 0.514) - dip + 0.009 * cos(t * 6.98)
        )
        guy.base.location.x = -d * (0.88 + 0.028 * cos(t * 3.155)) + 0.046 * sin(t * 2.76)
        guy.base.rotation_euler = (
            0.038 + 0.044 * sin(t * 2.471 + d) - lean,
            0.033 * cos(3.12 * t) + lean,
            0.418 * d + 0.054 * sin(t * 2.91) + yaw * d * 0.263,
        )
        guy.head.rotation_euler = (
            pitch + 0.039 * sin(t * 3.126) - amt * 0.061,
            tilt + 0.027 * sin(t * 4.392),
            d * (yaw + 0.034 * cos(t * 3.1)),
        )
        guy.emote(t, amt, width, look * d + 0.082 * sin(t * 6.15), down, furrow, sad, shut)
    bpy.context.view_layer.update()
    for guy in [rill, fen]:
        hands = []
        for ds in [-1, 1]:
            d = guy.side
            inner = ds == d
            ang = (-0.314159 if inner else -0.942478) * d + angle
            pos = wheel.matrix_world @ V((0.875 * sin(ang), 0, 0.875 * cos(ang)))
            if guy == fen and (not both or u < 0.44):
                q = cue(0.064 if inner else 0.147, 0.326 if inner else 0.424) if both else 0
                pos = V((0.515 if inner else 1.34, -0.201, 0.69)).lerp(pos, q)
                pos.z += 0.141 * sin(pi * q)
            hands.append((pos, ang + pi / 2, -0.154))
        guy.reach(hands)
    # Shot specific lenses, eye lines, camera arc and the swell under the ship
    X, Y, Z, lens, tx, ty, tz = {
        "boat": (-0.22, -2.641, 1.79, 49 + 8 * u, -0.82, -0.03, 1.844),
        "refuse": (0.192, -2.4, 1.834, 52 + 6 * u, 0.819, -0.13, 1.94),
        "shoal": (-0.005, -2.487, 1.929, 52 + 4 * u, -0.806, -0.136, 1.864),
        "walk": (0.283, -2.59, 2.076, 54, 0.814, -0.081, 1.932),
        "home": (
            -0.621 + u * 0.916,
            -2.677,
            2.105,
            52 - 8 * u,
            -0.838 + 0.31 * cue(0.325, 0.743),
            -0.11,
            1.832 - 0.217 * cue(0.178, 0.519) + 0.134 * cue(0.687, 0.895),
        ),
        "sorry": (0.112, -2.495, 2.036, 57, 0.845, -0.118, 1.938),
        "helm": (
            -0.285 + 0.579 * u,
            -4.27 + 0.411 * pull,
            1.641 - 0.412 * pull,
            39 + 0.88 * pull,
            0.012,
            -0.091,
            1.492,
        ),
    }[name]
    cam.location = (
        X + 0.076 * sin(t * 1.758) + 0.038 * jolt,
        Y + 0.047 * sin(2.65 * t),
        Z + 0.051 * sin(t * 2.317) + 0.075 * jolt,
    )
    follow = rill if isR else fen
    pt = follow.head.matrix_world @ V((0.009, -0.266, 0))
    target = V((tx, ty, tz))
    if not both:
        target.x += 0.041 * sin(t * 2.76)
        target.z += 0.024 * sin(t * 2.6 + s * 0.514)
        if name == "home":
            blend = 0.741 * beat(u, 0.626, 0.124)
            pt = pt.lerp(V((-0.33, -0.79, 1.884)), blend)
    cam.data.lens = lens * (0.96 if both else 0.797)
    cam.data.dof.focus_distance = (pt - cam.location).length
    cam.data.dof.aperture_fstop = 4 if both else 2.82
    cam.rotation_euler = ((target - cam.location).to_track_quat("-Z", "Y")).to_euler()
    cam.rotation_euler.rotate_axis("Z", 0.033 * sin(t * 2.08) + 0.026 * cos(t * 3.73) - 0.068 * pull * both)


timeline = json.loads(Path("timeline.json").read_text())
if "BAKE" in os.environ:
    from bake import bake

    bake(scene, cam, timeline, anim, fen, rill)
probes = os.environ.get("SHOT", "")
items = probes.split() if probes else [k for k in timeline if k not in ("hunt", "break")]
folder = Path(os.environ.get("OUT", "proof" if probes else "frames"))
for item in [] if "BAKE" in os.environ else items:
    name = item.split("/")[0]
    seq = timeline[name]
    start = sum(v["frames"] for k, v in list(timeline.items())[: list(timeline).index(name)]) / 24
    (folder / name).mkdir(parents=True, exist_ok=True)
    for i in [int(item.split("/")[1])] if "/" in item else range(seq["frames"]):
        path = (folder / name / f"{i:04d}.jpg").resolve()
        if not probes and path.exists():
            continue
        anim(name, i, start + i / 24, seq)
        R.filepath = str(path)
        bpy.ops.render.render(write_still=True)
        if os.environ.get("BLEND"):
            bpy.ops.wm.save_as_mainfile(filepath=str(Path("eight-names.blend").resolve()), compress=True)
