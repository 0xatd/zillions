import assert from 'node:assert/strict';
import test from 'node:test';
import { CONQUEST_ID, SIM_DT, levelById } from '../src/config.js';
import { atHomeKeep } from '../src/conquest.js';
import { Game } from '../src/game.js';
import { commandLaneComputer } from '../src/lane-computer.js';
import { stateHash } from '../src/lockstep-hash.js';
import { TerrainField } from '../src/terrain.js';

const level = levelById(CONQUEST_ID);
function start(roster, difficulty = 'normal', snap = null) {
  return new Game(new TerrainField(level.seed, level.theme, level), difficulty,
    roster, snap, level.id, 'campaign', { rngSeed:649576624 });
}
const copy = g => start(g.heroKeys, g.diffKey, JSON.parse(JSON.stringify(g.snapshot())));

test('a retreating captain guards the gate until healed before resuming a siege on either side', () => {
  for (const seat of [1, 2]) {
    const roster = ['sniper', 'aaron', 'scott', 'draco'];
    roster[seat] = { k:'sven', computer:'normal' };
    const g = start(roster);
    for (const post of g.conquest.sites) post.owner = seat >> 1;
    const keep = g.hqFor(seat), hero = g.heroes[seat];
    const x = keep.cx + (seat < 2 ? 5 : -5);
    const z = keep.cz;
    g._damageUnit(hero, hero.maxHp * .8);
    Object.assign(hero, { x, z });
    g.exec({ t:'horder', p:seat, k:'move', x, z });
    const hurt = hero.hp;
    commandLaneComputer(g, seat);
    assert.equal(hero.raidSeat, null, 'a retreat must not turn into a siege under the tower');
    assert.equal(hero.hp, hurt, 'no free healing');
    for (let tick = 0; tick < 60; tick++) g.update(SIM_DT);
    const restored = copy(g);
    for (const match of [g, restored]) {
      const captain = match.heroes[seat];
      for (let tick = 0; tick < 450 && captain.raidSeat == null; tick++) {
        assert.ok(atHomeKeep(match, captain, seat));
        match.update(SIM_DT);
      }
      assert.equal(captain.raidSeat, seat < 2 ? 2 : 0);
      assert.ok(captain.hp >= captain.maxHp * .6, 'let the normal Keep recovery run');
    }
    assert.equal(stateHash(g), stateHash(restored));
  }
});

test('a recovering captain answers a human call once out of critical health', () => {
  const g = start(['sniper', { k:'sven', computer:'normal' }, 'scott', 'danny']);
  const h = g.heroes[1], home = g.hqFor(1), post = g.conquest.sites[2];
  Object.assign(h, { x:home.cx + 5, z:home.cz, hp:h.maxHp * .18 });
  g.exec({ t:'callPost', p:0, site:post.id });
  commandLaneComputer(g, 1);
  assert.ok(!g.conquest.pings[0].ack);
  assert.notEqual(h.orderX, post.x);
  h.hp = h.maxHp * .5;
  commandLaneComputer(g, 1);
  assert.equal(g.conquest.pings[0].ack, true);
  assert.deepEqual([h.orderX, h.orderZ], [post.x, post.z]);
  assert.equal(g.heroes[0].orderX, null);
});
