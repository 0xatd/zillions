# Blender 5.3. Original models, surf and shot animation for The Last Door.
# OptiX or CPU. This command writes 24fps JPEG sequences in the current directory.
# blender -b --factory-startup -t 6 --python-exit-code 1 -P sail.py -- sail 0 96 1600 6
# Frame ranges use an inclusive start and exclusive end. The optional sixth
# argument chooses a directory. A seventh argument lists specific frames.
# e.g. -- sail 0 96 800 4 proof 0,24,48,72,95
import math
import random
import sys
import time
from math import cos, pi, sin
from pathlib import Path

import bpy
import numpy as np
from mathutils import Euler, Vector

args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
if not 5 <= len(args) <= 7 or args[0] != "sail":
    raise SystemExit("Use -- sail first stop width samples [output_directory] [frame_numbers]")
shot, start, end, width, samples = args[:5]
start, end, width, samples = map(int, [start, end, width, samples])
if start < 0 or end <= start or width < 2 or width % 2 or samples < 1:
    raise SystemExit("Use a nonempty frame range, an even width and at least one sample")
out = Path(args[5]) if len(args) > 5 else Path(shot)
out.mkdir(exist_ok=True, parents=True)

rng = random.Random(171)
rnd = rng.uniform
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
r = scene.render
r.engine = "CYCLES"
r.fps = 24
r.resolution_x = width
r.resolution_y = width // 2
r.resolution_percentage = 100
r.image_settings.file_format = "JPEG"
r.image_settings.quality = 97
r.use_persistent_data = True
cy = scene.cycles
prefs = bpy.context.preferences.addons["cycles"].preferences
try:
    prefs.compute_device_type = "OPTIX"
except TypeError:
    optix = False
else:
    prefs.get_devices()
    optix = any(device.type == "OPTIX" for device in prefs.devices)
    if optix:
        for device in prefs.devices:
            device.use = device.type == "OPTIX"
cy.device = "GPU" if optix else "CPU"
cy.samples = samples
cy.use_adaptive_sampling = False
cy.use_denoising = True
cy.denoiser = "OPTIX" if optix else "OPENIMAGEDENOISE"
cy.max_bounces = 2
cy.diffuse_bounces = 1
cy.glossy_bounces = 2
cy.use_light_tree = True
cy.sample_clamp_indirect = 2.5
scene.view_settings.look = "AgX - Medium High Contrast"
scene.view_settings.exposure = 0


def link(o):
    scene.collection.objects.link(o)
    return o


def group(name, p=None, loc=(0, 0, 0)):
    o = link(bpy.data.objects.new(name, None))
    o.location = loc
    o.parent = p
    return o


def rgb(h):
    return tuple((int(h[i : i + 2], 16) / 255.0) ** 2.2 for i in [0, 2, 4]) + (1.0,)


