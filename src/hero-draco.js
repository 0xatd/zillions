// Draco commands the front through short-lived reinforcements and field relays.
export const DRACO_KIT = {
  key: 'draco', name: 'Draco', icon: '◈', color: 0x467e79, trim: 0x98f6dc,
  tagline: 'Reinforce an exposed lane and redeploy across the map to a foothold your army holds.',
  hp: 400, dmg: 32, range: 8, rof: 0.95, speed: 4.5, noise: 12,
  levelHp: 36, levelDmg: 4, regen: 2.4, mana: 480, manaRegen: 5,
  attackWindup: 0.23, projectileSpeed: 23, projectileColor: 0x89eadb,
  reliefExtension: [3, 5, 8],
  aura: null, passives: [],
  abilities: [
    {
      key: 'relay_field', name: 'Relay Field', icon: '✧', spell: 'ward', target: 'point',
      cd: [15, 14, 12], mana: 55, range: 12, radius: 3.1,
      duration: 6, heal: [9, 13, 17], slow: 0.72, color: 0x69e6d2,
      desc: 'Create a six-second field that heals allies and slows enemies passing through it.',
    },
    {
      key: 'relief_column', name: 'Relief Column', icon: '▤', spell: 'reinforce', target: 'point',
      requiresFooting: true, cd: [32, 30, 28], mana: 95, range: 15, radius: 2.2,
      delay: 0.55, duration: 22, count: [2, 2, 3], color: 0x69e6d2,
      desc: 'Drop temporary rifle scouts on visible, open ground. One squad per Draco holds the drop under Defend or advances together under Push Lanes.',
    },
    {
      key: 'relay_step', name: 'Relay Step', icon: '↗', spell: 'redeploy', target: 'point',
      requiresFooting: true, cd: [32, 28, 24], mana: 90, range: 18, friendlyRelay: true, radius: 1.6,
      delay: 0.65, channel: true, color: 0x69e6d2,
      desc: 'Channel to visible open ground nearby, or jump across the map to a friendly Keep or outpost. Moving or being stunned interrupts the relay.',
    },
    { key: 'extended_supply', name: 'Extended Supply', icon: '▣', passive: true,
      desc: 'Relief Column scouts stay in the field for an additional 3, 5, or 8 seconds.' },
  ],
};
DRACO_KIT.ability = DRACO_KIT.abilities[0];
