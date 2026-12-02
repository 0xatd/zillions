import * as THREE from 'three';

function candidate(plot, x, z, dx, dz) {
  return { x, z, dx, dz, plotId: plot.id };
}

// Use the district's actual street entrance. The Keep fallback follows the
// south approach already used for founding and crew retreats.
export function crewYardTiles(map, plots, keep, plot) {
  if (!keep || !plot) return [];
  const size = map.size;
  const reserved = new Set();
  for (const other of plots) {
    for (const [x, z] of other.tiles || Array.from({ length: other.size ** 2 }, (_, i) =>
      [other.x + i % other.size, other.z + Math.floor(i / other.size)])) reserved.add(z * size + x);
  }
  const available = ({ x, z }) => x >= 0 && z >= 0 && x < size && z < size &&
    map.isWalkable(x, z) && !reserved.has(z * size + x);
  if (plot === keep) {
    const z = keep.z + keep.size;
    return [keep.x, keep.x + keep.size - 1].map(x => candidate(keep, x, z, 0, -1)).filter(available);
  }

  const roads = keep.plan?.roads;
  // Commander plots rebase their ids. The owning Keep plan retains the local id.
  const tile = roads?.connections.find(c => c.plotId === plot.id % 100000)?.tile;
  if (tile == null) return [];
  const x = tile % size, z = Math.floor(tile / size);
  const dx = x < plot.x ? 1 : x >= plot.x + plot.size ? -1 : 0;
  const dz = z < plot.z ? 1 : z >= plot.z + plot.size ? -1 : 0;
  const adjacent = candidate(plot, x, z, dx, dz);
  const frontage = roads.tiles.flatMap(([tx, tz]) => {
    const faceX = tx === plot.x - 1 ? 1 : tx === plot.x + plot.size ? -1 : 0;
    const faceZ = tz === plot.z - 1 ? 1 : tz === plot.z + plot.size ? -1 : 0;
    const sharedEdge = (faceX === dx && faceX && tz >= plot.z && tz < plot.z + plot.size) ||
      (faceZ === dz && faceZ && tx >= plot.x && tx < plot.x + plot.size);
    return sharedEdge && Math.abs(tx - x) + Math.abs(tz - z) <= plot.size
      ? [candidate(plot, tx, tz, faceX, faceZ)] : [];
  }).filter(available);
  return frontage.length ? frontage : [adjacent].filter(available);
}

export function buildCrewYard(map, tiles, terrain) {
  const positions = [], colors = [];
  const amber = new THREE.Color(terrain === 'wastes' ? 0xffd394 : terrain === 'moor' ? 0xdfa263 : 0xe5ba83);
  const bed = new THREE.Color(terrain === 'wastes' ? 0x664338 : terrain === 'moor' ? 0x333d32 : 0x4d5050);
  const quad = (x, z, dx, dz, u0, v0, u1, v1, color, lift) => {
    const add = (u, v) => {
      const px = x + dz * u + dx * v, pz = z - dx * u + dz * v;
      positions.push(px, map.groundY(px, pz) + lift, pz);
      colors.push(color.r, color.g, color.b);
    };
    add(u0, v0); add(u0, v1); add(u1, v0);
    add(u1, v0); add(u0, v1); add(u1, v1);
  };
  for (const { x, z, dx, dz } of tiles) {
    const length = Math.hypot(dx, dz);
    if (!length) continue;
    // Paired embedded tracks sit at the edge of the approach, leaving its
    // center and the neighboring walkable assembly space visibly clear.
    for (const u of [-.21, .21]) {
      quad(x + .5, z + .5, dx / length, dz / length, u - .065, -.33, u + .065, .33, bed, .08);
      for (const v of [-.21, .07]) {
        quad(x + .5, z + .5, dx / length, dz / length, u - .038, v, u + .038, v + .17, amber, .095);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  mesh.name = 'crew-yard-floor';
  return mesh;
}
