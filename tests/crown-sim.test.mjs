import test from 'node:test';
import assert from 'node:assert/strict';
import { createBattle, advance, order, restore, getPrice, skills, STEP } from '../src/crown/sim.js';
import { dist, walk, updateSight } from '../src/crown/sim-field.js';
import { spawn } from '../src/crown/sim-combat.js';
import { refreshStats } from '../src/crown/sim-gear.js';

const gate={id:1,kind:'hold',keepName:'River Gate',cargo:'people',duration:270};
const escort={id:2,kind:'escort',pattern:1,duration:210};
const siege={id:5,kind:'siege',pattern:4,duration:240};
const boss={id:10,kind:'boss',pattern:4,act:2,biome:'wood',duration:180,bossName:'The Owl Knight'};
const foes=g=>g.units.filter(u=>u.side && u.hp && !u.hidden);

test('seeded orders replay across frame rates and a restored battle keeps live aliases',()=>{
  const start=()=>createBattle(escort,{seed:1234});
  const g=start();
  assert.equal(order(g,{type:'cast',slot:3,x:14,z:14}),false);
  assert.match(g.notice,/level 4/);
  assert.equal(order(g,{type:'move',x:NaN,z:40}),false);
  assert.equal(g.log.length,0);
  order(g,{type:'attack',x:18,z:34});
  advance(g,1.25);
  order(g,{type:'cast',slot:0,x:18,z:34});
  order(g,{type:'buy',key:'ward'});
  order(g,{type:'use',slot:0});
  advance(g,3);
  order(g,{type:'dodge',x:30,z:33});
  advance(g,.25);
  const copy=restore(JSON.stringify(g));
  assert.equal(copy.hero,copy.units.find(u=>u.kind==='hero'));
  assert.equal(copy.keep,copy.structures.find(s=>s.kind==='keep'));
  assert.equal(copy.wagon,copy.units.find(u=>u.kind==='wagon'));
  assert.notEqual(copy.hero,g.hero);
  advance(g,35);
  for (let frame=0;frame<35*60;frame++) advance(copy,1/60);
  assert.deepEqual(copy,g);

  const replay=start();
  for (const [step,cmd] of g.log) {
    advance(replay,(step-replay.steps)*STEP);
    assert.equal(order(replay,cmd),true);
  }
  advance(replay,(g.steps-replay.steps)*STEP);
  assert.deepEqual(replay,g);
  assert.throws(()=>restore({version:0}),/incompatible/);
});

test('the River Gate replenishes only open roles',()=>{
  const g=createBattle(gate);
  const guards=g.units.filter(u=>u.role!=null);
  assert.equal(guards.length,18);
  assert.equal(g.cap,18);
  assert.equal(g.units.filter(u=>u.side).length,27);
  assert.equal(g.structures.filter(s=>s.kind==='gate').length,3);
  const last=g.lastId;
  for (const u of guards.slice(0,6)) u.hp=0;
  advance(g,4.5);
  const alive=g.units.filter(u=>u.role!=null);
  assert.equal(alive.filter(u=>u.id>last).length,3);
  assert.equal(new Set(alive.map(u=>u.role)).size,g.defenders);
  assert.ok(g.defenders<=g.cap);
});

test('autoattacking at the starting position cannot clear the opening on any difficulty',()=>{
  for (const difficulty of [.8,1,1.17]) {
    const g=createBattle(gate,{seed:63374,difficulty});
    advance(g,gate.duration);
    assert.equal(g.outcome,'lost');
    assert.equal(g.keep.hp,0);
    assert.match(g.reason,/River Gate/);
    assert.ok(g.count<63);
    assert.equal(g.log.length,0);
  }
});

test('only prior decisions apply, and permanent rewards do not leak into fresh runs',()=>{
  const plain=createBattle(gate);
  const g=createBattle({...gate,id:21,act:5},{
    choices:{5:'aid',10:'force',15:'aid',20:'force',25:'force'},
    relics:['bell','ledger','cloak','standard','crown'],
  });
  assert.equal(g.cap,plain.cap+4);
  assert.equal(g.hero.damage,plain.hero.damage+6);
  assert.equal(g.hero.maxHp,plain.hero.maxHp+60);
  assert.equal(g.hero.gold,plain.hero.gold+50);
  assert.equal(g.hero.power,plain.hero.power+.18);
  assert.equal(g.hero.speed,plain.hero.speed*1.08);
  assert.deepEqual(createBattle(gate),plain);
});

