// Bulkhead walls: the renderer side of the rampart walk (rampart.js).
//
// Armored plasteel wall blocks a tile and a half thick, with a flat walkable
// deck, a toothed parapet lip on the outer edge, panel seams, rivets and a
// light strip on both faces, a lighter curb and a dark contact shadow at the
// foot. Gate pylons and corner turret housings stand taller and wider than the
// wall and carry energy beacons; every gate has a blast door that reads at a
// glance: shut and red, or sunk into the floor and green. Grated ramps climb
// to the deck; the courtyard is a plated floor with curbed streets.
//
// Procedural geometry and vertex colour only: no textures from disk.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
import { WALL_KITS, wallPiece } from './wall-kit.js';
import { RAMP_WIDTH, standingRampKey } from './rampart.js';
export { standingRampKey };

const PIECES = WALL_KITS.bulkhead.pieces;

export const BULKHEAD = {
  top: 0xaab4c0, topAlt: 0x97a2ae, side: 0x434c58, foot: 0x14181e, seam: 0x1b2027,
  trim: 0x8d97a2, tooth: 0xbcc6d0, strip: 0x5fcfff, stripIn: 0x3e8fc0,
  beacon: 0x52b9ff, beaconDim: 0x1f4a66, locked: 0xff3d2e, open: 0x37f2a4, tierGold: 0xffc35a,
  // Gate state accents: a warm amber field shut, a cool teal open.
  field: 0xff7a3d, fieldCore: 0xffd8b0, fieldDeep: 0x5a1c0c, clear: 0x3ee6d2, clearDim: 0x16645e,
  steel: 0x2b323b, steelLight: 0x56606c, grate: 0x66717d, grateDark: 0x20262d,
  hazard: 0xe9b237, curb: 0x9ea7b1, rivet: 0x7d8792,
};

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const _c0 = new THREE.Color(), _c1 = new THREE.Color(), _c2 = new THREE.Color(), _c3 = new THREE.Color();

// A bag of geometries that merge into one mesh per material.
function bag() {
  const list = [];
  const push = (geo, color, shade) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (geo !== g) geo.dispose();
    g.deleteAttribute('uv');
    const pos = g.getAttribute('position'), nor = g.getAttribute('normal');
    const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      shade(i, pos, nor, _c3.setHex(color));
      col[i * 3] = _c3.r; col[i * 3 + 1] = _c3.g; col[i * 3 + 2] = _c3.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    list.push(g);
    return g;
  };
  return {
    list,
    // An axis box, centre (x, y, z), shaded light on top and dark at the foot.
    box(w, h, d, x, y, z, top, side = top, foot = side, ry = 0) {
      const geo = new THREE.BoxGeometry(w, h, d);
      _c0.setHex(top); _c1.setHex(side); _c2.setHex(foot);
      const g = push(geo, top, (i, pos, nor, out) => {
        const ny = nor.getY(i);
        if (ny > 0.5) out.copy(_c0);
        else if (ny < -0.5) out.copy(_c2);
        else out.copy(_c2).lerp(_c1, Math.min(1, Math.max(0, (pos.getY(i) + h / 2) / h)));
      });
      if (ry) g.rotateY(ry);
      g.translate(x, y, z);
      return g;
    },
    flat(geo, color) { return push(geo, color, (i, pos, nor, out) => out); },
    mesh(material) {
      if (!list.length) return null;
      const merged = mergeGeometries(list, false);
      for (const g of list) g.dispose();
      list.length = 0;
      const m = new THREE.Mesh(merged, material);
      return m;
    },
  };
}

const bodyMat = () => new THREE.MeshLambertMaterial({ vertexColors: true });
const glowMat = () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
const addMat = (opacity) => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity,
  blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
const shadeMat = () => new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.42, depthWrite: false });

function finish(group, B, G, A, S) {
  const body = B.mesh(bodyMat());
  if (body) { body.castShadow = true; body.receiveShadow = true; group.add(body); }
  const glow = G.mesh(glowMat());
  if (glow) { glow.userData.ink = true; group.add(glow); }
  const add = A.mesh(addMat(0.24));
  if (add) { add.userData.ink = true; add.renderOrder = 2; group.add(add); }
  const shade = S?.mesh(shadeMat());
  if (shade) { shade.userData.ink = true; shade.renderOrder = 1; group.add(shade); }
  return group;
}

// Soft light pool on the ground (or a deck): a disc that fades to nothing.
function pool(A, x, y, z, r, color) {
  const geo = new THREE.CircleGeometry(r, 28);
  geo.rotateX(-Math.PI / 2);
  _c0.setHex(color);
  const g = A.flat(geo, color);
  const pos = g.getAttribute('position'), col = g.getAttribute('color');
  for (let i = 0; i < pos.count; i++) {
    const f = Math.max(0, 1 - Math.hypot(pos.getX(i), pos.getZ(i)) / r);
    col.setXYZ(i, _c0.r * f * f, _c0.g * f * f, _c0.b * f * f);
  }
  g.translate(x, y, z);
}
function halo(A, x, y, z, r, color) {
  const g = A.flat(new THREE.SphereGeometry(r, 12, 8), color);
  g.translate(x, y, z);
}
function beacon(G, A, x, y, z, color, size = 1) {
  const cap = G.flat(new THREE.CylinderGeometry(0.15 * size, 0.19 * size, 0.42 * size, 10), color);
  cap.translate(x, y + 0.21 * size, z);
  halo(A, x, y + 0.24 * size, z, 0.42 * size, color);
}

