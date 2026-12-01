import * as THREE from 'three';
import { cinderApproachPlan } from './cinder-approach-plan.js';
import { mergeStaticMeshes } from './static-batch.js';

function bevel(width, height, length, cut = 0.12) {
  const x = width / 2, y = height / 2;
  const s = new THREE.Shape();
  s.moveTo(-x + cut, -y);
  for (const [px, py] of [[x-cut,-y], [x,-y+cut], [x,y-cut], [x-cut,y], [-x+cut,y], [-x,y-cut], [-x,-y+cut]]) s.lineTo(px, py);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, {
    depth: length, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.035, bevelSegments: 1,
  }).translate(0, 0, -length / 2);
}

function mesh(parent, geometry, material, x, y, z) {
  const result = new THREE.Mesh(geometry, material);
  result.position.set(x, y, z);
  parent.add(result);
  return result;
}

function armor(material, parent, width, height, length, x, y, z, cut) {
  return mesh(parent, bevel(width, height, length, cut), material, x, y, z);
}

function box(material, parent, width, height, length, x, y, z) {
  return mesh(parent, new THREE.BoxGeometry(width, height, length), material, x, y, z);
}

function surface(color, metalness = 0.08) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.86, metalness });
}

function place(group, map, point) {
  group.position.set(point.x, map.groundY(point.x, point.z), point.z);
  group.rotation.y = point.yaw;
}

function wreckedHauler(group, map, point, materials, overturned) {
  const origin = new THREE.Group();
  place(origin, map, point);
  group.add(origin);
  const hull = new THREE.Group();
  hull.rotation.z = overturned ? -0.21 : 0.075;
  hull.rotation.x = overturned ? 0.075 : -0.06;
  origin.add(hull);
  const { graphite, steel, ceramic, cargo, rust, lens, tire, amber } = materials;

  armor(graphite, hull, 2.18, 0.66, 4.15, 0, 0.64, 0.04);
  armor(steel, hull, 2.25, 0.39, 4.32, 0, 0.92, -0.01);
  armor(graphite, hull, 1.7, 0.31, 0.5, 0, 0.70, -2.15);
  armor(ceramic, hull, 1.75, 0.96, 1.35, -0.04, 1.40, -1.17, 0.21).rotation.x = -0.19;
  box(lens, hull, 1.17, 0.32, 0.075, -0.04, 1.59, -1.86).rotation.x = -0.27;
  armor(steel, hull, 1.16, 0.19, 0.93, -0.04, 1.87, -1.15, 0.07);
  box(amber, hull, 1.73, 0.13, 0.08, 0, 1.06, -2.23);
  box(rust, hull, 1.32, 0.24, 0.51, -0.18, 1.18, -1.93).rotation.z = -0.10;

  for (const side of [-1, 1]) {
    for (const z of [-1.38, 0.11, 1.51]) {
      if (overturned && side === -1 && z === -1.38) continue;
      const wheel = mesh(hull, new THREE.CylinderGeometry(0.48, 0.48, 0.43, 9), tire, side * 1.13, 0.48, z);
      wheel.rotation.z = Math.PI / 2;
      const hub = mesh(hull, new THREE.CylinderGeometry(0.24, 0.28, 0.12, 8), steel, side * 1.39, 0.48, z);
      hub.rotation.z = Math.PI / 2;
      box(rust, hull, 0.10, 0.13, 0.85, side * 1.13, 1.04, z);
    }
    box(graphite, hull, 0.16, 0.31, 2.43, side * 0.91, 1.10, 0.66);
  }
  const crate = armor(cargo, hull, 1.46, 0.83, 1.28, overturned ? -0.51 : 0.11, 1.46, 0.57);
  crate.rotation.y = overturned ? 0.31 : -0.09;
  for (const dx of [-0.44, 0.44]) box(graphite, hull, 0.10, 0.07, 1.27, crate.position.x + dx, 1.9, 0.57);
  // Torn armor and a missing wheel break the silhouette. Keep debris close
  // to the hull so the former road shoulder still reads as wide open.
  if (overturned) {
    box(graphite, hull, 0.76, 0.04, 0.24, 0.27, 1.89, -1.25).rotation.y = 0.62;
    const tireScrap = mesh(origin, new THREE.CylinderGeometry(0.42, 0.42, 0.30, 9), tire, -1.67, 0.20, -1.63);
    tireScrap.rotation.z = 0.15;
  } else {
    box(steel, origin, 0.56, 0.19, 0.76, 1.70, 0.13, 0.38).rotation.y = -0.58;
  }
  const split = armor(rust, hull, 0.88, 0.36, 0.93, overturned ? 0.7 : -0.43, 1.18, 1.55, 0.09);
  split.rotation.z = overturned ? 0.48 : -0.13;
}

