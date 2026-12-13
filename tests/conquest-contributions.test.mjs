import assert from 'node:assert/strict';
import test from 'node:test';
import { CONQUEST_ID, SIM_DT, levelById } from '../src/config.js';
import { advanceConquest } from '../src/conquest.js';
import { Game } from '../src/game.js';
import { spellState, updateConquestSpells } from '../src/hero-spells.js';
import { stateHash } from '../src/lockstep-hash.js';
import { TerrainField } from '../src/terrain.js';
import { giveCircleShields } from '../src/veteran-spells.js';

const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed,level.theme,level);
const start = (keys,saved) => new Game(map,'normal',keys,saved,level.id,'campaign',{ rngSeed:87333 });
function arena(first='vesper',second='turtle') {
  const g = start([first,second,'draco','sven']);
  g.units = [...g.heroes];
  g.zombies = [];
  for (const [i,h] of g.heroes.entries()) {
    Object.assign(h, { x:[30,31,45,46][i], z:40.5, level:6 });
    g._refreshHeroDerived(h,false);
    spellState(h);
  }
  return g;
}
function restore(g) {
  const copy = start(g.heroKeys,JSON.parse(JSON.stringify(g.snapshot())));
  assert.equal(stateHash(copy),stateHash(g));
  return copy;
}

test('healing includes real gains by other captains and troops, excluding self and excess', () => {
  const g = arena(), [hero,ally] = g.heroes;
  const soldier = g._spawnUnit('soldier',30.5,40.5,null,1);
  hero.hp -= 100;
  ally.hp -= 20;
  soldier.hp -= 7;
  g.exec({t:'cast',p:0,slot:0,x:30,z:40.5});
  const saved = restore(g);
  for (const game of [g,saved]) {
    updateConquestSpells(game,.1);
    const [healer,partner] = game.heroes;
    assert.ok(healer.hp > hero.maxHp - 100);
    assert.equal(partner.hp,partner.maxHp);
    assert.equal(game.conquest.contributions[0].healing,27);
    assert.equal(game.conquest.contributions[1].healing,0);
    game.exec({t:'cast',p:0,slot:1,x:35,z:40.5});
    updateConquestSpells(game,1);
    assert.equal(game.conquest.contributions[0].healing,27);
  }
  assert.equal(stateHash(g),stateHash(saved));
});

test('attributed aura healing counts fractions and stops on reaching full health', () => {
  const g = arena('aaron'), ally = g.heroes[1];
  ally.hp -= 3;
  for (let i = 0; i < 30; i++) g._updateAuras(SIM_DT);
  assert.equal(g.conquest.contributions[0].healing,2);
  const saved = restore(g);
  for (const game of [g,saved]) {
    for (let i = 0; i < 30; i++) game._updateAuras(SIM_DT);
    assert.equal(game.conquest.contributions[0].healing,3);
  }
});

test('only the increase to an ally’s shield counts, even across a stronger refresh', () => {
  const g = arena(), source = g.heroes[1];
  const troop = g._spawnUnit('ranger',30.5,40.5,null,0);
  function shield(value) {
    giveCircleShields(g,source,{ key:'iron_circle', slot:2, x:31,z:40.5,radius:3,hit:[],shield:value });
  }
  shield(45);
  assert.equal(g.conquest.contributions[1].shields,90);
  shield(35);
  shield(45);
  assert.equal(g.conquest.contributions[1].shields,90);
  troop.shieldHp -= 10;
  shield(55);
  assert.equal(g.conquest.contributions[1].shields,120);
  assert.deepEqual(restore(g).conquest.contributions,g.conquest.contributions);
});

test('damage measures rival captain health removed, not a shield, army hit or overkill', () => {
  const g = arena(), [hero,ally,foe] = g.heroes;
  const troop = g._spawnUnit('soldier',42,40.5,null,0);
  const damage = (u,amount,source) => g._damageUnit(u,amount,null,source,{pure:true});
  damage(ally,1,hero);
  damage(troop,1,foe);
  damage(foe,10,troop);
  foe.hp = 20;
  foe.shieldHp = 14;
  damage(foe,10,hero);
  assert.ok(g.conquest.contributions.every(row => !row.damage));
  damage(foe,10,hero);
  assert.equal(g.conquest.contributions[0].damage,6);
  damage(foe,1000,hero);
  assert.equal(g.conquest.contributions[0].damage,20);
  assert.deepEqual(restore(g).conquest.contributions,g.conquest.contributions);
});

