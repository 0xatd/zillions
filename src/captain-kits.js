// Match spells use the same ranks, targeting and saved slots as the rest of
// the roster. Keep the ultimate in slot 2 (the saved "ult" upgrade) and show
// it on R. Unlock a second action before the first long trip back to a post.
function captain(stats, abilities) {
  const levels = [[1, 2, 4], [2, 3, 5], [4, 6, 8], [1, 3, 5]];
  const kit = abilities.map((ab, slot) => ({ ...ab, rankLevels: levels[slot] }));
  return {
    ...stats, aura: null, passives: [], ability: kit[0], abilities: kit, trait: kit[3],
    abilitySlots: [0, 1, 3, 2],
  };
}

const rowan = captain({
  key: 'rowan', name: 'Rowan', icon: '❧', color: 0x347548, trim: 0xe2d581,
  tagline: 'Plant a snare, grow it with thorn shots, then open every flower at once.',
  signatureName: 'Thorn branch',
  hp: 385, dmg: 33, range: 8, rof: 1.05, speed: 4.3, noise: 8,
  levelHp: 35, levelDmg: 4, regen: 2.5, mana: 470, manaRegen: 5.5,
  attackWindup: .2, projectileSpeed: 24, projectileColor: 0xbcfa78,
}, [
  {
    key: 'thorn_seed', name: 'Thorn Seed', icon: '❦', spell: 'seed', target: 'point',
    range: 11, radius: 2.5, delay: .15, duration: 8, root: [1, 1.2, 1.4],
    cd: [6, 5.5, 5], mana: 42, damage: [58, 84, 114], color: 0x91e755,
    desc: 'Thorns strike and root enemies. The patch lives for 8 seconds. Hit enemies inside to grow it.',
  },
  {
    key: 'wild_bloom', name: 'Wild Bloom', icon: '✿', spell: 'bloom', target: 'self',
    radius: 3.2, cd: [9, 8, 7], mana: 52, damage: [52, 74, 99], color: 0xffb895,
    desc: 'Burst around Rowan and every Thorn Seed. Larger patches hit harder. Overlaps hit once.',
  },
  {
    key: 'heartwood', name: 'Heartwood', icon: '♧', spell: 'pulse', target: 'point',
    range: 11, radius: 4.5, duration: 5, delay: .2, interval: 1,
    cd: [34, 30, 26], mana: 105, heal: [22, 30, 38], damage: [17, 24, 32], slow: .62, color: 0xb5f674,
    desc: 'Grow a grove for 5 seconds. Each pulse feeds your patches, heals allies and slows and hurts enemies.',
  },
  {
    key: 'deep_roots', name: 'Deep Roots', icon: '♧', passive: true,
    capacity: 3, growth: .35, bonus: [14, 20, 26],
    desc: 'Each basic hit inside a patch widens it and strengthens Wild Bloom, up to 3 times. A mature patch strikes again.',
  },
]);

const iska = captain({
  key: 'iska', name: 'Iska', icon: '❄', color: 0x336bab, trim: 0xc2f9ff,
  tagline: 'Chill the front line, then break the ice to freeze a whole group.',
  signatureName: 'Ice spindle',
  hp: 330, dmg: 33, range: 8.6, rof: 1, speed: 4.35, noise: 10,
  levelHp: 31, levelDmg: 4.2, regen: 2, mana: 525, manaRegen: 5.6,
  attackWindup: .2, projectileSpeed: 28, projectileColor: 0x99efff,
}, [
  {
    key: 'rime_lance', name: 'Rime Lance', icon: '➶', spell: 'wave', target: 'point',
    range: 13, radius: 1.4, speed: 22, cd: [6.5, 6, 5.5], mana: 48,
    damage: [65, 95, 133], slow: .52, color: 0x81e4ff,
    desc: 'Pierce a line of enemies with an ice spear. Each target takes damage, slows and gains Chill.',
  },
  {
    key: 'ice_break', name: 'Ice Break', icon: '✵', spell: 'blast', target: 'point',
    range: 10, radius: 2.9, delay: .28, cd: [11, 10, 9], mana: 58,
    damage: [45, 63, 82], bonus: [48, 67, 95], freeze: [1.1, 1.35, 1.6], color: 0xc1faff,
    desc: 'Shatter the ground after a brief delay. Consume Chill on each enemy caught to freeze them and deal extra damage.',
  },
  {
    key: 'whiteout', name: 'Whiteout', icon: '❄', spell: 'pulse', target: 'point',
    range: 12, radius: 4.3, delay: .35, duration: 3.2, interval: .8,
    cd: [36, 32, 28], mana: 115, damage: [37, 49, 65], slow: .48, freeze: 1.1, color: 0x70bbff,
    desc: 'Four waves of snow strike 0.8 seconds apart. Each slows, damages and chills enemies. The last freezes chilled enemies.',
  },
  {
    key: 'winter_touch', name: 'Winter Touch', icon: '❅', passive: true,
    duration: [3, 4, 5], slow: [.85, .78, .71],
    desc: 'Basic hits slow enemies briefly and leave Chill for 3, 4 or 5 seconds. Follow with Ice Break.',
  },
]);

