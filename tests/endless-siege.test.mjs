import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { levelById, SIM_DT, THREAT } from '../src/config.js';
import { stateHash } from '../src/lockstep-hash.js';
import { nodeRoute } from '../src/lanes.js';
import { fogMobileSources, fogVisionSources, visibleInFog } from '../src/fog-of-war.js';
import { claimTown } from './helpers/claim.mjs';

function make(snap=null) {
  const level=levelById(1);
  return new Game(new TerrainField(level.seed,level.theme,{size:level.size,nests:level.nests}),
    'normal','scott',snap,1,'survival',{rngSeed:883});
}

function conquered() {
  const g=claimTown(make());
  for(const n of g.nests.filter(n=>n.alive))g._damageNest(n,n.hp+1);
  for(const n of g.activeNodes())n.owner='player';
  // Controlled late game: all initial enemies/defenders gone, threat capped,
  // no saved/pending wave and no active boss. A living hive cannot rescue it.
  g.zombies=[];g.boss=null;g.events=[];g.threat=THREAT.max;g.threatLevel=THREAT.max+1;
  g._updateFlow(0);
  return g;
}

test('Endless Siege survives conquest: reinforcements continue at capped Threat, on reachable approaches',()=>{
  const g=conquered(), fronts=new Set(),waves=[];let bosses=0;
  const rust=g.nodes.find(n=>n.name==='Rust Hollow'),keep=g.buildings.find(b=>b.kind==='hq');
  g.hero.x=rust.x;g.hero.z=rust.z;
  assert.equal(visibleInFog(fogMobileSources(g),keep.cx,keep.cz),false,'the absent hero cannot reveal the keep');
  for(let tick=0;tick<Math.round(145/SIM_DT);tick++){
    g.events.length=0;g.update(SIM_DT);
    const wave=g.events.find(e=>e.type==='horde');
    if(!wave)continue;
    assert.ok(!wave.final && wave.wave>0);
    const sight=fogVisionSources(g);
    assert.ok(visibleInFog(sight,keep.cx,keep.cz),'standing keep remains clear during each new siege');
    assert.ok(!visibleInFog(sight,0,0),'reinforcements do not grant global reconnaissance');
    fronts.add(wave.x+','+wave.z);waves.push(g.steps);
    for(const z of g.zombies.filter(z=>!z.dead)){
      assert.ok(g.map.isWalkable(z.x|0,z.z|0) && Number.isFinite(g.flow.distAt(z.x|0,z.z|0)));
      if(z.boss)bosses++;
      // Scripted defense clears the current column. The simulation must send
      // another even after a boss was killed and Threat cannot rise further.
      g.damageZombie(z,z.hp+1,g.hero.x,g.hero.z,null,null,true);
    }
  }
  assert.equal(g.liveNests(),0);assert.equal(g.over,false);assert.equal(g.finalStand,false);
  assert.ok(waves.length>=6 && bosses>=1 && fronts.size>=2,JSON.stringify({waves,bosses,fronts:[...fronts]}));
});

test('Push leaves captured Rust Hollow for reachable front lanes, while guard/defend/rally remain distinct',()=>{
  const g=conquered(),rust=g.nodes.find(n=>n.name==='Rust Hollow');assert.ok(rust&&!rust.offMap);
  g.setStance('attack');
  const squads=[];
  for(let i=0;i<6;i++){
    const u=g._spawnUnit('soldier',rust.x,rust.z,null);
    u.targetGi=rust.gi;u.targetNodeId=rust.id;u.route=null;u.repathT=0;
    squads.push(u);
  }
  for(let t=0;t<240;t++){g.events.length=0;g.update(SIM_DT);}
  const targets=new Set();
  for(const u of squads){
    assert.notEqual(u.targetGi,rust.gi);
    assert.ok(nodeRoute(g.laneGraph,rust.gi,u.targetGi));
    assert.ok(Math.hypot(u.x-rust.x,u.z-rust.z)>1,'squad physically moved off the captured flag');
    targets.add(u.targetGi);
  }
  assert.ok(targets.size>=2,'screen more than one approach');
  for(const stance of ['guard','defend','rally']){
    if(stance==='rally')g.setRally(rust.x,rust.z);else g.setStance(stance);
    assert.equal(g.stance,stance);
    const pick=g._pickPushTarget;g._pickPushTarget=()=>assert.fail('non-Push stance was reassigned');
    g.update(SIM_DT);g._pickPushTarget=pick;
  }
});

test('legacy cleared Survival save resumes pressure exactly once and new saves preserve the next wave',()=>{
  const g=conquered();g.steps=Math.round(24/SIM_DT)-1;g.time=g.steps*SIM_DT;
  const s=g.snapshot();s.finalStand=1;
  const step=game=>{game.update(SIM_DT);return {hash:stateHash(game),waves:game.events.filter(e=>e.type==='horde').map(e=>e.wave),
    enemies:game.zombies.map(z=>[z.id,z.type,z.x,z.z])};};
  const a=step(g),r=make(s);assert.equal(r.finalStand,false);
  const b=step(r);assert.deepEqual(b,a);assert.equal(b.waves.length,1);
  const after=r.snapshot();const continued=make(after);continued.events=[];
  continued.update(SIM_DT);assert.ok(!continued.events.some(e=>e.type==='horde'));
});

test('Survival uses living hives first and does not stockpile unlimited off-screen columns',()=>{
  const g=make();g.foundCity(0);g._updateFlow(0);
  g.steps=Math.round(24/SIM_DT)-1;g.events=[];g.update(SIM_DT);
  assert.ok(g.liveNests()>0);assert.ok(!g.events.some(e=>e.type==='horde'));
  for(const n of g.nests.filter(n=>n.alive))g._damageNest(n,n.hp+1);
  g.zombies=[];g.threat=THREAT.max;g.threatLevel=THREAT.max+1;
  // The clock, route and wave choices run even if attacks are not cleared.
  // Keep the simulation positions fixed here to isolate the reinforcement cap.
  const interval=Math.round(24/SIM_DT);
  for(let i=2;i<=18;i++){g.steps=i*interval;g._updateSurvivalFront();}
  const before=g.zombies.length;
  assert.ok(before>0);g.steps=19*interval;g._updateSurvivalFront();assert.equal(g.zombies.length,before);
  const fullHash=stateHash(g);g.steps++;assert.notEqual(stateHash(g),fullHash);
});
