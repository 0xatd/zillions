import test from 'node:test';
import assert from 'node:assert/strict';
import { createBattle, advance, restore, order, STEP } from '../src/crown/sim.js';
import { hit, spawn, strike, troopTick } from '../src/crown/sim-combat.js';
import { inStrike } from '../src/crown/sim-jailers.js';
import { dist } from '../src/crown/sim-field.js';
import { missionSetup, newRun, offers, proceed, readJourney, record } from '../src/crown/journey.js';

function lockup(seed=1) {
  return {...newRun(seed),level:'Standard',route:['gate','cells'],
    records:[{time:270,kills:43,gold:920,deaths:0}],carry:{items:['brooch']}};
}

function duel(kind) {
  const g=createBattle(...missionSetup(lockup()));
  const h=g.hero,j=g.units.find(u=>u.jailer===kind);
  Object.assign(h,{x:40,z:55,holdFire:true});
  Object.assign(j,{x:40,z:45,nextSpell:0});
  g.units=[h,g.companion,j];
  g.companion.hp=0;
  g.companion.respawn=9;
  advance(g,STEP);
  assert.equal(j.strike.kind,kind);
  assert.ok(inStrike(j.strike,h));
  return {g,h,j};
}

test('jailer telegraphs lock their footprint and survive a mid-swing replay',()=>{
  for(const kind of ['chain','toll']) {
    const {g,h,j}=duel(kind);
    const s=j.strike;
    const before=JSON.stringify(s);
    assert.equal(inStrike(s,{x:43,z:55}),kind==='toll');
    assert.equal(inStrike(s,{x:40,z:48}),kind==='chain');
    assert.equal(inStrike(s,{x:40,z:64}),false);
    assert.ok(order(g,{type:'move',x:kind==='chain'?44:40,z:kind==='chain'?55:49}));
    h.cd[0]=4;
    h.mana=0;
    advance(g,.55);
    assert.equal(JSON.stringify(j.strike),before);
    const copy=restore(g);
    advance(g,1.45);
    for(let i=0;i<87;i++)advance(copy,1/60);
    assert.deepEqual(copy,restore(g));
    assert.equal(h.hp,h.maxHp);
    assert.equal(h.cd[0],0);
    assert.ok(h.mana>=24 && j.openUntil>g.time);
    assert.equal(g.focus.label,'Break his guard');
    const other=spawn(g,'raider',41,45);
    const hp=j.hp;
    assert.ok(order(g,{type:'cast',slot:0,x:j.x,z:j.z}));
    assert.ok(hp-j.hp>j.maxHp/4);
    assert.equal(other.hp,0);
    assert.equal(j.openUntil,0);
    assert.equal(g.events.filter(e=>e.type==='shatter').length,1);
  }
});

test('standing still invites a follow-up, a last-moment roll inside the lane beats it',()=>{
  const {g,h,j}=duel('chain');
  advance(g,1.5);
  assert.ok(h.hp<h.maxHp-200);
  assert.ok(!j.openUntil);
  advance(g,.7);
  assert.ok(j.strike);
  advance(g,1.2);
  assert.ok(order(g,{type:'dodge',x:40,z:52}));
  assert.ok(inStrike(j.strike,h));
  const hp=h.hp;
  advance(g,.3);
  assert.ok(h.hp>=hp && j.openUntil>g.time);
});

test('stealing either key first gives just that power for this escape, never on a loss',()=>{
  for(const kind of ['chain','toll']) {
    const save=lockup(),g=createBattle(...missionSetup(save));
    const j=g.units.find(u=>u.jailer===kind);
    for(const foe of [j,g.units.find(u=>u.jailer && u!==j)]) {
      hit(g,g.hero,foe,1e4);
      Object.assign(g.hero,{x:foe.x,z:foe.z});
      advance(g,STEP);
      assert.equal(g.gift,kind);
    }
    g.outcome='lost';
    assert.equal(record(save,g).gift,undefined);
    g.outcome='won';
    let next=readJourney(record(save,g));
    next=proceed(next);
    next=proceed(next,offers(next)[0].key);
    next=proceed(next,'crypt');
    assert.equal(createBattle(...missionSetup(readJourney(next))).gift,kind);
    assert.equal(newRun(3,next).gift,undefined);
    assert.equal(readJourney({...next,gift:'__proto__'}).gift,undefined);
    assert.equal(readJourney({...next,gift:undefined}).gift,undefined);
  }
});

