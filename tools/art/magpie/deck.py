"""Magpie's wet quarterdeck. Blender 5.3.

The animation is sampled in seconds so a cut may start anywhere on the
same storm clock. Build once in the scene, then call tick(seconds) before
each render. The wheel, rain, actors, sky, camera and key light belong to
the shot. Banding, rope lays and creases here are geometry, not cards.
"""

from math import cos, pi, sin, tau

import bpy
from mathutils import Vector

_PREFIX = "Magpie deck · "
_Z = Vector((0.0, 0.0, 1.0))


def _surface(name, color, metal=0.0, rough=0.38, coat=0.1, glow=0.0, grain=False):
    material = bpy.data.materials.new(_PREFIX + name)
    material.use_nodes = True
    material.diffuse_color = (*color, 1.0)
    tree = material.node_tree
    p = tree.nodes.get("Principled BSDF")
    inputs = p.inputs
    inputs["Base Color"].default_value = (*color, 1.0)
    inputs["Metallic"].default_value = metal
    inputs["Roughness"].default_value = rough
    inputs["Coat Weight"].default_value = coat
    inputs["Coat Roughness"].default_value = 0.16
    if glow:
        inputs["Emission Color"].default_value = (*color, 1.0)
        inputs["Emission Strength"].default_value = glow
        # The direct lights are explicit. Avoid sampling hundreds of
        # tiny light facets for indirect illumination through the rail.
        material.cycles.emission_sampling = "NONE"
    if grain:
        tex = tree.nodes.new("ShaderNodeTexCoord")
        scale = tree.nodes.new("ShaderNodeVectorMath")
        scale.operation = "MULTIPLY"
        scale.inputs[1].default_value = (42.0, 1.6, 35.0)
        noise = tree.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 1.0
        noise.inputs["Detail"].default_value = 2.0
        ramp = tree.nodes.new("ShaderNodeValToRGB")
        for elem, pos, x in zip(ramp.color_ramp.elements, [0.18, 0.8], [0.38, 1.4]):
            elem.position = pos
            elem.color = (*[c * x for c in color], 1.0)
        for a, b in [
            (tex.outputs["Object"], scale.inputs[0]),
            (scale.outputs[0], noise.inputs["Vector"]),
            (noise.outputs["Fac"], ramp.inputs[0]),
            (ramp.outputs[0], inputs["Base Color"]),
        ]:
            tree.links.new(a, b)
    if name == "fire glass":
        vert = tree.nodes.new("ShaderNodeSeparateXYZ")
        coord = tree.nodes.new("ShaderNodeTexCoord")
        tree.links.new(coord.outputs["Object"], vert.inputs[0])
        mapping = tree.nodes.new("ShaderNodeMapRange")
        mapping.inputs[1].default_value = -0.67
        mapping.inputs[2].default_value = -0.30
        gradient = tree.nodes.new("ShaderNodeValToRGB")
        ramp = gradient.color_ramp
        ramp.elements[0].color = (1.0, 0.146, 0.003, 1.0)
        ramp.elements[1].color = (1.0, 0.138, 0.008, 1.0)
        ramp.elements.new(0.42).color = (1.0, 0.614, 0.115, 1.0)
        ramp.elements.new(0.65).color = (1.0, 0.413, 0.076, 1.0)
        ramp.interpolation = "B_SPLINE"
        tree.links.new(vert.outputs[2], mapping.inputs[0])
        tree.links.new(mapping.outputs[0], gradient.inputs[0])
        tree.links.new(gradient.outputs[0], inputs["Emission Color"])
        inputs["Emission Strength"].default_value = 5.4
    return material


