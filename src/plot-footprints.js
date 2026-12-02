import * as THREE from 'three';

// Keep only exterior edges. Adjacent pads and connected wall pieces share an
// outline, while holes and bent authored sections keep their real shape.
export function plotOutlineEdges(plots) {
  const tiles = new Map();
  for (const plot of plots) {
    if (plot.kind === 'wall') {
      for (const [x, z] of plot.tiles) tiles.set(`${x},${z}`, [x, z]);
    } else {
      for (let z = plot.z; z < plot.z + plot.size; z++) {
        for (let x = plot.x; x < plot.x + plot.size; x++) {
          tiles.set(`${x},${z}`, [x, z]);
        }
      }
    }
  }
  const edges = [];
  for (const [x, z] of tiles.values()) {
    if (!tiles.has(`${x},${z - 1}`)) edges.push([x, z, x + 1, z]);
    if (!tiles.has(`${x + 1},${z}`)) edges.push([x + 1, z, x + 1, z + 1]);
    if (!tiles.has(`${x},${z + 1}`)) edges.push([x + 1, z + 1, x, z + 1]);
    if (!tiles.has(`${x - 1},${z}`)) edges.push([x, z + 1, x, z]);
  }
  return edges;
}

export function buildPlotOutline(plots, groundY) {
  const position = [], colors = [];
  const outline = plotOutlineEdges(plots);
  const segment = (edge, halfWidth, height, color) => {
    const [x, z, nx, nz] = edge;
    const dx = (nx - x), dz = (nz - z);
    const point = (along, side) => {
      const px = x + dx * along - dz * halfWidth * side;
      const pz = z + dz * along + dx * halfWidth * side;
      return [px, groundY(px, pz) + height, pz];
    };
    for (let step = 0; step < 4; step++) {
      const a = step === 0 ? -halfWidth : step / 4;
      const b = step === 3 ? 1 + halfWidth : (step + 1) / 4;
      const first = point(a, 1), second = point(a, -1), third = point(b, 1), fourth = point(b, -1);
      for (const vertex of [first, second, third, second, fourth, third]) {
        position.push(...vertex);
        colors.push(color.r, color.g, color.b);
      }
    }
  };
  const border = new THREE.Color(0x26303b), highlight = new THREE.Color(0xffdf84);
  for (const edge of outline) segment(edge, .105, .17, border);
  for (const edge of outline) segment(edge, .052, .20, highlight);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const material = new THREE.MeshBasicMaterial({
    vertexColors: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, toneMapped: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'selected-plot-footprint';
  mesh.renderOrder = 35;
  mesh.userData.noOutline = true;
  mesh.raycast = () => {};
  return mesh;
}

export function hudRevealDistance(projectBounds, covers, height, maxTravel) {
  const panels = covers.filter(box => box.width > 0 && box.height > 0);
  const clear = (bounds) => bounds && bounds.top >= 64 && bounds.bottom <= height - 14
    && panels.every(box => box.right < bounds.left || box.left > bounds.right
      || box.bottom + 10 < bounds.top || box.top - 12 > bounds.bottom);
  if (clear(projectBounds(0))) return 0;
  let low = 0;
  for (let step = .25; step <= maxTravel; step += .25) {
    if (!clear(projectBounds(step))) { low = step; continue; }
    let high = step;
    // Preserve the first usable strip, which can sit between two HUD panels.
    for (let i = 0; i < 5; i++) {
      const middle = (low + high) * .5;
      if (clear(projectBounds(middle))) high = middle;
      else low = middle;
    }
    return high;
  }
  return 0;
}
