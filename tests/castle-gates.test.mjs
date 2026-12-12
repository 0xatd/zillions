import test from 'node:test';import assert from 'node:assert/strict';
import {Game} from '../src/game.js';import {CASTLE_FLAGSHIP_ID,enableLocalCastleTrial,levelById} from '../src/config.js';
import {TerrainField} from '../src/terrain.js';import {stateHash} from '../src/lockstep-hash.js';
import {tickOccupation} from '../src/castle-occupation.js';import {guestCommand} from '../src/multiplayer-command.js';import {raidTarget} from '../src/castle-rival-combat.js';
test('Pearl arch: physical shut/open, owner only, crossing stays put, restored door and hostile breach',()=>{
 enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),map=new TerrainField(l.seed,l.theme,{size:l.size,nests:0}),make=s=>new Game(map,'normal',['scott','danny','john','alexander'],s,l.id,'battle-or-ally',{rngSeed:428});
 let g=make();g.zombies=[];const sites=['P13','played-SW','P01','P14'].map(id=>map.sites.find(s=>s.referenceId===id));
 sites.forEach((s,i)=>Object.assign(g.heroes[i],{x:s.x,z:s.z+3}));tickOccupation(g,15);
 const plot=g.plots.find(p=>p.name==='Pearl arch'&&p.ownerSeat===1);assert.ok(plot);
 g._construct(plot,true);const id=plot.id,b=g.buildings.find(b=>b.plotId===id),k=b.z*map.size+b.x;
 const cmd={t:'setGate',p:1,id,open:true},h=g.heroes[1],enemy=g.heroes[2];
 const walk=u=>{u.x=b.cx;u.z=b.z-.35;for(let i=0;i<15;i++)g._moveActor(u,0,1,3,1/30);};
 assert.equal(g.occ[k],b.id);for(const u of [h,enemy]){walk(u);assert.ok(u.z<b.z);}
 g.exec({...cmd,p:2});assert.equal(g.occ[k],b.id);assert.equal(guestCommand({...cmd,p:2},2,4,g),null);assert.equal(guestCommand(cmd,2,4,g),null);
 const before=stateHash(g);g.exec(guestCommand(cmd,1,4,g));assert.equal(g.occ[k],0);assert.notEqual(stateHash(g),before);
 for(const u of [h,enemy]){walk(u);assert.ok(u.z>b.z+1);}
 Object.assign(enemy,{x:b.cx,z:b.cz});g.exec({...cmd,open:false});assert.equal(enemy.z,b.cz);assert.equal(g.occ[k],0);
 let saved=g.snapshot();g=make(saved);assert.equal(g.occ[k],0);assert.equal(g.plots.find(p=>p.id===id).gateOpen,true);
 for(const u of g.units)if(Math.hypot(u.x-b.cx,u.z-b.cz)<3){u.x=b.cx+4;u.z=b.cz+4;}
 g.exec({...cmd,open:false});assert.equal(g.occ[k],b.id);
 const keep=g.hqFor(1),d=Math.hypot(keep.cx-b.cx,keep.cz-b.cz);Object.assign(g.heroes[2],{x:b.cx+(b.cx-keep.cx)*3/d,z:b.cz+(b.cz-keep.cz)*3/d});
 assert.equal(raidTarget(g,2,1,true)?.id,b.id);
 const target=g.buildings.find(x=>x.id===b.id);g._damageBuilding(target,target.hp);assert.equal(g.occ[k],0);assert.notEqual(raidTarget(g,2,1)?.id,b.id);
});

test('new commander gates leave an exit until the owner closes them, including after restore', () => {
  enableLocalCastleTrial();
  const level = levelById(CASTLE_FLAGSHIP_ID);
  const map = new TerrainField(level.seed,level.theme,{size:level.size,nests:0});
  const make = snap => new Game(map,'normal',['scott',{k:'draco',computer:'normal'}],snap,
    level.id,'battle-or-ally',{rngSeed:1,builderOpening:true});
  const game = make();
  game.zombies = [];
  for (const [p,ref] of ['played-SW','P13'].entries()) {
    const site = map.sites.find(s => s.referenceId === ref);
    Object.assign(game.heroes[p],{x:site.x,z:site.z+3});
  }
  tickOccupation(game,15);
  const before = stateHash(game);
  const pending = make(JSON.parse(JSON.stringify(game.snapshot())));
  assert.equal(stateHash(pending), before);
  const future = pending.plots.find(p => p.name === 'Pearl arch' && p.ownerSeat === 0);
  pending._construct(future,true);
  assert.equal(future.gateOpen,true);
  const plot = game.plots.find(p => p.name === 'Pearl arch' && p.ownerSeat === 0);
  game._construct(plot,true);
  const door = game.buildings.find(b => b.plotId === plot.id && b.gate);
  const cell = door.z*map.size + door.x;
  assert.equal(game.occ[cell],0);
  game.exec({t:'setGate',p:1,id:plot.id,open:false});
  assert.equal(game.occ[cell],0);
  game.exec({t:'setGate',p:0,id:plot.id,open:false});
  assert.equal(game.occ[cell],door.id);
  const restored = make(JSON.parse(JSON.stringify(game.snapshot())));
  assert.equal(restored.occ[cell],door.id);
  restored.exec({t:'setGate',p:0,id:plot.id,open:true});
  assert.equal(restored.occ[cell],0);
});