class _Hull:
    """Batch wood, iron, line and glass into a handful of movable pieces."""

    def __init__(self, collection):
        self.collection = collection
        self.v, self.f, self.ids, self.smooth = [], [], [], []
        self.materials = {}

    def face(self, mat, *idx, smooth=False):
        self.f.append(idx)
        self.ids.append(self.materials.setdefault(mat, len(self.materials)))
        self.smooth.append(smooth)

    def vertex(self, p):
        self.v.append(tuple(p))
        return len(self.v) - 1

    def loop(self, center, x, y, n, phase=0):
        return [self.vertex(center + cos(a) * x + sin(a) * y) for a in (phase + tau * i / n for i in range(n))]

    def join(self, m, a, b, smooth=False):
        for i in range(len(a)):
            self.face(m, a[i - 1], a[i], b[i], b[i - 1], smooth=smooth)

    def lathe(self, x, y, sections, n=12, phase=0.0, smooth=False):
        prev = None
        for z, r, material in sections:
            ring = self.loop(Vector((x, y, z)), Vector((r, 0, 0)), Vector((0, r, 0)), n, phase)
            if prev is None:
                self.face(material, *reversed(ring))
            else:
                self.join(material, prev, ring, smooth)
            prev = ring
        self.face(material, *ring)

    def rail(self, mat, a, b, width, height):
        """Oak spar, corner highlights cut by an actual planar chamfer."""
        p, q = Vector(a), Vector(b)
        t = (q - p).normalized()
        z = _Z if abs(t.z) < 0.94 else Vector((0.0, 1.0, 0.0))
        lateral = z.cross(t).normalized()
        up = t.cross(lateral)
        w, h = width * 0.5, height * 0.5
        c = min(w, h) * 0.25
        profile = [
            (-w + c, -h),
            (w - c, -h),
            (w, -h + c),
            (w, h - c),
            (w - c, h),
            (-w + c, h),
            (-w, h - c),
            (-w, -h + c),
        ]
        ring = lambda o: [self.vertex(o + lateral * x + up * y) for x, y in profile]
        f, g = ring(p), ring(q)
        self.face(mat, *reversed(f))
        self.join(mat, f, g)
        self.face(mat, *g)

    def line(self, mat, points, r, n=6, closed=False):
        pts = [Vector(p) for p in points]
        last = len(pts) - 1
        prev = first = None
        axis = None
        for i, p in enumerate(pts):
            before = pts[i - 1] if i or closed else p
            after = pts[(i + 1) % len(pts)] if i < last or closed else p
            tangent = (after - before).normalized()
            if axis is None:
                axis = tangent.orthogonal()
            secondary = tangent.cross(axis).normalized()
            axis = secondary.cross(tangent)
            radius = r[i] if isinstance(r, list) else r
            ring = self.loop(p, axis * radius, secondary * radius, n)
            if i:
                self.join(mat, prev, ring, True)
            else:
                first = ring
            prev = ring
        if closed:
            self.join(mat, prev, first, True)
        else:
            self.face(mat, *reversed(first))
            self.face(mat, *prev)

    def hoop(self, m, x, y, z, rx, rz, r):
        self.line(
            m, [(x + rx * cos(tau * i / 24), y, z + rz * sin(tau * i / 24)) for i in range(24)], r, 7, True
        )

    def rope(self, m, twine, a, b, r, lay=False, sag=0.0):
        start, end = Vector(a), Vector(b)
        axis = (end - start).normalized()
        u = axis.orthogonal().normalized()
        v = axis.cross(u)

        def path(s):
            return start.lerp(end, s) - _Z * (4 * sag * s * (1 - s))

        self.line(m, [path(i / 12) for i in range(13)], r, 8)
        if lay:
            steps = int((end - start).length / (r * 0.67))
            for side in (-1, 1):
                self.line(
                    twine,
                    [
                        path(i / steps) + side * r * 0.85 * (cos(i * 0.88) * u + sin(i * 0.88) * v)
                        for i in range(steps + 1)
                    ],
                    0.22 * r,
                    4,
                )

    def mesh(self, name, parent=None):
        mesh = bpy.data.meshes.new(_PREFIX + name)
        mesh.from_pydata(self.v, [], self.f)
        for m in self.materials:
            mesh.materials.append(m)
        mesh.polygons.foreach_set("material_index", self.ids)
        mesh.polygons.foreach_set("use_smooth", self.smooth)
        mesh.update()
        obj = bpy.data.objects.new(mesh.name, mesh)
        self.collection.objects.link(obj)
        if parent is not None:
            obj.parent = parent
        return obj