// Per-map facts the wall pieces need, computed once by the renderer.
export function bulkheadContext(game, groundY) {
  const N = game.map.size;
  const hq = game.plots.find((p) => p.kind === 'hq' && p.rampart);
  const walk = hq?.rampart;
  const wall = new Set(), outer = new Set(), arch = new Set(), deck = new Set(), pylon = new Set(), rampHead = new Set();
  const gateOf = new Map(), plotOf = new Map();
  for (const p of game.plots) {
    if (p.kind !== 'wall' || (p.role !== 'rampart' && p.role !== 'inner')) continue;
    for (const [x, z] of p.tiles) { wall.add(z * N + x); plotOf.set(z * N + x, p); if (p.role === 'rampart') outer.add(z * N + x); }
    for (const [x, z] of p.arch || []) { arch.add(z * N + x); gateOf.set(z * N + x, p); }
  }
  for (const s of walk?.segments || []) {
    for (const [x, z] of s.tiles) deck.add(z * N + x);
    for (const [x, z] of s.ramps) rampHead.add(z * N + x);
  }
  for (const [x, z] of walk?.pylons || []) {
    const k = z * N + x;
    pylon.add(k);
    let best = null, bd = Infinity;
    for (const [ak, p] of gateOf) {
      const d = Math.hypot(ak % N - x, ((ak / N) | 0) - z);
      if (d < bd) { bd = d; best = p; }
    }
    if (best) gateOf.set(k, best);
  }
  const cx = hq ? hq.cx : N / 2, cz = hq ? hq.cz : N / 2;
  // Corner turrets: on each ring, the deck tile furthest along each diagonal.
  const corner = new Map();
  for (const role of ['rampart', 'inner']) {
    const tiles = game.plots.filter((p) => p.kind === 'wall' && p.role === role).flatMap((p) => p.tiles)
      .filter(([x, z]) => deck.has(z * N + x));
    for (const [ox, oz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      let best = null, bd = -Infinity;
      for (const [x, z] of tiles) {
        const d = (x + 0.5 - cx) * ox + (z + 0.5 - cz) * oz;
        if (d > bd) { bd = d; best = [x, z]; }
      }
      if (best) corner.set(best[1] * N + best[0], [ox, oz, role === 'rampart' ? 1 : 0.8]);
    }
  }
  // Rhythm beacons along the outer parapet, every sixth tile of a straight run.
  const beaconTile = new Set();
  for (const k of deck) {
    const x = k % N, z = (k / N) | 0;
    if (corner.has(k) || rampHead.has(k)) continue;
    const straightX = wall.has(k - 1) && wall.has(k + 1), straightZ = wall.has(k - N) && wall.has(k + N);
    if ((straightX && x % 6 === 0) || (straightZ && z % 6 === 0)) beaconTile.add(k);
  }
  // The kit piece each deck tile is drawn as (wall-kit.js): its join with
  // its neighbours, then its plot's own tag.
  const has = (x, z) => x >= 0 && z >= 0 && x < N && z < N && wall.has(z * N + x);
  const piece = new Map();
  for (const k of wall) piece.set(k, wallPiece(has, k % N, (k / N) | 0, plotOf.get(k)));
  return { N, H: walk?.height ?? 2.2, wall, outer, arch, deck, pylon, rampHead, gateOf, plotOf, piece, has, corner, beaconTile, cx, cz, groundY };
}

// One wall building (one tile): deck block, gate pylon, or gate door.
export function buildBulkheadTile(b, ctx) {
  const { N, H, wall, arch, pylon, cx, cz } = ctx;
  const k = b.z * N + b.x, x = b.x, z = b.z;
  const group = new THREE.Group();
  const B = bag(), G = bag(), A = bag(), S = bag();
  const rx = x + 0.5 - cx, rz = z + 0.5 - cz;
  const out = [], inn = [];
  for (const [dx, dz] of DIRS) {
    if (wall.has((z + dz) * N + x + dx)) continue;
    (dx * rx + dz * rz > 0 ? out : inn).push([dx, dz]);
  }
  const gatePlot = ctx.gateOf.get(k);
  // A player door shows its state; a plain gate (the mode's own gate rules)
  // keeps the neutral beacon colour.
  const door = !!gatePlot && typeof gatePlot.gateOpen === 'boolean';
  const stateColor = door ? (gatePlot.gateOpen ? BULKHEAD.clear : BULKHEAD.field) : BULKHEAD.beacon;
  const footing = () => {
    // Contact shadow and curb along the courtyard foot.
    for (const [dx, dz] of inn) {
      const along = dx ? [0.16, 1.02] : [1.02, 0.16];
      const sh = S.flat(new THREE.PlaneGeometry(dx ? 0.5 : 1.0, dx ? 1.0 : 0.5).rotateX(-Math.PI / 2), 0);
      sh.translate(dx * 0.74, 0.035, dz * 0.74);
      B.box(along[0], 0.06, along[1], dx * 1.08, 0.03, dz * 1.08, BULKHEAD.curb, BULKHEAD.trim);
    }
    for (const [dx, dz] of out) {
      const sh = S.flat(new THREE.PlaneGeometry(dx ? 0.7 : 1.0, dx ? 1.0 : 0.7).rotateX(-Math.PI / 2), 0);
      sh.translate(dx * 1.27, 0.035, dz * 1.27);
    }
  };

  if (arch.has(k)) {
    // The gate. Local z runs through the passage; offsets turn with it.
    const alongX = wall.has(k - 1) || wall.has(k + 1);
    const ry = alongX ? 0 : Math.PI / 2;
    const c = Math.cos(ry), sn = Math.sin(ry);
    const turned = (bagIn) => ({
      box: (w, h, d, lx, y, lz, top, side = top, foot = side) =>
        bagIn.box(w, h, d, lx * c + lz * sn, y, -lx * sn + lz * c, top, side, foot, ry),
    });
    const Bt = turned(B), Gt = turned(G), At = turned(A);
    // Which end of the passage faces out of the ward.
    const outSign = (sn * rx + c * rz) >= 0 ? 1 : -1;
    const open = !door || !!gatePlot.gateOpen;
    const doorTierN = door ? (gatePlot.doorTier | 0) : 0;
    Bt.box(1.0, 0.07, 1.6, 0, 0.035, 0, BULKHEAD.steelLight, BULKHEAD.steel, BULKHEAD.steel);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      Bt.box(0.14, 0.02, 0.14, -0.375 + i * 0.25, 0.08, s * 0.72, i % 2 ? BULKHEAD.steel : BULKHEAD.hazard, BULKHEAD.steel, BULKHEAD.steel);
    }
    // Jambs either side of the passage: steel posts carrying the field
    // emitters, each with a thin state strip down its inner face.
    const jambH = H * 0.86, fzc = outSign * 0.42;
    for (const sx of [-1, 1]) {
      Bt.box(0.16, jambH, 0.3, sx * 0.5, jambH / 2, fzc, BULKHEAD.steelLight, BULKHEAD.steel, BULKHEAD.foot);
      Gt.box(0.02, jambH - 0.3, 0.05, sx * 0.415, jambH / 2, fzc, stateColor);
      // Emitter nodes, top and foot.
      for (const y of [0.16, jambH - 0.12]) Gt.box(0.06, 0.08, 0.12, sx * 0.41, y, fzc, door && !open ? BULKHEAD.fieldCore : BULKHEAD.steelLight);
    }
    // The emitter rail along the threshold, and a thin lip over it.
    Bt.box(1.0, 0.05, 0.12, 0, 0.06, fzc, BULKHEAD.steel, BULKHEAD.steel, BULKHEAD.foot);
    Bt.box(1.0, 0.06, 0.14, 0, jambH + 0.03, fzc, BULKHEAD.tooth, BULKHEAD.trim);
    const chevron = (lz, color) => {
      // A floor chevron pointing in through the door.
      for (const sx of [-1, 1]) {
        const lx = sx * 0.13, lzz = lz + outSign * 0.13;
        const th = Math.atan2(-outSign, sx > 0 ? 1 : -1);
        G.box(0.46, 0.012, 0.08, lx * c + lzz * sn, 0.05, -lx * sn + lzz * c, color, color, color, ry + th);
      }
    };
    if (!door) {
      // A plain gate: the mode's own rules let friendlies through. A neutral
      // slot and the kit's own trim, no field.
      Bt.box(1.0, 0.1, 0.36, 0, 0.05, 0, BULKHEAD.steel, BULKHEAD.steel, BULKHEAD.foot);
      for (const s2 of [-1, 1]) Gt.box(0.96, 0.02, 0.03, 0, 0.11, s2 * 0.2, BULKHEAD.beaconDim);
    } else if (open) {
      // Clear: the slot is empty, the rail is dark, and faint teal chevrons
      // on the floor lead in through the door.
      Bt.box(1.0, 0.1, 0.36, 0, 0.05, 0, BULKHEAD.steel, BULKHEAD.steel, BULKHEAD.foot);
      chevron(outSign * 2.3, BULKHEAD.clearDim);
      chevron(outSign * 1.6, BULKHEAD.clear);
      chevron(outSign * 0.95, BULKHEAD.clear);
      chevron(-outSign * 0.9, BULKHEAD.clearDim);
    } else {
      // Shut: a thin energy curtain strung between the jambs, a hot core
      // line on the rail and a soft bloom on the floor either side.
      Gt.box(0.84, 0.014, 0.035, 0, 0.09, fzc, BULKHEAD.fieldCore);
      const glow = (len, wide, lz, y, color, k) => {
        const geo = new THREE.PlaneGeometry(len, wide, 1, 10).rotateX(-Math.PI / 2);
        _c0.setHex(color);
        const gg = A.flat(geo, color);
        const pos = gg.getAttribute('position'), col = gg.getAttribute('color');
        for (let i = 0; i < pos.count; i++) {
          const f = k * Math.max(0, 1 - Math.abs(pos.getZ(i)) / (wide / 2)) ** 2;
          col.setXYZ(i, _c0.r * f, _c0.g * f, _c0.b * f);
        }
        gg.rotateY(ry).translate(lz * sn, y, lz * c);
      };
      glow(1.2, 1.6, fzc, 0.06, BULKHEAD.field, 1.0);
      // A long hot line across the whole gate front, pylon to pylon, so the
      // shut state still reads as one bright stroke from a wide view.
      // It runs just clear of the pylon faces, where nothing hides it.
      const lineZ = outSign * 1.3;
      Gt.box(3.4, 0.012, 0.035, 0, 0.07, lineZ, BULKHEAD.fieldCore);
      for (const s2 of [-1, 1]) Gt.box(3.4, 0.01, 0.04, 0, 0.065, lineZ + s2 * 0.06, BULKHEAD.field);
      for (const sx of [-1, 1]) Gt.box(0.12, 0.05, 0.12, sx * 1.75, 0.08, lineZ, BULKHEAD.fieldCore);
      glow(3.8, 1.4, lineZ, 0.055, BULKHEAD.field, 1.0);
    }
    if (door) {
      // The curtain itself is its own mesh so the renderer can shimmer it,
      // run a scan line up it, and fold it into the emitters on opening.
      const geo = new THREE.PlaneGeometry(0.82, jambH - 0.2, 1, 12);
      const col = new Float32Array(geo.getAttribute('position').count * 3);
      const pos = geo.getAttribute('position');
      _c0.setHex(BULKHEAD.field); _c1.setHex(BULKHEAD.fieldCore);
      for (let i = 0; i < pos.count; i++) {
        const v = Math.min(1, Math.max(0, pos.getY(i) / (jambH - 0.2) + 0.5)); // 0 foot .. 1 top; clamped, a hair past 1 would give NaN
        const f = 0.25 + 0.75 * (1 - v) ** 2.2;
        _c2.copy(_c0).lerp(_c1, (1 - v) ** 6 * 0.6);
        col[i * 3] = _c2.r * f; col[i * 3 + 1] = _c2.g * f; col[i * 3 + 2] = _c2.b * f;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.translate(0, (jambH - 0.2) / 2 + 0.1, 0).rotateY(ry).translate(fzc * sn, 0, fzc * c);
      const curtain = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true,
        opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      curtain.userData.ink = true; curtain.renderOrder = 3;
      const scan = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.03, 0.02).rotateY(ry).translate(fzc * sn, 0, fzc * c),
        new THREE.MeshBasicMaterial({ color: BULKHEAD.fieldCore, transparent: true, opacity: 0.7,
          blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      scan.userData.ink = true; scan.renderOrder = 3;
      group.add(curtain, scan);
      group.userData.anim = { curtain, scan, h: jambH - 0.2, open, t: 0 };
      if (open) scan.visible = false;
    }
    // A gate over water: the same door, with the crossing it guards.
    const crossing = gatePlot?.crossing;
    if (crossing && gatePlot.gate && gatePlot.gate[0] === x && gatePlot.gate[1] === z) {
      const lamp = stateColor;
      if (crossing === 'bridge') {
        // Bridge gate: two mooring piers standing in the river either side
        // of the span, a guard rail run out along the deck, and a state lamp
        // on each pier, so the door reads from across the water.
        for (const sx of [-1, 1]) {
          Bt.box(0.5, 2.6, 0.5, sx * 2.05, 0.2, outSign * 1.25, BULKHEAD.steelLight, BULKHEAD.steel, BULKHEAD.foot);
          Bt.box(0.66, 0.14, 0.66, sx * 2.05, 1.52, outSign * 1.25, BULKHEAD.tooth, BULKHEAD.trim);
          // A wedge cutwater on the upstream face of each pier.
          Bt.box(0.36, 1.1, 0.36, sx * 2.05, -0.45, outSign * 1.25, BULKHEAD.side, BULKHEAD.steel, BULKHEAD.foot);
          Gt.box(0.2, 0.2, 0.2, sx * 2.05, 1.72, outSign * 1.25, lamp, lamp, lamp);
          pool(A, (sx * 2.05) * c + (outSign * 1.25) * sn, -0.3, -(sx * 2.05) * sn + (outSign * 1.25) * c, 1.3, lamp);
          // Guard rail: posts and a top bar along the first stretch of span.
          for (let i = 0; i < 4; i++) Bt.box(0.08, 0.5, 0.08, sx * 1.62, 0.55, outSign * (1.4 + i * 0.75), BULKHEAD.trim, BULKHEAD.steel);
          Bt.box(0.06, 0.06, 2.4, sx * 1.62, 0.82, outSign * 2.5, BULKHEAD.tooth, BULKHEAD.trim);
          Gt.box(0.03, 0.03, 2.3, sx * 1.6, 0.74, outSign * 2.5, BULKHEAD.stripIn);
        }
      } else {
        // Causeway gate: kerbed edges run out along the causeway with low
        // bollards, each lit with the door's state.
        for (const sx of [-1, 1]) {
          Bt.box(0.26, 0.34, 5.4, sx * 1.62, 0.12, outSign * 3.4, BULKHEAD.curb, BULKHEAD.side, BULKHEAD.foot);
          Gt.box(0.03, 0.05, 5.2, sx * (1.62 - 0.14), 0.22, outSign * 3.4, BULKHEAD.stripIn);
          for (let i = 0; i < 4; i++) {
            const lz = outSign * (1.4 + i * 1.35);
            Bt.box(0.22, 0.5, 0.22, sx * 1.62, 0.4, lz, BULKHEAD.steelLight, BULKHEAD.steel);
            Gt.box(0.14, 0.08, 0.14, sx * 1.62, 0.68, lz, lamp, lamp, lamp);
          }
        }
      }
    }
    // Reinforced doors carry gold tier bars on the threshold, open or shut.
    for (let i = 0; i < doorTierN; i++) for (const s2 of [-1, 1]) {
      Gt.box(0.08, 0.03, 1.2, s2 * (0.44 - i * 0.1), 0.09, 0, BULKHEAD.tierGold);
    }
    group.userData.gatePlot = gatePlot?.id;
    group.userData.gateOpen = open;
    return finish(group, B, G, A, S);
  }

  if (pylon.has(k)) {
    // Gate pylon: taller and wider than the wall, pushed out past its face.
    const [ox, oz] = out.length ? out.reduce((s, d) => [s[0] + d[0], s[1] + d[1]], [0, 0]) : [0, 0];
    const px = ox * 0.32, pz = oz * 0.32, T = H + 1.35, W = 1.8;
    B.box(W, T, W, px, T / 2, pz, BULKHEAD.top, BULKHEAD.side, BULKHEAD.foot);
    B.box(W + 0.16, 0.22, W + 0.16, px, T - 0.11, pz, BULKHEAD.tooth, BULKHEAD.trim, BULKHEAD.side);
    B.box(W - 0.6, 0.3, W - 0.6, px, T + 0.15, pz, BULKHEAD.topAlt, BULKHEAD.side, BULKHEAD.side);
    // Steel pylon with the kit's cyan corner trim; the gate's state shows
    // only as a small lamp on each face, never as a flood of colour.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      G.box(0.05, T - 0.7, 0.05, px + sx * (W / 2 + 0.02), T / 2, pz + sz * (W / 2 + 0.02), BULKHEAD.beaconDim);
    }
    for (const y of [0.25, 0.55, 0.8]) for (const [dx, dz] of DIRS) {
      B.box(dx ? 0.03 : W * 0.96, 0.05, dx ? W * 0.96 : 0.03, px + dx * (W / 2 + 0.01), T * y, pz + dz * (W / 2 + 0.01), BULKHEAD.seam);
    }
    for (const [dx, dz] of DIRS) {
      B.box(dx ? 0.04 : 0.6, 0.22, dx ? 0.6 : 0.04, px + dx * (W / 2 + 0.02), T - 0.5, pz + dz * (W / 2 + 0.02), BULKHEAD.foot);
      G.box(dx ? 0.03 : 0.48, 0.08, dx ? 0.48 : 0.03, px + dx * (W / 2 + 0.04), T - 0.5, pz + dz * (W / 2 + 0.04), stateColor);
    }
    // A reinforced door shows its tier on its pylons: gold plates that stack.
    const pips = door ? (gatePlot.doorTier | 0) : 0;
    for (let i = 0; i < pips; i++) for (const [dx, dz] of DIRS) {
      G.box(dx ? 0.03 : W * 0.42, 0.06, dx ? W * 0.42 : 0.03, px + dx * (W / 2 + 0.03), H * 0.7 + i * 0.16, pz + dz * (W / 2 + 0.03), BULKHEAD.tierGold);
    }
    beacon(G, A, px, T + 0.3, pz, BULKHEAD.beaconDim, 0.7);
    footing();
    return finish(group, B, G, A, S);
  }

  // A deck tile: the wall block, thickened outward to about a tile and a half.
  const ext = (dx, dz) => (out.some(([a, c]) => a === dx && c === dz) ? 0.45 : 0);
  const x0 = -0.5 - ext(-1, 0), x1 = 0.5 + ext(1, 0), z0 = -0.5 - ext(0, -1), z1 = 0.5 + ext(0, 1);
  const alt = (x + z) % 2 ? BULKHEAD.top : BULKHEAD.topAlt;
  B.box(x1 - x0, H, z1 - z0, (x0 + x1) / 2, H / 2, (z0 + z1) / 2, alt, BULKHEAD.side, BULKHEAD.foot);
  // Deck plate seams.
  B.box(0.03, 0.012, 0.9, 0.5, H + 0.006, 0, BULKHEAD.seam);
  B.box(0.9, 0.012, 0.03, 0, H + 0.006, 0.5, BULKHEAD.seam);
  for (const [dx, dz] of out) {
    const face = dx ? (dx > 0 ? x1 : x0) : (dz > 0 ? z1 : z0);
    const along = (w, h, y, a = 0, depth = 0.03) => (dx
      ? [depth, h, w, face + dx * depth / 2, y, a]
      : [w, h, depth, a, y, face + dz * depth / 2]);
    // Parapet lip and its teeth.
    const lipIn = 0.22;
    const L = dx ? (z1 - z0) : (x1 - x0), la = dx ? (z0 + z1) / 2 : (x0 + x1) / 2;
    const lip = dx ? [lipIn, 0.3, L, face - dx * lipIn / 2, H + 0.15, la] : [L, 0.3, lipIn, la, H + 0.15, face - dz * lipIn / 2];
    B.box(...lip, BULKHEAD.tooth, BULKHEAD.trim, BULKHEAD.side);
    for (const t of [-0.25, 0.25]) {
      const tooth = dx ? [lipIn + 0.02, 0.32, 0.28, face - dx * lipIn / 2, H + 0.46, t] : [0.28, 0.32, lipIn + 0.02, t, H + 0.46, face - dz * lipIn / 2];
      B.box(...tooth, BULKHEAD.tooth, BULKHEAD.trim, BULKHEAD.trim);
    }
    // Seams, rivets, the light strip on the outer face.
    B.box(...along(L, 0.05, H * 0.42, la), BULKHEAD.seam);
    B.box(...along(0.04, H * 0.86, H * 0.47, la - L / 2 + 0.02), BULKHEAD.seam);
    for (const t of [-0.3, 0.3]) for (const y of [0.2, 0.68]) B.box(...along(0.06, 0.06, H * y, la + t, 0.05), BULKHEAD.rivet);
    G.box(...along(L * 0.82, 0.07, H * 0.8, la), BULKHEAD.strip, BULKHEAD.strip, BULKHEAD.strip);
  }
  for (const [dx, dz] of inn) {
    if (ctx.rampHead.has(k)) continue;
    const face = dx ? 0.5 * dx : 0.5 * dz;
    // A low inner rail, and a dimmer strip on the courtyard face.
    B.box(dx ? 0.1 : 1, 0.12, dx ? 1 : 0.1, dx ? face - dx * 0.05 : 0, H + 0.06, dz ? face - dz * 0.05 : 0, BULKHEAD.trim, BULKHEAD.trim);
    G.box(dx ? 0.03 : 0.8, 0.05, dx ? 0.8 : 0.03, dx ? face + dx * 0.015 : 0, H * 0.66, dz ? face + dz * 0.015 : 0, BULKHEAD.stripIn, BULKHEAD.stripIn, BULKHEAD.stripIn);
    B.box(dx ? 0.03 : 1, 0.05, dx ? 1 : 0.03, dx ? face + dx * 0.015 : 0, H * 0.38, dz ? face + dz * 0.015 : 0, BULKHEAD.seam);
  }
  const c = ctx.corner.get(k);
  if (c) {
    // Corner turret housing, out past the corner so the deck runs on.
    const [ox, oz, s] = c, W = 2.1 * s, T = H + 1.0 * s;
    const px = ox * 1.05 * s, pz = oz * 1.05 * s;
    B.box(W, T, W, px, T / 2, pz, BULKHEAD.top, BULKHEAD.side, BULKHEAD.foot);
    B.box(W + 0.14, 0.2, W + 0.14, px, T - 0.1, pz, BULKHEAD.tooth, BULKHEAD.trim, BULKHEAD.side);
    B.box(W * 0.5, 0.36, W * 0.5, px, T + 0.18, pz, BULKHEAD.topAlt, BULKHEAD.side);
    for (const [dx, dz] of DIRS) {
      G.box(dx ? 0.03 : W * 0.7, 0.08, dx ? W * 0.7 : 0.03, px + dx * (W / 2 + 0.02), T * 0.72, pz + dz * (W / 2 + 0.02), BULKHEAD.strip);
    }
    beacon(G, A, px, T + 0.36, pz, BULKHEAD.beaconDim, 0.8);
    pool(A, px, 0.05, pz, 1.6, BULKHEAD.beaconDim);
  } else if (ctx.beaconTile.has(k) && out.length) {
    const [dx, dz] = out[0];
    const bx = dx * 0.62, bz = dz * 0.62;
    B.box(0.34, 0.5, 0.34, bx, H + 0.55, bz, BULKHEAD.trim, BULKHEAD.side);
    beacon(G, A, bx, H + 0.8, bz, BULKHEAD.beaconDim, 0.6);
    pool(A, dx * 2.2, 0.05, dz * 2.2, 1.4, BULKHEAD.beaconDim);
    pool(A, -dx * 0.2, H + 0.03, -dz * 0.2, 0.8, BULKHEAD.beaconDim);
  }
  buildPiece(ctx, k, x, z, H, B, G, A, alt, x0, x1, z0, z1, out);
  footing();
  return finish(group, B, G, A, S);
}

// The plated courtyard floor: a diagonal plate pattern drawn once to a canvas.
let _plateTexture = null;
function plateTexture() {
  if (_plateTexture) return _plateTexture;
  const S = 256, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d');
  g.fillStyle = '#7d8590'; g.fillRect(0, 0, S, S);
  // Diagonal plates: alternate tones, dark seams, rivets at the crossings.
  const step = S / 4;
  for (let i = -4; i < 8; i++) for (let j = -4; j < 8; j++) {
    g.save();
    g.translate(S / 2, S / 2); g.rotate(Math.PI / 4); g.translate(-S / 2, -S / 2);
    const shade = ((i * 7 + j * 3) % 5 + 5) % 5;
    g.fillStyle = ['#7a828d', '#838b96', '#757d88', '#8a929c', '#7f8792'][shade];
    g.fillRect(i * step * 0.75, j * step * 0.75, step * 0.75 - 2, step * 0.75 - 2);
    g.restore();
  }
  g.strokeStyle = 'rgba(20,24,30,0.65)'; g.lineWidth = 2;
  for (let i = -S; i < 2 * S; i += step * 0.75 * Math.SQRT2 / 1) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + S, S); g.stroke();
    g.beginPath(); g.moveTo(i, S); g.lineTo(i + S, 0); g.stroke();
  }
  g.fillStyle = 'rgba(210,218,226,0.5)';
  for (let y = 0; y < S; y += S / 8) for (let x = (y / (S / 8)) % 2 ? S / 16 : 0; x < S; x += S / 8) g.fillRect(x - 1, y - 1, 2, 2);
  g.strokeStyle = 'rgba(16,20,26,0.8)'; g.lineWidth = 3; g.strokeRect(0, 0, S, S);
  _plateTexture = new THREE.CanvasTexture(cv);
  _plateTexture.wrapS = _plateTexture.wrapT = THREE.RepeatWrapping;
  _plateTexture.colorSpace = THREE.SRGBColorSpace;
  _plateTexture.anisotropy = 4;
  return _plateTexture;
}

