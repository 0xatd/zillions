import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, SIM_DT, levelById, HEROES } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { nextRivals } from '../src/conquest-rivals.js';
import { conquestRoster } from '../src/conquest.js';
import { castInLane } from '../src/conquest-combat-ai.js';
import { abilityCooldown } from '../src/hero-abilities.js';
import { buildShareReplay, replayShare } from '../src/share-replay.js';
import { stateHash } from '../src/lockstep-hash.js';

const level = levelById(CONQUEST_ID);
const start = (heroes,snap=null) => new Game(new TerrainField(level.seed,level.theme,level),'brutal',
  heroes, snap, level.id, 'campaign',{rngSeed:4411});

test('New rivals always preserve the captain, ally, difficulty and four distinct heroes', () => {
  for (const k of Object.keys(HEROES)) {
    let lineup = conquestRoster([k],null,'brutal');
    const allies = lineup.slice(0,2), pairs = new Set();
    for (let i=0;i<12;i++) {
      const keys = lineup.map(e=>e.k);
      const next = nextRivals({conquest:true, heroKeys:keys, heroSetups:lineup,
        computerSeats:{1:'normal',2:'brutal',3:'brutal'}});
      const rivals = next.slice(2);
      assert.equal(rivals.length,2);
      assert.deepEqual(next.slice(0,2),allies);
      assert.ok(rivals.every(r=>r.team===1 && r.computer==='brutal' && !keys.includes(r.k)));
      assert.equal(new Set(next.map(r=>r.k)).size,4);
      pairs.add(rivals.map(r=>r.k).join(','));
      lineup=next;
    }
    assert.ok(pairs.size>=4,k);
  }
  assert.equal(nextRivals(start(['danny','lina'])),null);
});

test('A new enemy duo plays through a restore and a replay without changing the first lineup', () => {
  const first = start('sniper');
  const g = start(nextRivals(first));
  assert.deepEqual(first.heroKeys,['sniper','draco','tiger','turtle']);
  assert.deepEqual(g.heroKeys,['sniper','draco','lina','scott']);
  g.inputLog = [];
  const {x,z} = g.conquest.sites[0];
  g.exec({t:'horder',p:0,k:'attack',x,z});
  for(let i=0;i<400;i++)g.update(SIM_DT);
  const r = start(g.heroKeys,JSON.parse(JSON.stringify(g.snapshot())));
  for(let i=0;i<600;i++) { g.update(SIM_DT); r.update(SIM_DT); }
  assert.equal(stateHash(g),stateHash(r));
  assert.equal(replayShare(buildShareReplay(g)).status,'verified');
});

test('Reinforcements and new rival pairs use their actual second spells at appropriate range', () => {
  for (const [key, range, expected] of [
    ['scott',5,1],['danny',5,1],['alexander',3,1],['tynor',5,1],['nightshed',5,2],
    ['lina',5,2],['john',6,1],['aaron',4,3],['axe',1,2],['sven',3,2],
  ]) {
    const g=start([key,'sniper','draco','turtle']);
    const [hero,ally,foe]=g.heroes;
    g.addXp(hero,10000);
    Object.assign(hero,{x:30,z:40});
    Object.assign(foe,{x:30+range,z:40,hp:95});
    Object.assign(ally,{x:30,z:41,hp:40});
    const orders = [];
    castInLane(g,hero,'brutal',[hero,ally],[foe],cmd=>{orders.push(cmd);g.exec({...cmd,p:0});});
    assert.deepEqual(orders.map(o=>o.slot),[expected],key);
    assert.ok(abilityCooldown(hero,expected)>0,key);
  }
});
