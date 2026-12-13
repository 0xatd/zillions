// The horde, rendered. Every zombie type gets its own authored silhouette —
// ragged shamblers, sprinting runners, hulking brutes — built once as merged
// vertex-colored geometry and drawn as instanced meshes, so a thousand dead
// cost the same handful of draw calls the old boxes did.
//
// Bodies are sculpted from capsules, ellipsoids and tapered cylinders with
// smooth normals — rounded human forms gone wrong, not crates. Only grown
// bone (claws, spines, plate) keeps hard edges.
//
// Each type is three instanced parts:
//   body  — legs, torso, head and gore, merged into one geometry
//   arms  — both arms merged, origin at the shoulder line so one rotation
//           swings them (reaching, pumping, digging — per-type cadence)
//   eyes  — unlit glow dots that burn through the night
//
// Presentation only: this module never reads or writes simulation state.
// Callers (the game renderer and the menu vignette) feed world transforms in
// through HordeArt.write(); nothing here can affect lockstep.
import * as THREE from 'three';
import { toyMat } from './toy-style.js';
import { applyRim } from './tactical-visuals.js';

// ---------------- merged-geometry builder ----------------

const _euler = new THREE.Euler();
const _mat = new THREE.Matrix4();
const _vec = new THREE.Vector3();
const _col = new THREE.Color();

export function vertexColorModel() {
  const pos = [], nrm = [], col = [];
  const add = (geo, hex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    _mat.makeRotationFromEuler(_euler.set(rx, ry, rz));
    _mat.scale(_vec.set(sx, sy, sz));
    _mat.setPosition(x, y, z);
    g.applyMatrix4(_mat);
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    _col.setHex(hex);
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nrm.push(n.getX(i), n.getY(i), n.getZ(i));
      col.push(_col.r, _col.g, _col.b);
    }
    if (g !== geo) g.dispose();
    geo.dispose();
  };
  return {
    bevel: (hex, w, h, d, edge, x, y, z, rx = 0, ry = 0, rz = 0) => {
      edge = Math.min(edge, w * 0.45, h * 0.45, d * 0.45);
      const shape = new THREE.Shape();
      shape.moveTo(-w / 2 + edge, -h / 2 + edge);
      shape.lineTo(w / 2 - edge, -h / 2 + edge);
      shape.lineTo(w / 2 - edge, h / 2 - edge);
      shape.lineTo(-w / 2 + edge, h / 2 - edge);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: d - 2 * edge, bevelEnabled: true, bevelSegments: 1,
        bevelSize: edge, bevelThickness: edge, steps: 1,
      });
      geo.translate(0, 0, -d / 2 + edge);
      add(geo, hex, x, y, z, rx, ry, rz);
    },
    box: (hex, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) =>
      add(new THREE.BoxGeometry(w, h, d), hex, x, y, z, rx, ry, rz),
    // Ellipsoid: the workhorse of flesh. Scale it flat for plates, long for
    // skulls, squat for bellies. Segment counts are deliberately low — smooth
    // vertex normals keep low-poly rounds looking round at gameplay zoom, and
    // these geometries are instanced up to ZMAX times.
    ell: (hex, r, x, y, z, sx = 1, sy = 1, sz = 1, ws = 7, hs = 5) =>
      add(new THREE.SphereGeometry(r, ws, hs), hex, x, y, z, 0, 0, 0, sx, sy, sz),
    // Capsule limb, along +Y before rotation. `len` is the straight section.
    cap: (hex, r, len, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
      add(new THREE.CapsuleGeometry(r, len, 2, 7), hex, x, y, z, rx, ry, rz, sx, sy, sz),
    cyl: (hex, r1, r2, h, x, y, z, rx = 0, ry = 0, rz = 0, seg = 7) =>
      add(new THREE.CylinderGeometry(r1, r2, h, seg), hex, x, y, z, rx, ry, rz),
    cone: (hex, r, h, x, y, z, rx = 0, ry = 0, rz = 0, seg = 6) =>
      add(new THREE.ConeGeometry(r, h, seg), hex, x, y, z, rx, ry, rz),
    build: () => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      return g;
    },
  };
}

const shade = (hex, f) => _col.setHex(hex).multiplyScalar(f).getHex();

// ---------------- the seven silhouettes ----------------
// All authored at type-scale 1 (config `scale` multiplies at draw time),
// origin at ground center, facing +Z. Ragged-survivor palette: dirty cloth
// over sickly skin, with each type's config hue baked into the skin so the
// horde still reads at strategy zoom.

