import { abilityValue } from './hero-abilities.js';
import { faultlineMarks } from './faultline-marks.js';
import { recallBlock } from './wing-recall.js';
import { spellRank } from './hero-spells.js';

// Derived from the snapshot, including while paused or watching a replay.
// Leaving a stance or expiring the last stack removes the corner badge.
export function spellCounter(hero, { slot, ability: a }, game) {
  const s = hero.spells || {}, effects = s.effects || [];
  const stacks = (value, max, name) => {
    const count = Math.min(max, value || 0);
    const badge = count + '/' + max;
    return { badge, text:badge + ' ' + name, full:count === max };
  };
  const time = (remaining, name, full = true) => {
    if (!(remaining > 0)) return null;
    const badge = Math.ceil(remaining) + 's';
    return { badge, text:name + ' · ' + badge, full };
  };
  if (hero.dead) return null;
  if (!slot && hero.def.essenceCapacity) return stacks(s.essence, hero.def.essenceCapacity, 'essence');
  switch (a.key) {
    case 'faultline': {
      const marks = faultlineMarks(game, hero, a);
      if (!marks.length) return null;
      if (!marks.some(m => m.crossed)) {
        return { badge:'◇', full:false, mode:'Marked', text:'Cross the 4 or 7 range line for extra damage' };
      }
      const bonus = abilityValue(a.crossBandBonus, spellRank(hero, slot));
      return { badge:'+' + bonus, full:true, mode:'Crossed', text:'+' + bonus + ' damage on double-ring marks' };
    }
    case 'fiery_soul': {
      const counter = stacks(s.soul, 7, 'embers');
      if (s.soul && s.soulT > 0) counter.text += ' · ' + Math.ceil(s.soulT) + 's left';
      return counter;
    }
    case 'counter_helix':
      return time(s.helixCd, 'Recharging', false) ||
        stacks(s.helixHits, abilityValue(hero.def.counterHelix.attacks, spellRank(hero, slot)), 'hits taken');
    case 'deep_roots': {
      let growth = 0;
      for (const e of effects) if (e.kind === 'seed') growth = Math.max(growth, e.growth || 0);
      return stacks(growth, a.capacity, 'growth on largest patch');
    }
    case 'hot_blood': return stacks(s.heat, a.capacity, 'heat');
    case 'silver_thread': return stacks(s.thread, a.capacity, 'thread');
    case 'sharp_quill': return time(s.quillT, 'Empowered attack');
    case 'wing_recall': {
      const feather = effects.find(e => e.kind === 'feather' && e.t > 0);
      if (!feather || !game) return time(feather?.t, 'Return window');
      const block = recallBlock(game,hero,a,feather);
      const badge = time(feather.t, block ? 'Slash only · ' + block : 'Return to feather', !block);
      return { ...badge, mode:block ? 'Slash only' : 'Return', block };
    }
    case 'sure_foot': {
      const armor = hero.spellBuffs?.['sure_foot:' + hero.id]?.mods?.armor;
      return stacks(Math.round((armor || 0) / abilityValue(a.armor, spellRank(hero, slot))), a.capacity, 'armor stacks');
    }
    case 'iron_fleece': {
      const guard = effects.find(e => e.kind === 'guard');
      return guard && stacks(guard.counters, guard.capacity, 'hits absorbed');
    }
    case 'fault_charge': return time(s.faultT, 'Empowered attack');
    case 'ambush': return time(s.ambushT, 'Empowered attack');
    case 'shell_guard': return time(s.shellT, 'Recharging', false);
    case 'second_wind': return stacks(s.brewHits, 3, 'hits');
    default: return null;
  }
}
