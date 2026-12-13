import assert from 'node:assert/strict';
import test from 'node:test';
import { CONQUEST_ID, levelById, SIM_DT } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { castInLane } from '../src/conquest-combat-ai.js';
import { abilityCooldown } from '../src/hero-abilities.js';
import { updateConquestSpells } from '../src/hero-spells.js';

const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed,level.theme,level);
function duel(key, seat, rank, settings = {}) {
  const enemy = key === 'corvin' ? 'sniper' : 'axe';
  const roster = seat ? [enemy,'danny',key,'turtle'] : [key,'turtle',enemy,'danny'];
  const g = new Game(map, 'normal', roster, null, level.id,'campaign',{rngSeed:1213});
  const h = g.heroes[seat], foe = g.heroes[2 - seat];
  Object.assign(h, { level:6, x:34, z:40.5 });
  h.upgrades.ult = rank;
  g._refreshHeroDerived(h,false);
  Object.assign(foe, { x:seat ? 31 : 37, z:h.z, hp:key === 'corvin' ? 190 : 480, ...settings });
  const orders = [];
  const decide = difficulty => castInLane(g,h,difficulty,[h],[foe],cmd => {
    orders.push(cmd);
    g.exec({ ...cmd, p:seat });
  });
  return { g, h, foe, orders, decide };
}

for (const key of ['lina','corvin']) {
  const caption = key === 'lina' ? 'Mira' : 'Corvin';
  test(caption + ' commits a higher-rank finisher on Brutal from either side', () => {
    for (const seat of [0,2]) for (const rank of [0,1]) for (const difficulty of ['casual','normal','brutal']) {
      const {g,h,foe,orders,decide} = duel(key,seat,rank);
      decide(difficulty);
      const finish = difficulty === 'brutal' && rank === 1;
      assert.equal(orders.length,1);
      assert.equal(orders[0].slot === 2,finish,key + ' ' + difficulty + ' ' + rank);
      assert.equal(abilityCooldown(h,2) > 0,finish);
      if (finish) {
        assert.equal(orders[0].id,foe.id);
        for (let step = 0; step < 9; step++) updateConquestSpells(g,SIM_DT);
        assert.ok(foe.dead);
      }
    }
  });

  test(caption + ' holds the Brutal finisher when a visible shield can absorb the lethal part', () => {
    for (const seat of [0,2]) {
      const {h,orders,decide} = duel(key,seat,1,{shieldHp:60});
      decide('brutal');
      assert.notEqual(orders[0].slot,2);
      assert.equal(abilityCooldown(h,2),0);
    }
  });
}

test('Dusk Fall respects its missing-health cap before a Brutal commitment', () => {
  const {h,foe,decide,orders} = duel('corvin',0,0);
  Object.assign(foe,{maxHp:900,hp:220});
  decide('brutal');
  assert.notEqual(orders[0].slot,2);
  assert.equal(abilityCooldown(h,2),0);
});

test('Mira signals each new Ember once, refreshing the timer silently at seven', () => {
  const {g,h,foe} = duel('lina',2,0);
  for (let i = 0; i < 7; i++) g._spawnUnit('soldier',30-i,40.5,null,0);
  g.exec({t:'cast',p:2,slot:0,x:foe.x,z:foe.z});
  for (let step = 0; step < 30; step++) updateConquestSpells(g,SIM_DT);
  const cues = () => g.events.filter(e => e.type === 'soul');
  assert.deepEqual(cues(), Array.from({ length:7 }, (_,i) => ({
    type:'soul', heroId:h.id, heroKey:'lina', abilityKey:'fiery_soul', slot:3,
    x:h.x, z:h.z, soul:i+1,
  })));
  assert.ok(h.spells.soulT < 16);
  g.exec({ t:'cast', p:2, slot:1, x:foe.x, z:foe.z });
  for (let step = 0; step < 15; step++) updateConquestSpells(g,SIM_DT);
  assert.equal(h.spells.soulT,16);
  assert.equal(cues().length,7);
});
