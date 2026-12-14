import assert from 'node:assert/strict';
import test from 'node:test';
import { CONQUEST_ID, DODGE_TIME, SIM_DT, levelById } from '../src/config.js';
import { fieldTeam } from '../src/briarford.js';
import { applyUnitBuff } from '../src/combat-buffs.js';
import { Game } from '../src/game.js';
import { stateHash } from '../src/lockstep-hash.js';
import { guestCommand } from '../src/multiplayer-command.js';
import { hostWindowCommands } from '../src/multiplayer-windows.js';
import { buildShareReplay, replayShare } from '../src/share-replay.js';
import { TerrainField } from '../src/terrain.js';

const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed, level.theme, level);
const newMatch = (party, snapshot = null) => new Game(map, 'normal', party,
  snapshot, level.id, 'campaign', { rngSeed:124 });
const rollTicks = Math.ceil(DODGE_TIME / SIM_DT);
const tick = (g, n = 1) => { for (let i = 0; i < n; i++) g.update(SIM_DT); };
const move = (x, z) => ({ t:'horder', k:'move', x, z });
const dodge = (x = 0, z = 0) => ({ t:'dodge', x, z });

function road(key = 'sniper') {
  const g = newMatch([key, 'alexander', 'vesper', 'turtle']);
  g.units = g.heroes.slice();
  g.zombies = [];
  for (let p = 0; p < 4; p++) g.exec({ t:'hhalt', k:'stop', p });
  Object.assign(g.hero, { x:30, z:40.5, facing:Math.PI / 2, cooldown:0 });
  return g;
}

test('a short Move takes a measured final stride, even when faster than the click', () => {
  for (const key of ['sniper', 'turtle', 'vesper']) {
    const g = road(key), h = g.hero;
    g.exec({ t:'hdir', p:0, x:0, z:0, s:true });
    applyUnitBuff(h, 'haste', h.id, 5, { speed:.5 });
    for (const distance of [1/64, .125, .375, .5, 1]) {
      const x = 30 - distance;
      g.exec(move(x, h.z));
      for (let i = 0; i < 8 && h.orderKind; i++) {
        tick(g);
        assert.ok(h.x >= x, key + ' overshoot');
      }
      assert.ok(h.x - x < .001, key + ' short by ' + (h.x-x));
      assert.equal(h.orderKind, null);
      assert.ok(!h.moving);
    }
  }
});

test('a precise Move can finish on a corner approached from opposite axes', () => {
  const g = road(), h = g.hero;
  Object.assign(h, { x:26.6875, z:47.296875 });
  g.exec(move(29, 35));
  for (let i = 0; i < 180 && h.orderKind; i++) {
    tick(g);
    assert.ok(g._safeTile(h.x, h.z));
  }
  assert.equal(h.orderKind, null);
  assert.ok(Math.hypot(29 - h.x, 35 - h.z) < .001);
});

test('an attack turns into a retreat on Move + dodge without walking back or finishing the swing', () => {
  for (const key of ['sniper', 'turtle', 'vesper']) for (const delay of [0, 1]) {
    const g = road(key), h = g.hero, target = g.heroes[2];
    Object.assign(target, { x:31, z:h.z });
    g.exec({ t:'horder', k:'attack', id:target.id, x:target.x, z:target.z });
    tick(g, 4);
    assert.equal(h.attack.id, target.id);
    g.exec(move(29, h.z));
    tick(g, delay);
    g.exec(dodge());
    assert.equal(h.dodgeX, -1, key + ' delay ' + delay);
    tick(g, rollTicks);
    const landed = h.x;
    assert.ok(landed < 26);
    assert.equal(h.orderKind, null);
    assert.equal(h.attackSerial, 0);
    tick(g, 3);
    assert.equal(h.x, landed);
  }
});