function walkerParts() {
  // The classic shambler: torn office clothes, slumped shoulders, head lolled
  // to one side, jaw hanging. The bulk of every horde.
  const SKIN = 0x94ac72, SKIN2 = 0x7d9463, SHIRT = 0x9a948a, PANTS = 0x565349;
  const HAIR = 0x38332c, BLOOD = 0x6e2a22;
  const b = vertexColorModel();
  // uneven stance: left leg planted, right leg dragging behind
  b.cap(PANTS, 0.055, 0.2, -0.085, 0.24, 0.02, 0, 0, 0.06);
  b.cap(shade(PANTS, 0.8), 0.055, 0.2, 0.09, 0.23, -0.05, -0.2, 0, -0.05);
  b.ell(HAIR, 0.06, -0.085, 0.045, 0.07, 1, 0.6, 1.5);             // shoe
  b.ell(HAIR, 0.06, 0.1, 0.05, -0.03, 1, 0.6, 1.5);                // shoe, dragging
  b.ell(PANTS, 0.15, 0, 0.42, 0, 1.05, 0.6, 0.75);                  // hips
  b.cap(SHIRT, 0.145, 0.2, 0, 0.63, 0.02, 0.16, 0, 0.05, 1.15, 1, 0.85); // slumped torso
  b.ell(SKIN, 0.07, 0.08, 0.55, 0.12, 1.1, 1.2, 0.6);               // torn shirt, belly showing
  b.ell(BLOOD, 0.075, -0.06, 0.72, 0.13, 1.15, 0.9, 0.4);           // chest wound
  b.ell(BLOOD, 0.06, 0.05, 0.66, -0.13, 0.9, 1.5, 0.4);             // exit smear on the back
  b.ell(SHIRT, 0.085, -0.18, 0.79, 0.02);                            // dropped shoulder
  b.ell(SHIRT, 0.085, 0.18, 0.85, 0);                                // raised shoulder
  b.cyl(SKIN2, 0.05, 0.06, 0.08, 0.02, 0.9, 0.03, 0.1, 0, 0.15, 8); // neck
  b.ell(SKIN, 0.115, 0.03, 0.99, 0.05, 0.92, 1.08, 0.98);            // head, lolled
  b.ell(SKIN2, 0.052, 0.03, 0.895, 0.13, 1, 0.75, 1.1);              // hanging jaw
  b.ell(HAIR, 0.115, 0.02, 1.04, 0.01, 0.95, 0.72, 1);               // matted hair
  const a = vertexColorModel(); // pivot at the shoulder line (0, 0.84, 0.02)
  a.cap(SHIRT, 0.048, 0.22, -0.18, -0.03, 0.19, 1.42, 0, 0.1);       // L arm reaching, sleeve
  a.cap(SKIN, 0.04, 0.14, -0.185, -0.06, 0.42, 1.55, 0, 0);          // L forearm, bare
  a.ell(SKIN2, 0.05, -0.185, -0.07, 0.54, 1, 0.7, 1.2);              // L hand
  a.cap(SKIN, 0.045, 0.32, 0.18, -0.01, 0.26, 1.62, 0, -0.04);       // R arm, outstretched
  a.ell(SKIN2, 0.052, 0.18, -0.02, 0.5, 1, 0.65, 1.25);              // R hand
  return {
    body: b.build(), arms: a.build(),
    pivot: [0, 0.84, 0.02], swingAmp: 0.16, swingRate: 3.4,
    eyes: [[-0.035, 1.0, 0.145], [0.085, 0.995, 0.14]],
  };
}

function runnerParts() {
  // Fresh enough to sprint: lean, jaundiced, hooded, bent into the chase with
  // arms pumping. Reads as motion even before it moves.
  const SKIN = 0xb5a565, SKIN2 = 0x998a52, HOOD = 0x685e4e, PANTS = 0x49463f;
  const BLOOD = 0x6e2a22, DARK = 0x322e28;
  const b = vertexColorModel();
  b.cap(PANTS, 0.048, 0.2, -0.075, 0.26, 0.11, -0.6, 0, 0);        // stride: leg forward
  b.cap(PANTS, 0.048, 0.2, 0.075, 0.2, -0.14, 0.65, 0, 0);         // leg trailing
  b.ell(DARK, 0.055, -0.075, 0.06, 0.21, 1, 0.6, 1.4);
  b.ell(DARK, 0.055, 0.08, 0.08, -0.27, 1, 0.6, 1.4);
  b.ell(PANTS, 0.125, 0, 0.42, -0.01, 1.05, 0.55, 0.8);
  b.cap(HOOD, 0.13, 0.18, 0, 0.6, 0.08, 0.46, 0, 0.03, 1.1, 1, 0.8); // hard forward lean
  b.ell(BLOOD, 0.06, 0.04, 0.57, 0.19, 1.1, 0.8, 0.5);
  b.ell(SKIN, 0.05, -0.08, 0.53, 0.17, 0.9, 1.2, 0.5);               // ripped hoodie
  b.ell(SKIN, 0.095, 0, 0.85, 0.22, 0.94, 1.02, 1.05);               // head thrust forward
  b.ell(SKIN2, 0.045, 0, 0.775, 0.28, 1, 0.7, 1.1);                  // open jaw
  b.ell(HOOD, 0.1, 0, 0.87, 0.1, 1.1, 0.9, 1.0);                     // hood blown back
  const a = vertexColorModel(); // pivot (0, 0.76, 0.06): pumping, elbows back
  a.cap(HOOD, 0.042, 0.18, -0.16, -0.06, -0.09, -0.55, 0, 0.05);
  a.cap(SKIN, 0.036, 0.13, -0.165, 0.04, 0.13, -0.4, 0, 0);
  a.cap(HOOD, 0.042, 0.18, 0.16, -0.05, 0.11, 0.4, 0, -0.05);
  a.cap(SKIN, 0.036, 0.12, 0.165, -0.16, -0.1, 0.7, 0, 0);
  return {
    body: b.build(), arms: a.build(),
    pivot: [0, 0.76, 0.06], swingAmp: 0.42, swingRate: 9.0,
    eyes: [[-0.042, 0.87, 0.3], [0.042, 0.87, 0.3]],
  };
}

