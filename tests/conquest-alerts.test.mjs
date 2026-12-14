import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, levelById } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import { Game } from '../src/game.js';
import { castleBattleEvents, concealedCastleWarning } from '../src/castle-battle-alerts.js';
import { fogVisionSources, setFogViewer } from '../src/fog-of-war.js';
import { stateHash } from '../src/lockstep-hash.js';

const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed, level.theme, level);
const party = ['sniper', 'draco', 'tiger', 'turtle'];
function arena(roster, snapshot = null) {
  const game = new Game(map, 'normal', roster, snapshot, level.id, 'campaign', { rngSeed: 1000 });
  game.messages.length = game.events.length = 0;
  return game;
}
function view(game, seat) {
  setFogViewer(game, seat);
  return {
    events: castleBattleEvents(game, fogVisionSources(game), seat),
    text: game.messages.filter(m => !concealedCastleWarning(game, m, seat)).map(m => m.text),
  };
}
const plot = (g,p,kind) => g.buildings.find(b => b.ownerSeat === p && b.kind === kind);

for (const [type,roster] of [['all humans',party],['bot teammates','sniper'],['two humans',party.slice(0,2)]]) {
  test('simultaneous Conquest attacks reach both defending seats only · ' + type, () => {
    const g = arena(roster);
    const east = plot(g,3,'tower'), west = plot(g,1,'camp_militia');
    g._damageBuilding(east, 5, g.heroes[0]);
    g._damageBuilding(west, 5, g.heroes[2]);
    assert.equal(g.messages.length,2);
    const hash = stateHash(g);
    for (const p of [0,1,2,3]) {
      const target = p < 2 ? west : east;
      const local = view(g,p);
      assert.deepEqual(local.text,[p < 2 ? 'West Keep · South camp is under attack!' : 'East Keep · South tower is under attack!']);
      assert.deepEqual(local.events.map(e=>e.type),['bhit','ping','underattack']);
      assert.ok(local.events.every(e=>e.x===target.cx && e.z===target.cz));
      assert.equal(local.events[0].fx,undefined,'the source is behind the shroud');
      assert.equal(local.events[0].fromId,undefined);
    }
    assert.equal(stateHash(g),hash);
    assert.equal(stateHash(arena(roster, g.snapshot())), hash);
    // A visible hit is legitimate feedback for the attacker. The alarm
    // sound, feed warning and minimap ping belong to the defenders only.
    Object.assign(g.heroes[0], {x:east.cx - 4,z:east.cz});
    const attack = view(g,0);
    assert.equal(attack.events.filter(e=>e.type==='bhit').length,2);
    assert.equal(attack.events.filter(e=>e.type==='ping').length,1);
    assert.equal(attack.events.filter(e=>e.type==='underattack').length,1);
    assert.deepEqual(attack.text,['West Keep · South camp is under attack!']);
    assert.equal(g.events.length,6);
    assert.equal(view(g,null).text.length,0);
  });
}

test('shared Keeps interrupt a lesser warning once, independently on each side, including on resume', () => {
  const g = arena(party);
  const west = plot(g,0,'tower');
  g._damageBuilding(west,1);
  g._damageBuilding(west,1);
  g._damageBuilding(g.hqFor(1),1);
  g._damageBuilding(g.hqFor(0),1);
  assert.deepEqual(view(g,1).text,['West Keep · North tower is under attack!', 'West Keep is under attack!']);
  const copy = arena(party,g.snapshot());
  copy.time += 19;
  copy._damageBuilding(copy.hqFor(1),1);
  copy._damageBuilding(copy.hqFor(3),1);
  assert.deepEqual(view(copy,0).text,[]);
  assert.deepEqual(view(copy,3).text,['East Keep is under attack!']);
  copy.time += 1;
  copy._damageBuilding(copy.hqFor(1),1);
  assert.deepEqual(view(copy,1).text,['West Keep is under attack!']);
  assert.deepEqual(view(copy,2).text,['East Keep is under attack!']);
});

test('Conquest respects current sight after a catch-up and preserves unrelated pings and messages', () => {
  const g = arena('sniper');
  g._damageBuilding(g.hqFor(1), 10);
  const publicPing = { type:'ping', x:38, z:40, ownerSeat:2 };
  g.emit(publicPing);
  g.msg('North post captured');
  // Even an isolated alarm ping with its audio event trimmed away is private.
  g.events = g.events.filter(e => e.type !== 'underattack');
  assert.deepEqual(view(g,3),{events:[publicPing],text:['North post captured']});
  g.units = [];
  g.buildings = [];
  assert.deepEqual(view(g,0),{events:[publicPing],text:['North post captured']});
});