const corvin = captain({
  key: 'corvin', name: 'Corvin', icon: '♠', color: 0x403466, trim: 0xbc98fb,
  tagline: 'Dive through a target, land a sharp strike and vanish back to your feather.',
  signatureName: 'Raven talons',
  hp: 395, dmg: 40, range: 1.95, rof: 1.32, speed: 4.85, noise: 7, melee: true,
  levelHp: 37, levelDmg: 5, regen: 2.5, mana: 385, manaRegen: 5,
  attackWindup: .14,
}, [
  {
    key: 'raven_step', name: 'Raven Step', icon: '➤', spell: 'stride', target: 'point', requiresFooting: true, pathStrike: true,
    range: 6.5, radius: 1.25, duration: 3.5, cd: [8, 7, 6], mana: 38,
    damage: [61, 87, 120], color: 0xb794ff,
    desc: 'Dash through enemies along a clear path, cutting each once. A feather marks your starting point for 3.5 seconds.',
  },
  {
    key: 'wing_recall', name: 'Wing Recall', icon: '↶', spell: 'recall', target: 'self',
    radius: 2.7, returnRange: 10, cd: [12, 10, 8], mana: 37,
    damage: [59, 83, 110], color: 0xebc0ff,
    desc: 'Slash around you. If your feather is within 10 tiles along a clear path, dash back to it.',
  },
  {
    key: 'dusk_fall', name: 'Dusk Fall', icon: '☽', spell: 'bolt', target: 'enemy',
    range: 4, delay: .18, cd: [33, 29, 25], mana: 85, damage: [106, 152, 206],
    missing: .35, limit: [110, 145, 180], color: 0xb779ed,
    desc: 'Strike one enemy harder as their health drops. A kill refreshes Raven Step.',
  },
  {
    key: 'sharp_quill', name: 'Sharp Quill', icon: '➚', passive: true,
    duration: 3, bonus: [35, 51, 70],
    desc: 'After a dash, your next basic attack within 3 seconds deals extra damage.',
  },
]);

const torren = captain({
  key: 'torren', name: 'Torren', icon: '♈', color: 0xa3632f, trim: 0xffd68c,
  tagline: 'Charge through a crowd, guard your allies and punish enemies for hitting you.',
  signatureName: 'Bell maul',
  hp: 595, dmg: 45, range: 2, rof: .91, speed: 4.05, noise: 11, melee: true, armor: .08,
  levelHp: 49, levelDmg: 5, regen: 3, mana: 405, manaRegen: 4.6,
  attackWindup: .27,
}, [
  {
    key: 'horn_rush', name: 'Horn Rush', icon: '➠', spell: 'stride', target: 'point', requiresFooting: true, pathStrike: true,
    range: 6, radius: 1.55, cd: [10, 9, 8], mana: 45, damage: [67, 98, 135],
    stun: [.65, .8, .95], color: 0xf1b459,
    desc: 'Charge along a clear path, damaging and stunning every enemy you cross.',
  },
  {
    key: 'iron_fleece', name: 'Iron Fleece', icon: '⬟', spell: 'guard', target: 'self',
    radius: 4.5, duration: 2.5, cd: [14, 12, 10], mana: 52,
    armor: [.19, .23, .27], damage: [38, 54, 75], bonus: [13, 18, 24], capacity: 4, color: 0xfade8a,
    desc: 'Give nearby allies and yourself armor for 2.5 seconds. Then strike around you, harder for each attack you took, up to 4.',
  },
  {
    key: 'bell_quake', name: 'Bell Quake', icon: '♢', spell: 'taunt', target: 'self',
    radius: 4.25, duration: 1.5, armor: .14, cd: [36, 32, 28], mana: 90,
    damage: [119, 164, 219], color: 0xffac52,
    desc: 'Taunt nearby enemies and gain armor for 1.5 seconds. Slam the ground when the bell falls silent.',
  },
  {
    key: 'sure_foot', name: 'Sure Foot', icon: '♈', passive: true,
    armor: [.06, .08, .1], duration: 4, capacity: 3,
    desc: 'Each enemy caught by Horn Rush grants armor for 4 seconds, up to 3 enemies.',
  },
]);