function bruteParts() {
  // A wall of grave-meat: shoulders like an ox yoke, a hump that swallows the
  // skull, knuckles that nearly drag. Scale 1.75 makes it tower in the field.
  const SKIN = 0x8b74a4, SKIN2 = 0x74608c, MUSCLE = 0x8a4650, HIDE = 0x584e66;
  const BONE = 0xcdc4ae, DARK = 0x36303e;
  const b = vertexColorModel();
  b.cap(SKIN2, 0.085, 0.18, -0.17, 0.24, 0, 0, 0, 0.1);            // tree-trunk legs
  b.cap(SKIN2, 0.085, 0.18, 0.17, 0.24, 0, 0, 0, -0.1);
  b.ell(DARK, 0.095, -0.17, 0.06, 0.04, 1, 0.55, 1.35);
  b.ell(DARK, 0.095, 0.17, 0.06, 0.04, 1, 0.55, 1.35);
  b.ell(HIDE, 0.24, 0, 0.44, 0, 1.05, 0.5, 0.75);                    // ragged waist wrap
  b.ell(SKIN, 0.3, 0, 0.74, 0, 1.05, 0.95, 0.78, 9, 7);             // barrel torso
  b.ell(MUSCLE, 0.1, -0.12, 0.74, 0.19, 1.1, 1.35, 0.5);             // flayed pectoral
  b.ell(MUSCLE, 0.07, 0.16, 0.67, 0.19, 1, 1.2, 0.5);
  b.ell(SKIN, 0.28, 0, 1.0, -0.14, 1.16, 0.85, 1, 9, 7);            // the hump
  b.ell(SKIN2, 0.17, -0.31, 0.98, -0.02, 1.1, 0.9, 1);               // shoulder boulders
  b.ell(SKIN2, 0.17, 0.31, 0.98, -0.02, 1.1, 0.9, 1);
  b.ell(SKIN, 0.1, 0, 0.94, 0.27, 1, 0.9, 1.05);                     // skull sunk in front
  b.ell(SKIN2, 0.05, 0, 0.865, 0.31, 1.1, 0.7, 1);                   // jaw
  b.cone(BONE, 0.05, 0.14, 0, 1.26, -0.1, 0.5, 0, 0, 5);             // spine ridge
  b.cone(BONE, 0.045, 0.12, 0, 1.18, -0.26, 0.9, 0, 0, 5);
  b.cone(BONE, 0.04, 0.1, 0, 1.02, -0.38, 1.2, 0, 0, 5);
  const a = vertexColorModel(); // pivot (0, 0.98, 0): slab arms, fists low and forward
  for (const s of [-1, 1]) {
    a.cap(SKIN, 0.095, 0.26, s * 0.35, -0.22, 0.1, -0.35, 0, s * 0.15);
    a.cap(SKIN2, 0.085, 0.2, s * 0.39, -0.5, 0.26, -0.6, 0, 0);
    a.ell(SKIN2, 0.115, s * 0.41, -0.66, 0.37, 1.1, 0.95, 1.1);      // fist
  }
  return {
    body: b.build(), arms: a.build(),
    pivot: [0, 0.98, 0], swingAmp: 0.11, swingRate: 2.6,
    eyes: [[-0.038, 0.96, 0.35], [0.038, 0.96, 0.35]],
  };
}

function spitterParts() {
  // Bloated and back-tilted, throat straining around the acid load. The bright
  // sac is the tell — and the target.
  const SKIN = 0xa8b26c, SKIN2 = 0x8c9657, SAC = 0xdff04a, CLOTH = 0x6f7258;
  const DARK = 0x3a3b30, BLOOD = 0x6e2a22;
  const b = vertexColorModel();
  b.cap(SKIN2, 0.045, 0.19, -0.08, 0.24, 0, 0, 0, 0.1);            // spindly legs
  b.cap(SKIN2, 0.045, 0.19, 0.08, 0.24, 0, 0, 0, -0.1);
  b.ell(DARK, 0.055, -0.08, 0.045, 0.04, 1, 0.6, 1.35);
  b.ell(DARK, 0.055, 0.08, 0.045, 0.04, 1, 0.6, 1.35);
  b.ell(CLOTH, 0.15, 0, 0.4, -0.01, 1, 0.55, 0.75);                  // rotted skirt
  b.ell(SKIN, 0.27, 0, 0.58, 0.03, 1.04, 0.9, 1.12, 9, 7);          // distended belly
  b.ell(SAC, 0.2, 0, 0.54, 0.15, 1, 0.8, 1);                          // acid gut, glowing hue
  b.ell(SKIN, 0.135, 0, 0.84, -0.03, 1, 0.85, 0.8);                   // chest, tipped back
  b.cyl(SAC, 0.06, 0.08, 0.13, 0, 0.94, 0.06, 0.35, 0, 0, 8);         // straining throat
  b.ell(SKIN, 0.1, 0, 1.03, 0.05, 0.95, 1, 1);                         // head thrown back
  b.ell(SKIN2, 0.045, 0, 0.955, 0.14, 1, 0.7, 1.15);                   // jaw cranked open
  b.ell(BLOOD, 0.025, 0.03, 0.88, 0.15, 0.8, 2.2, 0.6);                // drool track
  const a = vertexColorModel(); // pivot (0, 0.82, 0): arms wrapped forward around the load
  for (const s of [-1, 1]) {
    a.cap(SKIN, 0.045, 0.12, s * 0.24, 0, 0.07, 0.35, 0, s * 0.4);     // upper, rooted at the shoulder, clearing the belly
    a.cap(SKIN, 0.038, 0.16, s * 0.29, -0.03, 0.25, 1.35, 0, 0);       // forearm
    a.ell(SKIN2, 0.048, s * 0.29, -0.055, 0.4, 1, 0.7, 1.2);           // hand
  }
  return {
    body: b.build(), arms: a.build(),
    pivot: [0, 0.82, 0], swingAmp: 0.12, swingRate: 3.0,
    eyes: [[-0.038, 1.05, 0.13], [0.038, 1.05, 0.13]],
  };
}