test('a saved spirit or scout can credit only its actual summoner', () => {
  const g = arena('aaron');
  const [warden,partner,marshal] = g.heroes;
  const spirit = g._spawnSentinel(warden,{hp:100,dmg:15,dur:20},32,40);
  g._deployRelaySquad(marshal,{x:43,z:40,count:2,t:10});
  const scout = g.units.find(u=>u.ownerHeroId===marshal.id);
  const saved = restore(g);
  for (const game of [g,saved]) {
    const strike = (target,unit) => game._damageUnit(target,7,null,unit,{pure:true});
    const helper = id => game.units.find(u=>u.id===id);
    strike(game.heroes[2],helper(spirit.id));
    strike(game.heroes[1],helper(scout.id));
    strike(game.heroes[2],{ ...helper(spirit.id), ownerHeroId:partner.id });
    assert.deepEqual(game.conquest.contributions.map(c=>c.damage),[7,0,7,0]);
  }
  assert.equal(stateHash(saved),stateHash(g));
});

test('capture participation uses the successful tick, including a partner and excluding concealment', () => {
  for (const concealed of [false,true]) {
    const g = arena('danny'), site = g.conquest.sites[0];
    for (const h of g.heroes.slice(0,2)) Object.assign(h,{ x:site.x,z:site.z });
    for (const h of g.heroes.slice(2)) h.x = 61;
    for (let i = 0; i < 149; i++) advanceConquest(g,SIM_DT);
    assert.ok(g.conquest.contributions.every(row=>row.captures===0));
    if (concealed) g.heroes[0].weaveT = 1;
    const saved = restore(g);
    for (const game of [g,saved]) {
      advanceConquest(game,SIM_DT);
      advanceConquest(game,SIM_DT);
      assert.deepEqual(game.conquest.captures,[1,0]);
      assert.deepEqual(game.conquest.contributions.map(c=>c.captures),[concealed?0:1,1,0,0]);
    }
    assert.equal(stateHash(saved),stateHash(g));
  }
});

test('older field snapshots start independent empty rows and all four totals reach the hash', () => {
  const g = arena();
  const old = g.snapshot();
  delete old.conquest.contributions;
  const saved = start(g.heroKeys,old);
  assert.equal(stateHash(saved),stateHash(g));
  assert.deepEqual(saved.conquest.contributions,Array.from({length:4},
    ()=>({ healing:0, shields:0, damage:0, captures:0 })));
  for (const field of ['healing','shields','damage','captures']) {
    const hash = stateHash(saved);
    saved.conquest.contributions[2][field]++;
    assert.notEqual(stateHash(saved),hash);
    assert.equal(saved.conquest.contributions[3][field],0);
  }
});

test('a snapshot between an instant cast and cleanup preserves each defeat exactly once', () => {
  const g = arena('scott');
  const [hero,,foe] = g.heroes;
  const soldier = g._spawnUnit('soldier',31,40.5,null,2);
  const guard = g._spawnZombie('walker',31,40.5,false);
  Object.assign(foe,{ x:31,z:40.5 });
  for (const target of [foe,guard,soldier]) target.hp = 1;
  g.exec({ t:'cast',p:0,slot:0 });
  assert.ok([foe,guard,soldier].every(unit=>unit.dead));
  assert.equal(hero.heroKills,1);
  assert.equal(g.conquest.contributions[0].damage,1);
  const saved = restore(g);
  assert.ok(saved.zombies.find(u=>u.id===guard.id).dead);
  assert.ok(saved.units.find(u=>u.id===soldier.id).dead);
  for (let i = 0; i < 30; i++) {
    g.update(SIM_DT);
    saved.update(SIM_DT);
    assert.equal(stateHash(saved),stateHash(g),'step '+i);
  }
  assert.equal(saved.heroes[0].heroKills,1);
  assert.equal(saved.conquest.contributions[0].damage,1);
  const later = restore(saved);
  assert.ok(!later.units.some(u=>u.id===foe.id || u.id===soldier.id));
  assert.equal(later.zombies.length,0);
});