def _practical(collection, side, x, y, z, gold, copper, iron, bright, glass):
    cage = _Hull(collection)
    phase = pi / 8
    cage.hoop(copper, 0, 0, -0.085, 0.082, 0.123, 0.019)
    cage.lathe(
        0,
        0,
        [
            (-0.888, 0.007, bright),
            (-0.785, 0.053, gold),
            (-0.766, 0.061, iron),
            (-0.736, 0.152, copper),
            (-0.708, 0.192, bright),
            (-0.681, 0.192, gold),
            (-0.658, 0.153, iron),
            (-0.323, 0.157, iron),
            (-0.302, 0.239, bright),
            (-0.267, 0.24, copper),
            (-0.236, 0.182, gold),
            (-0.182, 0.11, iron),
            (-0.161, 0.099, bright),
            (-0.142, 0.067, copper),
            (-0.127, 0.059, gold),
        ],
        8,
        phase,
    )
    # Diamond wire lattice around bright amber panels. Double-sided
    # emission on the model, plus a warm practical just ahead of the glass.
    cage.lathe(
        0,
        0,
        [(-0.662, 0.166, glass), (-0.586, 0.172, glass), (-0.405, 0.18, glass), (-0.307, 0.189, glass)],
        8,
        phase,
    )
    for i in range(8):
        t = tau * i / 8 + phase
        pos = lambda a, r, h: (r * cos(a), r * sin(a), h)
        cage.line(copper, [pos(t, 0.189, -0.707), pos(t, 0.204, -0.32)], 0.017, 6)
        cage.lathe(
            0.201 * cos(t),
            0.201 * sin(t),
            [(-0.517, 0.008, bright), (-0.496, 0.029, gold), (-0.467, 0.008, bright)],
            6,
        )
        cage.line(gold, [pos(t, 0.177, -0.662), pos(t, 0.19, -0.49), pos(t, 0.202, -0.316)], 0.01)
        cage.line(
            iron, [pos(t, 0.085, -0.166), pos(t, 0.192, -0.235), pos(t, 0.254, -0.259)], [0.018, 0.023, 0.009]
        )
        for dy, r in ((-0.65, 0.176), (-0.335, 0.198)):
            cage.line(
                copper,
                [pos(t, 0.197, -0.492), pos(t + phase, r - 0.006, dy), pos(t + 2 * phase, 0.197, -0.492)],
                0.008,
            )
    lamp = cage.mesh("Lantern " + ("port" if side < 0 else "starboard"))
    lamp.location = (x, y, z)
    data = bpy.data.lights.new(_PREFIX + "lantern light", "POINT")
    data.color = (1.0, 0.348, 0.074)
    data.energy = 35
    data.shadow_soft_size = 0.16
    light = bpy.data.objects.new(data.name, data)
    collection.objects.link(light)
    light.parent = lamp
    light.location = (-side * 0.167, -0.25, -0.52)
    return lamp, data


def _canvas(collection, claret, scarlet, braid, copper, gild):
    """Wind presses a curved sheet between the yard and two taut clews."""
    nx, nz = 71, 16
    cloth = _Hull(collection)
    # Put two narrow ruched hems and a gold stripe along the scalloped foot.
    rows = [0.0, 0.009, 0.025, 0.031, 0.035, 0.043, 0.06] + [0.1 + 0.90 * i / (nz - 8) for i in range(nz - 7)]
    cols = [2 * i / (nx - 1) - 1 for i in range(nx)]
    grid = [(s, h) for h in rows for s in cols]
    for s, h in grid:
        cloth.vertex((s, h, 0.0))
    for j in range(nz - 1):
        for i in range(nx - 1):
            mat = [braid, scarlet, copper, gild, scarlet, claret][j] if j < 6 else claret
            if i % 10 == 1 and j >= 5:
                mat = scarlet
            k = j * nx + i
            cloth.face(mat, k, k + 1, k + nx + 1, k + nx, smooth=True)
    obj = cloth.mesh("Burgundy mainsail")

    def flutter(t):
        coords = []
        for s, h in grid:
            wind = sin(3.6 * t - 6 * s - 2 * h) + 0.45 * cos(7.2 * t - 12 * s - 8 * h)
            foot = (1 - s * s) * (1 - h)
            crease = sin(29 * s + 4 * h + 0.82 * wind)
            x = s * (7.25 - h * 0.63) + 0.14 * h + 0.05 * wind * foot
            y = 4.52 - 0.66 * s + 0.3 * h - 1.15 * (1 - s * s) * sin(pi * (0.14 + 0.86 * h))
            y += (0.22 * wind + 0.083 * crease + 0.03 * sin(52 * s + 4 * h)) * foot
            z = (1 - h) * (1.74 + 0.58 * s + 1.49 * (1 - s * s) + 0.136 * cos(9 * s + 0.8)) + 7.82 * h
            z += 0.162 * foot * wind + 0.043 * crease * foot
            coords.extend((x, y, z))
        obj.data.vertices.foreach_set("co", coords)
        obj.data.update()

    return flutter


