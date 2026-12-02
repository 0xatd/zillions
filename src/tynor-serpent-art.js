import * as THREE from 'three';

const TAIL_RINGS = 33;
const TAIL_SIDES = 12;
const UP = new THREE.Vector3(0, 1, 0);

function mesh(parent, geometry, material, x, y, z) {
  const part = new THREE.Mesh(geometry, material);
  part.position.set(x, y, z);
  part.castShadow = true;
  parent.add(part);
  return part;
}

function ellipsoid(parent, geometry, material, x, y, z, sx, sy, sz) {
  const part = mesh(parent, geometry, material, x, y, z);
  part.scale.set(sx, sy, sz);
  return part;
}

function horn(parent, material, from, to, radius, tip = 0) {
  const direction = new THREE.Vector3(...to).sub(new THREE.Vector3(...from));
  const part = mesh(parent, new THREE.CylinderGeometry(tip, radius, direction.length(), 5), material, ...from);
  part.position.addScaledVector(direction, .5);
  part.quaternion.setFromUnitVectors(UP, direction.normalize());
  return part;
}

function tailGeometry() {
  const positions = new Float32Array(TAIL_RINGS * TAIL_SIDES * 3);
  const colors = new Float32Array(positions.length);
  const indices = [];
  const back = new THREE.Color(0x355567);
  const belly = new THREE.Color(0x8cb4b2);
  for (let ring = 0; ring < TAIL_RINGS; ring++) {
    for (let side = 0; side < TAIL_SIDES; side++) {
      const at = ring * TAIL_SIDES + side;
      const angle = Math.PI * 2 * side / TAIL_SIDES;
      const tint = THREE.MathUtils.smoothstep(-Math.sin(angle), .18, .89);
      const rim = ring % 3 === 0 ? 1.16 : .92;
      back.clone().lerp(belly, tint).multiplyScalar(rim).toArray(colors, at * 3);
      if (ring < TAIL_RINGS - 1) {
        const next = ring * TAIL_SIDES + (side + 1) % TAIL_SIDES;
        indices.push(at, at + TAIL_SIDES, next, next, at + TAIL_SIDES, next + TAIL_SIDES);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  // Covers the full locomotion/coil envelope; geometry updates don't need a
  // bounding volume calculation every frame.
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .5, -1.7), 3.5);
  return geometry;
}

export function buildTynorSerpent() {
  const node = new THREE.Group();
  node.name = 'Tynor serpent';
  const torso = new THREE.Group();
  torso.name = 'Serpent torso';
  node.add(torso);

  const mat = (color, roughness = .64, metalness = .18) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const hide = mat(0x355567);
  const soft = mat(0x668e91);
  const armor = mat(0x263447, .33, .56);
  const shell = mat(0x667780, .32, .68);
  const edge = mat(0xa3907a, .39, .62);
  const bone = mat(0xe1d6ad, .49, .20);
  const cavity = mat(0x140f26);
  const light = new THREE.MeshStandardMaterial({
    color: 0xd6bbff, emissive: 0xb17aff, emissiveIntensity: .95, roughness: .35,
  });
  const oval = new THREE.IcosahedronGeometry(1, 1);
  const plate = new THREE.BoxGeometry(1, 1, 1);
  const oct = new THREE.OctahedronGeometry(1);
  const bands = [];
  const tail = mesh(node, tailGeometry(), new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: .61, metalness: .15,
  }), 0, 0, 0);
  tail.name = 'Continuous serpentine tail';

  for (let i = 0; i < 12; i++) {
    const ridge = ellipsoid(node, oct, i % 4 === 1 ? edge : armor, 0, 0, 0, .21, .10, .15);
    bands.push(ridge);
  }

  ellipsoid(torso, oval, hide, 0, .02, -.13, .48, .62, .42);
  ellipsoid(torso, oval, armor, 0, .48, .02, .72, .58, .42);
  ellipsoid(torso, oval, hide, 0, .87, .09, .46, .50, .36);
  ellipsoid(torso, oval, shell, 0, .53, .26, .51, .43, .20);
  for (let i = 0; i < 4; i++) {
    const taper = 1 - i * .09;
    ellipsoid(torso, plate, i % 2 ? soft : armor, 0, .34 - i * .18, .31 - i * .03, .78 * taper, .10, .08);
  }
  ellipsoid(torso, oct, cavity, 0, .72, .43, .18, .22, .075);
  ellipsoid(torso, oct, light, 0, .73, .48, .10, .15, .04);

  const head = new THREE.Group();
  head.name = 'Serpent head';
  head.position.set(0, 1.11, .15);
  torso.add(head);
  ellipsoid(head, oval, hide, 0, .12, .11, .48, .36, .43);
  ellipsoid(head, oval, shell, 0, .14, .43, .39, .19, .60);
  ellipsoid(head, oval, cavity, 0, -.035, .49, .35, .066, .45);
  const jaw = new THREE.Group();
  jaw.position.set(0, -.10, .04);
  head.add(jaw);
  ellipsoid(jaw, oval, armor, 0, .005, .46, .32, .11, .46);
  ellipsoid(head, oct, armor, 0, .38, .15, .29, .20, .62);
  ellipsoid(head, oct, light, 0, .42, .39, .065, .07, .20);

  const arms = [];
  let muzzle;
  for (const side of [-1, 1]) {
    ellipsoid(head, oval, cavity, side * .36, .22, .52, .12, .094, .24);
    const eye = ellipsoid(head, oct, light, side * .44, .237, .65, .079, .063, .16);
    eye.rotation.y = side * -.40;
    horn(head, shell, [side * .25, .38, .18], [side * .59, .63, -.35], .14);
    const hood = ellipsoid(head, oval, armor, side * .43, .08, -.16, .21, .32, .37);
    hood.rotation.z = side * -.39;
    horn(head, shell, [side * .40, .07, .25], [side * .66, .25, -.27], .095);
    horn(head, bone, [side * .26, .005, .78], [side * .25, -.18, .70], .041);
    ellipsoid(torso, oval, armor, side * .53, .68, .01, .31, .26, .37);
    horn(torso, shell, [side * .59, .74, -.08], [side * .89, 1.03, -.27], .14);
    ellipsoid(torso, oct, light, side * .59, .74, .29, .08, .12, .05);

    const shoulder = new THREE.Group();
    shoulder.name = side < 0 ? 'Serpent left arm' : 'Serpent right arm';
    shoulder.position.set(side * .59, .56, .07);
    torso.add(shoulder);
    horn(shoulder, hide, [0, 0, 0], [0, -.56, 0], .155, .105);
    ellipsoid(shoulder, oval, soft, 0, -.31, 0, .164, .29, .15);
    const elbow = new THREE.Group();
    elbow.position.y = -.53;
    shoulder.add(elbow);
    ellipsoid(elbow, oval, shell, 0, -.20, .025, .15, .28, .142);
    ellipsoid(elbow, oct, armor, 0, -.18, -.09, .20, .30, .12);
    ellipsoid(elbow, oct, light, 0, -.24, -.19, .057, .14, .045);
    ellipsoid(elbow, oval, hide, 0, -.46, .025, .13, .15, .11);
    for (const spread of [-1, 0, 1]) {
      const x = spread * .082;
      horn(elbow, bone, [x, -.49, .045], [x + spread * .034, -.69, .13], .047);
    }
    if (side > 0) {
      ellipsoid(elbow, oct, light, 0, -.51, .12, .085, .11, .08);
      muzzle = new THREE.Object3D();
      muzzle.name = 'Serpent pulse socket';
      muzzle.position.set(0, -.66, .13);
      elbow.add(muzzle);
    }
    arms.push({ shoulder, elbow, side });
  }

  const castGlow = ellipsoid(torso, oct, light, 0, .51, 1.13, .19, .24, .19);
  castGlow.userData.ink = true; // keep the transient energy off the visibility shell
  const rig = {
    node, torso, head, jaw, arms, tail, bands, muzzle, castGlow,
    points: Array.from({ length: TAIL_RINGS }, () => new THREE.Vector3()),
    run: 0, phase: 0,
  };
  poseTynorSerpent(rig, {});
  return rig;
}

