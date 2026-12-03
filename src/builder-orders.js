export const BUILDER_FOCUS = Object.freeze({
  keep: { key: '1', label: 'Keep', kinds: ['hq'] },
  houses: { key: '2', label: 'Houses', kinds: ['house'] },
  farms: { key: '3', label: 'Farms', kinds: ['farm'] },
  industry: { key: '4', label: 'Industry', kinds: ['mill', 'mine', 'kiln'] },
  camps: { key: '5', label: 'Military', kinds: ['camp_militia', 'camp_ranger', 'camp_sniper', 'motor_pool', 'airfield'] },
  towers: { key: '6', label: 'Towers', kinds: ['tower'] },
  walls: { key: '7', label: 'Walls & gates', kinds: ['wall'] },
  support: { key: '8', label: 'Support', kinds: ['workshop', 'hero_forge'] },
  outposts: { key: '9', label: 'Outposts', kinds: ['outpost'] },
});

export const BUILDER_ORDERS = Object.freeze({
  develop: 'Balanced',
  ...Object.fromEntries(Object.entries(BUILDER_FOCUS).map(([order, focus]) => [order, focus.label])),
  maintain: 'Maintain',
  expand: 'Expand',
  fortify: 'Fortify',
  prosper: 'Prosper',
  mobilize: 'Mobilize',
});