def build_deck():
    """Create the set in the current scene. Return a seekable tick(seconds)."""
    collection = bpy.data.collections.new(_PREFIX + "Quarterdeck")
    bpy.context.scene.collection.children.link(collection)
    walnut = _surface("pitch-polished walnut", (0.113, 0.036, 0.026), 0.0, 0.318, 0.35, grain=True)
    cedar = _surface("cedar", (0.18, 0.063, 0.032), 0.0, 0.285, 0.26, grain=True)
    keel = _surface("keel", (0.026, 0.011, 0.02), 0.0, 0.426, 0.16)
    iron = _surface("blued steel", (0.019, 0.035, 0.059), 0.76, 0.284, 0.3)
    blue = _surface("navy lacquer", (0.008, 0.022, 0.048), 0.20, 0.245, 0.28)
    gold = _surface("brass", (0.81, 0.391, 0.105), 0.77, 0.25, 0.2)
    copper = _surface("aged bronze", (0.356, 0.137, 0.033), 0.62, 0.284, 0.35)
    gilt = _surface("bright trim", (0.944, 0.604, 0.183), 0.82, 0.237, 0.32)
    tar = _surface("tarred rope", (0.036, 0.017, 0.021), 0.0, 0.44, 0.21)
    twine = _surface("sisal", (0.162, 0.073, 0.045), 0.0, 0.51, 0.18)
    glass = _surface("fire glass", (1.0, 0.166, 0.007), 0.0, 0.27, 0.18, 3.4)

    crimson = _surface("oxblood canvas", (0.406, 0.011, 0.029), 0.0, 0.548, 0.047)
    scarlet = _surface("stitched seam", (0.24, 0.007, 0.017), 0.0, 0.58, 0.045)
    braid = _surface("red braid", (0.095, 0.008, 0.021), 0.0, 0.39, 0.14)
    a = _Hull(collection)
    # Slightly separated chamfered planks, with a solid shadow layer below.
    a.rail(keel, (0, -4.0, -0.23), (0, 8.6, -0.23), 8.14, 0.22)
    for i in range(-14, 15):
        x = i * 0.274
        m = [cedar, walnut, walnut][(i * 17) % 3]
        splice = i % 3 * 1.37 - 1.93
        for u, v in ((-4, splice - 0.004), (splice + 0.004, 8.5)):
            a.rail(m, (x, u, -0.066), (x, v, -0.066), 0.27, 0.132)
        for j in range(-3, 7):
            for s in (-1, 1):
                a.lathe(x + s * 0.089, j * 1.37 - 0.07, [(-0.008, 0.013, iron), (0.002, 0.012, iron)], 6)

    # Gunwale above the water, with a gold fillet and carved flared stanchions.
    def post(x, y, h):
        a.lathe(
            x,
            y,
            [
                (0, 0.119, iron),
                (0.18, 0.135, blue),
                (0.206, 0.128, gold),
                (0.254, 0.091, copper),
                (0.435, 0.075, walnut),
                (0.52, 0.104, cedar),
                (h - 0.15, 0.067, walnut),
                (h - 0.11, 0.098, copper),
                (h, 0.13, blue),
            ],
            8,
            pi / 8,
        )

    for s in (-1, 1):
        for x1, y1, x2, y2 in [(0, 2.46, s * 3.4, 2.46), (s * 3.4, 2.46, s * 3.4, -3.2)]:
            a.rail(blue, (x1, y1, 0.16), (x2, y2, 0.16), 0.218, 0.32)
            a.rail(copper, (x1, y1, 0.316), (x2, y2, 0.316), 0.232, 0.034)
            a.rail(walnut, (x1, y1, 1.065), (x2, y2, 1.065), 0.266, 0.172)
            a.rail(gold, (x1, y1, 1.084), (x2, y2, 1.084), 0.274, 0.039)
            a.rail(cedar, (x1, y1, 1.175), (x2, y2, 1.175), 0.278, 0.075)
        for i in range(1, 8):
            post(i * 0.465 * s, 2.46, 1.08)
        for i in range(1, 12):
            post(3.4 * s, 2.46 - i * 0.51, 1.08)
        a.rope(tar, twine, (s * 0.19, 2.26, 0.966), (s * 3.21, 2.26, 0.966), 0.036, sag=0.234)
        # Vaulted shelf for a lantern, with a gilded curling hook and rings.
        x, y = 2.67 * s, 1.52
        ribs = [
            (0, 0.21, iron),
            (0.156, 0.253, blue),
            (0.205, 0.237, gold),
            (0.46, 0.193, blue),
            (0.76, 0.17, walnut),
            (1.16, 0.137, walnut),
            (1.222, 0.17, copper),
            (1.286, 0.184, gold),
            (1.68, 0.131, blue),
            (1.742, 0.143, copper),
            (1.778, 0.147, gilt),
            (2.259, 0.093, walnut),
            (2.357, 0.134, iron),
            (2.436, 0.137, copper),
            (2.485, 0.134, gold),
            (2.535, 0.077, iron),
            (2.61, 0.114, gold),
            (2.688, 0.073, copper),
            (2.746, 0.004, gilt),
        ]
        a.lathe(x, y, ribs, 8, pi / 8)
        a.line(
            copper,
            [
                (x - s * u, y, z)
                for u, z in [
                    (0, 2.418),
                    (0.171, 2.426),
                    (0.39, 2.538),
                    (0.526, 2.539),
                    (0.593, 2.473),
                    (0.57, 2.402),
                    (0.496, 2.405),
                ]
            ],
            [0.043, 0.033, 0.041, 0.029, 0.028, 0.025, 0.013],
            9,
        )
        a.line(
            gold,
            [
                (x - s * u, y - 0.038, z)
                for u, z in [(0, 2.43), (0.165, 2.45), (0.389, 2.546), (0.493, 2.551), (0.554, 2.524)]
            ],
            [0.006, 0.014, 0.01, 0.008, 0.003],
        )
        a.hoop(copper, x - 0.435 * s, y, 2.423, 0.021, 0.114, 0.014)
        a.hoop(gold, x - 0.435 * s, y - 0.017, 2.315, 0.061, 0.072, 0.013)
        for i in range(5):
            a.lathe(
                x,
                y,
                [(1.33 + 0.059 * i, 0.175 - i * 0.004, twine), (1.386 + 0.059 * i, 0.173 - i * 0.004, tar)],
                12,
            )
        # Secured lines pass the flared stern post and run up into the topmast.
        a.rope(tar, twine, (x, y, 1.432), (s * 1.93, -0.52, 8.5), 0.048, True)
        a.rope(tar, twine, (x, y, 1.514), (s * 0.39, 3.34, 8.71), 0.051, True)
        a.rope(tar, twine, (x, 1.59, 1.496), (s * 4.82, 3.71, 6.35), 0.034, True)
        a.rope(tar, twine, (x, y, 1.347), (s * 3.41, -1.72, 1.286), 0.052, sag=0.313)
        a.rope(tar, twine, (x, y, 1.486), (s * 2.24, 2.41, 1.154), 0.038, sag=0.047)
        for i in range(8):
            u = 2.16 + i * 0.06
            a.hoop(twine if i % 2 else tar, u * s, 2.465, 1.089, 0.011, 0.154, 0.026)
        # Hanging stays and shrouds in a separate plane. Their angle changes
        # against the lanterns and fabric as the camera moves.
        for i in range(4):
            a.rope(tar, twine, (s * (3.47 + i * 0.41), 2.85, 0.3), (s * (0.123 + i * 0.165), 1.42, 8.11), 0.046)
        for i in range(12):
            q = 0.075 + i * 0.073
            a.rope(
                tar,
                twine,
                (s * (3.47 - 3.347 * q), 2.85 - 1.43 * q, 0.3 + 7.81 * q),
                (s * (4.70 - 4.082 * q), 2.85 - 1.43 * q, 0.3 + 7.81 * q),
                0.022,
                sag=0.048,
            )
        for i in range(2):
            a.rope(tar, twine, (s * (4.14 + 0.18 * i), 5.33, 0.14), (s * (0.32 + 0.147 * i), 5.83, 7.64), 0.031)
        a.rope(tar, twine, (s * 3.79, 3.37, 0.31), (s * 0.04, 1.42, 5.87), 0.042, True)
        # Bulkheads and rows of farther running lights visible through the rails.
        a.rail(blue, (s * 3.76, 2.9, 0.37), (s * 3.66, 8.0, 0.37), 0.37, 0.93)
        a.rail(gold, (s * 3.76, 2.9, 0.857), (s * 3.66, 8.0, 0.857), 0.404, 0.092)
        for y in (3.98, 5.27, 6.58, 7.71):
            a.lathe(
                s * 3.6,
                y,
                [
                    (0.81, 0.162, copper),
                    (0.961, 0.133, blue),
                    (1.14, 0.108, gold),
                    (1.342, 0.096, glass),
                    (1.383, 0.133, copper),
                    (1.477, 0.012, blue),
                ],
                6,
            )
    post(0, 2.46, 1.08)
    a.lathe(
        0,
        5.4,
        [
            (0, 0.48, blue),
            (0.32, 0.472, copper),
            (0.37, 0.426, gold),
            (0.52, 0.346, walnut),
            (2.44, 0.323, walnut),
            (2.59, 0.366, iron),
            (2.63, 0.363, copper),
            (2.674, 0.353, gold),
            (3.98, 0.297, cedar),
            (4.1, 0.341, copper),
            (5.76, 0.281, walnut),
            (8.7, 0.211, walnut),
        ],
        12,
    )
    for i in range(7):
        a.lathe(0, 5.4, [(1.04 + 0.067 * i, 0.374, tar), (1.10 + 0.067 * i, 0.36, twine)], 16)
    for s in (-1, 1):
        a.rope(tar, twine, (s * 0.24, 5.21, 2.74), (s * 1.965, 6.05, 0.26), 0.041)
    a.mesh("Rails, posts and rigging")
    lamps = [
        _practical(collection, s, s * 2.235, 1.52, 2.318, gold, copper, iron, gilt, glass) for s in (-1, 1)
    ]
    for obj, _ in lamps:
        obj.scale = (0.787,) * 3
    flutter = _canvas(collection, crimson, scarlet, braid, copper, gilt)

    def tick(seconds):
        flutter(seconds)
        for index, (lamp, source) in enumerate(lamps):
            # Hinge pitch depends on line length. A large slow roll drives
            # both lamps, but they free-swing at slightly different speeds.
            s = 1 - 2 * index
            lamp.rotation_euler = (
                0.123 * sin(2.92 * seconds + s),
                0.25 * sin(2.31 * seconds + 0.6) + 0.085 * sin((4.51 - 0.08 * s) * seconds - 0.41 * s),
                0.18 * sin(1.42 * seconds + 0.46 * s),
            )
            source.energy = 35.0 + 1.7 * sin(12 * seconds + s) + 1.33 * sin(18 * seconds)

    tick(0.0)
    return tick
