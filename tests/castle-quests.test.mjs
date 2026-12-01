import test from 'node:test';
import assert from 'node:assert/strict';
import {CASTLE_OPERATIONS as ops,tickCastleQuests as tick,onCastleQuestKill as kill,castleQuestObjectives as list} from '../src/castle-quests.js';
function make(){
 let serial=0;
 return {time:0,gold:0,hq:{cx:4,cz:4},heroes:[{x:4,z:4},{x:5,z:5}],zombies:[],occ:new Uint8Array(64**2),
 map:{size:64,isWalkable:(x,z)=>x!==32},msg(){},
 _spawnZombie(type,x,z){const enemy={id:++serial,type,x,z,hp:1};this.zombies.push(enemy);return enemy;}};
}
function at(g,t){g.time=t;tick(g,1);}
test('field cargo survives rejoin, needs same living carrier to return, pays once',()=>{
 const g=make();at(g,359);assert.deepEqual(list(g),[]);
 at(g,360);const q=g.castleQuests.ops[0];Object.assign(g.heroes[1],{x:q.x,z:q.z});at(g,361);
 assert.equal(q.stage,'return');g.heroes[1].dead=true;at(g,362);assert.equal(q.stage,'field');
 g.heroes[1].dead=false;at(g,363);g.castleQuests=JSON.parse(JSON.stringify(g.castleQuests));
 Object.assign(g.heroes[1],{x:4,z:4});at(g,364);at(g,365);assert.equal(g.gold,100);assert.deepEqual(list(g),[]);
});
test('all three distinctive elites march; only killing exact unit pays once; all selectable points reachable',()=>{
 const g=make();at(g,105*60);assert.equal(g.castleQuests.ops.length,7);
 for(const q of g.castleQuests.ops){assert.ok(q.x<32);if(q.stage!=='fight')continue;
 const d=ops.find(d=>d.id===q.id),e=g.zombies.find(e=>e.id===q.enemy);assert.equal(e.hp,d.hp);assert.equal(e.type,d.type);
 const before=g.gold;kill(g,{id:2222});assert.equal(g.gold,before);kill(g,e);kill(g,e);assert.equal(g.gold,before+d.reward);}
 assert.equal(g.gold,780);assert.ok(list(g).every(o=>o.kind==='quest'));assert.equal(g.finalStand,undefined);
});
test('repair requires hero presence; relay is contested and does not duplicate guards on restore',()=>{
 const g=make();at(g,4100);
 for(const id of ['skiff','relay']){
 const q=g.castleQuests.ops.find(o=>o.id===id),d=ops.find(d=>d.id===id);
 Object.assign(g.heroes[0],{x:q.x,z:q.z});at(g,++g.time);
 if(id==='relay'){assert.equal(q.work,0);const n=g.zombies.length;at(g,++g.time);assert.equal(g.zombies.length,n);g.zombies.forEach(z=>z.dead=true);}
 const held=q.work;Object.assign(g.heroes[0],{x:1,z:1});at(g,++g.time);assert.equal(q.work,held);
 Object.assign(g.heroes[0],{x:q.x,z:q.z});for(let i=0;i<d.duration;i++)at(g,++g.time);
 assert.equal(q.stage,'done');}
});
test('aggressive raiders trigger elite and side objective before six minutes; waiting never respawns them',()=>{
 const g=make();g.stats={nests:1};at(g,90);
 assert.deepEqual(g.castleQuests.ops.map(q=>q.id),['blackbox','breaker']);
 at(g,1081);assert.equal(g.zombies.length,1);assert.equal(g.castleQuests.ops.length,2);
});

test('the optional order quotes its total reward without promising the full amount to every seat',()=>{
 const g=make();at(g,360);
 assert.match(list(g)[0].text,/Reward: 100 gold\./);
 g.commanderBases=[{},{},{},{}];
 assert.match(list(g)[0].text,/Reward: 100 gold split across 4 commanders\./);
 assert.equal(g.gold,0);
});

test('cargo instruction and locate marker follow the same carrier and receiving center after loss',()=>{
 const g=make();g.heroes[1].def={name:'Alexander Thomas'};
 g.map.sites=[{name:'Last Grip'},{name:'Counterweight Cut'},{name:'Blue Lung'}];g.commanderBases=[{site:0},{site:1}];
 const own={ownerSeat:1,cx:40,cz:24},alternate={ownerSeat:0,cx:16,cz:12};
 g.hq=alternate;g.hqFor=()=>own;g.castleQuests={ops:[{id:'blackbox',stage:'return',carrier:1,x:9,z:8}]};
 const check=(line,x,z)=>{const o=list(g)[0];assert.ok(o.text.startsWith(line),o.text);assert.deepEqual([o.x,o.z],[x,z]);};
 check('Bring Alexander Thomas to the Keep at Counterweight Cut.',40,24);
 g.hqFor=()=>null;check('Bring Alexander Thomas to the Keep at Last Grip.',16,12);
 g.hqFor=()=>({ownerSeat:1,expansionSite:2,expansionHall:true,cx:28,cz:44});check('Bring Alexander Thomas to the outpost at Blue Lung.',28,44);
 g.hq=null;g.hqFor=()=>null;check('Alexander Thomas has the cargo. No Keep is available for delivery.',9,8);
});
