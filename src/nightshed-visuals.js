import * as THREE from 'three';

const MOTE_LIMIT = 54;
const VENT_LIMIT = 64;
const IMPACT_LIMIT = 12;
const WELL_LIMIT = 8;
const VENT_STEP = .52;
const SPECTRAL_GREEN = new THREE.Color(0x70eec7);
const SPECTRAL_WHITE = new THREE.Color(0xeefff3);

function batch(geometry, color, capacity, opacity, additive = false) {
  const material = new THREE.MeshBasicMaterial({
    color, transparent: true, opacity, depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const mesh = new THREE.InstancedMesh(geometry, material, capacity);
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return mesh;
}

function effectsFor(app) {
  if (app._nightshedEffects) return app._nightshedEffects;
  const ground = new THREE.PlaneGeometry(1, 1);
  ground.rotateX(-Math.PI / 2);
  const rifts = batch(ground, 0x19213d, VENT_LIMIT, .90);
  const veins = batch(ground.clone(), 0x91ffd1, VENT_LIMIT, .85, true);
  const shards = batch(new THREE.ConeGeometry(.18, 1, 4), 0x54e2bd, VENT_LIMIT * 2, .78, true);
  const embers = batch(new THREE.OctahedronGeometry(1), 0xebfff5, MOTE_LIMIT, .92, true);
  const halos = batch(new THREE.IcosahedronGeometry(1, 0), 0x62efca, MOTE_LIMIT, .32, true);
  const wellDisc = new THREE.CircleGeometry(1, 40);
  wellDisc.rotateX(-Math.PI / 2);
  const wellRing = new THREE.RingGeometry(.78, 1, 12);
  wellRing.rotateX(-Math.PI / 2);
  const wellFloor = batch(wellDisc, 0x4a267c, WELL_LIMIT, .47);
  const wellRim = batch(wellRing, 0xc889ff, WELL_LIMIT * 2, .82, true);
  const wellOrbit = batch(new THREE.OctahedronGeometry(1), 0xd7b1ff, WELL_LIMIT * 5, .79, true);
  const batches = [wellFloor, rifts, veins, wellRim, shards, wellOrbit, halos, embers];
  batches.forEach((mesh, order) => {
    mesh.renderOrder = 35 + order;
    app.scene.add(mesh);
  });
  const state = {
    rifts, veins, shards, embers, halos, wellFloor, wellRim, wellOrbit, batches, motes: [], impacts: [], serial: 0,
    pose: new THREE.Object3D(), chest: new THREE.Vector3(), tint: new THREE.Color(),
  };
  app._nightshedEffects = state;
  return state;
}

export function clearNightshedEffects(app) {
  const fx = app._nightshedEffects;
  if (!fx) return;
  for (const mesh of fx.batches) {
    mesh.removeFromParent();
    mesh.geometry.dispose();
    mesh.material.dispose();
    mesh.dispose();
  }
  app._nightshedEffects = null;
}

export function queueNightshedEssence(app, game, event, visible) {
  const { heroId, x, z, count } = event;
  const hero = game.heroes.find(candidate => candidate.id === heroId && candidate.key === 'nightshed');
  if (!hero || hero.dead || !count || !visible(x, z) || !visible(hero.x, hero.z)) return;
  const fx = effectsFor(app);
  const motes = app.motionPreference?.matches ? 2 : 4;
  for (let index = 0; index < motes; index++) {
    if (fx.motes.length >= MOTE_LIMIT) fx.motes.shift();
    fx.motes.push({
      heroId, x, z, y: app.map.groundY(x, z) + .24,
      delay: index * .06,
      life: .5 + Math.min(.52, Math.hypot(x - hero.x, z - hero.z) * .038),
      t: 0, phase: fx.serial++ * 2.4,
    });
  }
}

export function queueNightshedImpact(app, event, visible) {
  if (!visible(event.x, event.z)) return;
  const fx = effectsFor(app);
  if (fx.impacts.length >= IMPACT_LIMIT) fx.impacts.shift();
  fx.impacts.push({ x: event.x, z: event.z, t: 0, strong: !!event.crossedBand });
}

function stamp(mesh, pose) {
  pose.updateMatrix();
  mesh.setMatrixAt(mesh.count++, pose.matrix);
}

function chestPoint(app, hero, out) {
  const mesh = app.unitMeshes?.get(hero.id)?.mesh;
  const torso = mesh?.userData.tynorSerpent?.torso;
  if (torso && mesh.visible) return torso.localToWorld(out.set(0, .73, .49));
  return out.set(hero.x, app.map.groundY(hero.x, hero.z) + 1.55, hero.z);
}

function syncMotes(app, game, fx, visible, dt, motion) {
  const { motes, pose, chest, embers, halos } = fx;
  for (let index = motes.length - 1; index >= 0; index--) {
    const mote = motes[index];
    mote.t += dt;
    const progress = (mote.t - mote.delay) / mote.life;
    const hero = game.heroes.find(candidate => candidate.id === mote.heroId);
    if (progress >= 1 || !hero || hero.dead) {
      motes.splice(index, 1);
      continue;
    }
    if (progress < 0 || !visible(mote.x, mote.z) || !visible(hero.x, hero.z)) continue;
    const end = chestPoint(app, hero, chest);
    const ease = progress ** 1.43;
    const curl = Math.sin(Math.PI * progress) * motion;
    const phase = mote.phase + progress * Math.PI * 4;
    const distance = Math.hypot(end.x - mote.x, end.z - mote.z) || 1;
    const dx = (end.x - mote.x) / distance, dz = (end.z - mote.z) / distance;
    const offset = Math.sin(phase) * curl * .62;
    const x = THREE.MathUtils.lerp(mote.x, end.x, ease) - dz * offset;
    const z = THREE.MathUtils.lerp(mote.z, end.z, ease) + dx * offset;
    if (!visible(x, z)) continue;
    const lift = Math.sin(Math.PI * progress) * .68;
    const y = Math.max(app.map.groundY(x, z) + .18,
      THREE.MathUtils.lerp(mote.y, end.y, ease) + lift + Math.cos(phase) * curl * .28);
    const scale = .14 * (.55 + Math.sin(Math.PI * progress) * .74);
    pose.position.set(x, y, z);
    pose.rotation.set(.78, Math.atan2(dx, dz), Math.cos(phase) * .36);
    pose.scale.set(scale, scale * 1.8, scale);
    stamp(embers, pose);
    pose.scale.multiplyScalar(2.1);
    stamp(halos, pose);
  }
}

function vent(app, fx, x, z, dx, dz, age, width, intensity, index, visible, motion) {
  const { pose, rifts, veins, shards, tint } = fx;
  if (rifts.count >= VENT_LIMIT || !visible(x, z)) return;
  const y = app.map.groundY(x, z);
  const open = 1 - THREE.MathUtils.smoothstep(age, .06, .22);
  const angle = Math.atan2(dx, dz);
  const split = index % 2 ? -.25 : .25;
  const gap = split * width;
  pose.position.set(x, y + .18, z);
  pose.rotation.set(0, angle + split * .96, 0);
  pose.scale.set(width * (.4 + .72 * open), 1, .67);
  stamp(rifts, pose);

  pose.position.y += .045;
  pose.scale.x *= .22 + open * .38;
  stamp(veins, pose);

  const flare = Math.max(.03, Math.sin(Math.PI * Math.min(1, (age + .023) / .24)));
  tint.copy(SPECTRAL_GREEN).lerp(SPECTRAL_WHITE, intensity * .5);
  for (const side of [-1, 1]) {
    if (motion < .5 && side > 0) break;
    const sx = x + dz * (gap + side * .23 * width);
    const sz = z - dx * (gap + side * .23 * width);
    if (!visible(sx, sz)) continue;
    const height = (.48 + intensity * .58 + ((index * 7) % 4) * .15) * flare * motion;
    pose.position.set(sx, app.map.groundY(sx, sz) + height * .48, sz);
    pose.rotation.set(.19 + split, angle, side * (.25 + .23 * intensity));
    pose.scale.set(.82 + intensity * .35, height, .68);
    shards.setColorAt(shards.count, tint);
    stamp(shards, pose);
  }
}

function syncWells(app, fx, wells, visible, motion) {
  const { pose, wellFloor, wellRim, wellOrbit } = fx;
  for (const well of wells) {
    if (!visible(well.x, well.z)) continue;
    const r = well.radius;
    const y = app.map.groundY(well.x, well.z);
    const turn = well.t * motion;
    pose.position.set(well.x, y + .14, well.z);
    pose.rotation.set(0, -turn, 0);
    pose.scale.set(r, 1, r);
    stamp(wellFloor, pose);
    pose.position.y += .12;
    stamp(wellRim, pose);
    pose.rotation.y = turn * 1.2;
    pose.scale.set(r * .59, 1, r * .59);
    stamp(wellRim, pose);
    const orbitCount = motion < .5 ? 3 : 5;
    for (let i = 0; i < orbitCount; i++) {
      const angle = i * Math.PI * 2 / orbitCount + turn * 1.9;
      const x = well.x + Math.sin(angle) * r * .72;
      const z = well.z + Math.cos(angle) * r * .72;
      if (!visible(x, z)) continue;
      pose.position.set(x, app.map.groundY(x, z) + .68 + Math.sin(angle * 2) * .25 * motion, z);
      pose.rotation.set(.14, angle, .32);
      pose.scale.set(.24, .56, .24);
      stamp(wellOrbit, pose);
    }
  }
}

// Follow the deterministic wave rather than starting a separate art clock.
// Sampling the current front also shows the last instant of a resumed cast.
export function syncNightshedEffects(app, game, visible, dt) {
  const casters = game.heroes.filter(hero => hero.key === 'nightshed');
  if (!casters.length && !app._nightshedEffects) return;
  const waves = [], wells = [];
  for (const caster of casters) {
    for (const effect of caster.spells?.effects || []) {
      if (waves.length < 8 && effect.key === 'faultline' && effect.kind === 'wave' && effect.speed > 0) waves.push({ caster, effect });
      if (wells.length < WELL_LIMIT && effect.key === 'compression_well' && effect.delay <= 0 && effect.t > 0) wells.push(effect);
    }
  }
  if (!waves.length && !wells.length && !app._nightshedEffects) return;
  const fx = effectsFor(app);
  const motion = app.motionPreference?.matches ? .36 : 1;
  for (const mesh of fx.batches) mesh.count = 0;
  syncMotes(app, game, fx, visible, dt, motion);
  syncWells(app, fx, wells, visible, motion);

  for (const { caster, effect } of waves) {
    const range = caster.def.abilities[effect.slot]?.range || 0;
    const travel = Math.max(0, range - effect.remaining);
    const first = Math.max(0, Math.ceil((travel - effect.speed * .22) / VENT_STEP));
    const last = Math.floor(travel / VENT_STEP);
    for (let index = first; index <= last; index++) {
      const distance = index * VENT_STEP;
      const x = effect.sx + effect.dx * distance;
      const z = effect.sz + effect.dz * distance;
      const age = (travel - distance) / effect.speed;
      vent(app, fx, x, z, effect.dx, effect.dz, age, effect.radius * .54, .85, index, visible, motion);
    }
  }

  for (let index = fx.impacts.length - 1; index >= 0; index--) {
    const impact = fx.impacts[index];
    impact.t += dt;
    if (impact.t >= .22) {
      fx.impacts.splice(index, 1);
      continue;
    }
    if (!visible(impact.x, impact.z)) continue;
    const radius = impact.t * 2.65;
    const directions = impact.strong && motion > .5 ? 4 : 2;
    for (let ray = 0; ray < directions; ray++) {
      const angle = Math.PI * 2 * ray / directions + .55;
      const dx = Math.cos(angle), dz = Math.sin(angle);
      vent(app, fx, impact.x + dx * radius, impact.z + dz * radius, dx, dz,
        impact.t, impact.strong ? .83 : .55, impact.strong ? 1.5 : .8, ray, visible, motion);
    }
  }

  for (const mesh of fx.batches) if (mesh.count) mesh.instanceMatrix.needsUpdate = true;
  if (fx.shards.instanceColor) fx.shards.instanceColor.needsUpdate = true;
}