export function poseTynorSerpent(rig, {
  dt = 1 / 60, moving = false, drive, windup = 0, recoil = 0,
  cast = '', charge = 0, hit = 0, reduced = false, terrainOffset,
} = {}) {
  const { torso, head, jaw, arms, tail, bands, points, castGlow } = rig;
  rig.run = THREE.MathUtils.damp(rig.run, drive ?? (moving ? 1 : 0), 10, dt);
  const run = rig.run;
  rig.phase = (rig.phase + dt * (1.7 + run * 4.8)) % (Math.PI * 2);
  const rhythm = rig.phase;
  const motion = reduced ? .22 : 1;
  const pulse = Math.sin(rhythm) * motion;
  const strike = Math.max(windup, recoil);
  const split = cast === 'faultline' ? charge : 0;
  const catchPulse = cast === 'phase_brake' ? charge : 0;
  const crush = cast === 'compression_well' ? charge : 0;

  torso.position.set(pulse * .085 * run, .57 + pulse * (.025 + .07 * run) + .13 * charge, .13 - .19 * recoil);
  torso.rotation.set(.12 * run - .20 * split + .25 * hit, -.17 * windup + .27 * recoil, -.09 * pulse * run - .17 * hit);
  head.rotation.set(-.11 * windup + .22 * recoil - .22 * catchPulse, .06 * pulse * run + .18 * hit, .08 * split);
  jaw.rotation.x = .35 * split + .23 * crush + .12 * recoil;
  for (const { shoulder, elbow, side } of arms) {
    const right = side > 0;
    const release = right ? strike * .98 : strike * .24;
    shoulder.rotation.set(-.19 - release - .86 * split - (right ? .34 : 1.38) * catchPulse - .78 * crush,
      side * (.05 + .42 * split - .57 * crush),
      side * (.40 + .08 * pulse * run + .33 * split - .19 * crush - release * .26));
    elbow.rotation.set(-.62 - .33 * release + .44 * split - .44 * crush + .14 * hit, side * .1, 0);
  }
  castGlow.visible = charge > .2;
  castGlow.scale.setScalar(.06 + charge * (crush ? .28 : .17));
  castGlow.position.set(catchPulse ? -.51 : 0, .55 + catchPulse * .6, 1.0 + .42 * split);

  for (let ring = 0; ring < TAIL_RINGS; ring++) {
    const s = ring / (TAIL_RINGS - 1);
    const curl = Math.sin(s * Math.PI * 1.37) * 1.62 * s * (1 - run);
    const wave = Math.sin(s * Math.PI * 2.20 - rhythm)
      * s * (.13 + .57 * run) * motion;
    const x = curl + wave + s * s * split * .39;
    const z = -3.48 * s + 1.75 * s ** 3 * (1 - run) - .09;
    const floor = terrainOffset ? THREE.MathUtils.clamp(terrainOffset(x, z), -.65, .65) * Math.min(1, s * 8) : 0;
    points[ring].set(x, .07 + .52 * (1 - s) ** 1.35 + .065 * run * s * (1 + pulse) + floor, z);
  }
  const pos = tail.geometry.getAttribute('position');
  for (let ring = 0; ring < TAIL_RINGS; ring++) {
    const s = ring / (TAIL_RINGS - 1);
    const at = points[ring];
    const before = points[Math.max(0, ring - 1)];
    const after = points[Math.min(TAIL_RINGS - 1, ring + 1)];
    const tangent = Math.atan2(after.x - before.x, before.z - after.z);
    const radius = .028 + .43 * (1 - s) ** .78;
    for (let side = 0; side < TAIL_SIDES; side++) {
      const angle = Math.PI * 2 * side / TAIL_SIDES;
      const cross = Math.cos(angle) * radius;
      pos.setXYZ(ring * TAIL_SIDES + side,
        at.x + Math.cos(tangent) * cross,
        at.y + Math.sin(angle) * radius * .64,
        at.z + Math.sin(tangent) * cross);
    }
  }
  pos.needsUpdate = true;
  tail.geometry.computeVertexNormals();
  for (const [i, plate] of bands.entries()) {
    const ring = 2 + i * 2;
    const at = points[ring];
    const next = points[ring + 1];
    const width = 1 - i * .065;
    plate.position.set(at.x, at.y + width * .25, at.z);
    plate.scale.set(.30 * width, .10 * width, .24 * width);
    plate.rotation.y = Math.atan2(at.x - next.x, at.z - next.z);
  }
}
