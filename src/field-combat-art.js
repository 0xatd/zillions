import { reachableMark } from './faultline-marks.js';

// Body, facet, lit edge and accent are the captain's own colors. Only the
// wake changes sides. Keep these distinct from the common danger markers.
function paint(shade, main, light, accent, arc = 0) {
  return { shade, main, light, accent, arc };
}
export const FIELD_PAINT = {
  sniper:    paint(0x70401a, 0xffc82d, 0xfff8ad, 0x8ddd55, .38),
  alexander: paint(0x791839, 0xdf8837, 0xfff4cf, 0xffc257, .12),
  danny:     paint(0x40195d, 0xb867fc, 0xf9ebff, 0xe4a2fc, .22),
  tynor:     paint(0x0c5468, 0x39d9db, 0xc4fff4, 0x9bffc6, .24),
  tiger:     paint(0x361058, 0xa153fc, 0xf4e3ff, 0xff9de5, .49),
  lina:      paint(0xac2518, 0xff651b, 0xfff6a0, 0xffbe2f, .6),
  nightshed: paint(0x116139, 0x68e583, 0xebffad, 0xb5ff82, .73),
  draco:     paint(0x19738e, 0x78eaff, 0xe6ffff, 0xffca57, .58),
  aaron:     paint(0xa7592f, 0xffcc65, 0xfffee0, 0xffefe4, .9),
  john:      paint(0x944025, 0xe99031, 0xfff2c6, 0xffb044),
  scott:     paint(0x513335, 0xbd7142, 0xffcf83, 0x72ffdd, .85),
  turtle:    paint(0x165485, 0x49bde9, 0xe9fbff, 0x54ffed),
  sven:      paint(0x326355, 0xf5b334, 0xfffee4, 0x68f6b6),
  axe:       paint(0x771329, 0xe33126, 0xffdb8e, 0xff8434),
  rowan:     paint(0x235834, 0x67cf44, 0xe4ff96, 0xff739e, .5),
  iska:      paint(0x224caa, 0x62caff, 0xedffff, 0x8efbff, .13),
  corvin:    paint(0x20193b, 0x674890, 0xf8c789, 0xc4774f),
  torren:    paint(0x163779, 0xc58138, 0xffefb5, 0x86bcff),
  vesper:    paint(0x4d347a, 0xc29af8, 0xfff7ff, 0xffbeda, .69),
  kesh:      paint(0x752221, 0xf34a14, 0xffe659, 0xff9225),
};

// Neutral river guards use different meshes and posture from a foot
// soldier. Keep strikes on the near shoulder and marks above the head.
export function guardAim(unit) {
  const s = unit?.def?.scale || 1;
  switch (unit?.type) {
    case 'runner': return { height:.77*s, front:.49*s, mark:1.32*s+.73 };
    case 'spitter': return { height:.92*s+.19, front:.46*s, mark:1.93*s+.84 };
    case 'brute':
    case 'walker': return { height:1.13*s, front:.61*s, mark:1.97*s+.76 };
    default: return null;
  }
}

// Share the hand used by a cast in the Hall and on the field. A
// captain's primary attack always leaves from the muzzle. For a spell
// that can be a bowstring, a bell, a sprig or a torch.
const primaryCasts = {
  sniper:['shrapnel','assassinate'],
  alexander:['trueflight','meridian'],
  tynor:['faultline'],
  tiger:['rift_lance'],
  lina:['dragon_slave'],
  nightshed:['faultline','soulbloom'],
  torren:['bell_quake'],
  rowan:['thorn_seed'],
  corvin:['raven_step'],
  iska:['rime_lance'],
  john:['hearthmist'],
  sven:['great_cleave','gods_strength'],
  axe:['culling_blade','counter_helix'],
};
export function castSocket(key,spell) {
  if (key==='kesh' && (spell==='kiln_heart' || spell==='caldera')) return 'chest';
  return primaryCasts[key]?.includes(spell) ? 'muzzle' : 'ability';
}

// A stationary trap can outlive its caster. A carried area would
// disclose the carrier's exact position if it survived concealment.
export function carriedField(spell) {
  return spell === 'iron_circle' || spell === 'caldera' ||
    spell === 'iron_fleece' || spell === 'bell_quake';
}

export function fieldShot(key, hostile) {
  const colors = FIELD_PAINT[key] || FIELD_PAINT.sniper;
  return { ...colors, sound: key, trail: hostile ? 0xff5261 : 0x42ead1 };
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

// Match the gesture clock in the Hall and on the field. Held channels
// follow their live effect until they release or are interrupted.
export function castMotionSeconds(ab) {
  if (ab?.key==='culling_blade') return .54;
  if (ab?.key==='counter_helix') return .38;
  return ab?.spell === 'stride' ? .31 : ab?.delay >= .5 ? .64 : .46;
}

// A real control buff keeps the ice in place through saves, impossible
// to mistake for a freeze if the victim escaped or evaded a shatter.
export function frozenFor(hero,heroes) {
  if (!hero.spellBuffs) return 0;
  let remaining = 0;
  for (const h of heroes) {
    if (h.key!=='iska') continue;
    const stun = hero.spellBuffs['rival_stun:'+h.id];
    if (stun?.mods.stun && stun.t>remaining) remaining = stun.t;
  }
  return remaining;
}

// Short labels keep an ongoing interruption or channel visible in the
// same place as the hero's health. Call only after the fog check.
export function fieldCondition(hero, heroes, time = 0, viewer = null) {
  let stun = 0, root = 0, forced = 0, guard = 0;
  for (const effect of Object.values(hero.spellBuffs || {})) {
    if (effect.mods.stun) stun = Math.max(stun, effect.t);
    if (effect.mods.root) root = Math.max(root, effect.t);
    if (effect.mods.taunt && heroes.some(h => h.id === effect.mods.taunt && !h.dead))
      forced = Math.max(forced, effect.t);
    if (effect.kind === 'bastion' || effect.kind === 'iron_fleece' || effect.kind === 'shell_guard') guard = Math.max(guard, effect.t);
  }
  const remaining = t => (Math.ceil(t * 10) / 10).toFixed(1);
  if (stun) return (frozenFor(hero,heroes)>=stun ? 'Freeze ' : 'Stun ') + remaining(stun);
  if (root) return 'Root ' + remaining(root);
  if (forced) return 'Taunt ' + remaining(forced);
  const aiming = hero.spells?.effects?.find(e => e.channel && e.delay > 0);
  if (aiming) return 'Cast ' + remaining(aiming.delay);
  if (hero.weaveT > 0) return 'Veil ' + remaining(hero.weaveT);
  if (hero.key === 'turtle' && hero.fortifyT>0) return 'Thorns ' + remaining(hero.fortifyT);
  if (guard) return 'Guard ' + remaining(guard);
  if (hero.shieldHp>0) return 'Shield ' + Math.ceil(hero.shieldHp);
  // A mark belongs to the caster. A second Iska cannot spend your Chill.
  if (viewer && !viewer.dead && hero.id !== viewer.id) {
    const chill = viewer.spells?.chill?.[hero.id];
    if (chill > time) return 'Chill ' + remaining(chill - time);
    const mark = viewer.spells?.fractures?.[hero.id];
    if (mark > time) {
      const crossed = viewer.key === 'tynor' && reachableMark(viewer, hero, viewer.def?.ability, time)?.crossed;
      return (viewer.key === 'nightshed' ? 'Venom ' : crossed ? 'Mark+ ' : 'Mark ') + remaining(mark - time);
    }
  }
  return '';
}
