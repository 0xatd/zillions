import test from 'node:test';
import assert from 'node:assert/strict';
import { CASTLE_FLAGSHIP_ID, enableLocalCastleTrial, levelById, SIM_DT } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { tickOccupation } from '../src/castle-occupation.js';
import { stateHash } from '../src/lockstep-hash.js';
import { setFogViewer } from '../src/fog-of-war.js';
import { applySpellAttackImpact, combatTarget } from '../src/hero-spells.js';
import { unitBuffMod } from '../src/combat-buffs.js';

enableLocalCastleTrial();
const level = levelById(CASTLE_FLAGSHIP_ID);
const map = new TerrainField(level.seed, level.theme, { size: level.size, nests: 0 });
const party = ['sniper', 'tynor', 'draco', 'sniper'].map((k, p) => ({ k, team: p >> 1 }));
const make = (snap = null) => new Game(map, 'normal', party, snap, level.id, 'battle-or-ally', { rngSeed: 428 });
const sites = ['P01', 'P13', 'P14', 'played-SW'].map(id => map.sites.find(s => s.referenceId === id));
const field = map.sites.find(s => s.referenceId === 'P08');
const place = (unit, site = field, dx = 0) => Object.assign(unit, { x: site.x + dx, z: site.z + 3 });

let initial;
function skirmish() {
  if (initial) return make(initial);
  const game = make();
  game.zombies = [];
  for (const [p, h] of game.heroes.entries()) place(h, sites[p]);
  tickOccupation(game, 15);
  for (const [p, h] of game.heroes.entries()) {
    assert.ok(game.hqFor(p));
    game.exec({ t: 'hhalt', k: p ? 'stop' : 'hold', p });
  }
  place(game.heroes[0]);
  place(game.heroes[2], field, 4);
  initial = game.snapshot();
  return game;
}

function tick(game, count = 1) {
  for (let i = 0; i < count; i++) {
    game.steps++;
    game.time += SIM_DT;
    game._updateUnits(SIM_DT);
    game._updateHero(SIM_DT);
    game._cleanup();
  }
}

const attack = (game, enemy) => game.exec({ t: 'horder', p: 0, k: 'attack', x: enemy.x, z: enemy.z, id: enemy.id });
const focus = (game, enemy) => game.exec({ t: 'focus', p: 0, id: enemy.id });

test('a chosen hero wins over closer troops and horde contacts, and interrupted shots do not land', () => {
  const g = skirmish();
  const [hero, ally, rival, other] = g.heroes;
  place(other, field, 2);
  const zombie = g._spawnZombie('walker', hero.x + 1, hero.z, true, false);
  tick(g);
  assert.equal(hero.attack.id, other.id);
  focus(g, rival);
  assert.equal(hero.attack, null);
  tick(g);
  assert.equal(hero.attack.id, rival.id);
  assert.equal(rival.hp, rival.maxHp);
  focus(g, ally);
  assert.equal(hero.focusId, rival.id);
  focus(g, zombie);
  tick(g);
  assert.equal(hero.attack.id, zombie.id, 'a rival may not steal a horde focus');
  attack(g, rival);
  tick(g);
  assert.equal(hero.attack.id, rival.id);
  g.exec({ t: 'hdir', p: 0, x: -1, z: 0 });
  tick(g, 12);
  assert.equal(hero.attack, null);
  assert.equal(hero.focusId, null);
  assert.equal(rival.hp, rival.maxHp);
  assert.equal(other.hp, other.maxHp);
  assert.equal(zombie.hp, zombie.maxHp);
});

test('rival windup, release, kiting and replay stay on the same attack clock in a four-seat game', () => {
  const g = skirmish();
  const [hero, , rival] = g.heroes;
  for (let i = 0; i < 9; i++) {
    attack(g, rival);
    tick(g);
  }
  assert.equal(hero.attackShots[0]?.rival, true);
  assert.equal(rival.hp, rival.maxHp);
  g.exec({ t: 'horder', p: 0, k: 'move', x: hero.x - 4, z: hero.z });
  const copy = make(g.snapshot());
  const peace = make(g.snapshot());
  peace.castleRelations.sides[2] = 0;
  tick(g, 12);
  tick(copy, 12);
  tick(peace, 12);
  assert.equal(peace.heroes[2].hp, rival.maxHp);
  assert.ok(rival.hp < rival.maxHp);
  assert.equal(g.events.filter(e => e.type === 'heroimpact' && e.fromId === hero.id).length, 1);
  assert.equal(stateHash(copy), stateHash(g));
  applySpellAttackImpact(g, rival, { stun: .1 }, hero.x, hero.z, hero);
  assert.ok(unitBuffMod(rival, 'stun'));
  tick(g, 5);
  assert.equal(unitBuffMod(rival, 'stun'), 0);
  assert.equal(rival.stunT, undefined, 'hero must not retain a permanent zombie stun');
});

test('pursuit borrows team vision, ends on lost contact, and never uses the local spectator camera', () => {
  const g = skirmish();
  const [hero, ally, rival, other] = g.heroes;
  place(other, field, 2);
  place(rival, field, -23);
  setFogViewer(g, 2);
  assert.equal(combatTarget(g, hero, rival.id), null);
  attack(g, rival);
  assert.equal(hero.orderId, null);
  assert.equal(hero.orderKind, 'hold');
  place(ally, field, -22);
  attack(g, rival);
  assert.equal(hero.orderId, rival.id);
  const start = hero.x;
  tick(g, 4);
  assert.ok(hero.x < start);
  assert.equal(hero.attack, null);
  assert.equal(hero.focusId, rival.id);
  place(ally, sites[1]);
  tick(g);
  assert.equal(hero.orderId, null);
  assert.equal(hero.focusId, null);
  assert.equal(hero.orderX, null);
  place(rival, field, 3);
  attack(g, rival);
  g.castleRelations.sides[2] = 0;
  tick(g);
  assert.equal(hero.orderId, null);
  assert.equal(g.canFocusEnemy(hero, rival), false);
  assert.equal(other.hp, other.maxHp);
});