function burrowerParts() {
  // Bent double, crusted in the dirt it swims through, forearms ending in
  // bone shovels. Low profile — easy to lose against churned ground, on purpose.
  const SKIN = 0x8a70bd, SKIN2 = 0x715a9c, CRUST = 0x4c4234, CLAW = 0xd6cbb2;
  const DARK = 0x322c26;
  const b = vertexColorModel();
  b.cap(SKIN2, 0.05, 0.13, -0.09, 0.17, -0.07, 0.6, 0, 0);          // crouched legs
  b.cap(SKIN2, 0.05, 0.13, 0.09, 0.17, -0.07, 0.6, 0, 0);
  b.ell(DARK, 0.055, -0.09, 0.04, 0.0, 1, 0.6, 1.35);
  b.ell(DARK, 0.055, 0.09, 0.04, 0.0, 1, 0.6, 1.35);
  b.cap(SKIN, 0.15, 0.2, 0, 0.44, 0.08, 0.66, 0, 0, 1, 1, 0.85);     // torso folded forward
  b.ell(CRUST, 0.15, 0, 0.56, -0.02, 1.1, 0.5, 0.95);                 // caked-on soil
  b.ell(CRUST, 0.09, 0.05, 0.6, -0.14, 1.1, 0.5, 0.9);
  b.ell(SKIN, 0.1, 0, 0.56, 0.27, 0.95, 0.95, 1.05);                  // head down and forward
  b.ell(SKIN2, 0.045, 0, 0.5, 0.34, 1, 0.65, 1.1);
  const a = vertexColorModel(); // pivot (0, 0.52, 0.12): digging churn
  for (const s of [-1, 1]) {
    a.cap(SKIN, 0.05, 0.16, s * 0.17, -0.04, 0.13, 1.25, 0, 0);
    a.ell(CLAW, 0.055, s * 0.17, -0.1, 0.27, 1.1, 0.6, 1.2);          // bone shovel
    a.cone(CLAW, 0.032, 0.14, s * 0.21, -0.12, 0.36, 1.4, 0, 0, 5);   // claws
    a.cone(CLAW, 0.032, 0.16, s * 0.17, -0.12, 0.38, 1.4, 0, 0, 5);
    a.cone(CLAW, 0.032, 0.14, s * 0.13, -0.12, 0.36, 1.4, 0, 0, 5);
  }
  return {
    body: b.build(), arms: a.build(),
    pivot: [0, 0.52, 0.12], swingAmp: 0.3, swingRate: 5.5,
    eyes: [[-0.04, 0.58, 0.36], [0.04, 0.58, 0.36]],
  };
}

function siegerParts() {
  // The battering ram: rust-hided bulk under slabs of grown bone armor,
  // forearms fused into blunt maces. It isn't looking at your army at all.
  const SKIN = 0xb5713f, SKIN2 = 0x94582f, PLATE = 0xd5ccba, PLATE2 = 0xbfb49e;
  const DARK = 0x453227;
  const b = vertexColorModel();
  b.cap(SKIN2, 0.08, 0.16, -0.16, 0.24, 0, 0, 0, 0.08);
  b.cap(SKIN2, 0.08, 0.16, 0.16, 0.24, 0, 0, 0, -0.08);
  b.ell(PLATE2, 0.1, -0.16, 0.28, 0.03, 1, 0.8, 1.1);                // grown bone greaves
  b.ell(PLATE2, 0.1, 0.16, 0.28, 0.03, 1, 0.8, 1.1);
  b.ell(DARK, 0.09, -0.16, 0.05, 0.03, 1, 0.55, 1.3);
  b.ell(DARK, 0.09, 0.16, 0.05, 0.03, 1, 0.55, 1.3);
  b.ell(SKIN, 0.27, 0, 0.62, 0, 1, 0.9, 0.78, 9, 7);                 // bulk torso
  b.ell(PLATE, 0.13, 0, 0.76, 0.18, 1.7, 0.85, 0.5);                  // chest slab, upper
  b.ell(PLATE2, 0.11, 0, 0.58, 0.2, 1.7, 0.7, 0.5);                   // chest slab, lower
  b.ell(PLATE, 0.24, 0, 0.94, -0.14, 1.05, 0.6, 0.9, 9, 7);          // back carapace
  b.ell(PLATE, 0.15, -0.3, 0.92, 0, 1.25, 0.75, 1.1);                 // pauldron slabs
  b.ell(PLATE, 0.15, 0.3, 0.92, 0, 1.25, 0.75, 1.1);
  b.ell(SKIN2, 0.09, 0, 0.9, 0.23, 0.95, 0.9, 1);                      // small head
  b.ell(PLATE2, 0.075, 0, 0.965, 0.235, 1.1, 0.65, 1.05);              // bone helm
  b.cone(PLATE2, 0.04, 0.12, 0, 1.03, 0.27, 0.5, 0, 0, 5);             // crest horn
  const a = vertexColorModel(); // pivot (0, 0.94, 0.04): ram arms, held low and ready
  for (const s of [-1, 1]) {
    a.cap(SKIN, 0.08, 0.2, s * 0.32, -0.2, 0.1, -0.3, 0, s * 0.1);
    a.cyl(PLATE2, 0.09, 0.12, 0.26, s * 0.36, -0.45, 0.22, -0.6, 0, 0, 8); // fused mace
    a.ell(PLATE, 0.13, s * 0.37, -0.58, 0.3, 1, 0.9, 1);                   // blunt cap
  }
  return {
    body: b.build(), arms: a.build(),
    pivot: [0, 0.94, 0.04], swingAmp: 0.1, swingRate: 2.4,
    eyes: [[-0.035, 0.92, 0.3], [0.035, 0.92, 0.3]],
  };
}