test('crafting credits ingredients and frees their slots, sales cannot kill the hero',()=>{
  const g=createBattle(gate), h=g.hero;
  h.gold=2000;
  const buy=key=>order(g,{type:'buy',key});
  for (const key of ['thorn','boots','brooch','amber','tonic','tonic']) assert.ok(buy(key));
  assert.equal(buy('ward'),false);
  assert.deepEqual(getPrice(g,'talon'),{price:77,consumes:[0,1],reason:''});
  const gold=h.gold;
  assert.ok(buy('talon'));
  assert.equal(h.gold,gold-77);
  assert.equal(buy('talon'),false);
  assert.ok(buy('oak'));
  assert.deepEqual(h.items,['tonic','tonic','talon','oak']);
  assert.equal(getPrice(g,'oath').price,120);
  assert.ok(order(g,{type:'use',slot:3}));
  assert.equal(h.shield,220);
  assert.equal(order(g,{type:'use',slot:3}),false);
  h.hp=1;
  const before=h.gold;
  assert.ok(order(g,{type:'sell',slot:3}));
  assert.equal(h.hp,1);
  assert.equal(h.gold,before+Math.floor(215*.6));
  assert.ok(order(g,{type:'use',slot:0}));
  assert.equal(h.hp,171);
  assert.deepEqual(h.items,['tonic','talon']);
});

function spar(hero='sniper') {
  const g=createBattle(gate,{hero});
  g.units=[g.hero];
  g.hero.level=4;
  refreshStats(g);
  return g;
}

test('brush conceals both sides, attacks break cover and lanterns reveal concealed targets',()=>{
  const g=spar(), h=g.hero, bush=g.brush[0];
  h.x=bush.x;
  h.z=bush.z;
  const brute=spawn(g,'brute',h.x-9,h.z);
  updateSight(g);
  assert.ok(h.hidden);
  advance(g,STEP);
  assert.equal(brute.hp,brute.maxHp);
  assert.ok(order(g,{type:'attack',target:brute.id}));
  advance(g,STEP);
  assert.equal(h.hidden,false);
  assert.ok(brute.slowUntil>g.time);
  h.x=bush.x-9;
  brute.x=bush.x;
  updateSight(g);
  assert.ok(brute.hidden);
  assert.equal(order(g,{type:'attack',target:brute.id}),false);
  assert.ok(order(g,{type:'buy',key:'ward'}));
  assert.ok(order(g,{type:'use',slot:0}));
  updateSight(g);
  assert.ok(!brute.hidden);
  assert.ok(order(g,{type:'attack',target:brute.id}));
});

test('hero abilities consume mana and recharge, and the guardian and rogue have distinct combos',()=>{
  for (const key of ['turtle','danny','sniper']) {
    const g=spar(key), h=g.hero;
    for (const [slot,ability] of skills(key).entries()) {
      const cmd={type:'cast',slot,x:h.x,z:h.z-6}, mana=h.mana;
      assert.equal(order(g,cmd),true,ability.name);
      assert.equal(h.cd[slot],ability.cooldown);
      assert.equal(h.mana,mana-ability.mana);
      assert.equal(order(g,cmd),false);
    }
    assert.ok(h.passive);
  }
  const g=spar('turtle');
  const front=spawn(g,'brute',40,40), side=spawn(g,'brute',42,42);
  order(g,{type:'attack',target:front.id});
  advance(g,STEP);
  assert.ok(front.hp<side.hp && side.hp<side.maxHp);
  const n=spar('danny');
  const enemy=spawn(n,'brute',40,36);
  order(n,{type:'cast',slot:0,x:40,z:36});
  const mana=n.hero.mana;
  order(n,{type:'attack',target:enemy.id});
  advance(n,STEP);
  assert.ok(n.hero.mana>=mana+15);
  assert.equal(enemy.cursedUntil,0);
});