test('attack-move pauses for a rival and resumes on the original line', () => {
  const g = skirmish();
  const [hero, , rival] = g.heroes;
  const start = hero.x;
  g.exec({ t: 'horder', p: 0, k: 'attack', x: start + 8, z: hero.z });
  tick(g, 4);
  assert.equal(hero.x, start);
  assert.equal(hero.attack?.id, rival.id);
  place(rival, sites[2]);
  tick(g, 4);
  assert.ok(hero.x > start);
  assert.equal(hero.orderX, start + 8);
});

test('a selected troop can focus a rival hero without firing on a closer rival', () => {
  const g = skirmish();
  const [hero, , rival, other] = g.heroes;
  g.exec({ t: 'hhalt', k: 'stop', p: 0 });
  place(other, field, 1);
  const troop = g._spawnUnit('soldier', hero.x, hero.z, null, 0);
  troop.cooldown = 0;
  g.exec({ t: 'uorder', k: 'attack', p: 0, ids: [troop.id], x: rival.x, z: rival.z, id: rival.id });
  tick(g);
  assert.equal(troop.focusId, rival.id);
  assert.ok(rival.hp < rival.maxHp);
  assert.equal(other.hp, other.maxHp);
  g.castleRelations.sides[2] = 0;
  tick(g);
  assert.equal(troop.focusId, null);
});

test('Conquest wave rewards need a nearby living enemy, and never apply to summons or friends', () => {
  const g = skirmish();
  g.level = { ...g.level, conquest: true };
  const [hero, ally, rival] = g.heroes;
  const gold = g.goldFor(0);
  const wave = (key, owner, temp = false) => {
    const unit = g._spawnUnit(key, hero.x, hero.z, null, owner);
    unit.temp = temp;
    g._damageUnit(unit, 1e5, null, hero);
  };
  wave('soldier', 2);
  wave('ranger', 2, true);
  assert.equal(hero.xp, 12);
  assert.equal(g.goldFor(0), gold + 2);
  assert.equal(rival.xp, 0);
  assert.equal(ally.xp, 0);
  place(ally);
  wave('ranger', 2);
  assert.equal(hero.xp, 24);
  assert.equal(ally.xp, 12);
  assert.equal(rival.xp, 0);
});

test('recent hero damage pays one kill and one assist, survives reconnect, and resists repeated deaths', () => {
  const g = skirmish();
  const [hero, ally, rival] = g.heroes;
  g._damageUnit(rival, 10, null, ally);
  const copy = make(g.snapshot());
  assert.equal(stateHash(g), stateHash(copy));
  const before = stateHash(copy);
  copy.heroes[2].heroHits[1]++;
  assert.notEqual(stateHash(copy), before);
  copy.heroes[2].heroHits[1]--;
  for (const sim of [g, copy]) {
    sim._damageUnit(sim.heroes[2], 1e5, null, sim.heroes[0]);
    sim._damageUnit(sim.heroes[2], 1e5, null, sim.heroes[0]);
    sim._cleanup();
  }
  assert.equal(stateHash(copy), stateHash(g));
  assert.deepEqual([hero.xp, hero.heroKills, ally.xp, ally.heroAssists, rival.heroDeaths], [24, 1, 12, 1, 1]);
  assert.deepEqual(g.events.find(e => e.type === 'heroElimination'),
    { type: 'heroElimination', player: 0, victim: 2, assists: [1], xp: 24, assistXp: [12] });
  const restored = make(g.snapshot());
  assert.equal(stateHash(restored), stateHash(g));
  const revived = restored.heroes[2];
  restored._updateHeroOne(revived, 20);
  restored._damageUnit(revived, 1e5, null, restored.heroes[1]);
  assert.equal(restored.heroes[1].xp, 12, 'switching last hitter cannot farm the victim');
  assert.equal(restored.heroes[1].heroKills, 1);
  assert.equal(restored.heroes[0].heroAssists, 0, 'previous-life damage cannot assist');
});

test('no XP for absorbed hits, stale assists, friendly fire, environmental damage or distant armies', () => {
  const g = skirmish();
  const [hero, ally, rival, other] = g.heroes;
  rival.shieldHp = 20;
  g._damageUnit(rival, 10, null, hero);
  g._damageUnit(rival, 11, null, ally);
  g.steps += 9 / SIM_DT;
  g._damageUnit(rival, 1e5, null, g.hqFor(0));
  assert.equal(hero.heroKills, 1);
  assert.equal(ally.heroAssists, 0);
  g._damageUnit(other, 1e5);
  g._damageUnit(ally, 1e5, null, hero);
  assert.equal(hero.heroKills, 1);
  assert.equal(g.heroes.reduce((n, h) => n + h.xp, 0), 0);
});

test('scouts do not revive inside another side’s Keep before founding', () => {
  const g = make();
  g.zombies = [];
  const [hero, , rival] = g.heroes;
  place(rival, sites[2]);
  tickOccupation(g, 15);
  const keep = g.hqFor(2);
  assert.ok(keep);
  assert.equal(g.hqFor(0), null);
  place(hero, sites[2], 1);
  attack(g, rival);
  assert.equal(hero.orderId, null);
  g._damageUnit(hero, 1e5);
  g._cleanup();
  g._updateHeroOne(hero, 20);
  assert.ok(!hero.dead && g._safeTile(hero.x, hero.z));
  assert.ok(Math.hypot(hero.x - keep.cx, hero.z - keep.cz) >= 18);
});