function callerParts() {
  // The shrieker: too tall, too thin, neck craned back mid-howl, arms thrown
  // up goading the horde. Kill it first — and its shape says so.
  const SKIN = 0x6cc0a4, SKIN2 = 0x57a189, ROBE = 0x3e5f57, CREST = 0xa5f2da;
  const DARK = 0x2c3a35;
  const b = vertexColorModel();
  b.cap(SKIN2, 0.042, 0.3, -0.08, 0.26, 0, 0, 0, 0.05);              // stilt legs
  b.cap(SKIN2, 0.042, 0.3, 0.08, 0.26, 0, 0, 0, -0.05);
  b.ell(DARK, 0.05, -0.08, 0.035, 0.03, 1, 0.55, 1.3);
  b.ell(DARK, 0.05, 0.08, 0.035, 0.03, 1, 0.55, 1.3);
  b.ell(ROBE, 0.14, 0, 0.5, 0, 1, 0.85, 0.65);                        // hanging rags
  b.cap(SKIN, 0.11, 0.16, 0, 0.78, 0, -0.08, 0, 0, 1.05, 1, 0.7);     // gaunt chest
  b.ell(SKIN2, 0.085, 0, 0.78, 0.06, 1, 1.2, 0.45);                    // ribs showing
  b.cyl(SKIN, 0.042, 0.05, 0.16, 0, 1.02, 0.02, -0.3, 0, 0, 8);        // craned neck
  b.ell(SKIN, 0.09, 0, 1.14, 0.05, 0.92, 1.05, 1);                      // head thrown back
  b.ell(SKIN2, 0.042, 0, 1.075, 0.13, 1, 0.7, 1.3);                     // jaw wide open, skyward
  b.cone(CREST, 0.05, 0.2, 0, 1.26, -0.02, -0.4, 0, 0, 5);              // signal crest
  b.cone(CREST, 0.04, 0.14, 0, 1.2, -0.12, -0.9, 0, 0, 5);
  const a = vertexColorModel(); // pivot (0, 0.92, 0): arms thrown up and out, chained from the shoulder
  for (const s of [-1, 1]) {
    a.cap(SKIN, 0.038, 0.18, s * 0.17, 0.08, 0.02, 0, 0, s * -0.45);   // upper, angled out
    a.cap(SKIN2, 0.033, 0.17, s * 0.275, 0.29, 0.025, 0, 0, s * -0.2);  // forearm, reaching up
    a.ell(SKIN2, 0.048, s * 0.315, 0.44, 0.03, 1.2, 0.9, 0.7);          // splayed hand
  }
  return {
    body: b.build(), arms: a.build(),
    pivot: [0, 0.92, 0], swingAmp: 0.24, swingRate: 3.8,
    eyes: [[-0.035, 1.15, 0.14], [0.035, 1.15, 0.14]],
  };
}

function breakerParts() {
  const shell = 0x974a50, carapace = 0xb78c73, skin = 0x644b59, pulse = 0xe48764;
  const body = vertexColorModel(), arms = vertexColorModel();
  body.ell(skin, 0.34, 0, 0.56, -0.08, 1.08, 1.05, 1.35);
  body.ell(shell, 0.39, 0.01, 0.81, -0.17, 1.1, 0.62, 1.2);
  body.ell(skin, 0.25, 0, 0.56, 0.36, 1.18, 0.77, 1.22);
  body.ell(carapace, 0.30, 0.01, 0.73, 0.33, 1, 0.49, 1.04);
  body.ell(pulse, 0.07, 0, 0.6, 0.57, 1.5, 0.59, 0.9);
  for (const side of [-1, 1]) {
    body.cap(skin, 0.12, 0.29, side * 0.24, 0.28, -0.21, -0.46, 0, side * 0.24);
    body.ell(shell, 0.14, side * 0.28, 0.14, -0.22, 1, 0.84, 1.35);
    body.cone(carapace, 0.12, side < 0 ? 0.36 : 0.25,
      side * 0.29, 1.02, -0.26, -0.45, 0, side * -0.32);
    arms.ell(shell, 0.21, side * 0.39, 0.04, -0.10, 1, 0.78, 1.4);
    arms.cap(skin, 0.12, 0.20, side * 0.43, -0.21, 0.03, -0.63);
    arms.ell(carapace, 0.20, side * 0.46, -0.36, 0.25, 1, 0.75, 1.48);
    arms.cone(carapace, 0.087, 0.28, side * 0.46, -0.37, 0.44, Math.PI / 2);
  }
  return {
    body: body.build(), arms: arms.build(), pivot: [0, 0.74, 0],
    swingAmp: 0.12, swingRate: 4.7,
    eyes: [[-0.125, 0.64, 0.53], [0.125, 0.64, 0.53]],
  };
}

function broodParts() {
  const shell = 0x603951, rim = 0xa3576c, membrane = 0xb07693, glow = 0xedaa87;
  const body = vertexColorModel();
  body.ell(shell, 0.23, 0, 0, 0.03, 0.89, 0.68, 2.19);
  body.ell(rim, 0.20, 0, 0.045, 0.25, 1.04, 0.64, 1.15);
  body.ell(glow, 0.106, 0, -0.095, 0.04, 1.36, 0.67, 1.87);
  body.cone(rim, 0.102, 0.41, 0, -0.09, -0.47, -1.28);
  const wings = [-1, 1].map(side => {
    const wing = vertexColorModel();
    wing.ell(membrane, 0.18, side * 0.38, 0.02, -0.06, 2.5, 0.23, 1.52);
    wing.ell(rim, 0.12, side * 0.62, -0.02, -0.13, 2.25, 0.27, 1.30);
    wing.cap(shell, 0.04, 0.41, side * 0.25, 0.05, 0.10, 0, 0, -side * 1.52);
    wing.cone(glow, 0.026, 0.19, side * 0.75, 0.025, 0.02, 0, 0, -side * 1.78);
    return wing.build();
  });
  return {
    body: body.build(), arms: wings[0], otherWing: wings[1], pivot: [0, 0.02, 0],
    swingAmp: 0.67, swingRate: 12,
    eyes: [[-0.072, 0.082, 0.42], [0.072, 0.082, 0.42]],
  };
}

