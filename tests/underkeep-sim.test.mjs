import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, order, step, objective, visible, STEP, LIMIT } from '../src/underkeep/sim.js';
import { dist, floor, place, updateSight, walk } from '../src/underkeep/sim-field.js';
import { hit } from '../src/underkeep/sim-economy.js';
import { KEY_INTERVAL } from '../src/underkeep/sim-objectives.js';

const human=[false,false,false,false];
const match=(seed=0)=>createMatch({seed,bots:human});
function tick(g,n) { for (let i=0;i<n;i++) step(g); }

test('both refuges can walk to every landmark and every camp entrance without crossing masonry',()=>{
  const g=match();
  const starts=[...g.bases,...g.shrines,...g.camps,g.vault];
  const ends=[...starts,...g.brush,...g.structures];
  for (const start of starts) {
    for (const p of ends) {
      const u={...place(start),speed:6};
      const goal=floor(g,p,u);
      for (let i=0;i<500 && dist(u,goal)>.08;i++) {
        const old=place(u);
        walk(g,u,goal);
        assert.ok(dist(old,u)<=u.speed*STEP+1e-8);
        // Check the center against actual wall faces, independently of the
        // navigation grid and line test.
        assert.ok(g.structures.every(w=>Math.abs(w.x-u.x)>=w.w/2+.49 || Math.abs(w.z-u.z)>=w.d/2+.49));
      }
      assert.ok(dist(u,goal)<.1,JSON.stringify({start,goal,u}));
    }
  }
});

test('walls stop dashes, prevent targeted casts and route walk orders around the obstacle',()=>{
  const g=match(), h=g.heroes[0];
  Object.assign(h,{x:16,z:26});
  const point={x:24,z:26}, mana=h.mana;
  assert.equal(order(g,0,{type:'cast',slot:0,...point}),false);
  assert.match(h.notice,/wall/i);
  assert.equal(h.mana,mana);
  assert.equal(h.cd[0],0);
  assert.ok(order(g,0,{type:'dodge',...point}));
  assert.equal(h.notice,'');
  assert.ok(h.x>16 && h.x<18);
  assert.equal(order(g,0,{type:'dodge',...point}),false);
  assert.ok(order(g,0,{type:'move',...point}));
  tick(g,160);
  assert.ok(dist(h,point)<.1);
  assert.equal(h.goal,null);
});

test('brush breaks hostile targeting, attacking reveals, a lantern pierces concealment',()=>{
  const g=match();
  const [h,,v]=g.heroes;
  Object.assign(h,{x:30,z:18});
  Object.assign(v,{x:35,z:18,gold:100});
  updateSight(g);
  assert.ok(h.hidden && visible(g,1,h) && !visible(g,2,h));
  assert.equal(order(g,2,{type:'attack',target:h.id}),false);
  assert.ok(order(g,0,{type:'attack',target:v.id}));
  step(g);
  assert.ok(visible(g,2,h) && v.slow>0 && v.hp<v.maxHp);
  Object.assign(h,{attack:-10,reveal:0});
  updateSight(g);
  assert.equal(visible(g,2,h),false);
  assert.ok(order(g,2,{type:'buy',key:'ward'}));
  assert.ok(order(g,2,{type:'use',slot:0}));
  assert.ok(visible(g,2,h));
  assert.equal(g.zones[0].kind,'ward');
  assert.equal(g.zones[0].end-g.zones[0].start,60);
  h.treasure=true;
  g.zones.length=0;
  updateSight(g);
  assert.ok(!h.hidden && visible(g,3,h));
});

test('an entire pack must fall, then either side can take its key, steal it on death and bank it',()=>{
  const g=match();
  const [h,,rival]=g.heroes;
  const camp=g.camps.find(c=>c.kind==='key' && c.alive);
  const pack=g.units.filter(u=>u.camp===camp.id);
  assert.equal(pack.length,3);
  Object.assign(h,place(pack[2]));
  for (const u of pack.slice(0,2)) hit(g,h,u,u.hp);
  assert.equal(g.drops.length,0);
  hit(g,h,pack[2],pack[2].hp);
  assert.equal(camp.alive,0);
  assert.equal(h.monsters,3);
  assert.ok(h.goldEarned>0 && h.level>1);
  assert.equal(g.drops.length,1);
  tick(g,18);
  assert.equal(h.keys,1);
  assert.equal(g.bank[0],0);
  assert.match(objective(g,0).title,/Bank/);
  Object.assign(rival,place(h));
  hit(g,rival,h,9999);
  assert.equal(h.keys,0);
  assert.ok(h.respawn>0 && h.deaths===1);
  assert.equal(rival.kills,1);
  assert.equal(g.drops[0].kind,'key');
  tick(g,18);
  assert.equal(rival.keys,1);
  assert.ok(order(g,2,{type:'move',...place(g.bases[1])}));
  tick(g,280);
  assert.deepEqual(g.bank,[0,1]);
  assert.equal(rival.banked,1);
  assert.equal(rival.keys,0);
  assert.ok(h.hp>0 && h.respawn===0);
});

test('a team carrying its last key protects the runner and leaves surplus keys for rivals',()=>{
  const g=match();
  const [h,ally,rival]=g.heroes;
  Object.assign(h,{x:34,z:32});
  Object.assign(ally,{x:37,z:32});
  g.bank[0]=2;
  g.drops.push({kind:'key',x:34,z:32,count:2,ready:0});
  step(g);
  assert.equal(h.keys,1);
  assert.equal(g.drops[0].count,1);
  assert.equal(objective(g,1).title,'Protect '+h.name);
  assert.equal(objective(g,1).x,h.x);
  Object.assign(h,{x:23,z:32});
  Object.assign(rival,{x:34,z:32});
  step(g);
  assert.equal(rival.keys,1);
  assert.equal(g.drops.length,0);
});