// A solid stair along the climb segment. Local axes: the wall mesh origin is
// the deck tile centre on its own ground. The top edge is the walk; the
// bottom meets the ground so nothing can path underneath the mesh.
export function rampWedgeGeometry(dx, dz, footY, headY, width = RAMP_WIDTH) {
  const len = Math.hypot(dx, dz) || 1;
  const sx = -dz / len * width / 2, sz = dx / len * width / 2;
  const bottom = Math.min(0, footY);
  const p = (x, y, z) => [x, y, z];
  const verts = [
    p(sx, headY, sz), p(-sx, headY, -sz),
    p(dx + sx, footY, dz + sz), p(dx - sx, footY, dz - sz),
    p(sx, bottom, sz), p(-sx, bottom, -sz),
    p(dx + sx, bottom, dz + sz), p(dx - sx, bottom, dz - sz),
  ].flat();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setIndex([
    0, 2, 1, 1, 2, 3,
    4, 5, 6, 5, 7, 6,
    0, 1, 4, 1, 5, 4,
    2, 6, 3, 3, 6, 7,
    0, 4, 2, 2, 4, 6,
    1, 3, 5, 3, 7, 5,
  ]);
  geo.computeVertexNormals();
  return geo;
}

// Scenery that is not a building: the plated floor, curbs, and the ramps.
export function buildRampartDress(game, ctx, isPath) {
  const { N, H, wall, outer, cx, cz, groundY } = ctx;
  const group = new THREE.Group();
  group.name = 'rampart-dress';
  const map = game.map;
  // The courtyard: everything the outer ring encloses.
  const inside = new Uint8Array(N * N);
  const sx = Math.round(cx), sz = Math.round(cz), stack = [[sx, sz]];
  inside[sz * N + sx] = 1;
  const reach = Math.max(...[...outer].map((k) => Math.hypot(k % N + 0.5 - cx, ((k / N) | 0) + 0.5 - cz))) + 1;
  while (stack.length) {
    const [x, z] = stack.pop();
    for (const [dx, dz] of DIRS) {
      const nx = x + dx, nz = z + dz, nk = nz * N + nx;
      if (nx < 1 || nz < 1 || nx >= N - 1 || nz >= N - 1 || inside[nk] || outer.has(nk)) continue;
      if (Math.hypot(nx + 0.5 - cx, nz + 0.5 - cz) > reach) continue;
      // Land the hold leans on (cliff rock, a river) closes the courtyard
      // as surely as a wall: the floor never runs out over it.
      if (!map.isWalkable(nx, nz) || map.riverBed?.[nk]) continue;
      inside[nk] = 1; stack.push([nx, nz]);
    }
  }
  const pos = [], uv = [], col = [], idx = [];
  const tint = new THREE.Color();
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const k = z * N + x;
    if (!inside[k] && !wall.has(k)) continue;
    if (!inside[k] && wall.has(k)) continue;
    if (!map.isWalkable(x, z)) continue;
    const base = pos.length / 3;
    tint.setHex(isPath(x, z) ? 0x9aa2ab : 0x6c737c);
    for (const [ox, oz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      pos.push(x + ox, groundY(x + ox, z + oz) + 0.022, z + oz);
      uv.push((x + ox) / 2, (z + oz) / 2);
      col.push(tint.r, tint.g, tint.b);
    }
    idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
  }
  const floorGeo = new THREE.BufferGeometry();
  floorGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  floorGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  floorGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  floorGeo.setIndex(idx);
  floorGeo.computeVertexNormals();
  const floor = new THREE.Mesh(floorGeo, new THREE.MeshLambertMaterial({ map: plateTexture(), vertexColors: true }));
  floor.receiveShadow = true;
  floor.name = 'rampart-floor';
  group.add(floor);

  // Curbs: a lighter trim strip along every street edge.
  const C = bag();
  for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) {
    if (!inside[z * N + x] || !isPath(x, z)) continue;
    for (const [dx, dz] of DIRS) {
      const nx = x + dx, nz = z + dz;
      if (!inside[nz * N + nx] || isPath(nx, nz) || wall.has(nz * N + nx)) continue;
      const y = groundY(x + 0.5, z + 0.5) + 0.05;
      C.box(dx ? 0.12 : 1.0, 0.07, dx ? 1.0 : 0.12, x + 0.5 + dx * 0.44, y, z + 0.5 + dz * 0.44, BULKHEAD.curb, BULKHEAD.trim);
    }
  }
  const curbs = C.mesh(bodyMat());
  if (curbs) { curbs.receiveShadow = true; group.add(curbs); }

  // Ramps: two tiles of grated deck from the courtyard floor to the walk.
  const hq = game.plots.find((p) => p.kind === 'hq' && p.rampart);
  for (const s of hq?.rampart.segments || []) for (const [x, z, dx, dz] of s.ramps) {
    const id = game.occ[z * N + x];
    const wall = id && game.buildings.find((b) => b.id === id && b.alive && b.kind === 'wall');
    if (!wall) continue;
    const R = new THREE.Group();
    const B = bag(), G = bag(), A = bag();
    const run = 2, slope = Math.atan2(H, run), len = Math.hypot(run, H);
    const along = (t, y, w, h, d, color, side = color) => {
      // A box laid along the slope at fraction t of the run (local +X runs up).
      const g = B.box(d, h, w, 0, 0, 0, color, side, side);
      g.rotateZ(slope);
      g.translate(t * run, t * H + y, 0);
      return g;
    };
    along(0.5, -0.02, RAMP_WIDTH, 0.12, len, BULKHEAD.grate, BULKHEAD.steel);
    for (let i = 1; i < 12; i++) {
      const g = B.box(0.05, 0.03, RAMP_WIDTH - 0.16, 0, 0, 0, BULKHEAD.grateDark);
      g.rotateZ(slope); g.translate((i / 12) * run, (i / 12) * H + 0.05, 0);
    }
    for (const side of [-1, 1]) {
      const rail = B.box(len, 0.06, 0.06, 0, 0, 0, BULKHEAD.trim);
      rail.rotateZ(slope); rail.translate(run / 2, H / 2 + 0.55, side * (RAMP_WIDTH * 0.5));
      for (const t of [0.1, 0.55, 0.95]) B.box(0.06, 0.55, 0.06, t * run, t * H + 0.27, side * (RAMP_WIDTH * 0.5), BULKHEAD.trim, BULKHEAD.side);
      // The side skirt: a triangle of plate under the slope.
      const shape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(run, 0), new THREE.Vector2(run, H)]);
      const skirt = new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: false });
      skirt.translate(0, 0, side * (RAMP_WIDTH * 0.5 - 0.03) - 0.03);
      _c0.setHex(BULKHEAD.side);
      B.flat(skirt, BULKHEAD.side);
      const glow = G.box(len * 0.92, 0.035, 0.035, 0, 0, 0, BULKHEAD.strip);
      glow.rotateZ(slope); glow.translate(run / 2, H / 2 + 0.06, side * (RAMP_WIDTH * 0.5 - 0.06));
    }
    for (let i = 0; i < 5; i++) B.box(0.14, 0.03, 0.18, 0.06, 0.02, -0.4 + i * 0.2, i % 2 ? BULKHEAD.foot : BULKHEAD.hazard);
    pool(A, 0.2, 0.04, 0, 1.2, BULKHEAD.strip);
    finish(R, B, G, A, null);
    const fx = x + 0.5 - dx * 2.5, fz = z + 0.5 - dz * 2.5;
    R.position.set(fx, groundY(fx, fz), fz);
    R.rotation.y = -Math.atan2(dz, dx);
    group.add(R);
  }
  return group;
}

