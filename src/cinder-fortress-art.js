// Cinder's expedition armor is a presentation layer over the existing Keep,
// wall cells and gate supports. All height and width belong to the renderer.
import * as THREE from 'three';
import { environmentMaterial } from './environment-art.js';
import { rampartPanels } from './rampart-art-plan.js';

const FOOTING = 0x3e4a50;
const ARMOR = 0x86a0aa;
const CAP = 0xb9c6bd;
const SHADE = 0x4c6a79;
const RECESS = 0x283d47;
const AMBER = 0xe6a460;
const SIGNAL = 0x82dbe4;
const STRIPE = 0xba8e57;

export function buildCinderKeep(body, glow, tier) {
  const bridgeRise = (tier - 1) * 0.22;
  const crownY = 3.12 + bridgeRise;
  body.frustum(FOOTING, 3.88, 3.88, 0.38, 0.93, 0, 0.19, 0);
  body.frustum(ARMOR, 3.73, 3.66, 1.42, 0.78, 0, 1.03, 0);
  body.frustum(SHADE, 2.98, 2.88, 1.08 + bridgeRise, 0.78, 0, 2.22 + bridgeRise / 2, 0);
  body.frustum(CAP, 2.60, 2.45, 0.27, 0.91, 0, 2.84 + bridgeRise, 0);
  body.box(SHADE, 2.15, 0.11, 1.96, 0, crownY - 0.12, 0);

  for (const x of [-1.44, 1.44]) {
    for (const z of [-1.28, 1.28]) {
      body.frustum(SHADE, 0.77, 0.82, 1.85, 0.63, x, 1.11, z);
      body.frustum(CAP, 0.62, 0.69, 0.28, 0.76, x, 2.04, z);
    }
    body.box(CAP, 0.19, 0.18, 1.21, x, 1.43, 0);
    body.box(STRIPE, 0.21, 0.08, 0.75, x, 1.56, -0.18);
  }
  for (const side of [-1, 1]) {
    body.box(RECESS, 1.45, 0.64, 0.07, 0, 0.66, side * 1.78);
    body.box(ARMOR, 1.15, 0.52, 0.13, 0, 0.63, side * 1.82);
    body.box(RECESS, 1.98, 0.33, 0.10, 0, 2.40 + bridgeRise, side * 1.26);
    body.box(CAP, 2.12, 0.12, 0.20, 0, 2.62 + bridgeRise, side * 1.25);
    glow.box(SIGNAL, 1.61, 0.11, 0.045, 0, 2.39 + bridgeRise, side * 1.32);
    body.box(STRIPE, 0.70, 0.10, 0.30, 0, crownY - 0.065, side * 0.68);
    for (const x of [-0.61, 0.61]) {
      glow.box(AMBER, 0.11, 0.18, 0.04, x, 0.67, side * 1.84);
    }
  }

  // A broad radio crown gives each tier an upgraded silhouette without
  // filling the courtyard with larger footings or extra set dressing.
  const towerH = 1.05 + tier * 0.19;
  body.frustum(ARMOR, 1.04, 0.90, towerH, 0.64, -0.50, crownY + towerH / 2 - 0.14, -0.14);
  body.box(RECESS, 1.10, 0.20, 0.68, -0.50, crownY + towerH, -0.14);
  body.frustum(CAP, 1.38, 0.90, 0.37, 0.72, -0.50, crownY + towerH + 0.24, -0.14);
  glow.box(SIGNAL, 0.57, 0.085, 0.05, -0.50, crownY + towerH, 0.22);

  body.frustum(ARMOR, 1.02, 0.97, 0.32, 0.76, 0.60, crownY - 0.01, -0.33);
  for (const z of [-0.57, -0.33, -0.09]) {
    body.box(FOOTING, 0.76, 0.10, 0.12, 0.60, crownY + 0.17, z);
  }
  const mastH = 1.12 + tier * 0.16;
  body.frustum(SHADE, 0.39, 0.27, mastH, 0.38, 0.56, crownY + mastH / 2 - 0.12, 0.41);
  body.box(CAP, 0.65, 0.13, 0.23, 0.56, crownY + mastH - 0.12, 0.41);
  glow.box(SIGNAL, 0.33, 0.13, 0.18, 0.56, crownY + mastH, 0.41);
  if (tier >= 3) {
    body.frustum(CAP, 0.59, 0.60, 0.32, 0.70, 0.68, crownY + 0.10, -0.70);
    glow.box(SIGNAL, 0.34, 0.06, 0.26, 0.68, crownY + 0.29, -0.70);
  }
}