function sporeParts() {
  const skin = 0x5b4957, shell = 0x776445, core = 0xacdf71, mouth = 0x32283d;
  const body = vertexColorModel(), arms = vertexColorModel();
  body.ell(skin, 0.28, 0, 0.29, -0.09, 0.95, 0.67, 1.34);
  body.ell(shell, 0.20, 0.07, 0.38, -0.27, 1.30, 1.04, 1.04);
  body.ell(core, 0.13, -0.15, 0.45, -0.19, 0.96, 1.36, 1.19);
  for (const side of [-1, 1]) {
    for (const z of [-0.17, 0.19]) {
      body.cap(skin, 0.068, 0.22, side * 0.25, 0.23, z, -z * 2, 0, -side * 0.78);
      body.cone(shell, 0.067, 0.25, side * 0.37, 0.13, z + 0.05, Math.PI + z, 0, side * 0.28);
    }
  }
  arms.cap(shell, 0.128, 0.28, 0, 0.16, 0.10, 0.32);
  arms.ell(core, 0.167, 0, 0.38, 0.20, 1.25, 0.80, 1.0);
  arms.ell(mouth, 0.116, 0, 0.474, 0.21, 1.31, 0.33, 0.99);
  for (const side of [-1, 1]) {
    arms.cone(shell, 0.075, 0.22, side * 0.14, 0.45, 0.19, -0.15, 0, -side * 0.6);
  }
  return {
    body: body.build(), arms: arms.build(), pivot: [0, 0.34, 0.04],
    swingAmp: 0.19, swingRate: 4.0,
    eyes: [[-0.115, 0.40, 0.28], [0.115, 0.40, 0.28]],
  };
}

// A limb between two points: a capsule laid from p0 to p1.
const _q = new THREE.Quaternion();
const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _eul = new THREE.Euler();
function limb(m, hex, r, [x0, y0, z0], [x1, y1, z1]) {
  _dir.set(x1 - x0, y1 - y0, z1 - z0);
  const len = _dir.length();
  _q.setFromUnitVectors(_up, _dir.normalize());
  _eul.setFromQuaternion(_q, 'XYZ');
  m.cap(hex, r, Math.max(0.01, len - 2 * r), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, _eul.x, _eul.y, _eul.z);
}

// The skitter: an original swarm bug. Low and long, a banded three-part
// carapace, a wedge head with hooked mandibles, two raised scythe forelimbs
// and six legs splayed wide. Legs are the swinging parts: the left three in
// `arms`, the right three in `otherWing`, scissoring fore and aft at a fast
// cadence so a surge visibly skitters. Kept to a few hundred vertices: a
// surge is drawn in the hundreds.
const SKITTER = { CARA: 0xb5844f, BAND: 0x5a3b24, BELLY: 0xd3b07a, BONE: 0xeadcb8, DARK: 0x2e2018, LEG: 0x8a6038 };
function skitterLegs(side) {
  const { LEG, BONE } = SKITTER;
  const m = vertexColorModel();
  // Pivot at (0, 0.22, 0): coordinates are pivot-relative.
  for (const [z, splay] of [[0.1, 0.35], [-0.04, 0], [-0.18, -0.35]]) {
    const hip = [side * 0.09, 0, z];
    const knee = [side * 0.3, 0.12, z + splay * 0.25];
    const foot = [side * 0.46, -0.21, z + splay * 0.55];
    limb(m, LEG, 0.026, hip, knee);
    limb(m, BONE, 0.018, knee, foot);
  }
  return m.build();
}
function skitterParts() {
  const { CARA, BAND, BELLY, BONE, DARK } = SKITTER;
  const b = vertexColorModel();
  // abdomen: long, low, banded, tipped with a short spike
  b.ell(CARA, 0.17, 0, 0.27, -0.33, 0.95, 0.62, 1.45);
  for (let i = 0; i < 4; i++) b.ell(BAND, 0.165 - i * 0.022, 0, 0.3 + 0.01 * i, -0.2 - i * 0.1, 1.0, 0.6, 0.22);
  b.ell(BELLY, 0.13, 0, 0.2, -0.32, 0.9, 0.45, 1.3);
  b.cone(BONE, 0.04, 0.16, 0, 0.27, -0.6, -Math.PI / 2 - 0.25, 0, 0, 5);
  // thorax: the leg mount, two dorsal plates with spines
  b.ell(CARA, 0.12, 0, 0.27, -0.03, 1.05, 0.72, 1.2);
  b.ell(BAND, 0.1, 0, 0.33, -0.04, 1.0, 0.45, 0.9);
  b.cone(BONE, 0.03, 0.12, 0, 0.42, -0.08, -0.5, 0, 0, 4);
  b.cone(BONE, 0.03, 0.1, 0, 0.42, -0.2, -0.6, 0, 0, 4);
  // head: a wedge, low and forward, crest plate over it
  b.ell(CARA, 0.085, 0, 0.25, 0.15, 1.05, 0.7, 1.25);
  b.ell(BAND, 0.08, 0, 0.29, 0.13, 1.1, 0.45, 1.1);
  // hooked mandibles, open
  limb(b, BONE, 0.016, [-0.05, 0.22, 0.22], [-0.09, 0.2, 0.31]);
  limb(b, BONE, 0.014, [-0.09, 0.2, 0.31], [-0.03, 0.19, 0.37]);
  limb(b, BONE, 0.016, [0.05, 0.22, 0.22], [0.09, 0.2, 0.31]);
  limb(b, BONE, 0.014, [0.09, 0.2, 0.31], [0.03, 0.19, 0.37]);
  // scythe forelimbs: raised from the thorax, a long blade hooked down in front
  for (const sx of [-1, 1]) {
    limb(b, CARA, 0.028, [sx * 0.08, 0.3, 0.05], [sx * 0.15, 0.52, 0.14]);
    limb(b, BONE, 0.022, [sx * 0.15, 0.52, 0.14], [sx * 0.13, 0.4, 0.38]);
    b.cone(BONE, 0.02, 0.1, sx * 0.13, 0.36, 0.42, Math.PI * 0.85, 0, 0, 4);
  }
  b.ell(DARK, 0.05, 0, 0.18, 0.02, 1.4, 0.5, 2.6);   // underside shadow
  return {
    body: b.build(), arms: skitterLegs(-1), otherWing: skitterLegs(1), legs: true,
    pivot: [0, 0.22, 0], swingAmp: 0.38, swingRate: 15,
    eyes: [[-0.05, 0.27, 0.24], [0.05, 0.27, 0.24], [-0.075, 0.25, 0.2], [0.075, 0.25, 0.2]],
  };
}