test('key rotation warns before emergence and does not wait for a previous camp to be collected',()=>{
  for (const seed of [0,1,2,3]) {
    const g=match(seed);
    const camps=g.camps.filter(c=>c.kind==='key');
    const first=camps.find(c=>c.alive);
    const next=camps.find(c=>c.respawn===KEY_INTERVAL);
    assert.equal(camps.filter(c=>c.alive).length,1);
    assert.equal(first.x+next.x,80);
    assert.equal(first.z+next.z,64);
    assert.deepEqual(place(objective(g,0)),place(first));
    tick(g,(KEY_INTERVAL-15)/STEP);
    assert.ok(g.events.some(e=>e.type==='warning' && e.source===next.id));
    tick(g,15/STEP);
    assert.equal(next.alive,3);
    assert.ok(first.alive && g.events.some(e=>e.type==='camp' && e.source===next.id));
  }
});

test('shrine claims freeze during a contest, send a capped garrison and flip to a rival',()=>{
  const g=match();
  const s=g.shrines[0], [h,,v]=g.heroes;
  const guards=side=>g.units.filter(u=>u.side===side && u.shrine===s.id && u.kind==='guard');
  Object.assign(h,place(s));
  tick(g,60);
  assert.ok(Math.abs(s.progress-.5)<.0001);
  const progress=s.progress;
  Object.assign(v,{x:s.x+2,z:s.z});
  tick(g,10);
  assert.ok(s.contested && s.progress===progress && s.side===-1);
  Object.assign(v,place(g.bases[1]));
  tick(g,60);
  assert.equal(s.side,0);
  assert.equal(h.captures,1);
  assert.equal(guards(0).length,1);
  tick(g,95/STEP);
  assert.equal(guards(0).length,3);
  Object.assign(h,place(g.bases[0]));
  tick(g,180);
  Object.assign(v,place(s));
  tick(g,120);
  assert.equal(s.side,1);
  assert.equal(v.captures,1);
  assert.equal(guards(1).length,1);
});

function openVault(g) {
  g.heroes[0].keys=3;
  step(g);
  assert.ok(g.vault.open && !g.vault.defeated);
  assert.deepEqual(g.bank,[3,0]);
  return g.units.find(u=>u.kind==='boss');
}

test('both Warden waves telegraph, mitigate damage and break only when both keepers fall',()=>{
  const g=match(), [hero,,rival]=g.heroes;
  const boss=openVault(g);
  assert.equal(hit(g,hero,boss,100),125);
  assert.equal(hit(g,rival,boss,100),100);
  for (const fraction of [2/3,1/3]) {
    boss.hp=Math.floor(boss.maxHp*fraction);
    step(g);
    assert.ok(boss.warded && g.events.some(e=>e.type==='summon'));
    assert.equal(g.zones.filter(p=>p.kind==='danger').length,2);
    assert.equal(hit(g,rival,boss,100),40);
    assert.match(objective(g,0).title,/Dodge/);
    tick(g,39);
    assert.equal(g.units.filter(u=>u.warden===boss.id).length,0);
    step(g);
    const keepers=g.units.filter(u=>u.warden===boss.id);
    assert.equal(keepers.length,2);
    for (const u of keepers) assert.deepEqual(floor(g,u),place(u));
    assert.ok(keepers.some(u=>dist(u,objective(g,2))===0));
    hit(g,rival,keepers[0],9999);
    assert.ok(boss.warded && !boss.stun);
    hit(g,hero,keepers[1],9999);
    assert.ok(!boss.warded && boss.stun===3 && g.events.some(e=>e.type==='break'));
    tick(g,65);
  }
});

test('the team behind can take a dropped treasure home, then the verdict freezes the match',()=>{
  const g=match(), [h,,rival]=g.heroes;
  const boss=openVault(g);
  Object.assign(h,place(boss));
  hit(g,h,boss,boss.maxHp);
  tick(g,18);
  assert.ok(g.vault.defeated && h.treasure && g.vault.carrier===h.id);
  assert.match(objective(g,3).title,/Stop/);
  Object.assign(rival,place(h));
  hit(g,rival,h,9999);
  assert.equal(g.vault.carrier,null);
  assert.ok(!h.treasure && g.drops.some(d=>d.kind==='treasure'));
  tick(g,18);
  assert.ok(rival.treasure && g.vault.carrier===rival.id);
  assert.ok(order(g,2,{type:'move',...place(g.bases[1])}));
  tick(g,240);
  assert.deepEqual(g.bank,[3,0]);
  assert.equal(g.outcome.winner,1);
  assert.match(g.outcome.reason,/treasure/);
  const frozen=JSON.stringify(g);
  assert.equal(order(g,2,{type:'stop'}),false);
  step(g);
  assert.equal(JSON.stringify(g),frozen);
});

test('the hard cap resolves possession, bank, shrine control and kills in order, then draws',()=>{
  for (const [winner,setup] of [
    [0,g=>{g.vault.carrier=1;g.bank[1]=3;}],
    [1,g=>{g.bank[1]=1;g.shrines[0].side=0;}],
    [0,g=>{g.shrines[1].side=0;g.heroes[2].kills=2;}],
    [1,g=>{g.heroes[2].kills=1;}],
    [-1,()=>{}],
  ]) {
    const g=match();
    setup(g);
    g.steps=LIMIT/STEP-1;
    step(g);
    assert.equal(g.time,LIMIT);
    assert.equal(g.outcome.winner,winner);
  }
});