// Clip every ground-level wall plate to the cell that owns it. A wall
// breach can remove an individual mesh without leaving art over its tile.
function clipWallCell(points) {
  const limit = 0.4995;
  for (const [axis, sign] of [[0, -1], [0, 1], [1, -1], [1, 1]]) {
    const edge = limit * sign;
    const clipped = [];
    let previous = points.at(-1);
    for (const point of points) {
      const inside = point[axis] * sign <= limit;
      const previousInside = previous[axis] * sign <= limit;
      if (inside !== previousInside) {
        const mix = (edge - previous[axis]) / (point[axis] - previous[axis]);
        clipped.push(previous.map((value, index) => value + (point[index] - value) * mix));
      }
      if (inside) clipped.push(point);
      previous = point;
    }
    points = clipped;
  }
  return points;
}

function drawWallPlate(body, color, start, end, halfWidth, bottom, top) {
  const [ax, az] = start;
  const [bx, bz] = end;
  const length = Math.hypot(bx - ax, bz - az);
  const nx = -(bz - az) / length * halfWidth;
  const nz = (bx - ax) / length * halfWidth;
  const points = clipWallCell([[ax + nx, az + nz], [bx + nx, bz + nz],
    [bx - nx, bz - nz], [ax - nx, az - nz]]);
  if (points.length >= 3) body.footprint(color, points, bottom, top);
}

function buildCinderWall(b, ctx, body, glow, tier) {
  const { center, runs, diagonals } = rampartPanels(b.x, b.z, ctx.mapSize, ctx.wallTiles);
  const bastion = b.branch === 'bastion';
  const height = 1.32 + tier * 0.23 + (bastion ? 0.32 : 0);
  const width = 0.26 + tier * 0.018 + (bastion ? 0.045 : 0);
  const [cx, cz] = center;
  const jointSize = 0.42;
  for (const [from, to] of runs) {
    drawWallPlate(body, FOOTING, from, to, width + 0.045, 0, 0.29);
    drawWallPlate(body, ARMOR, from, to, width, 0.27, height);
    drawWallPlate(body, SHADE, from, to, width + 0.008, 0.55, 0.65);
    drawWallPlate(body, SHADE, from, to, width + 0.021, height - 0.16, height + 0.04);
    drawWallPlate(body, CAP, from, to, width + 0.025, height + 0.04, height + 0.16);
    if (b.branch === 'shock') {
      drawWallPlate(glow, SIGNAL, from, to, width + 0.009, height - 0.24, height - 0.18);
    }
  }
  for (const [dx, dz] of diagonals) {
    const reach = 0.4995;
    const triangle = [[-dz * 0.19, dx * 0.19], [dx * reach, dz * reach], [dz * 0.19, -dx * 0.19]];
    body.footprint(FOOTING, triangle, 0, 0.29);
    body.footprint(ARMOR, triangle, 0.27, height);
    body.footprint(CAP, triangle, height, height + 0.16);
  }
  body.box(FOOTING, jointSize, 0.3, jointSize, cx, 0.15, cz);
  body.frustum(ARMOR, jointSize, jointSize, height - 0.29, 0.88, cx, (height + 0.29) / 2, cz);
  body.box(CAP, jointSize, 0.16, jointSize, cx, height + 0.08, cz);
}