function flowingMoltenSurface() {
  const time = { value: 0 };
  const material = new THREE.MeshBasicMaterial({ color: 0xe06319 });
  material.onBeforeCompile = shader => {
    shader.uniforms.cinderFlowTime = time;
    shader.vertexShader = 'varying vec2 vCinderFlowUv;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nvCinderFlowUv = uv;',
    );
    shader.fragmentShader = 'varying vec2 vCinderFlowUv; uniform float cinderFlowTime;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>', `#include <color_fragment>
      vec2 p = vCinderFlowUv;
      float band = sin(p.y * 56.0 - cinderFlowTime * 2.6 + 2.9 * sin(p.x * 8.1 + p.y * 13.0));
      float seam = 0.5 + 0.5 * sin(p.x * 19.0 + p.y * 24.0 + cinderFlowTime * 0.9);
      float edge = smoothstep(0.0, 0.24, p.x) * smoothstep(0.0, 0.24, 1.0 - p.x);
      float flow = edge * (0.36 + 0.35 * band * seam + 0.29 * pow(seam, 5.0));
      diffuseColor.rgb = mix(vec3(0.28, 0.032, 0.008), vec3(1.0, 0.48, 0.075), flow);`,
    );
  };
  return { material, time };
}

function ventParticles(group) {
  const length = 16, data = new Uint8Array(length * length * 4);
  for (let y = 0; y < length; y++) {
    for (let x = 0; x < length; x++) {
      const i = (y * length + x) * 4;
      const distance = Math.hypot(x - 7.5, y - 7.5) / 7.5;
      data.set([255, 255, 255, Math.round(255 * Math.max(0, 1 - distance) ** 2)], i);
    }
  }
  const glow = new THREE.DataTexture(data, length, length);
  glow.needsUpdate = true;
  const material = new THREE.PointsMaterial({
    map: glow, color: 0xf4a05d, size: 0.32, transparent: true, opacity: 0.52,
    depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const time = { value: 0 };
  material.onBeforeCompile = shader => {
    shader.uniforms.cinderVentTime = time;
    shader.vertexShader = 'varying float vCinderVent; uniform float cinderVentTime;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', `#include <begin_vertex>
        vCinderVent = fract(position.z * 0.61 + position.x * 0.7 + cinderVentTime * 0.18);
        transformed.y += vCinderVent * 1.65;
        transformed.x += vCinderVent * 0.65;`,
    );
    shader.fragmentShader = 'varying float vCinderVent;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= sin(vCinderVent * 3.14159);',
    );
  };
  const positions = [];
  for (let i = 0; i < 20; i++) positions.push(0.24 * Math.sin(i * 3.13), 0.72 + 0.23 * Math.cos(i * 2.41), -2.5 + i * 0.26);
  const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeBoundingSphere();
  geometry.boundingSphere.radius += 2;
  const points = new THREE.Points(geometry, material);
  points.name = 'cinder-ravine-embers';
  points.onBeforeRender = () => { time.value = performance.now() / 1000; };
  group.add(points);
}

function moltenConduit(group, map, point, materials) {
  const origin = new THREE.Group();
  place(origin, map, point);
  group.add(origin);
  const { graphite, steel, ceramic, amber, rust } = materials;
  armor(graphite, origin, 2.54, 0.31, 6.02, 0, 0.13, 0);
  armor(steel, origin, 1.90, 0.40, 5.95, 0, 0.33, 0);
  for (const x of [-0.82, 0.82]) {
    armor(graphite, origin, 0.32, 0.55, 5.80, x, 0.63, 0, 0.08);
    armor(steel, origin, 0.26, 0.13, 5.60, x, 0.89, 0, 0.05);
  }
  for (const z of [-2.77, 2.77]) {
    armor(ceramic, origin, 2.43, 0.93, 0.62, 0, 0.61, z, 0.17);
    armor(graphite, origin, 1.24, 0.33, 0.43, 0, 1.18, z, 0.08);
    box(amber, origin, 0.10, 0.10, 0.49, -0.87, 1.1, z);
  }
  for (const z of [-1.52, 0, 1.52]) {
    armor(rust, origin, 2.18, 0.15, 0.23, 0, 0.88, z, 0.055);
    for (const x of [-1.12, 1.12]) box(graphite, origin, 0.21, 0.73, 0.27, x, 0.41, z);
  }
  const { material, time } = flowingMoltenSurface();
  const flow = mesh(origin, new THREE.PlaneGeometry(1.31, 5.16), material, 0, 0.66, 0);
  flow.rotation.x = -Math.PI / 2;
  flow.name = 'cinder-contained-molten-flow';
  flow.userData.noMerge = true;
  flow.onBeforeRender = () => { time.value = performance.now() / 1000; };
  ventParticles(origin);
}

