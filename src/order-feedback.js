import * as THREE from 'three';

// In a pitched view the hat, shoulders and boots all read as a target.
// Measure against a short projected capsule instead of a single chest pixel.
// Keep a bias to the center to resolve two champions crossing on screen.
export function silhouetteDistance(x, y, topX, topY, touch = false) {
  const radius = Math.hypot(topX, topY);
  if (radius < 1) return Math.hypot(x, y);
  const along = Math.max(-1, Math.min(1, (x * topX + y * topY) / (radius * radius)));
  const edge = Math.hypot(x - topX * along, y - topY * along);
  const size = Math.max(touch ? 25 : 17, Math.min(touch ? 42 : 34, radius * .98));
  return edge * (26 / size) + Math.abs(along) * 7;
}

export function orderSigil(attack) {
  const points = [], colors = [];
  const edge = new THREE.Color(0x132529);
  const glow = new THREE.Color(attack ? 0xff5137 : 0x43ffb2);
  const core = new THREE.Color(attack ? 0xffeb9b : 0xefffc7);
  const tau = 2 * Math.PI;
  function vertex(angle, radius, color) {
    points.push(radius * Math.sin(angle), 0, radius * Math.cos(angle));
    colors.push(color.r, color.g, color.b);
  }
  for (let i = 0; i < 4; i++) {
    const a = i * tau / 4;
    // Four inset pinions. An attack faces out, a move converges inward.
    for (const [outer, inner, width, color] of [[1,.19,.33,edge],[.92,.27,.26,glow]]) {
      const tip = attack ? outer : inner, wing = attack ? inner + .25 : outer;
      vertex(a - width, wing, color);
      vertex(a, tip, color);
      vertex(a, .67, color);
      vertex(a + width, wing, color);
      vertex(a, tip, color);
      vertex(a, .67, color);
    }
    for (let j = 0; j < 9; j++) {
      const b = a + .37 + .09*j;
      vertex(b,.68,core); vertex(b,.75,glow); vertex(b+.095,.68,core);
      vertex(b+.095,.68,core); vertex(b,.75,glow); vertex(b+.095,.75,glow);
    }
    vertex(a, .135, core);
    vertex(a + tau / 4, .135, core);
    vertex(0, 0, core);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const material = new THREE.MeshBasicMaterial({
    vertexColors:true, transparent:true, depthWrite:false, side:THREE.DoubleSide,
  });
  material.forceSinglePass = true;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = attack ? 'attack-order' : 'move-order';
  mesh.renderOrder = 6;
  return mesh;
}

export function orderPulse(life, reduced) {
  const age = 1 - life / .7;
  return {
    size: reduced ? .93 : .8 + .39 * Math.max(0, 1 - age * 4) ** 2 + .28 * age * age,
    opacity: Math.min(1, Math.max(0, life / .38)),
  };
}
