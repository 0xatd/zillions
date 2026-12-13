import { heroAbilityEntries, abilityValue as value } from './hero-abilities.js';
import { SPELL_UPGRADE_KEYS, spellRank } from './hero-spells.js';

const number = n => String(+n.toFixed(2));
const seconds = n => number(n) + 's';
const percent = n => number(n * 100) + '%';
const slow = n => percent(1 - n);

// Read the same arrays as combat. Different heroes improve different pieces
// of the spell. The first two lines fit the small cards, the rest are
// available on the full description.
function scaling(def, a) {
  const fields = [];
  const add = (label, values, format = number) => {
    if (Array.isArray(values)) fields.push({ label, values, format });
  };
  switch (a.key) {
    case 'fiery_soul':
      add('Attack speed', def.fierySoul.attackSpeed, percent);
      add('Move speed', def.fierySoul.moveSpeed, percent);
      break;
    case 'headshot':
      add('Bonus', def.headshot.damage);
      add('Stun', def.headshot.stun, seconds);
      break;
    case 'counter_helix':
      add('Hits to spin', def.counterHelix.attacks);
      add('Damage', def.counterHelix.damage);
      break;
    case 'great_cleave': add('Splash', def.cleave.share, percent); break;
    case 'fracture_rounds': add('Mark', def.fractureDuration, seconds); break;
    case 'extended_supply': add('Extra time', def.reliefExtension, seconds); break;
  }
  add('Heal', a.heal);
  add('Shield', a.shield);
  add('Armor', a.armor || a.mods?.armor, percent);
  add('Attack', a.mods?.damage, percent);
  add('Scouts', a.count);
  add('Range bonus', a.rangeBonus, n => '+' + number(n));
  add('Attack speed', a.attackSpeed, percent);
  add('Summon HP', a.hp);
  add('Damage', a.damage || a.dmg);
  add('Against guards', a.guardDmg);
  add('Bonus', a.fractureBonus);
  add('Crossing', a.crossBandBonus);
  add('Stun', a.stun, seconds);
  add('Freeze', a.freeze, seconds);
  add('Root', a.root, seconds);
  add('Push', a.knock);
  add('Duration', a.duration || a.dur, seconds);
  add('Slow', a.slow, a.key === 'brew' ? percent : slow);
  add('Thorns', a.thorns, percent);
  add('Heal on end', a.endHeal);
  add('Limit', a.limit);
  add(a.key === 'silver_thread' ? 'Extra heal' : 'Bonus', a.bonus);
  add('Cooldown', a.cd, seconds);
  add('Mana', a.mana);
  return fields;
}

function delta({label, values, format}, rank) {
  const before = value(values, rank), after = value(values, rank + 1);
  return before === after ? '' : label + ' ' + format(before) + ' → ' + format(after);
}

export function currentStrength(hero, entry, limit = 2) {
  const { def } = hero, { ability:a, slot } = entry;
  const rank = spellRank(hero, slot);
  // Only describe effect values here. Live costs and timings are already
  // shown separately and may depend on equipment and built-up charges.
  return scaling(def, a).filter(f => !['Cooldown','Mana'].includes(f.label))
    .slice(0,limit).map(({label,values,format}) => {
      const amount = format(value(values, rank));
      const periodic = label === 'Damage' || label === 'Heal';
      const unit = !periodic ? '' : a.spell === 'pulse' ? ' per pulse'
        : ['zone','ward','curse'].includes(a.spell) ? ' per second' : '';
      return label + ' ' + amount + unit;
    });
}

function veteranChanges(game, hero, choice) {
  const { key, rank } = choice;
  const next = { ...hero, upgrades:{ ...hero.upgrades, [key]:rank + 1 } };
  if (key === 'aura') {
    const a = game.heroAuraEffect(hero), b = game.heroAuraEffect(next);
    const fields = [['radius','Radius',number],['armor','Armor',percent],['drain','Drain',number],
      ['slow','Slow',slow],['crit','Crit',percent]];
    return fields.filter(([k]) => a[k] !== b[k]).map(([k,label,f]) =>
      label + ' ' + f(a[k]) + ' → ' + f(b[k]));
  }
  if (key === 'ult') {
    const a = hero.def.ability;
    const details = scaling(hero.def, a).map(f => delta(f,rank)).filter(Boolean);
    const finisher = hero.def.abilities[2];
    return [...details, finisher.name + ' at level ' + finisher.rankLevels[rank + 1],
      ...scaling(hero.def, finisher).map(f => delta(f,rank)).filter(Boolean)];
  }
  const labels = { dmg:'Damage', rof:'Attack speed', range:'Range', regen:'Regen', speed:'Move speed',
    hp:'Health', armor:'Armor', thorns:'Thorns', critChance:'Crit', evadeChance:'Dodge' };
  const mods = hero.def.passives[key === 'passive1' ? 0 : 1].mods;
  const details = Object.entries(mods).map(([k,n]) =>
    labels[k] + ' +' + (['hp','range','regen'].includes(k) ? number(n) : percent(n)));
  if (key === 'passive2') details.push(...scaling(hero.def, hero.def.trait).map(f => delta(f,rank)).filter(Boolean));
  return details;
}

// Order by the visible bar, not by save slot. The four veterans still
// spend points on attributes and traits, so they have their own legend.
export function growthChoices(game, hero, choices) {
  if (hero.def.legacyUpgrades) return choices.map(choice => ({
    ...choice, gains:choice.rank < choice.max ? veteranChanges(game, hero, choice) : [],
  }));
  return heroAbilityEntries(hero.def).map(({ability, slot, position}) => {
    const choice = choices.find(c => c.key === SPELL_UPGRADE_KEYS[slot]);
    return {
      ...choice, position, spell:ability.key,
      gains:scaling(hero.def, ability).map(f => delta(f,choice.rank)).filter(Boolean),
    };
  });
}
