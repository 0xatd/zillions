"""Eight Names • original figures and rig. Blender 5."""

from math import cos, exp, pi, sin, tau

import bmesh
import bpy
import numpy as np
from mathutils import Vector as V

O = (0.0, 0.0, 0.0)


def rgb(h):
    return tuple((int(h[i : i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))


def mat(h, metal=0, rough=0.42, glow=0, grain=0):
    m = bpy.data.materials.new(h)
    m.use_nodes = True
    m.diffuse_color = (*rgb(h), 1)
    nodes = m.node_tree.nodes
    p = nodes.get("Principled BSDF")
    for k, v in [
        ("Base Color", m.diffuse_color),
        ("Roughness", rough),
        ("Metallic", metal),
        ("Emission Color", m.diffuse_color),
        ("Emission Strength", glow),
    ]:
        p.inputs[k].default_value = v
    if grain:
        n = nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = grain
        n.inputs["Detail"].default_value = 3.0
        b = nodes.new("ShaderNodeBump")
        b.inputs["Strength"].default_value = 0.18
        b.inputs["Distance"].default_value = 0.0018
        t = nodes.new("ShaderNodeTexCoord")
        for a, z in [
            (t.outputs["Object"], n.inputs["Vector"]),
            (n.outputs["Fac"], b.inputs["Height"]),
            (b.outputs["Normal"], p.inputs["Normal"]),
        ]:
            m.node_tree.links.new(a, z)
    return m


def add(p, name, d=None, pos=O):
    o = bpy.data.objects.new(name, d)
    bpy.context.collection.objects.link(o)
    o.parent = p
    o.location = pos
    return o


def mesh(p, m, v, f, s=True, name="Sculpt"):
    d = bpy.data.meshes.new(name)
    d.from_pydata(v, [], f)
    d.materials.append(m)
    if s:
        d.polygons.foreach_set("use_smooth", np.ones(len(f), dtype=bool))
    return add(p, name, d)


def grid(p, m, N, M, fn, wrap=True, s=True):
    v = [fn(i / N, (j / M)) for j in range(M + 1) for i in range(N + (not wrap))]
    r = N + (not wrap)
    f = [
        (j * r + i, j * r + (i + 1) % r, (j + 1) * r + (i + 1) % r, (j + 1) * r + i)
        for j in range(M)
        for i in range(N)
    ]
    return mesh(p, m, v, f, s)


def ball(p, m, pos, r, s=22):
    d = bpy.data.meshes.new("Orb")
    b = bmesh.new()
    bmesh.ops.create_uvsphere(b, u_segments=abs(s), v_segments=max(5, abs(s) // 2), radius=1)
    b.to_mesh(d)
    b.free()
    if s > 0:
        for f in d.polygons:
            f.use_smooth = True
    d.materials.append(m)
    o = add(p, "Orb", d, pos)
    o.scale = (r, r, r) if type(r) in (int, float) else r
    return o


def lathe(p, m, levels, n=36, s=True):
    return grid(p, m, n, len(levels) - 1, lambda u, v: profil(u, *levels[round(v * (len(levels) - 1))]), s=s)


def profil(u, z, x, y=None, b=0):
    return (sin(tau * u) * x, -cos(tau * u) * (x if y == None else y) + b, z)


def pipe(p, m, points, r=0.01, w=1, n=9, steps=3, side=None, s=True, flute=False):
    pts = [V(x[:3]) for x in points]
    rs = [x[3] if len(x) > 3 else r for x in points]

    def samp(L, t):
        i = min(len(L) - 2, int(t))
        u = t - i
        a, b, c, d = L[max(i - 1, 0)], L[i], L[i + 1], L[min(i + 2, len(L) - 1)]
        return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * b - a - 3 * c + d)))

    frames = []
    prev = V(side or (1, 0, 0))
    for i in range(steps * (len(pts) - 1) + 1):
        t = i / steps
        x = samp(pts, t)
        z = (samp(pts, min(t + 0.001, len(pts) - 1)) - samp(pts, max(t - 0.001, 0))).normalized()
        if abs(prev.dot(z)) > 0.999:
            prev = z.orthogonal().normalized()
        y = z.cross(prev).normalized()
        prev = y.cross(z).normalized()
        a = max(0.0003, samp(rs, t))
        frames.append((x, a * prev, a * w * y))

    def fn(u, v):
        x, y, z = frames[round(v * (len(frames) - 1))]
        if flute:
            q = tau * u + 0.14 * sin(v * 4.5)
            a = 1 + 0.032 * cos(q * 8) + 0.018 * cos(q * 16 + v) + 0.015 * cos(q * 4)
            return x + (y * cos(tau * u) + z * sin(tau * u)) * a
        return x + y * cos(tau * u) + z * sin(tau * u)

    return grid(p, m, n, len(frames) - 1, fn, s=s)


def ring(p, m, pos, r, b, rot=0, n=56):
    o = grid(
        p,
        m,
        n,
        10,
        lambda u, v: (
            (r + b * cos(tau * v)) * sin(tau * u),
            -(r + b * cos(tau * v)) * cos(tau * u),
            b * sin(tau * v),
        ),
    )
    o.location = pos
    o.rotation_euler.x = rot
    return o


def edge(o, size=0.003):
    a = o.modifiers.new("Rolled edge", "BEVEL")
    a.width = size
    a.segments = 2
    return o


def gauss(u):
    return exp(-u * u)


brass = mat("d38326", 0.82, 0.27, grain=72)
gold = mat("ffbe44", 0.73, 0.245, grain=100)
glint = mat("fff3cd", 0.1, 0.2, 2.3)
ink = mat("180e19", 0.01, 0.49)
bone = mat("fff1d3", 0.03, 0.36, 0.09)
chestnut = mat("512222", 0.02, 0.34, grain=75)
dark = mat("260e13", 0, 0.61)
lace = mat("e7bf8e", 0, 0.6, grain=110)
sea = mat("235632", 0, 0.55, grain=120)
jade = mat("549328", 0, 0.44, grain=83)
lime = mat("b4c635", 0.2, 0.34)
ruby = mat("681630", 0.02, 0.4, grain=95)
red = mat("a02641", 0.01, 0.44, grain=97)
coat = mat("241627", 0.09, 0.44, grain=100)
leather = mat("5e2d20", 0.1, 0.419, grain=140)
glove = mat("391d20", 0.05, 0.35, grain=120)
emerald = mat("00c95e", 0.52, 0.16, 0.21)


class Actor:
    def __init__(self, r):
        self.r = r
        self.side = 1 if r else -1
        self.base = b = add(
            None, "Captain Rill" if r else "Fen", pos=(-self.side * 0.88, 0, 0.87 if r else 0.97)
        )
        b.rotation_euler.z = self.side * 0.44
        self.head = add(b, "Gaze", pos=(0, -0.088, 0.97))
        self.skin = mat("ad5737" if r else "c56c45", 0.006, 0.538, grain=163)
        self.blush = mat("944029" if r else "a9482b", 0.01, 0.48)
        self.hair = mat("211321" if r else "33171c", 0.04, 0.443, grain=92)
        self.streak = mat("4b2840" if r else "643027", 0.05, 0.413)
        self.muzzle = mat("742327" if r else "873a2e", 0, 0.435)
        self.face()
        self.crown()
        self.uniform()

    def face(self):
        h, r, k = self.head, self.r, self.skin
        # jaw, canines, zygoma, temple and brow
        rings = [
            (-0.357, 0.01, 0.048, -0.16),
            (-0.345, 0.084, 0.116, -0.127),
            (-0.308, 0.137, 0.167, -0.088),
            (-0.237, 0.198, 0.207, -0.041),
            (-0.17, 0.226, 0.243, -0.009),
            (-0.10, 0.274, 0.263, 0),
            (-0.066, 0.289, 0.267, 0),
            (-0.026, 0.282, 0.264, 0),
            (0.04, 0.272, 0.279, 0),
            (0.082, 0.284, 0.30, 0),
            (0.18, 0.292, 0.303, 0.02),
            (0.275, 0.248, 0.253, 0.03),
            (0.337, 0.165, 0.145, 0.03),
            (0.37, 0.009, 0.013, 0.03),
        ]
        if not r:
            rings = [
                (z * 1.12 if z < -0.13 else z, min(0.31, x + (0.036 if z < -0.17 else 0.012)), a, b)
                for z, x, a, b in rings
            ]
        Z, X, A, B = zip(*rings)

        def yz(z):
            i = max(0, min(len(Z) - 2, sum(t < z for t in Z) - 1))
            u = (z - Z[i]) / (Z[i + 1] - Z[i])
            return [a[i] + u * (a[i + 1] - a[i]) for a in (X, A, B)]

        def front(x, z):
            x = abs(x)
            rad, d, b = yz(z)
            v = b - d * max(0.001, 1 - (x / max(rad, 0.01)) ** 2.45) ** 0.49
            # planes of the orbital rim and cheek
            v += 0.014 * gauss((x - 0.13) / 0.079) * gauss(z / 0.052)
            v -= 0.017 * gauss((x - 0.185) / 0.068) * gauss((z + 0.074) / 0.046)
            v -= 0.028 * gauss(x / 0.115) * gauss((z + 0.196) / 0.061)
            v += 0.008 * gauss(x / 0.09) * gauss((z + 0.267) / 0.018)
            return v

        self.front = front

        def sculpt(u, v):
            z = Z[0] + v * (Z[-1] - Z[0])
            rad, d, b = yz(z)
            x = sin(tau * u) * rad
            return (x, front(x, z) if cos(tau * u) > 0 else b - d * cos(tau * u), z)

        self.skull = grid(h, k, 96, 90, sculpt)
        self.rest = np.array([v.co[:] for v in self.skull.data.vertices])
        self.rest[:, 1] -= 0.001
        # planar nose, hand cut bridge and nostrils
        a = 1 if r else 1.15
        lathe(
            h,
            k,
            [
                (-0.141 * a, 0.008, 0.016, -0.275),
                (-0.131 * a, 0.047, 0.039, -0.289),
                (-0.112 * a, 0.057, 0.057, -0.306),
                (-0.094 * a, 0.046, 0.063, -0.314),
                (-0.067 * a, 0.038, 0.056, -0.298),
                (-0.018, 0.034, 0.046, -0.276),
                (0.061, 0.045, 0.034, -0.267),
                (0.112, 0.052, 0.023, -0.256),
            ],
            14,
        )
        self.eyes = []
        self.hoops = []
        # fine details in the cheek plane
        if not r:
            for color, offset in [(self.blush, 0), (mat("f39e77"), 0.004)]:
                pts = []
                for x, z, w in [(0.163, -0.058, 0.001), (0.179, -0.088, 0.004), (0.215, -0.136, 0.0005)]:
                    x += offset
                    pts.append((x, front(x, z) - 0.003, z, w))
                pipe(h, color, pts)
        drop = mat("bf8366", 0.24, 0.099)
        self.drips = []
        for d in [-1, 1]:
            for i in range(2):
                bead = ball(h, drop, O, (0.004, 0.001, 0.011), 10)
                self.drips.append((bead, d, i))
            for i in range(14 if r else 8):
                x = d * (0.071 + 0.138 * (i * 0.699 % 1))
                z = -0.061 - 0.032 * (0.5 + 0.5 * sin(23 * i + d)) - 0.021 * (i * 0.754 % 1)
                ball(h, self.blush, (x, front(x, z) - 0.0021, z), 0.00114 + 0.00105 * (1 + sin(i * 1.442)), 8)
        for d in [-1, 1]:
            ball(h, k, (d * 0.048, -0.299, -0.11 * a), (0.033, 0.032, 0.024))
            ball(h, dark, (d * 0.043, -0.329, -0.122 * a), (0.017, 0.007, 0.007)).rotation_euler.y = -d * 0.3
            # ears
            ball(h, k, (d * 0.286, 0.002, -0.078), (0.066, 0.056, 0.103)).rotation_euler.y = d * 0.41
            if r:
                self.hoops.append((ring(h, gold, (d * 0.31, -0.027, -0.22), 0.082, 0.013, pi * 0.5), d))
                ball(h, gold, (d * 0.302, -0.073, -0.144), 0.024)
            else:
                for col, y, w in [(k, 0, 0.093), (self.blush, -0.048, 0.050)]:
                    pipe(
                        h,
                        col,
                        [
                            (d * 0.259, y, -0.08, w),
                            (d * 0.334, y - 0.005, -0.057, w * 0.8),
                            (d * 0.47, y - 0.01, 0.025, 0.001),
                        ],
                        w=0.60,
                        side=(0, 0, 1),
                    )
                pipe(
                    h,
                    k,
                    [
                        (d * 0.264, -0.048, -0.08, 0.014),
                        (d * 0.33, -0.066, -0.026, 0.02),
                        (d * 0.467, -0.013, 0.025, 0.001),
                    ],
                )
                if d < 0:
                    ring(h, gold, (d * 0.34, -0.033, -0.093), 0.028, 0.007, 1.5)
            eye = add(h, "Eye", pos=(d * 0.124, -0.274, 0.002))
            eye.rotation_euler.z = d * 0.34
            eye.rotation_euler.y = -d * (0.115 if r else 0.025)
            lid = add(eye, "Lids")

            def eyePt(u, v):
                x = u * 2 - 1
                z = (v - 0.44) * (0.061 if r else 0.059) * (1 - x * x) ** 0.75
                return x * 0.083, -0.010 - 0.016 * (1 - x * x) + 6.1 * z * z, z

            grid(lid, bone, 32, 10, eyePt, False)
            for v, col, thick in [(0, self.blush, 0.006), (1, ink, 0.010 if r else 0.008)]:
                pts = []
                for i in range(13):
                    x, y, z = eyePt(i / 12, v)
                    pts.append((d * x, y - 0.004, z, thick * (0.35 + 0.76 * sin(i * pi / 12))))
                if v and r:
                    pts.extend([(d * 0.1, -0.01, 0.009, 0.005), (d * 0.122, 0.002, 0.022, 0.0005)])
                pipe(lid, col, pts, steps=2)
            pupil = add(lid, "Look")
            for radius, dy, col in [
                (0.032, -0.027, ink),
                (0.028, -0.029, mat("894016" if r else "9a4812", 0.15, 0.26)),
                (0.020, -0.032, dark),
            ]:
                ball(pupil, col, (0, dy, 0.004), (radius, 0.005, radius))
            ball(pupil, glint, (-0.011, -0.038, 0.017), 0.006)
            ball(pupil, gold, (0.009, -0.035, -0.014), 0.003)
            brow = add(eye, "Brow", pos=(0, -0.034, 0.069))
            pipe(
                brow,
                self.hair,
                [
                    (d * x, y, z, t * (0.69 if r else 1))
                    for x, y, z, t in [
                        (-0.089, 0, -0.006, 0.004),
                        (-0.062, -0.009, 0, 0.027),
                        (0.018, -0.01, 0.019, 0.023),
                        (0.055, -0.003, 0.022, 0.017),
                        (0.123, 0.025, -0.006, 0.001),
                    ]
                ],
                side=(0, 0, 1),
                w=0.83,
            )
            self.eyes.append((d, lid, pupil, brow))
        self.mouth = add(h, "Speech")
        self.lips = []
        for i, col in enumerate([dark, bone, self.muzzle, self.muzzle]):
            self.lips.append(grid(self.mouth, col, 32, 5, lambda u, v: (u, v, 0), False))
        if not r:
            self.beard = add(h, "Goatee")
            for d in [-1, 1, 0]:
                pipe(
                    self.beard,
                    self.hair,
                    [
                        (d * 0.056, -0.249, -0.318, 0.002),
                        (d * 0.047, -0.252, -0.37, 0.038 if d else 0.047),
                        (d * 0.038, -0.227, -0.439 if d else -0.479, 0.0003),
                    ],
                    w=0.53,
                )

    def crown(self):
        h, r = self.head, self.r
        hair = self.hair
        ball(h, hair, (0, 0.085, 0.118), (0.365, 0.342, 0.337))
        self.tails = []
        white = mat("ffe6cb", 0.1, 0.33)

        def lock(p, L, col=hair, accent=None, w=0.71):
            pipe(p, col, L, w=w, n=48, steps=6, flute=True)
            if accent:
                for th in [-1.07, -1.27, -1.95, -2.25]:
                    path = []
                    for j, (x, y, z, a) in enumerate(L):
                        v = V(L[min(len(L) - 1, j + 1)][:3]) - V(L[max(j - 1, 0)][:3])
                        v.normalize()
                        if j == 0:
                            ax = V((1, 0, 0))
                        by = v.cross(ax).normalized()
                        ax = by.cross(v).normalized()
                        pt = V((x, y, z)) + ax * (a * cos(th)) + by * (a * w * sin(th))
                        path.append((*pt, a * (0.028 if th == -1.07 else 0.045)))
                    pipe(p, accent if th in [-1.07, -1.95] else col, path, steps=5, n=5)

        for d in [-1, 1]:
            for i in range(4):
                a = d * (0.195 + i * 0.041)
                b = 0.21 - 0.075 * i
                p = add(h, "Curl")
                self.tails.append(p)
                lock(
                    p,
                    [
                        (a, b, 0.21, 0.08),
                        (a * 1.23, b + 0.04, -0.04, 0.111),
                        (a * 1.31, b + 0.13, -0.18, 0.13),
                        (a * 1.47, b + 0.10, -0.31, 0.114),
                        (a * 1.76, b + 0.14, -0.42, 0.092),
                        (a * 1.96, b + 0.065, -0.57, 0.060),
                        (a * 2.27, b + 0.09, -0.60, 0.001),
                    ]
                    if r
                    else [
                        (a, b, 0.17, 0.09),
                        (a, b, -0.02, 0.125),
                        (a * 1.16, b + 0.12, -0.26, 0.095),
                        (a * 1.36, b + 0.08, -0.38, 0.006),
                    ],
                    accent=self.streak,
                )
            lock(
                h,
                [
                    (d * 0.172, -0.118, 0.269, 0.067),
                    (d * 0.273, -0.18, 0.137, 0.077),
                    (d * 0.314, -0.149, 0.036, 0.064),
                    (d * 0.269, -0.152, -0.033, 0.045),
                    (d * 0.255, -0.201, -0.09, 0.018),
                    (d * 0.279, -0.201, -0.145, 0.001),
                ],
                accent=self.streak,
            )
        if r:
            lock(
                h,
                [
                    (0.12, -0.21, 0.27, 0.053),
                    (-0.022, -0.31, 0.196, 0.075),
                    (-0.183, -0.313, 0.143, 0.072),
                    (-0.31, -0.259, 0.057, 0.087),
                    (-0.376, -0.175, 0.061, 0.056),
                    (-0.426, -0.147, 0.017, 0.002),
                ],
                accent=self.streak,
            )
            lock(
                h,
                [
                    (0.008, -0.369, 0.246, 0.047),
                    (-0.137, -0.405, 0.201, 0.061),
                    (-0.225, -0.371, 0.133, 0.053),
                    (-0.237, -0.322, 0.047, 0.043),
                    (-0.307, -0.251, -0.036, 0.053),
                    (-0.351, -0.223, -0.067, 0.023),
                    (-0.327, -0.233, -0.13, 0.001),
                ],
                white,
                lace,
            )
            hat = add(h, "Three winds", pos=(0, 0, 0.235))
            hat.rotation_euler = (0.078, -0.092, -0.215)
            lathe(
                hat,
                ruby,
                [
                    (0.01, 0.412, 0.414),
                    (0.14, 0.434, 0.448),
                    (0.248, 0.359, 0.371),
                    (0.27, 0.32, 0.332),
                    (0.304, 0.01),
                ],
            )
            lathe(hat, glove, [(0.025, 0.439, 0.45), (0.13, 0.449, 0.458)])

            def brim(u, v):
                a = tau * u
                l = cos(3 * a)
                rad = 0.36 + v * (0.242 + 0.109 * l)
                return sin(a) * rad, -cos(a) * rad, 0.015 + (0.188 - 0.12 * l) * v**2.25 - 0.066 * v

            o = grid(hat, ruby, 96, 14, brim)
            o.modifiers.new("Leather", "SOLIDIFY").thickness = 0.032
            for b, s in [(1, 0.021), (0.887, 0.004)]:
                pipe(hat, gold, [brim(i / 96, b) for i in range(97)], s, steps=1)
            for i in range(27):
                x, y, z = brim(i / 27, 0.945)
                ball(hat, brass, (x, y, z + 0.007), 0.01, 9)
            for i in range(3):
                lock(
                    hat,
                    [
                        (0.34, 0, 0.07, 0.013),
                        (0.465, 0.089, 0.273, 0.056),
                        (0.614, 0.252, 0.29 + i * 0.08, 0.057),
                        (0.741, 0.43, 0.224 + i * 0.14, 0.001),
                    ],
                    red if i else lace,
                    gold,
                    0.24,
                )
        else:
            lock(
                h,
                [
                    (0.145, -0.18, 0.32, 0.084),
                    (0.075, -0.321, 0.235, 0.118),
                    (-0.083, -0.381, 0.203, 0.094),
                    (-0.271, -0.363, 0.174, 0.071),
                    (-0.384, -0.326, 0.074, 0.093),
                    (-0.498, -0.185, 0.024, 0.001),
                ],
                accent=self.streak,
            )
            lock(
                h,
                [
                    (0.048, -0.294, 0.17, 0.034),
                    (-0.054, -0.346, 0.144, 0.049),
                    (-0.082, -0.345, 0.105, 0.027),
                    (-0.136, -0.344, 0.083, 0.001),
                ],
            )
            lock(
                h,
                [
                    (0.199, -0.147, 0.253, 0.07),
                    (0.228, -0.273, 0.169, 0.087),
                    (0.348, -0.225, 0.107, 0.045),
                    (0.392, -0.168, 0.148, 0.0004),
                ],
                accent=self.streak,
            )
            lock(
                h,
                [
                    (-0.169, -0.189, 0.241, 0.063),
                    (-0.29, -0.3, 0.112, 0.081),
                    (-0.37, -0.24, 0.025, 0.048),
                    (-0.416, -0.144, -0.06, 0.024),
                    (-0.378, -0.123, -0.142, 0.0005),
                ],
                accent=self.streak,
            )

            def hood(u, v):
                a = (u - 0.5) * 4.4
                return (
                    0.49 * sin(a) * (1 - 0.15 * v),
                    -0.40 + 0.275 * abs(sin(a)) + 0.784 * v,
                    0.458 * cos(a) + 0.069 - 0.40 * v * v - 0.06 * abs(sin(3 * a)) * (1 - v),
                )

            o = grid(h, sea, 54, 24, hood, False)
            o.modifiers.new("Hood", "SOLIDIFY").thickness = 0.04
            for v, t, c in [(0, 0.024, jade), (0.04, 0.01, lime)]:
                pipe(h, c, [hood(i / 54, v) for i in range(55)], t, steps=2)
            for d in [-1, 1]:
                pipe(
                    h,
                    jade,
                    [
                        (0.462 * d, -0.165, -0.101, 0.023),
                        (0.447 * d, -0.13, -0.244, 0.071),
                        (0.463 * d, 0.16, -0.342, 0.148),
                        (0.421 * d, 0.318, -0.57, 0.148),
                    ],
                )

    def uniform(self):
        b, r, k = self.base, self.r, self.skin
        base, fold, piping = (ruby, red, gold) if r else (sea, jade, lime)
        lathe(b, k, [(0.32, 0.24), (0.48, 0.158), (0.98, 0.166)])
        lathe(
            b,
            coat if r else glove,
            [
                (-0.76, 0.339, 0.236),
                (-0.12, 0.354, 0.234),
                (0.06, 0.403, 0.266),
                (0.23, 0.51, 0.325),
                (0.41, 0.481, 0.26),
                (0.532, 0.241, 0.171),
            ],
        )
        ball(b, base, (0, 0.19, -0.03), (0.661, 0.315, 0.59))
        lathe(
            b,
            lace if r else sea,
            [
                (0, 0.162, 0.087, -0.224),
                (0.241, 0.188, 0.107, -0.239),
                (0.43, 0.213, 0.067, -0.204),
                (0.525, 0.156, 0.222),
            ],
        )
        for i in range(4):
            z = 0.098 + i * 0.072
            for d in [-1, 1]:
                pipe(
                    b,
                    leather if r else brass,
                    [(d * 0.079, -0.338, z, 0.006), (-d * 0.079, -0.348, z + 0.055, 0.007)],
                )
                ball(b, gold, (d * 0.079, -0.342, z), 0.012, 10)
        for d in [-1, 1]:

            def lapel(u, v, d=d):
                return (
                    d * (0.071 + 0.128 * v + u * (0.104 + 0.068 * v)),
                    -0.271 - 0.116 * sin(v * pi) - 0.012 * cos(u * tau) + 0.031 * u,
                    -0.128 + 0.739 * v - 0.136 * u * v,
                )

            j = grid(b, base, 12, 20, lapel, False)
            j.modifiers.new("Edge", "SOLIDIFY").thickness = 0.047
            pipe(b, gold, [lapel(0, i / 15) for i in range(16)], 0.013)
            for i in range(4):
                ball(b, brass, lapel(0.52, 0.245 + i * 0.14), 0.027)
            for i in range(3):
                pipe(
                    b,
                    fold if i == 2 else base,
                    [
                        (d * 0.17, -0.305, 0.281 + 0.038 * i, 0.03),
                        (d * 0.254, -0.198, 0.437 + 0.064 * i, 0.083),
                        (d * 0.427, 0.004, 0.48 + 0.018 * i, 0.116),
                        (d * 0.496, 0.202, 0.378, 0.141),
                    ],
                )
            pipe(
                b,
                piping,
                [
                    (d * 0.165, -0.347, 0.321, 0.008),
                    (d * 0.239, -0.275, 0.55, 0.018),
                    (d * 0.372, -0.107, 0.61, 0.022),
                    (d * 0.443, 0.178, 0.62, 0.017),
                ],
            )
            if r or d < 0:
                ball(b, base, (d * 0.507, 0, 0.329), (0.238, 0.29, 0.202))
                for i in range(3):
                    ring(
                        b,
                        brass if i == 1 else fold,
                        (d * 0.525, 0, 0.285 + i * 0.049),
                        0.24,
                        0.009 if i == 1 else 0.023,
                    ).rotation_euler.y = d * 0.27
            else:
                g = add(b, "Shield of Highmere", pos=(0.574, -0.028, 0.333))
                g.rotation_euler = (0.256, 0.282, 0.063)
                for i in range(3):
                    z = i * 0.096 - 0.09
                    a = 0.342 - 0.041 * i
                    edge(
                        lathe(
                            g,
                            brass if i == 2 else coat,
                            [
                                (z - 0.073, a - 0.024),
                                (z - 0.029, a),
                                (z + 0.057, a - 0.042),
                                (z + 0.142, a - 0.145),
                                (z + 0.149, 0.032),
                                (z + 0.146, 0),
                            ],
                            14,
                            False,
                        )
                    )
                    edge(
                        lathe(
                            g,
                            gold,
                            [
                                (z - 0.041, a),
                                (z - 0.023, a + 0.013),
                                (z + 0.007, a + 0.003),
                                (z + 0.021, a - 0.019),
                            ],
                            14,
                            False,
                        )
                    )
                med = add(g, "Sun", pos=(0.027, -0.292, 0.096))
                med.rotation_euler.x = -0.316
                for i in range(10):
                    a = tau * i / 10
                    o = add(med, "Ray")
                    o.rotation_euler.y = a
                    edge(
                        mesh(
                            o,
                            gold,
                            [
                                (0, 0.02, 0.263 if i % 2 == 0 else 0.205),
                                (-0.065, 0, 0.097),
                                (0.065, 0, 0.097),
                                (0, -0.074, 0.132),
                            ],
                            [(0, 1, 3), (0, 3, 2), (2, 1, 0), (1, 2, 3)],
                            False,
                        )
                    )
                ring(med, gold, (0, -0.048, 0), 0.112, 0.024, pi / 2)
                ball(med, emerald, (0, -0.062, 0), (0.098, 0.069, 0.098), -10)
            # both arms articulated
        self.arms = []
        for d in [-1, 1]:
            upper = add(None, "Upper sleeve")
            low = add(None, "Gauntlet")
            hand = add(None, "Fist")
            self.arms.append((d, upper, low, hand))
            lathe(
                upper,
                base if r else coat,
                [(0, 0.13), (0.25, 0.191), (0.676, 0.164), (0.885, 0.139), (1, 0.113)],
            )
            for i in range(3):
                ring(upper, brass if i == 1 else fold, (0, 0, 0.524 + i * 0.068), 0.181 - i * 0.006, 0.018)
            ball(low, lace if r else glove, O, 0.135)
            lathe(low, lace if r else glove, [(-0.005, 0.116), (0.199, 0.137), (0.737, 0.105), (0.98, 0.081)])
            lathe(low, glove, [(0.33, 0.134), (0.371, 0.142), (0.5, 0.13), (0.805, 0.091), (0.882, 0.097)])
            for i, z in enumerate([0.353, 0.472, 0.665, 0.858]):
                ring(low, brass if i == 1 else gold, (0, 0, z), 0.154 - z * 0.061, 0.013)
            self.fist(hand, d)

    def fist(self, p, d):
        skin = self.skin if self.r else leather
        ball(p, skin, (0, 0.054, 0), (0.128, 0.067, 0.107))
        for i in range(4):
            x = (i - 1.5) * 0.058
            pipe(
                p,
                skin,
                [
                    (x, 0.063, -0.035, 0.031),
                    (x, 0.051, 0.073, 0.042),
                    (x, -0.035, 0.089, 0.035),
                    (x, -0.081, 0.033, 0.034),
                    (x, -0.068, -0.016, 0.027),
                    (x, -0.036, -0.036, 0.009),
                ],
            )
            if not self.r:
                pipe(p, brass, [(x, 0.026, 0.111, 0.013), (x, -0.04, 0.112, 0.012), (x, -0.068, 0.091, 0.01)])
        pipe(
            p,
            skin,
            [
                (d * 0.089, 0.049, -0.022, 0.05),
                (d * 0.124, 0.005, -0.075, 0.042),
                (d * 0.094, -0.056, -0.088, 0.042),
                (d * 0.026, -0.084, -0.057, 0.034),
                (d * 0.013, -0.08, -0.047, 0.001),
            ],
        )

    def emote(self, t, amount, width, look, focus, furrow, sorrow, blink):
        r = self.r
        for d, lid, pupil, brow in self.eyes:
            pupil.location.x = look * 0.033 - d * 0.004
            pupil.location.z = focus * 0.008
            lid.scale.z = max(0.055, (1 - blink) * (1 - 0.234 * furrow + 0.093 * sorrow))
            brow.location.z = (
                0.064 - 0.013 * furrow + 0.022 * sorrow + 0.006 * d * sin(t * 4.1) + 0.006 * amount
            )
            brow.rotation_euler.y = -d * (0.103 + 0.237 * furrow - 0.387 * sorrow + 0.043 * d * sin(t * 4.1))
        for o, d in self.hoops:
            o.rotation_euler.z = d * 0.56 + 0.147 * sin(t * 4.16 + d)
            o.location.x = d * 0.301 + 0.012 * cos(t * 3.971 + d)
            o.location.y = -0.084 + 0.018 * cos(t * 4.14)
        for bead, d, i in self.drips:
            q = (t * (0.61 + i * 0.093) + d * 0.21 + i * 0.14) % 1
            x = d * (0.117 + 0.064 * i - 0.022 * q)
            z = -0.053 - 0.151 * q
            bead.location = (x, self.front(x, z) - 0.0033, z)
            bead.scale = (0.00236 * sin(q * pi), 0.0024 * sin(q * pi), 0.0092 * sin(q * pi))
        b = 0.046 * amount
        verts = self.rest.copy()
        verts[:, 2] -= b * np.clip((-0.148 - verts[:, 2]) / 0.162, 0, 1)
        self.skull.data.vertices.foreach_set("co", verts.astype("f").ravel())
        self.skull.data.update()
        if not r:
            self.beard.location.z = -b
        for i, o in enumerate(self.lips):
            v = []
            for j in range(6):
                for a in range(33):
                    u = a / 16 - 1
                    g = (1 - u * u) ** 0.6
                    x = u * ((0.088 if r else 0.094) + width * 0.026 - 0.018 * amount)
                    z = (-0.195 if r else -0.218) - u * u * (0.017 + 0.013 * sorrow) + 0.003 * sin(2 * t) * u
                    y = self.front(x, z) - 0.006 - 0.004 * g
                    L = z - g * (0.004 + b * 1.29)
                    T = z + g * (0.004 + 0.009 * amount)
                    if i == 0:
                        v.append((x, y, L + (T - L) * j / 5))
                    if i == 1:
                        v.append((x, y - 0.002, T - min(0.0105 * g, (T - L) * 0.293) * j / 5))
                    if i == 2:
                        v.append(
                            (
                                x,
                                y - 0.009 * g * sin(pi * j / 5) + 0.009 * (j / 5) ** 3,
                                T + g * (0.014 + 0.006 * gauss((abs(u) - 0.3) / 0.17)) * j / 5,
                            )
                        )
                    if i == 3:
                        v.append(
                            (x, y - 0.013 * g * sin(pi * j / 5) + 0.026 * (j / 5) ** 2, L - 0.022 * g * j / 5)
                        )
            o.data.vertices.foreach_set("co", np.array(v, dtype="f").ravel())
            o.data.update()
        for i, o in enumerate(self.tails):
            o.rotation_euler.y = 0.064 * sin(t * 4 + i * 0.5) + 0.05 * sin(8 * t + 0.3 * i)
            o.rotation_euler.x = 0.056 * sin(t * 4 + 0.25 * i)

    def reach(self, targets):
        for (d, a, b, c), (pos, angle, roll) in zip(self.arms, targets):
            c.location = pos
            c.rotation_euler = (roll, angle, 0)
            start = self.base.matrix_world @ V((d * 0.495, 0, 0.34))
            finish = c.location + c.rotation_euler.to_matrix() @ V((0, 0.115, 0))
            vec = finish - start
            joint = start.lerp(finish, 0.49) + V((d * 0.165, 0.08, -0.195)) * min(
                1.15, max(0.31, (1.53 - vec.length) * 2)
            )
            for o, A, B in [(a, start, joint), (b, joint, finish)]:
                o.location = A
                o.rotation_euler = (B - A).to_track_quat("Z", "Y").to_euler()
                o.scale.z = (B - A).length
