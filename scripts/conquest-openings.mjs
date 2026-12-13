// Opening symmetry, not match win rate. All four seats issue one attack-move
// at frame zero. No bots, spells or scripted follow-up. Include stalled duels
// in their own column so an undecided fight never counts as a win.
//   node scripts/conquest-openings.mjs [--all] [123456 3 808807 609222]
import { CONQUEST_ID, HEROES, SIM_DT, levelById } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { POSTS } from '../src/lane-conquest.js';
import { unitSeat } from '../src/castle-rival-combat.js';

const args = process.argv.slice(2);
const seeds = args.filter(arg => arg !== '--all').map(Number);
if (seeds.some(seed => (seed >>> 0) !== seed)) throw Error('Expected unsigned 32-bit match seeds');
if (!seeds.length) seeds.push(123456, 3, 808807, 609222);
const level = levelById(CONQUEST_ID);
const heroes = Object.keys(HEROES);
// Sample three distinct partners per captain. --all includes every ordered
// pair of distinct heroes. Opponents always have the same pair, in order.
const offsets = args.includes('--all') ? heroes.slice(1).map((_, i) => i + 1) : [1, 3, 5];
const limit = 40 / SIM_DT;

function duel(a, b, seed, lane) {
  const map = new TerrainField(level.seed, level.theme, level);
  const game = new Game(map, 'normal', [a, b, a, b], null, level.id, 'campaign', { rngSeed: seed });
  const post = game.conquest.sites[lane];
  const guards = game.zombies.filter(z => post.guardIds.includes(z.id));
  for (let p = 0; p < 4; p++) game.exec({ t: 'horder', k: 'attack', p, x: post.x, z: post.z });
  let targeted = null;
  while (game.steps < limit && !game.over && post.owner === null) {
    game.update(SIM_DT);
    if (targeted === null) {
      const first = guards.find(guard => guard.targetU);
      if (first) targeted = unitSeat(game, first.targetU) >> 1;
    }
  }
  return { owner: post.owner, targeted };
}

const rows = [];
for (const [lane, post] of POSTS.entries()) {
  for (const seed of seeds) {
    const counts = [0, 0, 0], draws = [0, 0, 0];
    for (const [i, hero] of heroes.entries()) {
      for (const offset of offsets) {
        const partner = heroes[(i + offset) % heroes.length];
        const { owner, targeted } = duel(hero, partner, seed, lane);
        counts[owner ?? 2]++;
        draws[targeted ?? 2]++;
      }
    }
    const [west, east, undecided] = counts;
    rows.push({ post: post.name, seed, west, east, undecided, targetedWest: draws[0], targetedEast: draws[1] });
    console.log(post.name, seed, { west, east, undecided });
  }
}

console.log('First capture by 40s, matched teams');
console.log('Gap in percentage points among decisive captures. Targeted counts use the first guard to lock on.');
console.table(POSTS.map(({ name }) => {
  const totals = { post: name, west: 0, east: 0, undecided: 0, targetedWest: 0, targetedEast: 0 };
  for (const row of rows.filter(row => row.post === name)) {
    for (const key of ['west', 'east', 'undecided', 'targetedWest', 'targetedEast']) totals[key] += row[key];
  }
  const decided = totals.west + totals.east;
  return { ...totals, gap: decided ? (100 * Math.abs(totals.west - totals.east) / decided).toFixed(2) : null };
}));