// A dead skitter on its back: legs curled up. Heaps of these lie at the wall
// foot where the swarm piles (instanced per carcass, tinted per pile).
export function buildSkitterCorpseGeometry() {
  const { CARA, BAND, BELLY, LEG } = SKITTER;
  const b = vertexColorModel();
  b.ell(BELLY, 0.17, 0, 0.12, -0.2, 0.95, 0.6, 1.4);
  b.ell(BAND, 0.15, 0, 0.1, -0.2, 1.0, 0.55, 0.25);
  b.ell(CARA, 0.12, 0, 0.12, 0.08, 1.05, 0.7, 1.2);
  b.ell(CARA, 0.08, 0, 0.1, 0.25, 1.05, 0.7, 1.2);
  for (const sx of [-1, 1]) for (const z of [0.12, 0, -0.14]) {
    limb(b, LEG, 0.022, [sx * 0.08, 0.16, z], [sx * 0.22, 0.32, z]);
    limb(b, LEG, 0.016, [sx * 0.22, 0.32, z], [sx * 0.14, 0.42, z + 0.05]);
  }
  return b.build();
}

// The heap itself: a low lumpy mound of chitin the carcasses sit on, unit
// height, leaning on the wall face at its +Z edge. Scaled to the pile.
export function buildMoundGeometry() {
  const { CARA, BAND, BELLY } = SKITTER;
  const b = vertexColorModel();
  b.ell(BAND, 0.5, 0, 0, 0, 1.15, 1, 1.1, 9, 6);
  b.ell(CARA, 0.3, -0.3, 0.28, 0.05, 1, 0.9, 1, 7, 5);
  b.ell(BELLY, 0.28, 0.32, 0.22, -0.05, 1, 0.85, 1, 7, 5);
  b.ell(CARA, 0.26, 0.05, 0.45, 0.25, 1, 0.8, 1, 7, 5);
  b.ell(BAND, 0.22, 0, 0.25, -0.38, 1.2, 0.7, 1, 7, 5);
  const g = b.build();
  g.computeBoundingBox();
  return g;
}

const BUILDERS = {
  walker: walkerParts, runner: runnerParts, brute: bruteParts,
  spitter: spitterParts, burrower: burrowerParts, sieger: siegerParts,
  caller: callerParts, breaker: breakerParts, brood: broodParts, spore: sporeParts,
  skitter: skitterParts,
};

// A felled body for the ragdoll pool: limbs splayed, one merged geometry.
// Instance color still tints it, so brutes stay purple in death.
export function buildCorpseGeometry() {
  const SKIN = 0xa8a89a, CLOTH = 0x8c887c, DARK = 0x4c4a42, BLOOD = 0x77332a;
  const b = vertexColorModel();
  b.cap(CLOTH, 0.14, 0.2, 0, 0.42, 0, 0, 0, 0.06, 1.1, 1, 0.8);    // torso
  b.ell(BLOOD, 0.08, 0.04, 0.46, 0.1, 1.2, 1, 0.5);
  b.ell(SKIN, 0.105, 0.03, 0.72, 0.03, 0.95, 1.05, 1);              // head, askew
  b.cap(DARK, 0.05, 0.18, -0.1, 0.17, 0.06, 0.25, 0, 0.3);          // legs, splayed
  b.cap(DARK, 0.05, 0.17, 0.11, 0.16, -0.02, -0.15, 0, -0.35);
  b.cap(SKIN, 0.04, 0.17, -0.25, 0.5, 0.04, 0, 0, 1.1);             // arms, flung
  b.cap(SKIN, 0.04, 0.16, 0.25, 0.44, -0.02, 0, 0, -1.25);
  const geo = b.build();
  geo.translate(0, -0.42, 0); // center it: corpses tumble around their middle
  return geo;
}

// Toy-kit kill pop: no bodies, no gore. A dead drone SHATTERS into a few
// faceted crystal shards that bounce, spin and shrink away. Instance colour
// tints the pale shard per type.
export function buildShardGeometry() {
  const b = vertexColorModel();
  b.cone(0xffffff, 0.12, 0.26, 0, 0.13, 0, 0, 0, 0, 4);
  b.cone(0xc9c4e8, 0.12, 0.16, 0, -0.08, 0, Math.PI, 0, 0, 4);
  return b.build();
}

// ---------------- instanced writer ----------------

const _d = new THREE.Object3D();
const _m1 = new THREE.Matrix4();
const _m2 = new THREE.Matrix4();
const _c = new THREE.Color();

// Kit drones: body + arms (pivot-relative, swung at the shoulder) + eyes.
// Eyes are re-baked white so the per-instance eye colour (amber idle, red
// hunting, blue under an aura) reads exactly as before.
const KIT_SWING = { // same cadence as the procedural rigs
  walker: [0.16, 3.4], runner: [0.42, 9.0], brute: [0.11, 2.6], spitter: [0.12, 3.0],
  burrower: [0.3, 5.5], sieger: [0.1, 2.4], caller: [0.24, 3.8],
};
function kitParts(kit, type) {
  const name = `enemy_${type}`;
  const body = kit(name, 'body'), arms = kit(name, 'arms'), eyes = kit(name, 'eyes');
  if (!body || !arms) return null;
  let eyeGeometry = null;
  if (eyes) {
    eyeGeometry = eyes.geometry.clone();
    if (eyes.pivot.lengthSq() > 0) eyeGeometry.translate(eyes.pivot.x, eyes.pivot.y, eyes.pivot.z);
    const c = eyeGeometry.getAttribute('color');
    if (c) for (let i = 0; i < c.count; i++) c.setXYZ(i, 1, 1, 1);
  }
  const bodyGeo = body.pivot.lengthSq() > 0
    ? body.geometry.clone().translate(body.pivot.x, body.pivot.y, body.pivot.z) : body.geometry;
  const [swingAmp, swingRate] = KIT_SWING[type] || KIT_SWING.walker;
  return {
    body: bodyGeo, arms: arms.geometry, eyeGeometry,
    eyes: [], pivot: [arms.pivot.x, arms.pivot.y, arms.pivot.z], swingAmp, swingRate,
  };
}