// Kit tower: a plated plinth that grows a storey per tier, a turret head
// (userData.head, barrels along +Z) with one barrel per tier, a beacon and
// light strips. Same palette and construction as the walls.
export function buildBulkheadTower(b, tier = 1) {
  const group = new THREE.Group();
  const B = bag(), G = bag(), A = bag(), S = bag();
  const t = Math.max(1, Math.min(3, tier | 0));
  const W = (b.size || 2) * 0.92, T = 1.5 + t * 0.55;
  B.box(W + 0.24, 0.24, W + 0.24, 0, 0.12, 0, BULKHEAD.curb, BULKHEAD.trim, BULKHEAD.side);
  B.box(W, T, W, 0, T / 2, 0, BULKHEAD.top, BULKHEAD.side, BULKHEAD.foot);
  for (let i = 1; i <= t; i++) {
    const y = (T / (t + 1)) * i;
    for (const [dx, dz] of DIRS) B.box(dx ? 0.03 : W * 0.98, 0.05, dx ? W * 0.98 : 0.03, dx * (W / 2 + 0.01), y, dz * (W / 2 + 0.01), BULKHEAD.seam);
  }
  for (const [dx, dz] of DIRS) G.box(dx ? 0.03 : W * 0.6, 0.07, dx ? W * 0.6 : 0.03, dx * (W / 2 + 0.02), T * 0.82, dz * (W / 2 + 0.02), BULKHEAD.strip);
  // Tier reads at a glance: one gold band per tier round the crown, and an
  // armour collar that thickens with each upgrade.
  for (let i = 0; i < t; i++) {
    const y = T - 0.16 - i * 0.2;
    for (const [dx, dz] of DIRS) G.box(dx ? 0.035 : W * 0.9, 0.08, dx ? W * 0.9 : 0.035, dx * (W / 2 + 0.03), y, dz * (W / 2 + 0.03), BULKHEAD.tierGold);
  }
  B.box(W + 0.12 + t * 0.1, 0.18 + t * 0.12, W + 0.12 + t * 0.1, 0, 0.3 + t * 0.06, 0, BULKHEAD.steelLight, BULKHEAD.steel, BULKHEAD.foot);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(0.22, 0.32, 0.22, sx * (W / 2 - 0.11), T + 0.16, sz * (W / 2 - 0.11), BULKHEAD.tooth, BULKHEAD.trim);
  pool(A, 0, 0.05, 0, 1.4, BULKHEAD.beaconDim);
  const sh = S.flat(new THREE.RingGeometry(W * 0.72, W * 0.95, 4, 1, Math.PI / 4).rotateX(-Math.PI / 2), 0);
  sh.translate(0, 0.03, 0);
  finish(group, B, G, A, S);
  // The head turns on its own, so it is its own mesh group.
  const head = new THREE.Group();
  const HB = bag(), HG = bag(), HA = bag();
  HB.box(W * 0.62, 0.5, W * 0.62, 0, 0.25, 0, BULKHEAD.topAlt, BULKHEAD.steelLight, BULKHEAD.steel);
  const n = t, gap = 0.22;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * gap;
    HB.box(0.1, 0.1, 0.95, x, 0.28, 0.6, BULKHEAD.steelLight, BULKHEAD.steel);
    HG.box(0.06, 0.06, 0.04, x, 0.28, 1.08, BULKHEAD.strip);
  }
  beacon(HG, HA, -W * 0.2, 0.5, -W * 0.2, BULKHEAD.beaconDim, 0.6);
  finish(head, HB, HG, HA, null);
  head.position.y = T + 0.05;
  group.add(head);
  group.userData.head = head;
  return group;
}

