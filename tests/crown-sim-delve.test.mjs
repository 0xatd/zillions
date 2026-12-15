import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, createBattle, getPrice, order, POWERS, restore, STEP } from '../src/crown/sim.js';
import { spawn } from '../src/crown/sim-combat.js';
import { dist, visible, walk } from '../src/crown/sim-field.js';

const depths={cells:0,kiln:1,crypt:1,sluice:2,choir:3,bridge:3,warden:4};
function floor(room,options={}) {
  const pattern=depths[room];
  return createBattle({id:2+pattern,kind:'delve',room,biome:'dungeon',pattern,act:1,duration:180},options);
}

test('only Fen is playable underground and room carry is copied without carrying damage or cooldowns',()=>{
  const carry={items:['talon','ward','tonic'],gold:71,level:4,xp:25};
  const g=floor('kiln',{hero:'turtle',companion:'vesper',carry,powers:['frost','frost','unknown']});
  assert.equal(g.hero.key,'sniper');
  assert.equal(g.companion.name,'Vesper');
  assert.equal(g.keep,undefined);
  assert.equal(g.rescues,1);
  assert.deepEqual(g.powers,['frost']);
  const h=g.hero;
  assert.equal(h.hp,h.maxHp);
  assert.equal(h.mana,h.maxMana);
  assert.deepEqual(h.cd,[0,0,0,0]);
  assert.deepEqual({items:h.items,gold:h.gold,level:h.level,xp:h.xp},carry);
  assert.ok(order(g,{type:'use',slot:1}));
  assert.deepEqual(carry.items,['talon','ward','tonic']);
});

test('every encounter, pickup and exit is accessible after its gates open',()=>{
  for (const room of Object.keys(depths)) {
    const g=floor(room);
    for (const s of g.structures) if (s.kind==='gate') {
      assert.equal(order(g,{type:'attack',target:s.id}),false);
      s.hp=0;
      g.breaches++;
    }
    const posts=g.structures.filter(s=>s.kind==='post');
    for (const p of [...posts,...g.units,...g.pickups,...g.traps,g.exit]) {
      const walker={x:40,z:55,side:0};
      for (let i=0;i<500;i++) if (!walk(g,walker,p,7.3,STEP)) break;
      assert.ok(dist(walker,p)<.5,room+' at '+p.x+', '+p.z);
    }
  }
});

test('walls block basic shots and aimed spells without spending mana or changing facing',()=>{
  const g=floor('cells'), h=g.hero;
  g.units=[h,g.companion];
  const target=spawn(g,'brute',50,55);
  target.sentry={x:50,z:55};
  assert.ok(dist(h,target)<=h.range && !visible(g,h,target));
  const before=structuredClone(h);
  assert.equal(order(g,{type:'cast',slot:0,x:50,z:55}),false);
  assert.deepEqual(h,before);
  assert.equal(g.log.length,0);
  advance(g,STEP);
  assert.equal(target.hp,target.maxHp);
  assert.equal(h.attack,-10);
});

function pair(companion='turtle',powers=[]) {
  const g=floor('cells',{companion,powers,carry:{level:4,xp:0,gold:0,items:[]}});
  g.units=[g.hero,g.companion];
  g.hero.attack=100;
  return g;
}

test('each companion uses a distinct automatic spell',()=>{
  for (const key of ['turtle','danny','vesper']) {
    const g=pair(key), c=g.companion;
    g.hero.hp=50;
    const foe=spawn(g,'brute',42,50);
    foe.sentry={x:42,z:50};
    advance(g,STEP);
    assert.equal(c.cd,c.cooldown);
    assert.ok(g.events.some(e=>e.type==='ally' && e.source===c.id && e.text.includes(c.ability)));
    if (key==='turtle') {
      assert.ok(c.shield && g.hero.shield);
      assert.equal(foe.tauntBy,c.id);
    } else if (key==='danny') {
      assert.ok(foe.cursedUntil>g.time && foe.hp<foe.maxHp);
    } else {
      assert.ok(g.hero.hp>200 && foe.stunUntil>g.time);
    }
  }
});

test('the companion recovers, but Fen can only be rescued once in a room',()=>{
  const g=pair();
  function drop(u) {
    g.zones.push({x:u.x,z:u.z,r:.8,side:1,kind:'mage',id:70,damage:5000,until:g.time+STEP});
    advance(g,STEP);
  }
  drop(g.companion);
  assert.equal(g.companion.hp,0);
  const copy=restore(g);
  assert.equal(copy.companion,copy.units.find(u=>u.kind==='companion'));
  advance(g,10);
  for (let i=0;i<600;i++) advance(copy,1/60);
  assert.deepEqual(copy,g);
  assert.equal(g.companion.hp,g.companion.maxHp);
  drop(g.hero);
  assert.equal(g.rescues,0);
  assert.equal(g.outcome,null);
  advance(g,6);
  assert.equal(g.hero.hp,g.hero.maxHp);
  drop(g.hero);
  assert.equal(g.outcome,'lost');
  assert.equal(g.hero.deaths,2);
});

test('companions step clear of overlapping warning circles',()=>{
  const g=pair('vesper');
  const c=g.companion;
  for (const x of [43,48]) {
    g.zones.push({id:88,x,z:55,r:3,side:1,kind:'bell',damage:300,until:1.2});
  }
  advance(g,1.25);
  assert.equal(c.hp,c.maxHp);
  assert.ok(dist(c,{x:43,z:55})>3);
});

