import { abilityKeyLabel } from './keybinds.js';
import { heroAbilityEntries } from './hero-abilities.js';

// Optional practice goals. Watch confirmed simulation events, never clicks.
// A blank cast, an ally's hit or a second hit from one cast cannot replace
// a required attack. The table uses stable ability keys, not English labels.
const cast = (key, hint) => ({ key, type:'cast', hint });
const strike = (key, hint, critical = false) => ({ key, type:'spellhit', hint, critical });
const hit = hint => ({ type:'heroimpact', hint });

export const drills = {
  sniper: [cast('shrapnel','Rain on the guards'), cast('windstep','Step back'), strike('assassinate','Hold still for Hawkeye')],
  alexander: [strike('trueflight','Stagger a rival'), cast('grenade','Vault back'), cast('glass_sight','Extend your reach')],
  tynor: [hit('Mark a foe'), cast('phase_brake','Place Stasis'), strike('faultline','Back up and hit the mark', true)],
  scott: [cast('stonebound','Leap into a crowd'), hit('Fire the primed shot'), cast('hammer','Use Earthfall up close')],
  sven: [strike('storm_hammer','Stun a foe'), cast('warcry','Use Stand Fast'), hit('Strike with your blade')],
  turtle: [cast('bastion','Rush into the fight'), cast('fortify','Draw attacks'), cast('iron_circle','Shield the group')],
  axe: [cast('battle_hunger','Curse a foe'), cast('berserkers_call','Draw the crowd'), strike('culling_blade','Hit a weakened foe')],
  torren: [strike('horn_rush','Rush through a foe'), cast('iron_fleece','Brace for hits'), cast('bell_quake','Call the crowd to you')],
  danny: [cast('weave','Slip through the line'), cast('nightthorn','Break cover with a curse'), strike('briar_snare','Land Briar Snare')],
  corvin: [
    { ...cast('raven_step','Dive into the wave'), type:'stride' },
    { ...hit('Land the empowered hit'), empowered:'sharp_quill' },
    { ...cast('wing_recall','Return to the feather'), type:'stride' },
  ],
  kesh: [strike('cinder_fan','Hit a foe to build heat'), cast('caldera','Carry lava into melee'), cast('kiln_heart','Spend the heat')],
  tiger: [cast('dread_well','Group the guards'), cast('stillpoint','Stun the group'), strike('rift_lance','Hit them with Rift Lance')],
  lina: [cast('light_strike_array','Set a Sun Seal'), strike('dragon_slave','Hit with Wildfire'), cast('laguna_blade','Finish with Skyfire')],
  iska: [strike('rime_lance','Chill a foe'), strike('ice_break','Freeze a chilled foe', true)],
  rowan: [cast('thorn_seed','Plant beneath a foe'), hit('Grow the patch'), strike('wild_bloom','Land Wild Bloom')],
  nightshed: [strike('phase_brake','Roll the tide at a foe'), strike('faultline','Burst a venom mark', true)],
  draco: [cast('relief_column','Call in scouts'), cast('relay_field','Bless the wave'), cast('relay_step','Move to friendly ground')],
  aaron: [cast('summon','Call a sentinel'), cast('still_ward','Set a ward nearby'), cast('mending_pulse','Mend your allies')],
  john: [cast('brew','Spill Reprieve'), hit('Strike from the puddle'), cast('barrel_roll','Roll a keg through the fight')],
  vesper: [hit('Spin a thread'), cast('moon_stitch','Spend the thread'), cast('silk_stream','Aim across both teams')],
};

function matches(step, event, hero) {
  if (event.type !== step.type || (event.heroId ?? event.fromId) !== hero.id) return false;
  if (step.type === 'heroimpact') return event.damage > 0 && (!step.empowered || step.empowered === event.empowered);
  if (step.type === 'spellhit') return step.key === event.abilityKey && event.damage > 0 && (!step.critical || event.crit);
  return step.key === event.key;
}

export function drillSteps(def, binds) {
  const entries = heroAbilityEntries(def);
  return drills[def.key].map(step => {
    const skill = entries.find(entry => entry.ability.key === step.key);
    return { ...step, label:skill ? abilityKeyLabel(binds, skill.position) : 'Hit',
      name:skill?.ability.name || 'Basic attack' };
  });
}

export function advanceDrill(steps, progress, hero, events, time) {
  if (progress.done) return progress;
  if (hero.dead) return { at:0 };
  let { at, until } = progress;
  if (at && time > until) { at = 0; until = undefined; }
  for (const event of events) {
    if (matches(steps[at], event, hero)) {
      at++;
      if (at === steps.length) return { at, done:true };
      until = time + 8;
    } else if (at && steps[0].type !== 'heroimpact' && matches(steps[0], event, hero)) {
      // An opening spell can be deliberately restarted before time runs out.
      at = 1;
      until = time + 8;
    }
  }
  if (at && steps[0].key === 'raven_step') {
    // A slash can succeed without a return. The drill asks for both.
    const feather = hero.spells?.effects?.find(e => e.kind === 'feather' && e.t>0);
    if (!feather) return {at:0};
    until = time + feather.t;
  }
  return { at, until };
}
