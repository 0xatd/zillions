import { abilityKeyLabel } from './keybinds.js';
import { heroAbilityEntries } from './hero-abilities.js';

// Optional practice goals. Watch confirmed simulation events, never clicks.
// A blank cast, an ally's hit or a second hit from one cast cannot replace
// a required attack. The table uses stable ability keys, not English labels.
const cast = (key, hint) => ({ key, type:'cast', hint });
const strike = (key, hint, critical = false) => ({ key, type:'spellhit', hint, critical });
const hit = hint => ({ type:'heroimpact', hint });
const effect = (type, key, hint, require) => ({ type, key, hint, require });
const touch = (key,hint) => effect('practicecontact',key,hint,'damage');

export const drills = {
  sniper: [touch('shrapnel','Rain on the guards'), effect('stride','windstep','Step back'), strike('assassinate','Hold still for Hawkeye')],
  alexander: [strike('trueflight','Stagger a rival'), strike('grenade','Hit as you Vault back'), cast('glass_sight','Extend your reach')],
  tynor: [hit('Mark a foe'), strike('phase_brake','Catch a foe in Stasis'), strike('faultline','Back up and hit the mark', true)],
  scott: [strike('stonebound','Land on a foe'), { ...hit('Fire the primed shot'), empowered:'fault_charge' }, strike('hammer','Hit with Earthfall')],
  sven: [strike('storm_hammer','Stun a foe'), cast('warcry','Use Stand Fast'), hit('Strike with your blade')],
  turtle: [effect('stride','bastion','Rush into the fight'), cast('fortify','Draw attacks'), effect('shieldproc','iron_circle','Raise a shield')],
  axe: [touch('battle_hunger','Curse a foe'), cast('berserkers_call','Draw the crowd'), strike('culling_blade','Hit a weakened foe')],
  torren: [strike('horn_rush','Rush through a foe'), effect('fleececharge','iron_fleece','Brace for hits','counters'), strike('bell_quake','Catch foes in the quake')],
  danny: [cast('weave','Slip through the line'), touch('nightthorn','Break cover with a curse'), strike('briar_snare','Land Briar Snare')],
  corvin: [
    { ...cast('raven_step','Dive into the wave'), type:'stride' },
    { ...hit('Land the empowered hit'), empowered:'sharp_quill' },
    { ...cast('wing_recall','Return to the feather'), type:'stride' },
  ],
  kesh: [strike('cinder_fan','Hit a foe to build heat'), cast('caldera','Carry lava into melee'), effect('groundstrike','kiln_heart','Spend the heat','heat')],
  tiger: [touch('dread_well','Group the guards'), strike('stillpoint','Stun the group'), strike('rift_lance','Hit them with Rift Lance')],
  lina: [strike('light_strike_array','Catch a foe in Sun Seal'), strike('dragon_slave','Hit with Wildfire'), strike('laguna_blade','Finish with Skyfire')],
  iska: [strike('rime_lance','Chill a foe'), strike('ice_break','Freeze a chilled foe', true)],
  rowan: [strike('thorn_seed','Plant beneath a foe'), {type:'seedgrowth',hint:'Grow the patch with a hit'}, strike('wild_bloom','Land Wild Bloom')],
  nightshed: [strike('phase_brake','Roll the tide at a foe'), strike('faultline','Burst a venom mark', true)],
  draco: [effect('summon','relief_column','Call in scouts'), cast('relay_field','Bless the wave'), effect('mend','relay_step','Complete Waystone','arrival')],
  aaron: [effect('summon','summon','Call a sentinel'), touch('still_ward','Place the ward on a foe'), effect('mend','mending_pulse','Cast a healing pulse')],
  john: [strike('brew','Spill Reprieve on a foe'), hit('Strike from the puddle'), strike('barrel_roll','Roll a keg through a foe')],
  vesper: [hit('Spin a thread'), effect('groundstrike','moon_stitch','Spend the thread','thread'), strike('silk_stream','Pass silk through a foe')],
};

function matches(step, event, hero) {
  if (event.type !== step.type || (event.heroId ?? event.fromId) !== hero.id) return false;
  if (step.type === 'heroimpact') return event.damage > 0 && (!step.empowered || step.empowered === event.empowered);
  if (step.type === 'spellhit') return step.key === event.abilityKey && event.damage > 0 && (!step.critical || event.crit);
  if (step.type === 'seedgrowth') return event.growth > 0;
  return step.key === (event.abilityKey || event.key) && (!step.require || event[step.require] > 0);
}

export function drillSteps(def, binds) {
  const entries = heroAbilityEntries(def);
  return drills[def.key].map(step => {
    const skill = entries.find(entry => entry.ability.key === step.key);
    return { ...step, position:skill?.position, label:skill ? abilityKeyLabel(binds, skill.position) : 'Hit',
      name:skill?.ability.name || 'Basic attack' };
  });
}

export function advanceDrill(steps, progress, hero, events, time) {
  if (progress.done) return progress;
  if (hero.dead) return { at:0 };
  let { at, until } = progress;
  let pending = progress.pending || [];
  if (at && time > until) { at = 0; until = undefined; pending = []; }
  for (const event of events) {
    if ((event.heroId ?? event.fromId) !== hero.id) continue;
    // A player can queue the next action as soon as the game accepts
    // the cast. Every delayed effect must still resolve successfully.
    if (pending.length) pending = pending.filter(i => !matches(steps[i], event, hero));
    const step = steps[at];
    if (step && matches(step, event, hero)) {
      at++;
      until = time + 8;
    } else if (step && at < steps.length - 1 && event.type === 'cast' &&
        step.type !== 'stride' && step.key && event.key === step.key) {
      pending = [...pending,at++];
      until = time + 8;
    }
    if (at === steps.length && !pending.length) return { at, done:true };
  }
  if (at && steps[0].key === 'raven_step') {
    // A slash can succeed without a return. The drill asks for both.
    const feather = hero.spells?.effects?.find(e => e.kind === 'feather' && e.t>0);
    if (!feather) return {at:0};
    until = time + feather.t;
  }
  return pending.length ? { at, until, pending } : { at, until };
}