// Rubble where a wall tile (or a door) fell: broken slabs and a scorch, low
// enough to read as open ground. Positions come from the tile, not an RNG.
export function buildRubble(tiles, ctx) {
  const { N, groundY } = ctx;
  const group = new THREE.Group();
  group.name = 'rampart-rubble';
  const B = bag(), S = bag();
  for (const k of tiles) {
    const x = k % N, z = (k / N) | 0, y = groundY(x + 0.5, z + 0.5);
    let h = (k * 2654435761) >>> 0;
    const next = () => { h = (h ^ (h << 13)) >>> 0; h = (h ^ (h >>> 17)) >>> 0; h = (h ^ (h << 5)) >>> 0; return h / 4294967296; };
    for (let i = 0; i < 6; i++) {
      const w = 0.25 + next() * 0.45, d = 0.2 + next() * 0.4, hh = 0.12 + next() * 0.4;
      const g = B.box(w, hh, d, 0, 0, 0, i % 2 ? BULKHEAD.topAlt : BULKHEAD.side, BULKHEAD.side, BULKHEAD.foot);
      g.rotateZ((next() - 0.5) * 0.9); g.rotateY(next() * Math.PI);
      g.translate(x + 0.15 + next() * 0.7, y + hh / 2, z + 0.15 + next() * 0.7);
    }
    const sh = S.flat(new THREE.CircleGeometry(0.85, 12).rotateX(-Math.PI / 2), 0);
    sh.translate(x + 0.5, y + 0.03, z + 0.5);
  }
  return finish(group, B, bag(), bag(), S);
}