def mat(name, h, metal=0, rough=0.44, glow=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bs = m.node_tree.nodes.get("Principled BSDF")
    color = rgb(h)
    bs.inputs["Base Color"].default_value = color
    bs.inputs["Metallic"].default_value = metal
    bs.inputs["Roughness"].default_value = rough
    if glow:
        bs.inputs["Emission Color"].default_value = color
        bs.inputs["Emission Strength"].default_value = glow
    return m


def node(tree, kind, *args):
    n = tree.nodes.new("ShaderNode" + kind)
    for k, v in args:
        if isinstance(v, bpy.types.NodeSocket):
            tree.links.new(v, n.inputs[k])
        else:
            n.inputs[k].default_value = v
    return n


def ramp(t, v, pairs):
    n = node(t, "ValToRGB", ("Fac", v))
    e = n.color_ramp.elements
    e.remove(e[1])
    for i, (at, col) in enumerate(pairs):
        a = e[0] if i == 0 else e.new(at)
        a.position = at
        a.color = rgb(col)
    return n.outputs[0]


def grit(m, scale, dist):
    t = m.node_tree
    bs = t.nodes.get("Principled BSDF")
    uv = node(t, "TexCoord").outputs["Object"]
    noise = node(t, "TexNoise", ("Vector", uv), ("Scale", scale), ("Detail", 2.8), ("Roughness", 0.67)).outputs[
        0
    ]
    b = node(t, "Bump", ("Height", noise), ("Distance", dist), ("Strength", 0.36))
    t.links.new(b.outputs[0], bs.inputs["Normal"])
    return noise


def surface(name, verts, faces, m=None, p=None, smooth=False, bevel=0):
    geo = bpy.data.meshes.new(name)
    geo.from_pydata(verts, [], faces)
    if m:
        geo.materials.append(m)
    geo.update()
    o = link(bpy.data.objects.new(name, geo))
    o.parent = p
    if smooth:
        geo.polygons.foreach_set("use_smooth", np.ones(len(faces), dtype=np.bool_))
    if bevel:
        q = o.modifiers.new("Rolled edges", "BEVEL")
        q.width = bevel
        q.segments = 2
        q.harden_normals = True
    return o


def tube(p, m, pts, w=0.04, name="trim", closed=False, res=1):
    g = bpy.data.curves.new(name, "CURVE")
    g.dimensions = "3D"
    g.bevel_depth = w
    g.bevel_resolution = res
    g.use_fill_caps = True
    g.materials.append(m)
    path = g.splines.new("POLY")
    path.points.add(len(pts) - 1)
    for a, v in zip(path.points, pts):
        a.co = (*v[:3], 1.0)
        if len(v) > 3:
            a.radius = v[3]
    path.use_cyclic_u = closed
    o = link(bpy.data.objects.new(name, g))
    o.parent = p
    return o


def cylinder(p, m, a, b, R, R2=None):
    return tube(p, m, [(*a, 1), (*b, R2 / R if R2 != None else 1)], R, "spar", False, 3)


def block(p, m, loc, dims, bevel=0, rot=(0, 0, 0)):
    x, y, z = [a * 0.5 for a in dims]
    o = surface(
        "plank",
        [(i * x, j * y, k * z) for k in (-1, 1) for j in (-1, 1) for i in (-1, 1)],
        [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (1, 3, 7, 5), (3, 2, 6, 7), (2, 0, 4, 6)],
        m,
        p,
        False,
        bevel,
    )
    o.location = loc
    o.rotation_euler = rot
    return o


def grid(name, verts, cols, m, p=None, smooth=True):
    faces = [(k, k + 1, k + 1 + cols, k + cols) for k in range(len(verts) - cols) if k % cols != cols - 1]
    return surface(name, verts, faces, m, p, smooth)


def lathe(name, p, loc, rings, m, count=16):
    pts = [
        (loc[0] + rr * sin(i * 2 * pi / count), loc[1] + rr * cos(i * 2 * pi / count), loc[2] + h)
        for rr, h in rings
        for i in range(count + 1)
    ]
    return grid(name, pts, count + 1, m, p, False)


def point(name, p, loc, h, power, radius):
    light = bpy.data.lights.new(name, "POINT")
    light.color = rgb(h)[:3]
    light.energy = power
    light.shadow_soft_size = radius
    o = link(bpy.data.objects.new(name, light))
    o.parent = p
    o.location = loc
    return light


def panel(name, pos, target, h, power, size):
    light = bpy.data.lights.new(name, "AREA")
    light.color = rgb(h)[:3]
    light.energy = power
    light.shape = "DISK"
    light.size = size
    o = link(bpy.data.objects.new(name, light))
    o.location = pos
    o.rotation_euler = (Vector(target) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    return light


gilt = mat("Gilt brass", "ffbd4b", 0.64, 0.26)
amber = mat("Golden edge", "ffe598", 0.52, 0.25)
oak = mat("Carved walnut", "613336", 0.15, 0.36)
dark = mat("Tarred wood", "1a1833", 0.15, 0.32)
navy = mat("Navy lacquer", "0d1a32", 0.31, 0.25)
indigo = mat("Planks", "20304a", 0.28, 0.35)
rope = mat("Hemp", "63403b", 0, 0.75)
canvas = mat("Vermilion", "a3082d", 0.015, 0.72)
thread = mat("Stitched silk", "ef6843", 0.07, 0.57)
emblem = mat("Bird of the harbor", "ffb238", 0.32, 0.37, 0.14)
glass = mat("Candle glow", "ff9e30", 0, 0.5, 5)
bright = mat("Lamp", "ffdc76", 0, 0.5, 9)
for m, s, k in [
    (oak, 5, 0.072),
    (indigo, 6, 0.036),
    (canvas, 5, 0.025),
    (gilt, 7, 0.017),
    (navy, 6, 0.026),
]:
    grit(m, s, k)


def patina(m, scale, colors, irregularity):
    k = grit(m, scale, irregularity)
    t = m.node_tree
    t.links.new(ramp(t, k, colors), t.nodes["Principled BSDF"].inputs["Base Color"])


patina(
    canvas,
    1.67,
    [(0, "340729"), (0.35, "750626"), (0.58, "ac0e30"), (0.79, "cc2c46"), (1, "e34535")],
    0.064,
)
patina(gilt, 6.21, [(0, "683737"), (0.34, "df7728"), (0.55, "ffbd42"), (0.85, "fff4a3")], 0.045)
patina(oak, 2.34, [(0.16, "1b102f"), (0.38, "38142a"), (0.74, "9d4d35")], 0.105)
patina(indigo, 4.1, [(0, "1c1533"), (0.42, "15233a"), (0.865, "254276")], 0.06)
ship = group("Magpie")


def rail(u, y=1, z=1):
    w = 2.65 * (1 - 0.34 * (u + 0.23) ** 2 - 0.42 * max(0, u) ** 4)
    return (8 * u, y * w, 2.15 + 1.39 * u * u + 0.39 * max(-u, 0) ** 2 + z)


us = np.linspace(-1, 1, 41)
for side in (-1, 1):

    def at(u, off=0, w=1.0, side=side):
        return rail(u, w * side, off)

    for k in range(15):

        def strip(j, u):
            v = j / 15
            x, y, z = at(u, 0, 0.4 + 0.6 * math.sin(v * pi * 0.607))
            return (x - (1 - v) ** 2 * 0.75, y, -2.44 + (z + 2.44) * v)

        grid(
            "Tide plank",
            [strip(k + b, u) for b in (-0.021, 1.019) for u in us],
            len(us),
            navy if k % 2 else indigo,
            ship,
        )
    for dz, m, w in [
        (0, gilt, 0.13),
        (-0.19, amber, 0.045),
        (-0.94, oak, 0.12),
        (-1.1, gilt, 0.073),
        (-1.55, gilt, 0.09),
        (0.76, gilt, 0.082),
        (0.85, amber, 0.035),
        (0.33, oak, 0.038),
    ]:
        tube(ship, m, [at(u, dz) for u in us], w)
    for u in np.linspace(-1, 0.985, 31):
        cylinder(ship, oak, at(u), at(u, 0.76), 0.08, 0.045)
        cylinder(ship, gilt, at(u, 0.52), at(u, 0.64), 0.084)
    # Glazed ports along the hull.
    for i, u in enumerate(np.linspace(-0.9, 0.87, 14)):
        x, y, z = at(u, -0.558, 1.007)
        rot = (0, 0, math.atan((at(u + 0.005)[1] - at(u - 0.005)[1]) / 0.08))
        block(ship, gilt, (x, y, z), (0.56, 0.12, 0.48), 0.038, rot)
        block(ship, glass if i % 3 != 0 else dark, (x, y + 0.053 * side, z), (0.402, 0.137, 0.323), 0.038, rot)
        cylinder(ship, oak, (x, y + 0.17 * side, z - 0.155), (x, y + 0.17 * side, z + 0.155), 0.028)
    for u in [-0.95, -0.66, -0.43, 0.235, 0.64, 0.88]:
        tube(
            ship,
            gilt,
            [at(u - 0.036, 0), at(u, -0.69, 1.04), at(u + 0.086, -1.24, 1.02), at(u + 0.14, -1.08, 1.02)],
            0.065,
        )
grid("Plank deck", [rail(u, y, 0) for y in [-1, 1] for u in us], len(us), oak, ship)
block(ship, indigo, (-6.62, 0, 2.83), (3.33, 4.82, 4.6), 0.19)
for z, w, d, c in [
    (1.16, 4.98, 0.17, gilt),
    (2.41, 5, 0.23, oak),
    (2.55, 5.22, 0.116, gilt),
    (2.87, 5, 0.17, amber),
    (4.56, 5.02, 0.135, gilt),
    (5.04, 5.3, 0.27, gilt),
    (5.22, 5.31, 0.12, amber),
]:
    block(ship, c, (-6.67, 0, z), (3.53, w, d), 0.048)


def window(x, y, z, angle):
    g = group("Lantern windows", ship, (x, y, z))
    g.rotation_euler.z = angle
    w = 0.436
    pts = [(-w, 0, -0.66), (w, 0, -0.66)] + [
        (w * cos(i * pi / 12), 0, 0.203 + w * sin(i * pi / 12)) for i in range(13)
    ]
    surface("Amber glow", pts, [tuple(range(len(pts)))], glass, g)
    tube(g, gilt, pts, 0.08, closed=True)
    for xx in [-0.145, 0.145]:
        cylinder(g, oak, (xx, -0.024, -0.64), (xx, -0.024, 0.62), 0.027)
    for zz in [-0.285, 0.172]:
        cylinder(g, oak, (-w, -0.024, zz), (w, -0.024, zz), 0.036)


for side in [-1, 1]:
    for i in range(3):
        window(-7.755 + 1.078 * i, 2.43 * side, 3.712, pi if side == 1 else 0)
    for x in [-8.22, -7.191, -6.07, -5.145]:
        cylinder(ship, gilt, (x, 2.45 * side, 2.64), (x, 2.45 * side, 5.16), 0.08)
    tube(
        ship,
        gilt,
        [(-8.36, side * 2.45, 3.08), (-8.42, side * 2.15, 1.99), (-7.94, side * 1.24, 0.96)],
        0.145,
    )
for i in range(4):
    window(-8.335, (i - 1.5) * 1.187, 3.712, -pi / 2)
for y in [-2.36, -1.18, 0, 1.18, 2.36]:
    cylinder(ship, gilt, (-8.37, y, 2.64), (-8.37, y, 5.11), 0.087)


def lantern(p, loc, s):
    a = group("Signal lamp", p, loc)
    a.scale = (s,) * 3
    lathe(
        "Wrought sconce",
        a,
        (0, 0, 0),
        [(0.043, 0), (0.126, 0.23), (0.393, 0.46), (0.43, 0.55), (0.31, 0.68)],
        gilt,
        8,
    )
    lathe("Lantern", a, (0, 0, 0), [(0.298, 0.62), (0.384, 1.41)], bright, 8)
    lathe(
        "Lamp cover",
        a,
        (0, 0, 0),
        [(0.516, 1.37), (0.537, 1.47), (0.288, 1.67), (0.161, 1.72), (0.043, 1.95)],
        gilt,
        8,
    )
    for i in range(8):
        a0 = i * pi / 4
        cylinder(a, gilt, (0.309 * cos(a0), 0.309 * sin(a0), 0.56), (0.4 * cos(a0), 0.4 * sin(a0), 1.41), 0.042)
    point("Oil", a, (0, 0, 1.03), "ff7a25", 85 * s, 0.76 * s)


for s in [-1, 1]:
    lantern(ship, (-8.05, s * 2.26, 5.23), 1.17)
    lantern(ship, (-4.86, s * 2.17, 3.53), 0.798)
    lantern(ship, (6.32, s * 1.65, 3.84), 0.836)
    tube(
        ship,
        gilt,
        [
            (6.36, s * 1.78, 2.84),
            (8.52, s * 0.67, 3.15),
            (9.68, s * 0.289, 4.52),
            (9.48, s * 0.229, 4.81),
            (8.97, s * 0.249, 4.74),
        ],
        0.132,
    )
cylinder(ship, oak, (5.72, 0, 2.33), (11.61, 0, 5.65), 0.201, 0.106)
cylinder(ship, gilt, (11.54, 0, 5.609), (11.76, 0, 5.74), 0.137, 0.02)


# Curved sail panels and applique. All art is modeled on the surface.
ribbons = []


def sail(p, span, h, z, phase, angle, emblazon=False):
    base = group("Crimson wind", p, (0, 0, z))
    base.rotation_euler.z = angle

    def at(u, v, off=0):
        bow = sin(pi * v) * (0.24 + 0.79 * (1 - u * u))
        return (
            u * span * (1 - 0.11 * v),
            -0.12 - 1.53 * bow - 0.31 * (1 - u * u) - off,
            h * v + (1 - u * u) * (0.46 - 0.596 * v) + 0.082 * sin(u * 8 + phase) * (1 - v),
        )

    grid(
        "Sailcloth",
        [at(u, v) for v in np.linspace(0, 1, 24) for u in np.linspace(-1, 1, 41)],
        41,
        canvas,
        base,
    )
    for u in [-1, -0.66, -0.33, 0, 0.33, 0.66, 1]:
        tube(base, thread, [at(u, v, 0.013) for v in np.linspace(0, 1, 24)], 0.022 if abs(u) == 1 else 0.008)
    for v in [0, 0.042, 0.947]:
        tube(base, thread, [at(u, v, 0.021) for u in np.linspace(-1, 1, 41)], 0.022)
    cylinder(base, dark, (-span, 0, h), (span, 0, h), 0.135)
    for s in [-1, 1]:
        cylinder(base, gilt, (s * span * 0.82, 0, h), (s * span * 0.99, 0, h), 0.157)
        cylinder(base, gilt, (s * span, 0, h), (s * (span + 0.42), 0, h), 0.149, 0.02)
        tube(base, rope, [(s * span, 0, h), (0, 0, h + 1.18)], 0.037)
        tube(base, rope, [(s * span, 0, h), at(s, 0.01)], 0.037)
    if not emblazon:
        return

    # Embroidered leading edges and individually split flight feathers.
    def emblem_strip(points, offset=0.043):
        vs = []
        for i in range(len(points) - 1):
            a = points[i]
            b = points[i + 1]
            for t in np.linspace(0, 1, 7, endpoint=i == len(points) - 2):
                u, v, s, d = [(1 - t) * v0 + t * v1 for v0, v1 in zip(a, b)]
                for k in range(6):
                    vs.append(at(u + (s - u) * k * 0.2, v + (d - v) * k * 0.2, offset))
        grid("Golden bird", vs, 6, emblem, base)

    for s in [-1, 1]:
        emblem_strip(
            [
                (s * 0.018, 0.463, s * 0.017, 0.57),
                (s * 0.21, 0.49, s * 0.187, 0.677),
                (s * 0.297, 0.466, s * 0.39, 0.687),
                (s * 0.32, 0.548, s * 0.59, 0.806),
            ]
        )
        for i in range(6):
            x = 0.784 - i * 0.047
            y = 0.934 - i * 0.12
            v = 0.524 - i * 0.041
            emblem_strip(
                [
                    (s * 0.11, v - 0.028, s * 0.134, v + 0.065),
                    (s * 0.295, v - 0.017, s * 0.26, v + 0.112),
                    (s * (x - 0.171), y - 0.154 + i * 0.029, s * (x - 0.162), y - 0.089 + i * 0.031),
                    (s * (x - 0.091), y - 0.083 + i * 0.016, s * (x - 0.094), y - 0.055 + i * 0.019),
                    (s * x, y, s * x, y),
                ],
                0.051 + i * 0.006,
            )
    emblem_strip(
        [
            (-0.075, 0.361, 0.029, 0.359),
            (-0.102, 0.444, 0.083, 0.437),
            (-0.066, 0.577, 0.07, 0.544),
            (-0.018, 0.674, 0.066, 0.603),
            (0.061, 0.69, 0.128, 0.604),
            (0.183, 0.612, 0.167, 0.556),
        ],
        0.087,
    )
    emblem_strip(
        [
            (-0.033, 0.514, 0.106, 0.49),
            (0.013, 0.706, 0.096, 0.64),
            (0.085, 0.779, 0.173, 0.716),
            (0.174, 0.78, 0.224, 0.709),
            (0.195, 0.754, 0.262, 0.666),
            (0.29, 0.698, 0.282, 0.654),
        ],
        0.109,
    )
    pts = [at(0.139 + 0.026 * cos(i * 0.6283), 0.741 + 0.013 * sin(i * 0.6283), 0.129) for i in range(10)]
    surface("Eye", pts, [tuple(range(10))], dark, base)
    for i in range(4):
        u = -0.014 - 0.148 * i
        v = 0.109 + 0.052 * i
        emblem_strip(
            [
                (-0.079, 0.472, 0.055, 0.415),
                (-0.121 - 0.033 * i, 0.315 + 0.031 * i, -0.043 - 0.064 * i, 0.329 + 0.01 * i),
                (u - 0.048, v + 0.05, u + 0.026, v + 0.094),
                (u - 0.059, v, u - 0.059, v),
            ],
            0.063 + 0.005 * i,
        )


def pennant(g, loc, l, h, phase):
    obj = group("Silk pennant", g, loc)
    data = grid("Ripping silk", [(i, j, 0) for j in range(5) for i in range(33)], 33, canvas, obj)
    ribbons.append((data, l, h, phase))


def mast(x, height, big=False, tilt=0.0):
    base = group("Mast foot", ship, (x, 0, 2.12))
    cylinder(base, oak, (0, 0, 0), (0, 0, 2.56), 0.275, 0.247)
    for z in [0.38, 2.19, 2.43]:
        cylinder(base, gilt, (0, 0, z), (0, 0, z + 0.108), 0.299)
    pivot = group("Broken spar" if big else "Mast", base, (0, 0, 2.56))
    pivot.rotation_euler.y = tilt
    cylinder(pivot, oak, (0, 0, 0), (0, 0, height), 0.249, 0.091)
    cylinder(pivot, gilt, (0, 0, height - 0.15), (0, 0, height + 0.32), 0.16, 0.03)
    for z in [0.186, height * 0.55, height * 0.74, height * 0.88]:
        cylinder(pivot, gilt, (0, 0, z), (0, 0, z + 0.091), 0.207)
    if big:
        sail(pivot, 4.68, 4.96, 0.24, 2, 0.28, True)
        sail(pivot, 3.33, 2.66, 5.59, 3, 0.22)
        lathe("Nest", pivot, (0, 0, 8.62), [(0.23, 0), (0.841, 0.31), (0.94, 0.83)], oak)
        lathe(
            "Lookout",
            pivot,
            (0, 0, 8.62),
            [(0.83, 0.26), (0.85, 0.345), (0.958, 0.794), (0.96, 0.878)],
            gilt,
        )
        for k in range(8):
            cylinder(
                pivot,
                dark,
                (0.85 * sin(k * 0.785), 0.85 * cos(k * 0.785), 9),
                (0.99 * sin(k * 0.785), 0.99 * cos(k * 0.785), 9.96),
                0.038,
            )
        tube(pivot, gilt, [(sin(i * pi / 8), cos(i * pi / 8), 9.96) for i in range(16)], 0.053, closed=True)
        lantern(pivot, (0, -0.84, 9.52), 0.55)
    else:
        sail(pivot, 3.1, 3.92, 0.244, 5, 1.197)
        sail(pivot, 2.26, 2.037, 4.39, 6, 1.15)
    pennant(pivot, (0, 0, height - 0.13), 4.9 if big else 2.8, 1.13 if big else 0.73, height)
    for s in [-1, 1]:
        for k in [-1, 0, 1]:
            tube(pivot, rope, [(k * 1.119, s * 1.94, -1.72), (0, s * 0.18, height * 0.72)], 0.041)
        for i in range(21):
            u = i * 0.039
            tube(
                pivot,
                rope,
                [
                    (k * 1.119 * (1 - u), s * (1.94 - 1.76 * u), -1.72 + u * (height * 0.72 + 1.72))
                    for k in [-1, 1]
                ],
                0.023,
            )
    return pivot


main = mast(-0.4, 11.387, True)
aft = mast(-5.65, 8.2, False, -0.122)
fore = mast(5.03, 8.59, False, 0.06)
for s in [-1, 1]:
    tube(ship, rope, [(-8.27, s * 1.92, 5.45), (-5.263, 0, 12.18)], 0.059)
    tube(ship, rope, [(5.531, 0, 12.67), (11.685, s * 0.11, 5.719), (8.01, s * 0.51, 2.34)], 0.046)
    tube(ship, rope, [(-6.214, s * 0.297, 11.21), (-0.18, s * 0.408, 13.617), (5.43, 0, 12.542)], 0.049)
grid(
    "Flying jib",
    [
        (5.456 + 5.76 * u, -1.335 * (1 - u) * sin(pi * v), 4.74 + u + v * (7.34 * (1 - u)))
        for v in np.linspace(0, 1, 9)
        for u in np.linspace(0, 0.99, 13)
    ],
    13,
    canvas,
    ship,
)
for s in [-1, 1]:
    for k in range(2):
        u = 1.77 + k * 1.35
        pennant(main, (s * u, 0.16 * s * u, 5.23), 2.3, 0.185, k + s * 0.21)
# Weathered stone beneath enamel coral and sea salt.
basalt = mat("Basalt", "13223d", 0.27, 0.32)
edge = mat("Basalt washed", "304573", 0.23, 0.27)
crag = mat("Blue cliff", "304578", 0.12, 0.67, 0.16)
deep = mat("Dark mountain", "203653", 0, 0.6, 0.1)
grit(basalt, 1.6, 0.3)
grit(edge, 1.8, 0.16)
patina(crag, 0.34, [(0.05, "090f23"), (0.49, "1a2d4e"), (0.818, "425985")], 0.25)
patina(basalt, 1.8, [(0.07, "070923"), (0.51, "102345"), (0.77, "3b5586")], 0.28)
patina(edge, 1.6, [(0.22, "0e192f"), (0.71, "283974"), (0.916, "5888a4")], 0.35)


def shroud(m):
    t = m.node_tree
    bs = t.nodes.get("Principled BSDF")
    k = node(t, "CameraData").outputs["View Distance"]
    gray = node(t, "MapRange", ("Value", k), ("From Min", 31.0), ("From Max", 84.0)).outputs[0]
    frost = ramp(t, gray, [(0, "030512"), (0.19, "1b2a47"), (0.48, "263958"), (0.79, "335179"), (1, "4a6f92")])
    t.links.new(frost, bs.inputs["Emission Color"])
    bs.inputs["Emission Strength"].default_value = 0.462


for m in [crag, deep, basalt, edge]:
    shroud(m)


def tooth(x, y, h, w, slant, m, bev=0.056):
    n = rng.randint(5, 8)
    profile = [(a * 2 * pi / n + rnd(-0.16, 0.16), rnd(0.61, 1.35)) for a in range(n)]
    rings = [(-2, 1.34), (0.11 * h, 1.1), (0.62 * h, 0.68), (h, 0.166)]
    verts = [
        (
            x + w * r * d * cos(a) + slant * z,
            y + w * r * d * sin(a) + z * 0.099,
            z + rnd(-0.18, 0.18) * h * d,
        )
        for z, r in rings
        for a, d in profile
    ]
    faces = [
        (j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i)
        for i in range(n)
        for j in range(3)
    ] + [tuple(range(n * 3, n * 4))]
    return surface("Cliffs", verts, faces, m, None, False, bev)


# Castled shore fading away behind the fugitives.
haze = mat("Morning mist", "504475", 0.0, 0.69, 0.28)
stone = mat("Far limestone", "a47186", 0.05, 0.57, 0.36)
roof = mat("Slate tiles", "593775", 0.25, 0.36, 0.28)
for i in range(54):
    x = rnd(-83, 72)
    h = (1.16 + 0.54 * cos(x * 0.12)) * rnd(3.5, 11.42)
    tooth(x, rnd(62.1, 83.5), h, rnd(5.0, 9.65), rnd(-0.07, 0.13), rng.choice([haze, stone]))
for i in range(33):
    x = rnd(-65, -29)
    y = rnd(51, 67)
    h = rnd(3.0, 16.0) + 4.0 * sin(x * 0.32)
    w = rnd(0.648, 1.66)
    block(None, stone, (x, y, h * 0.5), (w * 2, w * 2, h), 0.054)
    lathe("Lantern roof", None, (x, y, h), [(w * 1.7, 0), (w * 1.39, 0.71), (w * 0.088, 4 * w)], roof, 8)
    cylinder(None, gilt, (x, y, h + 3 * w), (x, y, h + 5 * w), 0.116)
    for j in range(3):
        block(None, glass, (x + 0.619 * (j - 1), y - w, h - 1.3), (0.218, 0.121, 0.681))

# The outer bay
salt = mat("Water", "022b41", 0.198, 0.136)
t = salt.node_tree
attr = node(t, "Attribute")
attr.attribute_name = "wash"
color = attr.outputs["Color"]
bs = t.nodes.get("Principled BSDF")
for key in ["Base Color", "Emission Color"]:
    t.links.new(color, bs.inputs[key])
bs.inputs["Emission Strength"].default_value = 0.084
grit(salt, 3.61, 0.155)
columns = 420
X, Y = np.meshgrid(np.linspace(-95, 77, columns), np.linspace(-38, 115, 337))
X = X.reshape(-1).astype("f")
Y = Y.reshape(-1).astype("f")
sea = grid("Breaking waves", np.stack([X, Y, X * 0], axis=1), columns, salt)
foam = sea.data.color_attributes.new(name="wash", type="FLOAT_COLOR", domain="POINT")


def meshpos(o, co):
    """Update topology-stable animated meshes directly in Blender."""
    o.data.vertices.foreach_set("co", np.ascontiguousarray(co, dtype="f").reshape(-1))
    o.data.update()


def waves(T, x, y):
    """Five dispersive wave components shared between the ocean and particle emitters."""
    a = x * 0.665 + y * 0.31 + T * 1.74
    b = x * 0.25 - y * 0.584 - T * 2.63
    c = x * 0.877 + y * 0.921 + T * 2.6
    d = 2.912 * x - y * 1.51 + 3.62 * T
    e = 2.05 * x + 4.93 * y - T * 4.584
    swell = 0.663 * np.sin(a) + 0.385 * np.cos(b) + 0.237 * np.sin(c)
    ripples = 0.105 * np.sin(d) + 0.076 * np.sin(e)
    return 0.322 * (swell + 0.46 * swell * swell + ripples - 0.19)


def water(T, ox):
    """Displace the bay and color the wakes from both hulls."""
    a = X * 0.665 + Y * 0.31 + T * 1.74
    b = X * 0.25 - Y * 0.584 - T * 2.63
    c = X * 0.877 + Y * 0.921 + T * 2.6
    z = waves(T, X, Y)
    wake = np.maximum(0, 1 - np.abs((X - ox) ** 2 * 0.0177 + Y**2 * 0.145 - 1) * 0.71)
    trail = np.clip((ox - X) * 0.087, 0, 1) * np.clip(1 + (X - ox) * 0.037, 0, 1)
    wake += trail * np.exp(-np.square(abs(Y) - 2.14 + 0.136 * (X - ox)) * 0.849)
    hx, hy, _ = hunter.location
    wake += 0.86 * np.clip(
        1.0 - 0.687 * np.abs((X - hx) ** 2 * 0.0265 + (Y - hy + 0.17 * (X - hx)) ** 2 * 0.239 - 1.0), 0, 1
    )
    z += wake * 0.336
    dx = 0.52 * np.cos(a) - 0.18 * np.sin(b) + 0.13 * np.cos(c)
    dy = 0.22 * np.cos(a) + 0.33 * np.sin(b) + 0.116 * np.cos(c)
    meshpos(sea, np.stack([X + 0.33 * dx, Y + 0.33 * dy, z], axis=1))
    scatter = 0.12 * np.sin(X * 7 + Y * 5 + T * 2.55) + 0.19 * np.sin(X * 4 - Y * 11 - T * 3)
    white = np.clip((z + scatter + 1.36 * wake - 0.748) * 1.778, 0, 1)
    turquoise = np.clip(0.322 + 0.804 * z + 0.12 * scatter, 0, 1)
    col = np.stack(
        [
            0.003 + 0.005 * turquoise + 0.68 * white,
            0.028 + 0.255 * turquoise + 0.68 * white,
            0.073 + 0.408 * turquoise + 0.59 * white,
            np.ones_like(X),
        ],
        axis=1,
    )
    foam.data.foreach_set("color", np.ascontiguousarray(col, dtype="f").reshape(-1))


# First light in a painted sky
world = bpy.data.worlds.new("Dawn")
scene.world = world
world.use_nodes = True
t = world.node_tree
sky = node(t, "TexCoord").outputs["Normal"]
up = node(t, "SeparateXYZ", ("Vector", sky)).outputs[2]
noise = node(t, "TexNoise", ("Vector", sky), ("Scale", 5.0), ("Detail", 7.5), ("Roughness", 0.69)).outputs[0]


def op(mode, a, b):
    n = node(t, "Math", (0, a), (1, b))
    n.operation = mode
    return n.outputs[0]


p = op("ADD", 0.76, op("ADD", op("MULTIPLY", -0.46, noise), op("MULTIPLY", -1.2, up)))
clouds = ramp(
    t,
    p,
    [
        (0, "453775"),
        (0.301, "754d91"),
        (0.413, "ed8b78"),
        (0.489, "ffad72"),
        (0.564, "ffd498"),
        (0.636, "ffd190"),
        (0.705, "ff9a6d"),
        (0.752, "d98283"),
        (0.79, "bf7391"),
        (0.811, "8268b3"),
        (0.901, "507cc4"),
        (1, "13447c"),
    ],
)
back = t.nodes.get("Background")
t.links.new(clouds, back.inputs[0])
back.inputs[1].default_value = 1.44
panel("Pearl light", (14, -16, 24), (0, 0, 5), "faeaff", 9172, 15)
panel("Cool sky", (17, 17, 23), (0, 0, 6), "94cdff", 17353, 13)
panel("Sunrise", (-22, 22, 14), (-2, 0, 7), "ff934b", 54918, 9)
panel("Gold light", (-13, -12, 19), (-6, 0, 10), "ffb371", 4811, 16)

# Fine detail aboard
for y in np.linspace(-2.22, 2.22, 18):
    tube(ship, indigo, [rail(u, y / 2.65, 0.016) for u in us], 0.019)
for s in [-1, 1]:
    for u in np.linspace(-0.94, 0.836, 16):
        x, y, z = rail(u, s, 0)
        tube(ship, oak, [(x - 0.478, y, z + 0.741), (x, y, z + 0.364), (x + 0.483, y, z + 0.74)], 0.042)
    tube(ship, oak, [(-8.21, s * 2.44, 6.056), (-5.09, s * 2.44, 6.056), (-4.59, s * 2.44, 3.44)], 0.099)
    for x in np.linspace(-8.33, -5.11, 9):
        cylinder(ship, gilt, (x, s * 2.45, 5.26), (x, s * 2.45, 6.06), 0.056)
    for i in range(9):
        a = i * pi * 0.125
        tube(
            ship,
            gilt,
            [
                (-8.42, s * (1.2 + 1.135 * cos(a)), 2.86),
                (-8.47, s * (1.2 + 1.188 * cos(a)), 1.42 - 0.253 * sin(a)),
                (-8.05, s * (0.98 + 1.06 * cos(a)), 0.66),
            ],
            0.065,
        )
tube(ship, oak, [(-8.26, -2.48, 6.06), (-8.26, 2.48, 6.06)], 0.106)
for y in np.linspace(-2.34, 2.34, 13):
    cylinder(ship, gilt, (-8.264, y, 5.29), (-8.264, y, 6.04), 0.049)
for i in range(7):
    block(ship, oak, (-4.94 + 0.412 * i, 1.342, 5.039 - i * 0.42), (0.556, 1.089, 0.29), 0.042)
for i, (x, y, z) in enumerate(
    [
        (-3.62, -1.62, 2.39),
        (-4.56, -1.48, 2.57),
        (-3.91, -0.82, 2.39),
        (1.85, 1.417, 2.22),
        (2.59, 1.37, 2.29),
        (3.44, 1.32, 2.48),
    ]
):
    lathe("Casks", ship, (x, y, z), [(0.278, 0), (0.382, 0.495), (0.28, 0.89), (0.002, 0.89)], oak, 12)
    for dz in [0.113, 0.717]:
        lathe("Hoop", ship, (x, y, z), [(0.328, dz), (0.336, dz + 0.068)], gilt, 12)
# The people aboard appear at silhouette scale in the wide angle.
for i in range(9):
    q = 2 * pi * i / 9
    cylinder(ship, gilt, (-5.89, 0, 6.13), (-5.89, 0.642 * cos(q), 6.13 + 0.642 * sin(q)), 0.038)
tube(
    ship,
    oak,
    [(-5.89, 0.495 * cos(i * 0.19635), 6.13 + 0.495 * sin(i * 0.19635)) for i in range(32)],
    0.063,
    closed=True,
)


def crew(x, y, z, m, h, steer=False):
    p = group("Mariner", ship, (x, y, z))
    p.scale = (h, h, h)
    for s in [-1, 1]:
        cylinder(p, dark, (s * 0.09, s * 0.16, 0.028), (0, s * 0.11, 0.68), 0.089, 0.11)
    lathe("Cloak", p, (0, 0, 0), [(0.333, 0.316), (0.178, 0.735), (0.272, 1.133), (0.171, 1.235)], m)
    lathe("Collar", p, (0, 0, 0), [(0.257, 1.105), (0.298, 1.223), (0.115, 1.286)], gilt)
    lathe("Hood", p, (0.063, 0, 1.338), [(0.128, -0.135), (0.189, 0), (0.168, 0.113), (0.031, 0.216)], m)
    if steer:
        lathe(
            "Hat",
            p,
            (0.061, 0, 1.465),
            [(0.125, -0.074), (0.393, 0.028), (0.338, 0.131), (0.142, 0.086), (0.025, 0.192)],
            canvas,
            5,
        )
        for s in [-1, 1]:
            cylinder(p, canvas, (0, s * 0.244, 1.146), (0.37, s * 0.279, 0.909), 0.111, 0.072)
            cylinder(p, oak, (0.37, s * 0.279, 0.909), (0.693, s * 0.288, 0.976), 0.068)


crew(-6.67, 0, 5.296, canvas, 1.122, True)
crew(-6.919, -1.145, 5.296, indigo, 1.171)
for i in range(6):
    crew(
        -2.958 + (i % 3) * 0.72,
        0.29 + 0.638 * (i // 3),
        2.196,
        [dark, indigo, oak][i % 3],
        0.72 + 0.12 * (i % 3),
    )
camera = link(bpy.data.objects.new("Escape", bpy.data.cameras.new("Escape")))
scene.camera = camera


def ease(u):
    u = max(0, min(1, u))
    return u * u * (3 - 2 * u)


# Motion in the wake.
generator = np.random.default_rng(802)


def u01(n):
    return generator.random(n, dtype="f")


def unlit(name, h, w):
    m = mat(name, h)
    t = m.node_tree
    s = node(t, "Emission", ("Color", rgb(h)), ("Strength", w))
    t.links.new(s.outputs[0], t.nodes.get("Material Output").inputs[0])
    m.cycles.emission_sampling = "NONE"
    return m


def traces(n, m):
    idx = 4 * np.arange(n)
    faces = np.stack((idx, idx + 1, idx + 2, idx + 3), axis=1)
    o = surface("Sea spray", np.zeros((n * 4, 3)), faces, m)
    for key in [
        "visible_shadow",
        "visible_glossy",
        "visible_diffuse",
        "visible_transmission",
        "visible_volume_scatter",
    ]:
        setattr(o, key, False)
    return o


mist = unlit("Mist", "81b0e9", 1.1)
spray = unlit("Flying salt", "c3edff", 1.814)
ice = unlit("White spray", "ecfdff", 2.225)


def streams(obj, x, y, z, vx, vy, vz, rad):
    ctr = np.stack([x, y, z], axis=1)
    v = np.stack([vx, vy, vz], axis=1) * 0.5
    w = np.stack([rad, -0.417 * rad, np.zeros_like(rad)], axis=1)
    meshpos(obj, np.stack([ctr - v, ctr + w, ctr + v, ctr - w], axis=1))


def sprayfan(n, spot, power, span, drift, kind):
    """Emit sea spray along the bow wave and the wake."""
    o = traces(n, kind)
    x0 = spot[0] + span[0] * (u01(n) - 0.5)
    y0 = spot[1] + span[1] * (u01(n) - 0.5)
    v = (0.16 + 0.84 * u01(n) ** 1.681) * power
    a = u01(n) * 6.283
    vx = v * 0.48 * np.cos(a) + drift[0]
    vy = v * 0.29 * np.sin(a) + drift[1]
    life = 0.61 + u01(n) * 0.56
    rad = 0.008 + 0.053 * u01(n) ** 3
    fall = u01(n)

    def update(t, ox):
        age = (t + life * fall) % life
        scale = np.minimum(1, 18 * np.minimum(age, life - age))
        dx = ox
        x = x0 + age * vx + dx
        y = y0 + age * vy
        z = waves(np.asarray(t) - age, x0 + dx, y0) + 0.165 + v * age - 8.8 * age**2
        h = 0.015 + rad
        streams(o, x, y, z, vx * h * 0.35, vy * h * 0.35, (v - 17.6 * age) * h * 0.35, rad * scale)

    return update


weather = [
    sprayfan(1208, (-0.5, -2.67), 3.74, (14.7, 0.83), (-3.49, -1.45), spray),
    sprayfan(1392, (6.89, -1.03), 4.62, (2.61, 1.2), (-1.16, -2.12), ice),
    sprayfan(1033, (-8.31, -2.23), 4.19, (1.83, 1.72), (-1.61, -1.46), spray),
]
sun = unlit("Sun", "ffdf87", 25)
la = (-50, 86, 21)
surface(
    "Morning star",
    [(la[0] + 3.831 * cos(a * 0.098175), la[1], la[2] + 3.831 * sin(a * 0.098175)) for a in range(64)],
    [tuple(range(64))],
    sun,
)
for i in range(8):
    x = -2.04 + i * 0.628
    crew(x, -1.737 + 0.423 * (i % 2), rail(x / 8, 0, 0)[2], [indigo, oak, dark][i % 3], rnd(0.62, 1.164))

# Pursuer with black sails gaining on the port quarter.
hunter = group("Watch")
gunmetal = mat("Dark sail", "1e1740", 0.18, 0.56, 0.074)
block(hunter, gunmetal, (0, 0, 0.36), (13, 3.76, 2.37), 0.69)
block(hunter, gunmetal, (-5, 0, 1.987), (3.37, 3.61, 2.134), 0.45)
for x, h in [(-4, 10), (0.1, 12), (4, 8.77)]:
    cylinder(hunter, gunmetal, (x, 0, 0.5), (x, 0, h), 0.129, 0.065)
    for z, w in [(0.291, 2.413), (0.673, 1.697)]:
        a = group("Black sail", hunter, (x, 0, z * h))
        a.rotation_euler.z = 0.66
        grid(
            "Canvas",
            [
                (u * w, -0.59 * sin(v * pi), h * v * 0.31 + 0.31 * (1 - u * u))
                for v in np.linspace(0, 1, 11)
                for u in np.linspace(-1, 1, 13)
            ],
            13,
            gunmetal,
            a,
        )
        cylinder(a, gunmetal, (-w, 0, 0.31 * h), (w, 0, 0.31 * h), 0.078)
    tube(hunter, gunmetal, [(x - 2.33, -1.7, 1.9), (x, 0, h), (x + 2.14, 1.7, 1.92)], 0.036)
    for sign in [-1, 1]:
        tube(hunter, oak, [(x + sign * 1.37, -1.81, 1.89), (x, 0.04, h * 0.9)], 0.055)
    cylinder(hunter, gilt, (x, 0, h * 0.791), (x, 0, h * 0.807), 0.16)
    pennant(hunter, (x, 0, h), 3.2, 0.77, x)
for i in range(9):
    block(hunter, glass, (1.27 * i - 5.0, -1.874, 0.958), (0.292, 0.241, 0.29))
cylinder(hunter, gunmetal, (4.0, 0, 0.83), (8.99, 0, 2.912), 0.136)
for y in (-1.76, 1.76):
    tube(
        hunter,
        oak,
        [
            (-6.21, y, 3.12),
            (-3.38, y, 3.12),
            (-2.66, y, 1.92),
            (3.86, y, 1.92),
            (6.12, y, 2.34),
            (7.58, 0, 2.28),
        ],
        0.093,
    )
    tube(hunter, gilt, [(-6.21, y, 0.483), (5.9, y, 0.487), (7.58, 0, 1.58)], 0.06)
    for i in range(10):
        cylinder(hunter, oak, (-2.638 + i * 0.72, y, 1.4), (-2.638 + i * 0.72, y, 1.96), 0.05)
    for i in range(4):
        block(hunter, glass, (-5.97 + i * 0.669, y, 2.386), (0.347, 0.161, 0.514), 0.056)
    tube(
        hunter,
        gunmetal,
        [(-6, y, 2.79), (-4, 0.04, 9.25), (0.08, 0.04, 11.7), (4, 0.04, 8.53), (9, 0.04, 2.98)],
        0.062,
    )
for i in range(4):
    x = rnd(-48, -31)
    cylinder(None, stone, (x, 53, 0), (x, 53, 6.26), 0.871)
    cylinder(None, roof, (x, 53, 6.26), (x, 53, 8.76), 1.067, 0.04)
# Soft halation around the oil lamps and hot highlights
fx = bpy.data.node_groups.new("Glass", "CompositorNodeTree")
fx.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
rl = fx.nodes.new("CompositorNodeRLayers")
glare = fx.nodes.new("CompositorNodeGlare")
glare.inputs["Type"].default_value = "Fog Glow"
glare.inputs["Size"].default_value = 0.68
glare.inputs["Threshold"].default_value = 0.81
glare.inputs["Strength"].default_value = 0.73
outlet = fx.nodes.new("NodeGroupOutput")
fx.links.new(rl.outputs[0], glare.inputs[0])
fx.links.new(glare.outputs[0], outlet.inputs[0])
scene.compositing_node_group = fx


def animate(frame):
    """Track alongside the Magpie, keeping the pursuer and towers in silhouette."""
    t = frame / 24
    u = frame / 95
    T = t * 0.935
    ox = -7.27 + t * 3.675
    ship.location = (ox, 0, 0.044 + 0.222 * sin(t * 2.17) + 0.084 * sin(t * 3.7))
    ship.rotation_euler = (0.054 * sin(2.42 * t), 0.041 * cos(t * 2.15), 0.012 * sin(t * 1.7))
    hunter.location = (-44.5 + t * 6.92, 31 - 3.11 * t, 0.083 * sin(t * 3))
    hunter.rotation_euler = (0.071 * sin(t * 2), 0.043 * cos(t * 2.1), -0.171)
    for obj, l, h, k in ribbons:
        pts = []
        for j in range(5):
            for i in range(33):
                a = i / 32
                b = j / 4
                pts.append(
                    (
                        -a * l * (1 - 0.216 * (1 - abs(2 * b - 1))),
                        0.445 * a * sin(8 * a - 9 * t + k + b * 0.47),
                        -b * h + a * (0.529 * cos(6 * a - 7 * t + k) + 0.32),
                    )
                )
        meshpos(obj, pts)
    water(T, ox)
    for update in weather:
        update(T, ox)
    eye = Vector((ox + 9.99 - u * 11.67, -34.6 + 2.92 * u, 5.16 + 4.998 * u))
    aim = Vector((ox - 3.62 + 1.215 * u, 0, 7.481 - 0.37 * u))
    roll = 0.026 - 0.042 * u
    lens = 28.91 - 0.835 * u
    camera.location = eye
    q = (aim - eye).to_track_quat("-Z", "Y")
    camera.rotation_euler = (q @ Euler((0, 0, roll)).to_quaternion()).to_euler()
    camera.data.lens = lens


frames = range(start, end) if len(args) < 7 else map(int, args[6].split(","))
for f in frames:
    then = time.time()
    animate(f)
    r.filepath = str((out / f"{f:04d}.jpg").resolve())
    bpy.ops.render.render(write_still=True)
    print("Frame", f, "time", round(time.time() - then, 3), flush=True)