test('neutral rolls follow the passable direction at a corner and on a cliff detour', () => {
  for (const [x, z, tx, tz] of [[29.8, 40.1, 30, 40], [31, 28.7, 40, 40.5]]) {
    const g = road(), h = g.hero;
    Object.assign(h, { x, z, facing:-Math.PI / 2 });
    g.exec(move(tx, tz));
    g.exec(dodge());
    assert.ok(h.dodgeX > .8 && h.dodgeZ < -.3);
    for (let i = 0; i < rollTicks; i++) {
      tick(g);
      assert.ok(g._safeTile(h.x, h.z));
    }
    for (let i = 0; i < 180 && h.orderKind; i++) tick(g);
    assert.equal(h.orderKind, null);
    if (tx === 40) assert.ok(Math.hypot(tx - h.x, tz - h.z) < .001, 'complete the detour');
    else assert.ok(h.x > tx + 2, 'no turn back');
  }
});

test('explicit dodge axes win and later clicks take over only on landing', () => {
  const g = road(), h = g.hero;
  g.exec(move(22, h.z));
  g.exec(dodge(1, 0));
  tick(g, 4);
  assert.ok(h.x > 31 && h.dodgeX === 1);
  g.exec(move(30, h.z));
  tick(g, rollTicks - 4);
  assert.ok(h.x > 34 && h.orderX === 30);
  tick(g, 45);
  assert.ok(Math.abs(h.x - 30) < .001);
  assert.equal(h.orderKind, null);
});

test('a neutral roll during an attack order keeps the current heading and target', () => {
  const g = road(), h = g.hero, rival = g.heroes[2];
  Object.assign(rival, { x:26, z:h.z });
  g.exec({ t:'horder', k:'attack', id:rival.id, x:rival.x, z:rival.z });
  g.exec(dodge());
  assert.equal(h.dodgeX, 1);
  tick(g, rollTicks);
  assert.ok(h.x > 34);
  assert.equal(h.orderId, rival.id);
  tick(g, 2);
  assert.equal(h.attack.id, rival.id);
});

test('same-window Move and dodge replay and rejoin for both host and opponent', () => {
  const field = fieldTeam(['sniper', 'alexander', 'vesper', 'turtle'], 'normal');
  const g = newMatch(field), [west, , east] = g.heroes;
  g.inputLog = [];
  const host = [move(29, west.z), dodge()].map(c => ({ ...c, p:0 }));
  const guest = [move(59, east.z), dodge()].map(c => guestCommand(c, 2, 4, g));
  for (const c of hostWindowCommands(0, host, [[], guest, []], field)) g.exec(c);
  assert.equal(west.dodgeX, 1);
  assert.equal(east.dodgeX, -1);
  tick(g, 1);
  const peer = newMatch(field, JSON.parse(JSON.stringify(g.snapshot())));
  for (let i = 0; i < 72; i++) {
    tick(g);
    tick(peer);
    assert.equal(stateHash(peer), stateHash(g), 'frame ' + i);
  }
  assert.ok(Math.abs(west.x - 29) < .001, 'the host finishes the longer Move');
  assert.ok(east.x < 56, 'the guest rolls through the shorter Move');
  assert.equal(replayShare(buildShareReplay(g)).status, 'verified');
});

test('death at the end of a roll leaves no slide or cooldown on a Conquest respawn', () => {
  const field = fieldTeam(['sniper', 'alexander', 'vesper', 'turtle'], 'normal');
  const g = newMatch(field), h = g.hero;
  g.exec({ ...dodge(1,0), p:0 });
  tick(g,8);
  assert.ok(h.dodgeT > 0 && !(h.dodgeIT > 0));
  g._damageUnit(h, h.maxHp*4, g.heroes[2], { evadeChecked:true });
  assert.ok(h.dead);
  const peer = newMatch(field, JSON.parse(JSON.stringify(g.snapshot())));
  for (let i = 0; i < 240 && h.dead; i++) {
    tick(g);
    tick(peer);
    assert.equal(stateHash(peer), stateHash(g), 'respawn frame ' + i);
  }
  assert.equal(h.dead,false);
  const spawn = [h.x,h.z];
  tick(g,3);
  assert.deepEqual([h.x,h.z], spawn);
  assert.deepEqual([h.dodgeT,h.dodgeIT,h.dodgeCd,h.dodgeX,h.dodgeZ],[0,0,0,0,0]);
});