test('Briar Chain needs a slow, jumps twice and respects locked walls and concealment',()=>{
  const {g,h}=duel('chain');
  g.units=[h,g.companion];
  g.gift='chain';
  const targets=[42,43,44,45,46,50].map(x=>spawn(g,'brute',x,55));
  const first=targets[0];
  strike(g,h,first);
  assert.ok(targets.slice(1).every(u=>u.hp===u.maxHp));
  targets[1].hidden=true;
  first.slowUntil=3;
  h.attack=-10;
  strike(g,h,first);
  assert.deepEqual(targets.map(u=>u.hp<u.maxHp),[true,false,true,true,false,false]);
  assert.equal(h.swings,2);
  g.units=[h,g.companion,first,targets.at(-2),targets.at(-1)];
  h.attack=-10;
  strike(g,h,first);
  assert.equal(targets.at(-1).hp,targets.at(-1).maxHp);
});

test('Hollow Bell fires on landing, heals once per foe up to its cap and respects cooldown',()=>{
  const {g,h}=duel('chain');
  g.units=[h,g.companion];
  g.gift='toll';
  h.hp=100;
  const enemies=Array.from({length:6},()=>spawn(g,'brute',43,48));
  const far=spawn(g,'brute',40,57);
  assert.ok(order(g,{type:'dodge',x:40,z:50}));
  assert.ok(enemies.every(u=>u.hp<u.maxHp));
  assert.equal(far.hp,far.maxHp);
  assert.equal(h.hp,180);
  assert.equal(order(g,{type:'dodge',x:40,z:51}),false);
  assert.equal(h.hp,180);
});

test('patrol roles are legible in the simulation and counterable',()=>{
  const g=createBattle(...missionSetup(lockup()));
  const h=g.hero;
  assert.equal(new Set(g.units.filter(u=>u.cellPatrol).map(u=>u.kind)).size,3);
  g.units=[h,g.companion];
  h.holdFire=true;
  const scout=spawn(g,'scout',40,48);
  scout.nextSpell=0;
  troopTick(g,scout,STEP);
  assert.ok(scout.pounce);
  scout.slowUntil=4;
  troopTick(g,scout,STEP);
  assert.ok(!scout.pounce);
  const crab=spawn(g,'brute',40,53);
  crab.nextSpell=0;
  troopTick(g,crab,STEP);
  assert.ok(g.zones.some(z=>z.id===crab.id));
  hit(g,h,crab,1e4);
  assert.ok(!g.zones.some(z=>z.id===crab.id));
  const mage=spawn(g,'mage',40,52);
  mage.attack=0;
  troopTick(g,mage,STEP);
  assert.ok(dist(mage,h)>3);
  const guard=spawn(g,'raider',40,51);
  strike(g,h,guard);
  assert.equal(guard.blocked,true);
  assert.ok(guard.maxHp-guard.hp<h.damage);
  const slowed=spawn(g,'raider',40,51);
  slowed.slowUntil=3;
  h.attack=-10;
  strike(g,h,slowed);
  assert.ok(!slowed.blocked);
  assert.equal(slowed.maxHp-slowed.hp,h.damage);
});

test('neither flank pulls the opening patrol before Fen acts',()=>{
  const flanks=new Set();
  for (let seed=40;seed<55;seed++) {
    const g=createBattle(...missionSetup(lockup(seed)));
    const pack=g.units.filter(u=>u.cellPatrol);
    flanks.add(pack.find(u=>u.kind==='mage').x);
    advance(g,8);
    assert.ok(pack.every(u=>u.hp===u.maxHp && u.attack<0 && !u.moving));
    assert.equal(g.hero.swings,0);
  }
  assert.equal(flanks.size,2);
});