function buildCinderGate(b, ctx, body, glow, tier) {
  const key = b.z * ctx.mapSize + b.x;
  if (!ctx.gateMain.has(key)) return;
  const supports = ctx.gateSupports.get(key) || [];
  if (supports.length !== 2) return;
  const [[ax, az], [bx, bz]] = supports;
  const dx = bx - ax;
  const dz = bz - az;
  const yaw = -Math.atan2(dz, dx);
  const normalX = Math.sin(yaw);
  const normalZ = Math.cos(yaw);
  const ends = supports.filter(([x, z]) => {
    const key = z * ctx.mapSize + x;
    return !ctx.liveWallTiles || !ctx.wallTiles.has(key) || ctx.liveWallTiles.has(key);
  });
  const localHeight = (x, z) => ctx.groundY(x + 0.5, z + 0.5) - ctx.groundY(b.x + 0.5, b.z + 0.5);
  const arch = ctx.gatePlot?.arch || [[b.x, b.z]];
  const archFloor = Math.max(0, ...arch.map(([x, z]) => localHeight(x, z)));
  const lintel = archFloor + 2.7 + tier * 0.10;
  const west = ctx.gateSide === 'west';
  const east = ctx.gateSide === 'east';

  for (const [x, z] of ends) {
    const ox = x - b.x;
    const oz = z - b.z;
    const floor = localHeight(x, z);
    const shoulder = west ? 0.91 : 0.79;
    const top = Math.max(lintel - 0.05, floor + 2.24);
    body.box(FOOTING, shoulder, 0.34, shoulder, ox, floor + 0.13, oz);
    body.frustum(ARMOR, shoulder, shoulder, top - floor, 0.72, ox, (floor + top) / 2, oz);
    body.box(CAP, shoulder * 0.83, 0.18, shoulder * 0.83, ox, top, oz);
    for (const side of [-1, 1]) {
      const face = side * shoulder * 0.41;
      const px = ox + normalX * face;
      const pz = oz + normalZ * face;
      body.box(RECESS, 0.37, 0.60, 0.025, px, floor + 0.94, pz, 0, yaw);
      glow.box(west ? AMBER : SIGNAL, 0.18, 0.10, 0.035, px, floor + 0.55, pz, 0, yaw);
    }
    if (east) {
      const sensorH = 1.48 + tier * 0.19;
      body.frustum(SHADE, 0.63, 0.63, sensorH, 0.63, ox, top + sensorH / 2, oz);
      body.box(RECESS, 0.78, 0.31, 0.73, ox, top + sensorH, oz);
      body.box(SHADE, 0.52, 0.17, 0.88, ox, top + sensorH - 0.22, oz);
      body.frustum(CAP, 0.90, 0.80, 0.29, 0.65, ox, top + sensorH + 0.24, oz);
      for (const face of [-0.39, 0.39]) {
        glow.box(SIGNAL, 0.38, 0.12, 0.038,
          ox + normalX * face, top + sensorH, oz + normalZ * face, 0, yaw);
      }
      body.box(ARMOR, 0.11, 0.59, 0.11, ox, top + sensorH + 0.49, oz);
    }
  }
  if (ends.length !== 2) return;

  const length = Math.hypot(dx, dz);
  const x = (ax + bx) / 2 - b.x;
  const z = (az + bz) / 2 - b.z;
  const depth = west ? 1.66 : 0.69;
  body.box(FOOTING, length + 0.25, 0.27, depth, x, lintel + 0.14, z, 0, yaw);
  body.frustum(ARMOR, length + 0.46, depth + 0.16, west ? 0.54 : 0.25, 0.88,
    x, lintel + (west ? 0.54 : 0.39), z, yaw);
  body.box(west ? SHADE : CAP, length + 0.48, 0.13, depth + 0.20,
    x, lintel + (west ? 0.82 : 0.55), z, 0, yaw);
  if (west) {
    // Two broad armor tiles flank a visibly recessed maintenance strip.
    for (const side of [-1, 1]) {
      const along = side * length * 0.25;
      const px = x + normalZ * along;
      const pz = z - normalX * along;
      body.frustum(CAP, length * 0.45, depth * 0.88, 0.16, 0.87, px, lintel + 0.94, pz, yaw);
      body.box(STRIPE, length * 0.37, 0.04, 0.16, px + normalX * 0.51,
        lintel + 1.02, pz + normalZ * 0.51, 0, yaw);
    }
  }
  for (const side of [-1, 1]) {
    const nx = normalX * (depth / 2 + 0.012) * side;
    const nz = normalZ * (depth / 2 + 0.012) * side;
    glow.box(west ? AMBER : SIGNAL, length * (west ? 0.57 : 0.24), 0.10, 0.026,
      x + nx, lintel + 0.16, z + nz, 0, yaw);
  }
}

export function buildCinderRampart(b, ctx, body, glow, tier) {
  if (b.gate) buildCinderGate(b, ctx, body, glow, tier);
  else buildCinderWall(b, ctx, body, glow, tier);
}

export function buildCinderCourtyard(map, cx, cz) {
  const group = new THREE.Group();
  group.name = 'cinder-landing-court';
  const place = (geometry, material, lift, name) => {
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(cx, 0, cz);
    const position = geometry.getAttribute('position');
    for (let i = 0; i < position.count; i++) {
      position.setY(i, map.groundY(position.getX(i), position.getZ(i)) + lift);
    }
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  place(new THREE.RingGeometry(0, 4.58, 8, 12, Math.PI / 8),
    environmentMaterial('armor', { color: 0x818985 }), 0.033, 'cinder-court-concrete');
  place(new THREE.RingGeometry(4.34, 4.57, 8, 1, Math.PI / 8),
    environmentMaterial('armor', { color: 0x576363 }), 0.049, 'cinder-court-edge');

  const marks = [];
  const quad = (x0, z0, x1, z1) => {
    for (const [x, z] of [[x0, z0], [x0, z1], [x1, z1], [x0, z0], [x1, z1], [x1, z0]]) {
      const wx = cx + x;
      const wz = cz + z;
      marks.push(wx, map.groundY(wx, wz) + 0.064, wz);
    }
  };
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      const [left, right] = [x * 2.63, x * 2.91].sort((a, b) => a - b);
      const [front, back] = [z * 2.63, z * 2.91].sort((a, b) => a - b);
      const side = x * 2.91;
      const tip = z * 2.91;
      quad(left, tip - 0.075, right, tip + 0.075);
      quad(side - 0.075, front, side + 0.075, back);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(marks, 3));
  geometry.computeVertexNormals();
  const markings = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    color: 0xbab9a5, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2,
  }));
  markings.name = 'cinder-court-markings';
  markings.receiveShadow = true;
  group.add(markings);
  return group;
}
