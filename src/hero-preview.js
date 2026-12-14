import { castMotionSeconds } from './field-combat-art.js';

// Play one demonstration without a game or simulation state. A preview
// shows a successful use, e.g. spending a full spool on Moon Stitch.
// Attacks use the same windup cap as the combat clock. An explicit attack
// loops. Resource passives can demonstrate successive stacks in that loop.
export const hasSalute = key => key === 'sniper' || key === 'turtle' || key === 'vesper';
const unit = t => Math.max(0, Math.min(1, t));
const remaining = (t, duration) => 1 - unit(t / duration);

export function previewClip(hero, action, skill) {
  const ability = skill && hero.abilities.find(a => a.key === skill);
  const rangedWindup = hero.key === 'sniper' ? .24 : .18;
  const castDuration = castMotionSeconds(ability);
  const windup = hero.attackWindup ?? (hero.melee ? .28 : rangedWindup);
  const fullEmbers = skill === 'fiery_soul';
  const bonus = fullEmbers ? 7 * hero.fierySoul.attackSpeed[0] : 0;
  const period = 1 / (hero.rof * (1 + bonus));
  const heldShot = ability?.channel && ability.spell === 'bolt';
  const second = skill === 'bell_quake' ? ability.duration : 0;
  const delay = ability?.delay || 0;
  const end = action === 'cast'
    ? Math.max(castDuration + .19, delay + .41, second + .42, .75)
    : Infinity;
  return {
    action, skill, period, windup:Math.min(windup, period * .3),
    heldShot, second, delay, end, castDuration, passive:ability?.passive,
    fullEmbers, key:hero.key,
  };
}

export function previewMotion(clip, elapsed) {
  const { action, key, skill, heldShot, windup, period, delay, second } = clip;
  const pose = { skill, move:action === 'run' ? 1 : 0, charge:0, recovery:0, cast:0 };
  if (action === 'triumph') pose.triumph = unit(elapsed / 1.1);
  if (action === 'attack') {
    const strike = elapsed % period;
    const landed = strike >= windup;
    const hits = Math.floor(elapsed / period) + (landed ? 1 : 0);
    pose.charge = landed ? 0 : strike / windup;
    pose.recovery = landed ? remaining(strike - windup,.31) : 0;
    if (clip.fullEmbers) pose.soul = 7;
    if (key === 'vesper') pose.threads = Math.min(hits,3);
    if (key === 'kesh') pose.heat = Math.min(hits,4);
    if (skill === 'fault_charge') pose.fault = !landed;
    if (skill === 'sharp_quill') pose.sharp = !landed;
    if (skill === 'ambush') pose.ambush = !landed;
    if (key === 'nightshed' && clip.passive) pose.essence = 6;
    if (key === 'john') pose.brewHits = hits%3;
    if (skill === 'second_wind' && hits%3===0 && landed) pose.heal = true;
    return pose;
  }
  if (action !== 'cast') return pose;
  pose.cast = remaining(elapsed,clip.castDuration);
  if (second && elapsed >= second) {
    pose.skill = 'bell_quake_impact';
    pose.cast = remaining(elapsed - second,.39);
  }
  if (heldShot) {
    pose.cast = 0;
    if (elapsed < delay) pose.channel = unit(elapsed*3);
    else pose.recovery = remaining(elapsed - delay, .31);
  }
  if (key === 'lina') pose.soul = elapsed >= Math.max(delay,.18) ? 7 : 6;
  if (skill === 'hammer' || skill === 'stonebound') pose.fault = true;
  if (skill === 'glass_sight') pose.sightUp = unit(elapsed*4);
  if (skill === 'weave') pose.shroud = unit(elapsed*5);
  if (skill === 'raven_step' || skill === 'wing_recall') pose.sharp = true;
  if (skill === 'moon_stitch') pose.threads = elapsed < .16 ? 3 : 0;
  if (key === 'kesh') pose.heat = skill === 'kiln_heart' ? elapsed < .17 ? 4 : 0 : elapsed < .17 ? 3 : 4;
  if (key === 'nightshed') {
    const spend = skill === 'soulbloom' || skill === 'faultline';
    pose.essence = spend && elapsed >= .23 ? 0 : 6;
  }
  return pose;
}
