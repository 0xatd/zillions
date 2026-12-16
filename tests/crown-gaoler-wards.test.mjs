import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, createBattle, STEP } from '../src/crown/sim.js';
import { dist, walk } from '../src/crown/sim-field.js';

const positions = [
  ['northwest', 11, 13], ['northeast', 69, 13],
  ['west wall', 13, 13], ['east wall', 67, 13],
  ['southwest', 11, 60], ['southeast', 69, 60],
];

for (const [position, x, z] of positions) {
  for (const [phase, kind] of [[1, 'brute'], [2, 'mage']]) {
    test(`Gaoler phase ${phase} at ${position} keeps both guards visible and reachable`, () => {
      const g = createBattle({ id:6, kind:'delve', room:'warden', biome:'dungeon', pattern:4 });
      const boss = g.units.find(u => u.kind === 'boss');
      // Cross the actual health thresholds in order, as if kiting the Gaoler.
      for (const fraction of [.65, .30].slice(0, phase)) {
        Object.assign(boss, { x, z, hp:boss.maxHp * fraction });
        advance(g, STEP);
      }
      assert.equal(boss.phase, phase);
      assert.equal(g.exit.open, false);
      assert.ok(g.structures.find(s => s.id === g.exitGate).hp > 0);
      const guards = g.units.filter(u => u.wardFor === boss.id && u.kind === kind && u.hp > 0);
      assert.equal(guards.length, 2);
      // The exit corridor has free tiles too. Fen must be able to walk to
      // each summon from the entrance while the door is still sealed.
      for (const guard of guards) {
        assert.ok(dist(guard, boss) >= guard.radius + boss.radius, 'A guard must appear clear of the boss');
        const walker = { x:g.hero.x, z:g.hero.z, side:g.hero.side };
        for (let i = 0; i < 500; i++) {
          if (!walk(g, walker, guard, g.hero.speed, STEP)) break;
        }
        assert.ok(dist(walker, guard) < .1, `Fen cannot reach ${kind} at (${guard.x}, ${guard.z})`);
      }
    });
  }
}
