import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, order, step, visible, castError } from '../src/underkeep/sim.js';
import { HEROES, ITEMS, canBuy, price, quote, sellPrice, item } from '../src/underkeep/heroes.js';
import { dist, place } from '../src/underkeep/sim-field.js';
import { heroTick } from '../src/underkeep/sim-combat.js';
import { zonesTick } from '../src/underkeep/sim-spells.js';
import { gain } from '../src/underkeep/sim-economy.js';

const human=[false,false,false,false];
function duel(key) {
  const g=createMatch({keys:[key],bots:human});
  const [h,ally,foe,other]=g.heroes;
  Object.assign(h,{x:35,z:32,level:4,mana:500,maxMana:500});
  Object.assign(foe,{x:39,z:32,hp:3000,maxHp:3000});
  Object.assign(ally,{x:37,z:32,hp:100});
  Object.assign(other,{x:42,z:32,hp:3000,maxHp:3000});
  const cast=(slot,p=foe)=>assert.ok(order(g,0,{type:'cast',slot,...place(p)}),h.notice);
  return {g,h,ally,foe,other,cast};
}

test('orders reject bad seats, payloads and friendly fire without altering the match economy',()=>{
  const g=createMatch({bots:human,keys:['__proto__','bad']});
  for (const seat of [-1,4,1.5,'2',null]) assert.equal(order(g,seat,{type:'stop'}),false);
  const h=g.heroes[0], gold=h.gold;
  for (const cmd of [null,{}, {type:'buy',key:'constructor'}, {type:'move',x:NaN,z:3},
    {type:'use',slot:[]}, {type:'attack',target:2}, {type:'attack',target:999},
    {type:'cast',slot:0,x:Infinity,z:1}, {type:'cast',slot:-1}, {type:'buy',key:'oath'},
  ]) assert.equal(order(g,0,cmd),false);
  assert.equal(h.key,'sniper');
  assert.equal(h.gold,gold);
  assert.equal(h.goal,null);
  assert.equal(h.target,null);
  assert.equal(order(g,0,{type:'move',x:Number.MAX_VALUE,z:Number.MAX_VALUE,side:1,gold:999}),true);
  assert.deepEqual(h.goal,{x:77,z:61,attack:false});
  assert.equal(h.gold,gold);
  assert.equal(h.side,0);
});

test('XP opens all four skills, caps growth, and failed casts do not consume mana or cooldowns',()=>{
  for (const [key,spec] of Object.entries(HEROES)) {
    const g=createMatch({keys:[key],bots:human});
    const h=g.heroes[0];
    for (let slot=1;slot<4;slot++) {
      assert.ok(castError(g,h,slot));
      gain(g,h,0,h.nextXp);
      assert.equal(h.level,slot+1);
      assert.equal(castError(g,h,slot),'');
    }
    gain(g,h,0,100000);
    assert.equal(h.level,10);
    assert.equal(h.nextXp,0);
    assert.equal(h.xp,0);
    const cmd={type:'cast',slot:0,x:12,z:32};
    h.mana=0;
    assert.equal(order(g,0,cmd),false);
    assert.equal(h.cd[0],0);
    h.mana=h.maxMana;
    assert.ok(order(g,0,cmd));
    assert.equal(order(g,0,cmd),false);
    assert.equal(h.mana,h.maxMana-spec.skills[0].mana);
    assert.equal(h.cd[0],spec.skills[0].cooldown);
    for (let i=0;i<spec.skills[0].cooldown*20;i++) step(g);
    assert.equal(h.cd[0],0);
  }
});

test('the shop credits nested components once, works at capacity and retains cooldowns across sales',()=>{
  const g=createMatch({bots:human}), h=g.heroes[0];
  h.gold=10000;
  const buy=key=>assert.ok(order(g,0,{type:'buy',key}),h.notice);
  const use=key=>order(g,0,{type:'use',slot:h.items.indexOf(key)});
  for (const key of ['thorn','brooch','boots','amber','tonic','tonic']) buy(key);
  assert.equal(canBuy(h,'ward'),false);
  assert.equal(canBuy(h,'thorn'),false);
  const cost=item('oath').cost-['thorn','brooch','boots','amber'].reduce((n,k)=>n+item(k).cost,0);
  assert.equal(price(h,'oath'),cost);
  assert.equal(quote(h,'oath').consumes.length,4);
  assert.ok(canBuy(h,'oath'));
  const before=h.gold;
  buy('oath');
  assert.deepEqual(h.items,['tonic','tonic','oath']);
  assert.equal(h.gold,before-cost);
  h.hp=12;
  h.mana=0;
  assert.ok(use('tonic'));
  assert.equal(h.hp,192);
  assert.equal(h.mana,70);
  assert.equal(use('tonic'),false);
  assert.equal(h.items.length,2);
  assert.ok(use('oath'));
  const money=h.gold;
  assert.ok(order(g,0,{type:'sell',slot:1}));
  assert.equal(h.gold,money+sellPrice('oath'));
  buy('oath');
  assert.equal(use('oath'),false);
  buy('oak');
  assert.ok(use('oak') && h.shield===230);
  buy('comet');
  h.cd=[4,5,6,7];
  assert.ok(use('comet'));
  assert.deepEqual(h.cd,[0,0,0,7]);
  buy('blood');
  assert.equal(h.drain,.2);
  for (const e of ITEMS) assert.equal(sellPrice(e.key),Math.floor(e.cost/2));
});

