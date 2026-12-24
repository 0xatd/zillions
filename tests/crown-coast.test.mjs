import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, readJourney, missionSetup, stage, record, proceed } from '../src/crown/journey.js';
import { campaignLabel } from '../src/crown/chapters.js';
import { islandFilms } from '../src/crown/film-tide.js';
import { advance, createBattle, order, restore } from '../src/crown/sim.js';
import { choices, fireside, idol, spring } from '../src/crown/settlement.js';

function escaped() {
  return readJourney({...newRun(42),route:['gate','cells','crypt','sluice','bridge','warden'],
    records:Array.from({length:6},()=>({time:124})),powers:['bloom','gale','haven','pierce'],
    gift:'toll',carry:{level:8,gold:140,xp:0,items:['blood','oath','comet','ward','tonic']}});
}

test('landfall is opt in for older saves and impossible before the escape',()=>{
  const old=escaped();
  assert.equal(stage(old),'end');
  assert.equal(missionSetup(old,'well'),null);
  const early=newRun(22);
  assert.equal(proceed(early,'land'),early);
  const j=proceed(old,'land');
  assert.equal(stage(j),'camp');
  assert.equal(missionSetup(j,'beacon'),null);
  assert.deepEqual(readJourney(j),j);
  assert.equal(campaignLabel(j)[1],'Night 1 · The First Rains');
  assert.equal(newRun(7,j).camp,undefined);
  for(const camp of [true,{nights:2,houses:['well']},{nights:1,houses:['stone']},
    {nights:1,houses:['__proto__']},{nights:-2,houses:[]},{nights:3.5,houses:['well','net','stone']}]) {
    assert.deepEqual(readJourney({...old,camp}),old);
  }
});

test('the storm punishes inactivity and retries restore the same pack and weather',()=>{
  const j=proceed(escaped(),'land');
  const setup=missionSetup(j,'balm');
  const g=createBattle(...setup);
  assert.equal(order(g,{type:'use',slot:3}),true);
  advance(g,18);
  const other=restore(g);
  advance(g,155);
  advance(other,155);
  assert.equal(g.outcome,'lost');
  assert.deepEqual(JSON.parse(JSON.stringify(g)),JSON.parse(JSON.stringify(other)));
  assert.equal(record(j,g),j);
  assert.deepEqual(createBattle(...setup).hero.items,j.carry.items);
  assert.equal(g.hero.items.includes('ward'),false);
});

test('the spring and the idol have different costs and cannot be farmed in place',()=>{
  const g=createBattle(...missionSetup(proceed(escaped(),'land'),'well'));
  Object.assign(g.hero,spring);
  advance(g,.2);
  assert.ok(g.coast.water>89);
  assert.ok(g.coast.hp<100);
  g.coast.hp=36;
  Object.assign(g.hero,idol);
  advance(g,1.5);
  assert.equal(g.coast.prayers,0);
  Object.assign(g.hero,fireside);
  advance(g,.1);
  assert.equal(g.coast.invoke,0);
  Object.assign(g.hero,idol);
  advance(g,2.1);
  assert.equal(g.coast.prayers,1);
  assert.ok(g.coast.hp>79);
  assert.equal(g.units.filter(u=>u.side && !u.guard).length,2);
  advance(g,2.5);
  assert.equal(g.coast.prayers,1);
});

// Use real commands. No warping, invincibility or scripted outcomes.
function defend(g) {
  const {coast:c,hero:h}=g;
  const threats=new Set();
  for(let i=0;i<400 && !g.outcome;i++) {
    const target=g.units.filter(u=>u.side && !u.hidden && Math.hypot(u.x-h.x,u.z-h.z)<13)
      .sort((a,b)=>b.hp-a.hp)[0];
    for(const u of g.units)if(u.side)threats.add(u.name);
    if(!c.built || c.water<14)order(g,{type:'move',x:g.focus.x,z:g.focus.z});
    else if(Math.hypot(h.x-fireside.x,h.z-fireside.z)>3)order(g,{type:'move',...fireside});
    if(target)for(const slot of [0,2,3])if(!h.cd[slot])order(g,{type:'cast',slot,x:target.x,z:target.z});
    advance(g,.4);
  }
  return threats;
}

for(const path of [0,1])test('first three nights and storm watch, plan '+(path+1),()=>{
  let j=proceed(escaped(),'land');
  for(const [i,pair] of choices.entries()) {
    const g=createBattle(...missionSetup(j,pair[path]));
    assert.equal(g.mission.eyes,i);
    assert.equal(g.companion.key,j.companion);
    assert.deepEqual(g.hero.items,j.carry.items);
    assert.equal(g.hero.gold,j.carry.gold);
    assert.equal(g.gift,j.gift);
    const threats=defend(g);
    assert.ok(threats.has('Canopy ape') && threats.has('Brineborn'));
    assert.equal(threats.has('Cinderwing'),i>=2);
    assert.equal(g.outcome,'won',g.reason);
    assert.equal(g.wave,3);
    const after=record(j,g);
    assert.equal(record(after,g),after);
    j=readJourney(after);
    assert.equal(j.camp.nights,i+1);
    assert.deepEqual(j.camp.houses,choices.slice(0,Math.min(i+1,3)).map(row=>row[path]));
    assert.equal(j.records.length,6);
    const films=islandFilms(j);
    assert.equal(films.length,Math.min(4,i+2));
    for(const [k,film] of films.entries()) {
      assert.equal(film.eyes,k);
      assert.deepEqual(film.houses,j.camp.houses.slice(0,k));
      for(const shot of film.shots)assert.ok(shot.line && shot.camera && shot.duration>0);
    }
  }
});