function approachGround(group, map, plan) {
  const points = [], colors = [];
  const color = new THREE.Color();
  function add(vertex) {
    const { x, z, tone, alpha } = vertex;
    color.setHex(tone);
    points.push(x, map.groundY(x, z) + 0.038, z);
    colors.push(color.r, color.g, color.b, alpha);
  }
  function strip(track) {
    const unique = track.points.filter(([x, z], i) => !i || x !== track.points[i-1][0] || z !== track.points[i-1][1]);
    if (unique.length < 2) return;
    const centers = unique.map(([x, z], i) => {
      const [ax, az] = unique[Math.max(i - 1, 0)];
      const [bx, bz] = unique[Math.min(i + 1, unique.length - 1)];
      return { x: .5 + (ax + 2 * x + bx) * .25, z: .5 + (az + 2 * z + bz) * .25 };
    });
    const across = [-1.30, -0.88, -0.69, -0.45, 0, 0.45, 0.69, 0.88, 1.30];
    const alpha = [0, 0.13, 0.42, 0.19, 0.22, 0.19, 0.42, 0.13, 0];
    const rows = centers.map(({ x, z }, i) => {
      const first = centers[Math.max(0, i-1)];
      const last = centers[Math.min(centers.length-1, i+1)];
      const length = Math.hypot(last.x - first.x, last.z - first.z) || 1;
      const dx = (last.z - first.z) / length;
      const dz = -(last.x - first.x) / length;
      const fade = Math.min(i / 2, (centers.length - 1 - i) / 2, 1);
      return across.map((offset, j) => ({
        x: x + dx * offset, z: z + dz * offset,
        tone: j === 2 || j === 6 ? 0x75614f : track.color,
        alpha: alpha[j] * fade * (0.76 + 0.24 * Math.sin(i * 1.37) ** 2),
      }));
    });
    for (let i = 1; i < rows.length; i++) {
      for (let j = 1; j < across.length; j++) {
        const corners = [rows[i-1][j-1], rows[i-1][j], rows[i][j-1], rows[i][j]];
        if (!corners.every(({x,z}) => map.isWalkable(Math.floor(x), Math.floor(z)))) continue;
        const heights = corners.map(({x,z}) => map.groundY(x, z));
        if (Math.max(...heights) - Math.min(...heights) > 0.45) continue;
        for (const k of [0, 1, 2, 1, 3, 2]) add(corners[k]);
      }
    }
  }
  plan.tracks.forEach(strip);
  for (const { x, z, yaw } of plan.wrecks) {
    const center = { x, z, tone: 0x543b31, alpha: 0.51 };
    function edge(i, extent, alpha) {
      const angle = i * Math.PI / 8;
      const u = Math.cos(angle) * 1.90 * extent;
      const v = Math.sin(angle) * 2.75 * extent;
      return { x: x + Math.cos(yaw)*u + Math.sin(yaw)*v, z: z - Math.sin(yaw)*u + Math.cos(yaw)*v, tone: center.tone, alpha };
    }
    for (let i = 0; i < 16; i++) {
      const a = edge(i, .53, .27), b = edge(i+1, .53, .27);
      const c = edge(i, 1, 0), d = edge(i+1, 1, 0);
      for (const vertex of [center, b, a, a, b, c, b, d, c]) add(vertex);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  const road = mesh(group, geometry, mat, 0, 0, 0);
  road.name = 'cinder-roadbed-wear';
}

export function buildCinderApproaches(map) {
  const plan = cinderApproachPlan(map);
  if (!plan) return null;
  const group = new THREE.Group();
  group.name = 'cinder-approaches';
  const materials = {
    graphite: surface(0x323a40), steel: surface(0x52606a, 0.19), ceramic: surface(0xaf9c85),
    cargo: surface(0x836953), rust: surface(0x884f34), lens: surface(0x3b555d),
    tire: surface(0x28262b), amber: surface(0xb78032),
  };
  const west = new THREE.Group();
  west.name = 'cinder-west-hauler-wrecks';
  for (const [i, point] of plan.wrecks.entries()) wreckedHauler(west, map, point, materials, i === 1);
  mergeStaticMeshes(west);
  group.add(west);
  if (plan.conduit) {
    const east = new THREE.Group();
    east.name = 'cinder-east-molten-channel';
    moltenConduit(east, map, plan.conduit, materials);
    mergeStaticMeshes(east);
    group.add(east);
  }
  approachGround(group, map, plan);
  // Ground orders raycast the terrain group recursively. Decoration must
  // leave picking to the ground, even where a prop sits above it.
  group.traverse(object => {
    if (object.isMesh || object.isPoints) object.raycast = () => {};
  });
  return group;
}