test('dodging a telegraph avoids the hit, ignoring one causes a timed respawn',()=>{
  const g=spar(), h=g.hero;
  const warn=()=>g.zones.push({x:h.x,z:h.z,r:9,kind:'mage',side:1,damage:900,id:123,until:g.time+STEP});
  warn();
  order(g,{type:'dodge',x:h.x,z:h.z-5});
  advance(g,STEP);
  assert.equal(h.hp,h.maxHp);
  assert.equal(order(g,{type:'dodge',x:h.x,z:h.z-5}),false);
  advance(g,1);
  warn();
  advance(g,STEP);
  assert.equal(h.hp,0);
  assert.equal(g.stats.deaths,1);
  assert.ok(g.events.some(e=>e.type==='down' && e.killer==='Tidecaller'));
  assert.equal(order(g,{type:'attack',x:40,z:40}),false);
  advance(g,h.respawn);
  assert.equal(h.hp,h.maxHp);
  assert.ok(g.events.some(e=>e.type==='respawn'));
});

test('movement gets around a house corner and cannot walk through an intact enemy wall',()=>{
  const g=createBattle({...escort,id:16,act:4,pattern:0});
  const u={x:54,z:16,side:0}, goal={x:40,z:5};
  for (let n=0;n<200;n++) if (!walk(g,u,goal,7.3,STEP)) break;
  assert.ok(dist(u,goal)<.1);

  const a=createBattle(siege), door=a.structures.find(s=>s.kind==='gate');
  const point={x:door.x,z:a.wallZ-4}, player={x:door.x,z:a.wallZ+4,side:0};
  for (let n=0;n<40;n++) walk(a,player,point,7,STEP);
  assert.ok(player.z>a.wallZ);
  door.hp=0;
  a.breaches++;
  for (let n=0;n<40;n++) walk(a,player,point,7,STEP);
  assert.ok(dist(player,point)<.1);
});

test('the wagon stops when the hero leaves and must survive the journey',()=>{
  const g=createBattle(escort);
  assert.ok(dist(g.hero,g.wagon)>2.5);
  assert.ok(g.units.filter(u=>u.role!=null).every(u=>dist(u,g.wagon)>3));
  g.hero.x=5;
  advance(g,3);
  assert.equal(g.wagon.z,45);
  assert.equal(g.focus.label,'Return to the wagon');
  g.wagon.hp=0;
  advance(g,STEP);
  assert.equal(g.outcome,'lost');
  assert.match(g.reason,/wagon/);
  assert.deepEqual(restore(g),g);
});

test('a post must be uncontested and grants its reinforcements only once',()=>{
  const g=createBattle({id:4,kind:'capture',pattern:3});
  const p=g.structures.find(s=>s.kind==='post'), cap=g.cap;
  g.hero.x=p.x;
  g.hero.z=p.z;
  advance(g,.5);
  assert.equal(p.progress,0);
  g.units=g.units.filter(u=>!u.side);
  advance(g,4);
  assert.equal(p.side,0);
  assert.equal(g.count,1);
  assert.equal(g.cap,cap+2);
  assert.equal(g.hero.earned,44);
  g.nextPack=100;
  Object.assign(g.hero,{x:40,z:44});
  p.progress=.001;
  const raider=spawn(g,'brute',p.x,p.z);
  raider.stunUntil=100;
  advance(g,3);
  assert.equal(p.side,2);
  assert.equal(g.cap,cap);
  assert.equal(g.units.some(u=>u.guardPost===p.id),false);
  assert.ok(g.events.some(e=>e.type==='notice' && e.text.includes('post')));
  raider.hp=0;
  Object.assign(g.hero,{x:p.x,z:p.z});
  advance(g,4);
  assert.equal(p.side,0);
  assert.equal(g.cap,cap+2);
  assert.equal(g.hero.earned,51);
});