test('attack-move prioritizes a ward, but a direct order keeps the chosen target',()=>{
  for (const direct of [false,true]) {
    const g=pair(), h=g.hero;
    h.attack=-10;
    g.companion.attack=g.companion.cd=30;
    const boss=spawn(g,'boss',40,49);
    const ward=spawn(g,'mage',43,47);
    ward.wardFor=boss.id;
    const cmd=direct ? {target:boss.id} : {x:40,z:49};
    assert.ok(order(g,{type:'attack',...cmd}));
    advance(g,STEP);
    assert.equal(boss.hp<boss.maxHp,direct);
    assert.equal(ward.hp<ward.maxHp,!direct);
  }
});

test('the six power choices change impact, movement, protection and cooldowns',()=>{
  assert.equal(new Set(POWERS.map(p=>p.key)).size,6);
  const command=(g,slot,x,z)=>assert.ok(order(g,{type:'cast',slot,x,z}));
  const vines=pair('turtle',['bloom','frost']);
  vines.companion.cd=vines.companion.attack=20;
  const target=spawn(vines,'brute',40,50);
  target.hp=target.maxHp=1000;
  target.sentry={x:40,z:50};
  command(vines,0,40,50);
  const amount=1000-target.hp;
  assert.ok(amount>0 && target.rootUntil===2);
  advance(vines,1);
  assert.equal(target.hp,1000-2*amount);
  assert.equal(target.z,50);

  const shelter=pair('vesper',['gale','haven']);
  shelter.hero.hp=100;
  shelter.companion.hp=100;
  command(shelter,1,40,52);
  assert.equal(shelter.hero.hp,190);
  assert.equal(shelter.hero.cd[1],5);
  command(shelter,2);
  assert.equal(shelter.hero.hp,310);
  assert.equal(shelter.companion.hp,220);
  assert.ok(shelter.companion.shield>0);

  const arrow=pair('danny',['pierce','echo']);
  const wide=spawn(arrow,'brute',44,45);
  wide.hp=wide.maxHp=1000;
  command(arrow,0,35,51);
  command(arrow,1,40,53);
  command(arrow,3,40,35);
  assert.equal(wide.hp,1000-Math.round(195*arrow.hero.power*1.7));
  assert.deepEqual(arrow.hero.cd.slice(0,2),[0,0]);
  assert.ok(arrow.hero.cd[3]>0);
});

test('the Gaoler calls two wards and the door stays closed until the guards fall too',()=>{
  const g=floor('warden');
  const boss=g.units.find(u=>u.kind==='boss');
  const guards=()=>g.units.filter(u=>u.wardFor===boss.id);
  boss.hp=boss.maxHp*.65;
  advance(g,STEP);
  assert.equal(boss.phase,1);
  assert.equal(guards().length,2);
  boss.hp=boss.maxHp*.3;
  advance(g,STEP);
  assert.equal(boss.phase,2);
  assert.equal(guards().length,4);
  boss.hp=0;
  advance(g,STEP);
  assert.equal(g.exit.open,false);
  for (const u of guards()) u.hp=0;
  advance(g,STEP);
  assert.equal(g.exit.open,true);
  assert.equal(g.outcome,null);
  assert.ok(g.structures.find(s=>s.id===g.exitGate).hp===0);
});

// A run only carries kit and learned powers. Drive the objectives with
// ordinary input, including picking up the actual keys and leaving on foot.
function play(g) {
  const h=g.hero;
  while (!g.outcome && g.time<220) {
    if (h.hp) {
      if (dist(h,g.focus)>1.5) order(g,{type:'attack',x:g.focus.x,z:g.focus.z});
      else if (h.goal) order(g,{type:'stop'});
      const v=g.units.filter(u=>u.side && u.hp && !u.hidden && visible(g,h,u))
        .sort((a,b)=>dist(h,a)-dist(h,b))[0];
      if (v && dist(h,v)<14) {
        for (const slot of [0,3]) if (h.level>slot && !h.cd[slot]) {
          order(g,{type:'cast',slot,x:v.x,z:v.z});
        }
      }
      if (h.level>=3 && !h.cd[2] && h.hp<h.maxHp*.7) order(g,{type:'cast',slot:2});
      if (h.items.includes('oak') && h.hp<h.maxHp*.7 && !h.itemCd.oak) {
        order(g,{type:'use',slot:h.items.indexOf('oak')});
      }
      for (const key of ['talon','blood','oak','comet']) {
        if (h.items.includes(key)) continue;
        if (!getPrice(g,key).reason) order(g,{type:'buy',key});
        break;
      }
    }
    advance(g,1);
  }
}

for (const [companion,first,second] of [['turtle','kiln','bridge'],['danny','crypt','choir'],['vesper','kiln','choir']]) {
  test(companion+' can escape through '+first+' and '+second+' on Story',()=>{
    let carry;
    const rooms=['cells',first,'sluice',second,'warden'];
    for (const [i,room] of rooms.entries()) {
      const powers=['bloom','gale','haven','pierce'].slice(0,i);
      const g=floor(room,{companion,carry,powers,difficulty:.8,seed:42+83*i});
      play(g);
      assert.equal(g.outcome,'won',room+' · '+g.focus.label+' · '+g.reason);
      assert.equal(g.count,g.total);
      assert.ok(g.exit.open && dist(g.hero,g.exit)<=g.exit.r);
      assert.equal(g.companion.key,companion);
      if (room==='cells') assert.equal(g.pickups.some(p=>p.kind==='key'),false);
      if (room==='sluice') assert.ok(g.guardTime<1e-7);
      if (room==='bridge') assert.equal(g.wave,3);
      if (room==='choir') assert.equal(g.stats.posts,3);
      const {gold,level,xp,items}=g.hero;
      carry={gold,level,xp,items};
    }
  });
}
