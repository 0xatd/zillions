// Field cues follow the simulation clock. The projectile color identifies
// the caster, its wake identifies the side. No sounds or meshes are queued
// until main has determined that the event is visible to this viewer.
const shots = {
  sniper:    [0xffed9c, .19, .26, .38, 'bow'],
  alexander: [0xffcc68, .18, .28, .16, 'bow'],
  tynor:     [0x9cfce3, .25, .20, .18, 'tynor'],
  nightshed: [0xd3ff85, .28, .13, .88, 'spirit'],
  danny:     [0xe5bdff, .19, .28, .25, 'whisper'],
  tiger:     [0xb791ff, .29, .17, .45, 'rift'],
  lina:      [0xffa84b, .31, .18, .63, 'ember'],
  draco:     [0x99eeff, .25, .18, .68, 'draco'],
  aaron:     [0xffedbc, .30, .16, .89, 'spirit'],
  scott:     [0xf6b989, .34, .11, .82, 'stone'],
};
export function fieldShot(key, hostile) {
  const [color, size, tail, arc, sound] = shots[key] || shots.sniper;
  return { color, size, tail, arc, sound, trail: hostile ? 0xff586b : 0x42e8cc };
}

// The winding arm pulls back, the body leads at release and the limbs
// return to the normal walking pose through the shot's recovery.
export function fieldSwing(u, limbs, body, charge, recovery, reduced) {
  if (!body || !limbs?.armR || !limbs?.armL) return;
  const scale = reduced ? .25 : 1;
  const draw = charge * scale;
  const strike = recovery * scale;
  const { armL, armR } = limbs;
  body.rotation.y = 0;
  armR.rotation.z = armL.rotation.z = 0;
  if (!draw && !strike) return;
  if (u.def.melee || u.key === 'scott') {
    const heavy = u.key === 'scott' || u.key === 'axe';
    body.rotation.y = (.48 * draw - .61 * strike) * (heavy ? 1.22 : 1);
    body.position.z += .21 * strike;
    armR.rotation.z = .73 * draw - .4 * strike;
    armR.rotation.x -= (heavy ? 1.82 : 1.35) * draw + .61 * strike;
    armL.rotation.x -= .62 * draw;
  } else if (u.key === 'sniper' || u.key === 'tynor' || u.key === 'alexander' || u.key === 'danny') {
    body.rotation.y = -.42 * draw - .18 * strike;
    armL.rotation.x -= 1.42 * draw + .68 * strike;
    armR.rotation.z = .9 * draw + .22 * strike;
    armR.rotation.x -= .74 * draw;
  } else {
    armR.rotation.z = .85 * draw;
    armR.rotation.x -= 1.2 * draw + .83 * strike;
    armL.rotation.x -= .57 * draw;
    body.position.y += .083 * draw;
  }
}

export function showStride(app, e, visible) {
  const from = visible(e.fx, e.fz), end = visible(e.x, e.z);
  if (from) app._spawnAbilityRing(e.fx, e.fz, {
    color:e.color, radius:1, to:.23, width:.2, life:.27, opacity:.81,
  });
  if (end) app._spawnAbilityRing(e.x, e.z, {
    color:e.color, radius:.84, to:e.key === 'windstep' ? 1.35 : e.radius,
    width:.12, life:.35, opacity:.85,
  });
  if (app.motionPreference.matches || !from || !end) return;
  for (let i = 1; i < 10; i++) {
    const t = i / 10;
    const x = e.fx + (e.x - e.fx) * t, z = e.fz + (e.z - e.fz) * t;
    if (!visible(x, z)) continue;
    const y = app.map.groundY(x, z) + .45 + Math.sin(Math.PI * t) * (e.key === 'stonebound' ? 1.4 : .28);
    app.burst(x, y, z, { color:i % 3 ? e.color : 0xfffae6, count:2, speed:.6,
      life:.18 + t * .24, size:.41, spread:.15, up:.45 });
  }
}

// Short labels keep an ongoing interruption or channel visible in the
// same place as the hero's health. Call only after the fog check.
export function fieldCondition(hero, heroes) {
  let stun = 0, forced = 0, guard = 0;
  for (const effect of Object.values(hero.spellBuffs || {})) {
    if (effect.mods.stun) stun = Math.max(stun, effect.t);
    if (effect.mods.taunt && heroes.some(h => h.id === effect.mods.taunt && !h.dead))
      forced = Math.max(forced, effect.t);
    if (effect.kind === 'bastion') guard = Math.max(guard, effect.t);
  }
  const remaining = t => (Math.ceil(t * 10) / 10).toFixed(1);
  if (stun) return 'Stun ' + remaining(stun);
  if (forced) return 'Taunt ' + remaining(forced);
  const aiming = hero.spells?.effects.find(e => e.channel && e.delay > 0);
  if (aiming) return 'Cast ' + remaining(aiming.delay);
  if (hero.weaveT > 0) return 'Veil ' + remaining(hero.weaveT);
  if (guard) return 'Guard ' + remaining(guard);
  return '';
}
