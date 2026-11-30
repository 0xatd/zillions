// The first ten minutes: a brand-new player claims the town and the coach
// says "click a Tower or Militia Camp foundation, then Build". That order
// must be payable. Every town costs KEEP_PRICE, so the landing purse carries
// that much extra — after the claim a player holds exactly the gold the
// level was tuned around, and that has to cover the priciest opening.
// https://github.com/0xatd/zillions — see src/claim.js and the first siege
// "choose your opening" state in src/game.js.
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { LEVELS, PLOT_KINDS, TILE } from '../src/config.js';
import { KEEP_PRICE, CLAIM_SECONDS } from '../src/claim.js';

const OPENINGS = ['house', 'farm', 'tower', 'camp_militia'];
const priciestOpening = Math.max(...OPENINGS.map((kind) => PLOT_KINDS[kind].tiers[0].cost));
assert.ok(priciestOpening > 0, 'opening prices come from config');

// Same synthetic lane the first-siege check uses: one town in the middle of
// an open field, three hives around it.
function lane(level) {
  const size = level.size || 160;
  const tiles = new Uint8Array(size * size).fill(TILE.GRASS);
  const ring = (count, radius) => Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2;
    return [Math.round(size / 2 + Math.cos(angle) * radius), Math.round(size / 2 + Math.sin(angle) * radius)];
  });
  return {
    size, seed: level.seed, tiles,
    sites: [{ x: size / 2, z: size / 2, name: 'Old Crossroads' }],
    nestSpots: ring(level.nests || 3, size * 0.34),
    nodeSpots: ring(8, size * 0.22).map(([x, z], i) => ({ x, z, name: `Node ${i + 1}`, kind: 'clearing' })),
    isBuildable: (x, z) => x >= 0 && z >= 0 && x < size && z < size,
    isWalkable: (x, z) => x >= 0 && z >= 0 && x < size && z < size,
  };
}

// Settle a claim the way the game does: hero on the ground, order given,
// held for CLAIM_SECONDS.
function claim(game, siteIdx = 0) {
  const site = game.map.sites[siteIdx];
  const hero = game.heroes[0];
  hero.x = site.x; hero.z = site.z;
  game.claimTown(siteIdx, 0);
  game._updateClaims(CLAIM_SECONDS + 0.05);
}

for (const level of LEVELS) {
  const tuned = level.economy?.startGold ?? 58;
  for (const diff of ['casual', 'normal', 'brutal']) {
    const game = new Game(lane(level), diff, 'alexander', null, level.id, 'campaign');
    assert.equal(game.gold, tuned + KEEP_PRICE, `${level.name}/${diff}: the landing purse carries the Keep's price`);
    assert.equal(game.economy.startGold, tuned + KEEP_PRICE, `${level.name}/${diff}: economy.startGold is the landing purse`);
    claim(game);
    assert.equal(game.phase, 'live', `${level.name}/${diff}: the claim settled`);
    assert.equal(game.gold, tuned, `${level.name}/${diff}: after the claim the purse is the tuned budget`);
    assert.ok(game.gold >= priciestOpening,
      `${level.name}/${diff}: ${game.gold} gold after the claim must cover the ${priciestOpening}-gold opening the coach points at`);

    // Every opening the first siege advertises is a real, payable plot.
    for (const kind of OPENINGS) {
      const plot = game.plots.find((p) => p.kind === kind && p.tier === 0);
      assert.ok(plot, `${level.name}: a ${kind} plot exists`);
      const def = game.tierDef(plot, 1);
      assert.ok(def && def.cost <= game.gold, `${level.name}: ${PLOT_KINDS[kind].name} (${def?.cost}) is affordable right after the claim`);
    }
  }
}

// The coach's first build order is satisfiable on level 1 through the real
// build path, not just on paper: pick the Militia Camp and raise it.
const first = LEVELS[0];
const game = new Game(lane(first), 'normal', 'alexander', null, first.id, 'campaign');
claim(game);
const camp = game.plots.find((p) => p.kind === 'camp_militia' && p.tier === 0);
const before = game.gold;
const action = game.plotAction(camp);
assert.equal(action?.mode, 'build', 'the Militia Camp offers a build order');
assert.equal(game.beginWork(camp, action, { owner: 'hero' }), true, 'the Militia Camp opening can be paid for immediately');
assert.equal(game.gold, before - action.cost, 'the opening was paid for');
game._finishWork(camp);
assert.equal(game.firstSiege.stage, 'warning', 'choosing the opening starts the first siege');

console.log(`opening-budget-check: ${LEVELS.length} levels x 3 difficulties, priciest opening ${priciestOpening} gold, purse after claim = tuned budget`);