export class HordeArt {
  // `kit` (optional): (assetName, partName) => {geometry, pivot} | null — the
  // toy-kit provider from assets.js. When it has `enemy_<type>`, the hive
  // drone from the Blender kit replaces the procedural silhouette.
  constructor(scene, max, kit = null) {
    this.scene = scene;
    this.max = max;
    this.sets = {};
    this.install(BUILDERS, max, kit);
  }

  // Small field-only casts can share the animation, tint and disposal
  // paths without reserving the entire swarm capacity for each shape.
  install(builders, max, kit = null) {
    const scene = this.scene;
    for (const [type, buildParts] of Object.entries(builders)) {
      if (Object.hasOwn(this.sets,type)) continue;
      const parts = (kit && kitParts(kit, type)) || buildParts();
      const bodyMat = applyRim(
        toyMat({ vertexColors: true }),
        { color: 0x9fb4de, power: 2.0, strength: 0.58 },
      );
      // body and arms share one rimmed material (clone() would drop the
      // onBeforeCompile rim hook); both meshes are instanced+colored, so the
      // compiled program is identical for the pair.
      const body = new THREE.InstancedMesh(parts.body, bodyMat, max);
      const arms = new THREE.InstancedMesh(parts.arms, bodyMat, max);
      let eyeGeom = parts.eyeGeometry;
      if (!eyeGeom) {
        const eyeGeo = vertexColorModel();
        for (const [x, y, z] of parts.eyes) eyeGeo.box(0xffffff, 0.055, 0.045, 0.045, x, y, z);
        eyeGeom = eyeGeo.build();
      }
      const eyes = new THREE.InstancedMesh(eyeGeom, new THREE.MeshBasicMaterial({ vertexColors: true }), max);
      const otherWing = parts.otherWing && new THREE.InstancedMesh(parts.otherWing, bodyMat, max);
      const meshes = otherWing ? [body, arms, eyes, otherWing] : [body, arms, eyes];
      for (const m of meshes) {
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        m.castShadow = m !== eyes;
        m.frustumCulled = false;
        m.count = 0;
        scene.add(m);
      }
      this.sets[type] = {
        body, arms, eyes, otherWing, meshes, cursor: 0,
        pivot: new THREE.Matrix4().makeTranslation(parts.pivot[0], parts.pivot[1], parts.pivot[2]),
        swingAmp: parts.swingAmp, swingRate: parts.swingRate, legs: !!parts.legs,
      };
    }
  }

  begin() {
    for (const set of Object.values(this.sets)) set.cursor = 0;
  }

  // One zombie, one call. Transform grammar matches the old shared-pool
  // writer: position (bob/lunge already applied by the caller), pitch/yaw/roll,
  // per-axis squash scale. `tint` is any {r,g,b}; `eyeHex` a packed color.
  write(type, x, y, z, pitch, yaw, roll, sx, sy, sz, t, phase, lunge, tint, eyeHex, windup = 0) {
    const set = this.sets[type] || this.sets.walker;
    const i = set.cursor;
    if (i >= set.body.instanceMatrix.count) return;
    set.cursor = i + 1;
    _d.position.set(x, y, z);
    // Turn first, then pitch about the body's own side axis: a bug flat on
    // a wall face rears nose-up instead of rolling over onto its side.
    _d.rotation.set(pitch, yaw, roll, 'YXZ');
    _d.scale.set(sx, sy, sz);
    _d.updateMatrix();
    set.body.setMatrixAt(i, _d.matrix);
    set.eyes.setMatrixAt(i, _d.matrix);
    // Arms swing at the type's own cadence, and haul up into the lunge.
    const swing = Math.sin(t * set.swingRate + phase * 1.7) * set.swingAmp - lunge * 0.9;
    if (set.legs) {
      // Legs scissor fore and aft: left and right sides opposite.
      _m1.makeRotationY(swing);
      _m2.copy(_d.matrix).multiply(set.pivot).multiply(_m1);
      set.otherWing.setMatrixAt(i, _m2);
      _m1.makeRotationY(-swing);
    } else if (set.otherWing) {
      _m1.makeRotationZ(swing);
      _m2.copy(_d.matrix).multiply(set.pivot).multiply(_m1);
      set.otherWing.setMatrixAt(i, _m2);
      _m1.makeRotationZ(-swing);
    } else {
      _m1.makeRotationX(swing + windup * (type === 'breaker' ? 0.78 : -0.55));
    }
    _m2.copy(_d.matrix).multiply(set.pivot).multiply(_m1);
    set.arms.setMatrixAt(i, _m2);
    _c.setRGB(tint.r, tint.g, tint.b);
    set.body.setColorAt(i, _c);
    set.arms.setColorAt(i, _c);
    set.otherWing?.setColorAt(i, _c);
    _c.setHex(eyeHex);
    set.eyes.setColorAt(i, _c);
  }

  commit() {
    for (const set of Object.values(this.sets)) {
      for (const m of set.meshes) {
        m.count = set.cursor;
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      }
    }
  }

  clear() {
    for (const set of Object.values(this.sets)) {
      set.cursor = 0;
      for (const m of set.meshes) {
        m.count = 0;
        m.instanceMatrix.needsUpdate = true;
      }
    }
  }

  dispose() {
    const materials = new Set();
    for (const set of Object.values(this.sets)) {
      for (const m of set.meshes) {
        this.scene.remove(m);
        if (!m.geometry.userData.kitShared) m.geometry.dispose();
        materials.add(m.material);
        m.dispose();
      }
    }
    for (const material of materials) material.dispose();
    this.sets = {};
  }
}