test('targeting a sealed keep attacks a gate first and a breach triggers the counterattack',()=>{
  const g=createBattle(siege,{hero:'turtle'}), h=g.hero;
  g.units=[h];
  const gates=g.structures.filter(s=>s.kind==='gate');
  const keep=g.structures.find(s=>s.kind==='keep' && s.side);
  h.x=gates[1].x;
  h.z=g.wallZ+3;
  assert.ok(order(g,{type:'attack',target:keep.id}));
  advance(g,STEP);
  assert.equal(keep.hp,keep.maxHp);
  assert.equal(gates[1].maxHp-gates[1].hp,Math.round(h.damage*1.4));
  gates[1].hp=1;
  advance(g,1);
  assert.equal(g.phase,1);
  assert.ok(g.events.some(e=>e.type==='breach'));
  assert.ok(foes(g).length>=5);
});

test('both boss thresholds call bodyguards and defeating them removes damage protection',()=>{
  const g=createBattle(boss);
  const leader=g.units.find(u=>u.kind==='boss');
  leader.hp=Math.floor(.68*leader.maxHp);
  advance(g,STEP);
  assert.equal(leader.phase,1);
  const guards=()=>g.units.filter(u=>u.wardFor===leader.id);
  assert.equal(guards().length,2);
  g.hero.z=leader.z+8;
  const before=leader.hp;
  order(g,{type:'attack',target:leader.id});
  advance(g,STEP);
  assert.equal(before-leader.hp,Math.round(g.hero.damage*.35));
  for (const guard of guards()) guard.hp=0;
  advance(g,.8);
  assert.equal(before-leader.hp,Math.round(g.hero.damage*.35)+g.hero.damage);
  leader.hp=Math.floor(.34*leader.maxHp);
  advance(g,STEP);
  assert.equal(leader.phase,2);
  assert.equal(guards().length,2);
});

// Exercise the same public commands as a player following the objective
// marker, buying upgrades and using Q and R. No state edits or debug wins.
function play(mission) {
  const boon=mission.act===2 ? {relics:['bell'],choices:{5:'aid'}} : {};
  const g=createBattle(mission,boon), h=g.hero;
  const bag=['thorn','boots','talon','brooch','blood','amber','comet','oak','oath'];
  const radius={escort:4,capture:3,hold:6};
  while (!g.outcome && g.time<400) {
    if (h.hp) {
      const target=foes(g).sort((a,b)=>dist(h,a)-dist(h,b))[0];
      const goal=g.focus, distance=dist(h,goal);
      if (distance>(radius[mission.kind] || 8)) {
        const move=(mission.kind==='escort' && dist(h,g.wagon)>8) || (mission.kind==='capture' && distance<7);
        order(g,{type:move?'move':'attack',x:goal.x,z:goal.z});
      } else if (h.goal) order(g,{type:'stop'});
      if (target && dist(h,target)<=14) {
        for (const slot of [0,3]) if (!h.cd[slot] && h.level>slot) {
          order(g,{type:'cast',slot,x:target.x,z:target.z});
        }
      }
      if (bag.length && !getPrice(g,bag[0]).reason) order(g,{type:'buy',key:bag.shift()});
    }
    advance(g,1.5);
    assert.ok(g.defenders<=g.cap);
  }
  return g;
}

const hunt={id:3,kind:'hunt',pattern:2,duration:180};
const capture={id:4,kind:'capture',pattern:3,duration:210};
for (const mission of [gate,escort,hunt,capture,siege,boss]) {
  test(mission.kind+' can be completed by issuing orders on the regular difficulty',()=>{
    const g=play(mission);
    assert.equal(g.outcome,'won',g.reason || 'Objective timed out');
    assert.equal(g.count,g.total);
    assert.ok(g.hero.level>1 && g.stats.kills>0 && g.hero.items.length>0);
    if (mission===gate) {
      assert.equal(g.stats.saved,63);
      assert.equal(g.saved,9);
      assert.equal(g.time,270);
      assert.equal(g.wave,g.waves);
      assert.ok(g.finalPush);
    }
    if (mission===escort) assert.equal(g.count,3);
    if (mission===hunt) assert.equal(g.stats.captains,3);
    if (mission===capture) assert.ok(g.stats.posts>=3);
    if (mission===siege) assert.equal(g.phase,2);
    if (mission===boss) assert.equal(g.stats.bosses,1);
    const step=g.steps;
    advance(g,60);
    assert.equal(g.steps,step);
    assert.equal(order(g,{type:'move',x:10,z:10}),false);
  });
}