test('Fen slows a cluster, doubles the line finisher, shields allies and leaves a slowing trail',()=>{
  const {g,h,cast,foe,other,ally}=duel('sniper');
  cast(0);
  assert.equal(foe.slow,3);
  const hp=foe.hp;
  cast(3);
  assert.equal(foe.hp,hp-330);
  assert.equal(other.hp,foe.hp);
  cast(2);
  assert.equal(ally.shield,130);
  assert.equal(foe.reveal,5);
  const start=place(h);
  cast(1,{x:28,z:32});
  assert.equal(dist(h,start),7);
  assert.ok(g.zones.some(p=>p.kind==='slow' && dist(p,start)===0));
});

test('a directional cast aimed at a rival near an arena corner stays on the cursor line',()=>{
  const {g,h,foe,cast}=duel('sniper');
  Object.assign(h,{x:3,z:10});
  Object.assign(foe,{x:5,z:6});
  cast(3);
  assert.equal(foe.hp,foe.maxHp-165);
  const shot=g.events.find(e=>e.type==='cast');
  assert.equal(shot.tz,3);
  assert.equal(shot.tx,6.5);
});

test('Pell can slam, draw attacks, protect a partner, and extend crowd control',()=>{
  const {h,cast,foe,ally}=duel('turtle');
  cast(0);
  assert.equal(dist(h,foe),0);
  assert.equal(foe.stun,1);
  cast(1);
  assert.equal(foe.tauntedBy,h.id);
  assert.ok(foe.taunt>0 && h.shield===180);
  cast(2);
  assert.equal(ally.shield,85);
  assert.equal(ally.hp,185);
  cast(3);
  assert.equal(foe.stun,2);
});

test('Nix trades concealment for an empowered ambush and can escape through a cursed foe',()=>{
  const {g,h,cast,foe}=duel('danny');
  cast(0);
  cast(1);
  assert.equal(visible(g,2,h),false);
  const hp=foe.hp, mana=h.mana;
  assert.ok(order(g,0,{type:'attack',target:foe.id}));
  heroTick(g,h);
  assert.ok(visible(g,2,h));
  assert.equal(foe.hp,hp-3*h.damage-19);
  assert.equal(h.mana,mana+8);
  h.hp=100;
  cast(2);
  assert.ok(h.hp>100 && foe.root>0);
  const remaining=foe.hp;
  cast(3,{x:44,z:32});
  assert.equal(foe.hp,remaining-280);
  assert.ok(h.x>foe.x);
});

test('Vesper weaves a line through both sides and sustains a cleansed partner inside sanctuary',()=>{
  const {g,cast,foe,ally}=duel('vesper');
  cast(0);
  assert.equal(ally.hp,170);
  assert.equal(foe.hp,2922);
  ally.root=ally.slow=1;
  cast(1);
  assert.equal(ally.root+ally.slow,0);
  assert.equal(ally.haste,3);
  cast(2);
  assert.ok(ally.shield && foe.slow);
  cast(3,ally);
  g.time=1;
  zonesTick(g);
  assert.equal(ally.hp,230);
});

test('Mira ignites a group and a delayed meteor can be dodged',()=>{
  const {g,h,cast,foe,other}=duel('lina');
  cast(0);
  assert.ok(foe.burn && other.burn);
  cast(1);
  cast(3);
  assert.ok(g.zones.some(p=>p.kind==='danger' && p.end===1));
  const hp=foe.hp;
  assert.ok(order(g,3,{type:'dodge',x:49,z:32}));
  cast(2);
  assert.ok(h.x===foe.x && foe.slow);
  const safe=other.hp;
  g.time=1;
  other.evade=0;
  zonesTick(g);
  assert.ok(foe.hp<hp-400 && foe.stun);
  assert.equal(other.hp,safe);
});

test('Brann pulls the front foe only, heals in melee, cleanses and executes a weak target',()=>{
  const {h,cast,foe,other}=duel('axe');
  cast(2,other);
  assert.ok(dist(h,foe)<2 && foe.slow);
  assert.equal(other.x,42);
  h.hp=100;
  cast(0);
  assert.equal(h.hp,125);
  h.root=h.slow=1;
  cast(1);
  assert.ok(!h.root && !h.slow && h.haste && h.shield);
  foe.hp=500;
  cast(3);
  assert.equal(foe.hp,200);
});