// The kit's pieces on a deck tile (wall-kit.js): end caps, T and cross
// hubs, the canted fill of an angled run, the cliff parapet's anchors, and a
// stepped run's footing skirt. Local coordinates, origin at the tile centre
// on its own ground.
function buildPiece(ctx, k, x, z, H, B, G, A, alt, x0, x1, z0, z1, out) {
  const { has, groundY } = ctx;
  const piece = ctx.piece?.get(k);
  const n = DIRS.filter(([dx, dz]) => has(x + dx, z + dz));
  if (piece === 'endCap' && !ctx.rampHead.has(k)) {
    // A capped stub-tower at the free end of a run, with a lamp on its face.
    const P = PIECES.endCap, [ax, az] = n[0] || [0, 0];
    const W = P.width, T = H + P.rise, px = -ax * 0.12, pz = -az * 0.12;
    B.box(W, T, W, px, T / 2, pz, BULKHEAD.top, BULKHEAD.side, BULKHEAD.foot);
    B.box(W + 0.14, 0.18, W + 0.14, px, T - 0.09, pz, BULKHEAD.tooth, BULKHEAD.trim, BULKHEAD.side);
    B.box(W * 0.56, 0.22, W * 0.56, px, T + 0.11, pz, BULKHEAD.topAlt, BULKHEAD.side);
    const fx = -ax * (W / 2 + 0.03) + px, fz = -az * (W / 2 + 0.03) + pz;
    G.box(ax ? 0.03 : W * 0.6, 0.08, ax ? W * 0.6 : 0.03, fx, T * 0.74, fz, BULKHEAD.strip);
    G.box(ax ? 0.03 : 0.08, T * 0.5, ax ? 0.08 : 0.03, fx, T * 0.4, fz, BULKHEAD.stripIn);
    beacon(G, A, px, T + 0.34, pz, BULKHEAD.beaconDim, 0.6);
  } else if (piece === 'tee' || piece === 'cross') {
    // A raised hub over the meeting, its faces lit on every arm.
    const P = PIECES[piece], W = P.width, T = H + P.rise;
    B.box(W, T, W, 0, T / 2, 0, BULKHEAD.top, BULKHEAD.side, BULKHEAD.foot);
    B.box(W + 0.16, 0.2, W + 0.16, 0, T - 0.1, 0, BULKHEAD.tooth, BULKHEAD.trim, BULKHEAD.side);
    B.box(W * 0.5, 0.3, W * 0.5, 0, T + 0.15, 0, BULKHEAD.topAlt, BULKHEAD.side);
    for (const [dx, dz] of DIRS) {
      const arm = n.some(([a, c]) => a === dx && c === dz);
      G.box(dx ? 0.03 : W * 0.5, 0.07, dx ? W * 0.5 : 0.03, dx * (W / 2 + 0.02), T * (arm ? 0.82 : 0.6), dz * (W / 2 + 0.02), arm ? BULKHEAD.strip : BULKHEAD.stripIn);
    }
    beacon(G, A, 0, T + 0.34, 0, BULKHEAD.beaconDim, piece === 'cross' ? 0.8 : 0.7);
  }
  // Angled run: fill each stair-step's notch with one canted face so a
  // diagonal reads as one wall, not a staircase.
  for (const [sx, sz] of [[1, 1], [1, -1]]) {
    if (!has(x + sx, z + sz)) continue;
    const a = has(x + sx, z), b = has(x, z + sz);
    if (a === b) continue;
    const dk = (z + sz) * ctx.N + x + sx;
    if (ctx.piece.get(k) !== 'angled' && ctx.piece.get(dk) !== 'angled') continue;
    if (ctx.arch.has(dk) || ctx.pylon.has(dk)) continue;
    const [ex, ez] = a ? [0, sz] : [sx, 0];    // the empty tile of the step
    const cx0 = sx * 0.5, cz0 = sz * 0.5;
    const px = cx0 + (ex - cx0) * 0.34, pz = cz0 + (ez - cz0) * 0.34;
    const ry = Math.atan2(-sz, sx);
    B.box(1.4, H, 0.62, px, H / 2, pz, alt, BULKHEAD.side, BULKHEAD.foot, ry);
    B.box(1.4, 0.3, 0.2, px, H + 0.15, pz, BULKHEAD.tooth, BULKHEAD.trim, BULKHEAD.side, ry);
    G.box(1.1, 0.07, 0.66, px, H * 0.8, pz, BULKHEAD.strip, BULKHEAD.strip, BULKHEAD.strip, ry);
  }
  if (piece === 'cliffEdge') {
    // Cliff parapet: rock anchors driven into the lip on the outer face.
    for (const [dx, dz] of out) {
      for (const t of [-0.28, 0.28]) {
        const lx = dx ? dx * 0.95 : t, lz = dz ? dz * 0.95 : t;
        B.box(dx ? 0.3 : 0.16, H * 0.55, dx ? 0.16 : 0.3, lx, H * 0.2, lz, BULKHEAD.steelLight, BULKHEAD.steel, BULKHEAD.foot);
      }
    }
  }
  // Stepped run: the deck sits a fixed height over its own tile, so on a
  // slope the block drops a footing skirt to the lowest ground it covers.
  if (groundY) {
    const y0 = groundY(x + 0.5, z + 0.5);
    let lo = y0;
    for (const [u, v] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) lo = Math.min(lo, groundY(x + 0.5 + u, z + 0.5 + v));
    const drop = y0 - lo;
    if (drop > PIECES.stepped.minStep) {
      B.box(x1 - x0, drop + 0.1, z1 - z0, (x0 + x1) / 2, -drop / 2 + 0.05 - 0.05, (z0 + z1) / 2, BULKHEAD.side, BULKHEAD.side, BULKHEAD.foot);
      B.box(x1 - x0 + 0.08, 0.08, z1 - z0 + 0.08, (x0 + x1) / 2, 0.04, (z0 + z1) / 2, BULKHEAD.trim, BULKHEAD.seam);
    }
  }
}