const vesper = captain({
  key: 'vesper', name: 'Vesper', icon: '☾', color: 0x655490, trim: 0xffdbef,
  tagline: 'Weave silver thread with basic hits, then mend a whole group in moonlight.',
  signatureName: 'Silk spindle',
  hp: 345, dmg: 31, range: 8.75, rof: 1.1, speed: 4.5, noise: 8,
  levelHp: 31, levelDmg: 3.8, regen: 2.5, mana: 510, manaRegen: 6,
  attackWindup: .17, projectileSpeed: 26, projectileColor: 0xffdefd,
}, [
  {
    key: 'moon_stitch', name: 'Moon Stitch', icon: '✧', spell: 'blast', target: 'point',
    range: 11, radius: 2.9, delay: .1, cd: [6.5, 6, 5.5], mana: 47, threadDiscount: 6,
    damage: [55, 79, 108], heal: [44, 61, 81], color: 0xfabded,
    desc: 'Mend allies and hurt enemies in a circle. Spend each silver thread for extra healing and 6 less mana.',
  },
  {
    key: 'silk_stream', name: 'Silk Stream', icon: '≋', spell: 'wave', target: 'point',
    range: 13.5, radius: 1.55, speed: 19, cd: [10, 9, 8], mana: 64,
    damage: [57, 84, 115], heal: [46, 65, 88], color: 0xccb8ff,
    desc: 'Send a ribbon through both lines. It mends each ally and wounds each enemy once.',
  },
  {
    key: 'moonwake', name: 'Moonwake', icon: '☽', spell: 'pulse', target: 'point',
    range: 12, radius: 5, duration: 4, interval: 1, delay: .2, cd: [38, 34, 30], mana: 115,
    heal: [38, 53, 69], haste: .18, slow: .64, color: 0xf4dcff,
    desc: 'Call four pulses of moonlight. Each heals and speeds allies while slowing enemies.',
  },
  {
    key: 'silver_thread', name: 'Silver Thread', icon: '⁂', passive: true,
    capacity: 3, bonus: [11, 16, 21],
    desc: 'Each basic hit spins one silver thread, up to 3. Each one adds healing to Moon Stitch and saves 6 mana.',
  },
]);

const kesh = captain({
  key: 'kesh', name: 'Kesh', icon: '♨', color: 0xb83b1f, trim: 0xffbe62,
  tagline: 'Build heat in a melee. Keep it for harder hits or spend it to survive.',
  signatureName: 'Obsidian claws',
  hp: 520, dmg: 41, range: 1.95, rof: 1.08, speed: 4.5, noise: 9, melee: true,
  levelHp: 45, levelDmg: 5, regen: 2.8, mana: 410, manaRegen: 5,
  attackWindup: .18,
}, [
  {
    key: 'cinder_fan', name: 'Cinder Fan', icon: '◢', spell: 'fan', target: 'point',
    range: 5.4, halfAngle: 55, cd: [5.5, 5, 4.5], mana: 35,
    damage: [77, 110, 147], types: { thermal: 1 }, color: 0xff923e,
    desc: 'Breathe a fan of embers. Gain one heat for each enemy caught.',
  },
  {
    key: 'kiln_heart', name: 'Kiln Heart', icon: '♨', spell: 'blast', target: 'self',
    radius: 3.1, cd: [11, 10, 9], mana: 49, heal: [32, 45, 63], damage: [32, 45, 63],
    bonus: [15, 21, 28], types: { thermal: 1 }, color: 0xffcd60,
    desc: 'Spend all heat to heal yourself and scorch nearby enemies. Each heat adds to both effects.',
  },
  {
    key: 'caldera', name: 'Caldera', icon: '◉', spell: 'pulse', target: 'self',
    radius: 3.6, duration: 5, interval: 1, cd: [33, 29, 25], mana: 92,
    damage: [29, 41, 55], types: { thermal: 1 }, color: 0xff6535,
    desc: 'Carry a moving pool of lava for 5 seconds. Each pulse grants one heat and burns nearby enemies.',
  },
  {
    key: 'hot_blood', name: 'Hot Blood', icon: '♨', passive: true,
    capacity: 4, bonus: [3, 4.5, 6],
    desc: 'Basic hits build up to 4 heat. The hotter you get, the harder your basic attacks hit.',
  },
]);

export const CAPTAIN_KITS = { rowan, iska, corvin, torren, vesper, kesh };
