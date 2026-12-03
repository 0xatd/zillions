import { BUILDER_CATEGORY } from './builder-planner.js';

// The command row. Keys 1–4 are the four kinds of work the crew will choose.
// Key 5 approves ground (a client tool, not an order). 0 remains Balanced.
export const BUILDER_FOCUS = Object.freeze({
  economy: { key: '1', label: 'Economy', kinds: [...BUILDER_CATEGORY.economy.kinds] },
  defense: { key: '2', label: 'Defense', kinds: [...BUILDER_CATEGORY.defense.kinds] },
  troops: { key: '3', label: 'Troops', kinds: [...BUILDER_CATEGORY.troops.kinds] },
  workshop: { key: '4', label: 'Workshop', kinds: [...BUILDER_CATEGORY.workshop.kinds] },
});

// Legacy names stay valid commands so an old save or replay still parses.
// The planner maps them onto the four categories above.
export const BUILDER_ORDERS = Object.freeze({
  develop: 'Balanced',
  ...Object.fromEntries(Object.entries(BUILDER_FOCUS).map(([order, focus]) => [order, focus.label])),
  maintain: 'Maintain',
  expand: 'Expand',
  fortify: 'Fortify',
  prosper: 'Prosper',
  mobilize: 'Mobilize',
  keep: 'Keep',
  houses: 'Houses',
  farms: 'Farms',
  industry: 'Industry',
  camps: 'Military',
  towers: 'Towers',
  walls: 'Walls & gates',
  support: 'Support',
  outposts: 'Outposts',
});
