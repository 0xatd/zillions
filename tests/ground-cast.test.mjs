import assert from 'node:assert/strict';
import test from 'node:test';
import { CONQUEST_ID, HEROES, SIM_DT, levelById } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { applyUnitBuff } from '../src/combat-buffs.js';
import { abilityCooldown, heroAbilityEntries } from '../src/hero-abilities.js';
import { fieldApproach } from '../src/cast-approach.js';
import { spellState } from '../src/hero-spells.js';
import { resolveSpellAim } from '../src/field-aim.js';
import { recheckCast } from '../src/field-casting.js';
import { fogVisionSources, setFogViewer } from '../src/fog-of-war.js';
import { guestCommand } from '../src/multiplayer-command.js';
import { stateHash } from '../src/lockstep-hash.js';
import { buildShareReplay, replayShare } from '../src/share-replay.js';

const level=levelById(CONQUEST_ID);
const map=new TerrainField(level.seed,level.theme,level);
function create(key, snap) {
  return new Game(map,'normal',['sniper','turtle',key,'kesh'],snap,level.id,'campaign',{rngSeed:79});
}
function stage(key='rowan',slot=0,extra=2) {
  const g=create(key), h=g.heroes[2];
  g.zombies=[];
  setFogViewer(g,2);
  for(const [p,u] of g.heroes.entries()) {
    g.exec({t:'hhalt',p,k:'stop'});
    Object.assign(u,{x:[22,19,41,26][p],z:40.5,cooldown:80,level:8});
    g._refreshHeroDerived(u,false);
  }
  spellState(h);
  const ability=h.def.abilities[slot];
  const point={x:h.x-ability.range-extra,z:h.z};
  const aim=(stepIn=true)=>resolveSpellAim(g,h,ability,fogVisionSources(g),{
    ground:()=>point,project:()=>null,covered:()=>false,stepIn,
  });
  const cmd={t:'cast',p:2,slot,...point,stepIn:true};
  return {g,h,point,aim,cmd};
}

test('every fixed area can approach a visible point, restore from West and spend only on release',()=>{
  let count=0;
  for (const key of Object.keys(HEROES)) {
    for (const {ability,slot} of heroAbilityEntries(create(key).heroes[2].def)) {
      if (!fieldApproach(ability)) continue;
      const {g,h,point,aim,cmd}=stage(key,slot);
      assert.equal(aim(false).target,null,ability.key);
      const pick=aim();
      assert.deepEqual(pick.target,point,ability.key);
      assert.deepEqual(pick.input,{...point,stepIn:true});
      assert.ok(pick.approach.x<39 && pick.approach.x>38.9);
      const accepted=guestCommand({...cmd,left:80,until:200},2,4,g);
      assert.deepEqual(accepted,cmd);
      const request={actor:h,cmd,at:g.time,until:150};
      assert.equal(recheckCast(g,h,request,100),true);
      const mana=h.spells.mana;
      g.exec(accepted);
      g.update(SIM_DT);
      assert.equal(h.spells.mana,mana);
      assert.equal(abilityCooldown(h,slot),0);
      assert.equal(h.spells.approach.x,point.x);
      const copy=create(key,JSON.parse(JSON.stringify(g.snapshot())));
      setFogViewer(copy,0);
      assert.equal(stateHash(g),stateHash(copy));
      for(let i=0;i<46 && h.spells.approach;i++) {
        g.update(SIM_DT);
        copy.update(SIM_DT);
        assert.equal(stateHash(g),stateHash(copy),ability.key);
      }
      const events=g.events.filter(e=>e.type==='cast'&&e.heroId===h.id);
      assert.equal(events.length,1,ability.key);
      assert.ok(Math.hypot(point.x-h.x,point.z-h.z)<=ability.range+.001);
      if (ability.mana) assert.ok(h.spells.mana<mana,ability.key);
      else assert.equal(h.spells.mana,mana,ability.key);
      if (ability.charges) assert.ok(h.spells.charges[slot].t>0,ability.key);
      else assert.ok(abilityCooldown(h,slot)>0,ability.key);
      assert.equal(h.spells.approach,undefined);
      count++;
    }
  }
  assert.equal(count,19);
});

test('fixed areas do not acquire or pursue a target, and never force an escape to walk',()=>{
  const {g,h,cmd,point}=stage();
  const enemy=g.heroes[0];
  Object.assign(enemy,point);
  g.exec(cmd);
  assert.equal(h.spells.approach.id,undefined);
  enemy.x=8;
  for(let i=0;i<38;i++)g.update(SIM_DT);
  const cast=g.events.find(e=>e.type==='cast'&&e.heroId===h.id);
  assert.deepEqual([cast.targetX,cast.targetZ],[point.x,point.z]);
  for (const key of Object.keys(HEROES)) {
    for (const {ability,slot} of heroAbilityEntries(create(key).heroes[2].def)) {
      if (fieldApproach(ability) || ability.target!=='point') continue;
      const {g,h,cmd,aim}=stage(key,slot);
      assert.equal(aim().approach,undefined,ability.key);
      g.exec(cmd);
      assert.equal(h.spells.approach,undefined);
      assert.equal(abilityCooldown(h,slot),0);
    }
  }
});

test('the approach has a fixed budget and honors walls, fog, control, replacement orders and packet shape',()=>{
  const {g,cmd}=stage();
  for(const bad of [{p:0},{x:Infinity},{z:-1},{x:map.size},{x:undefined},{id:1},{stepIn:0}])
    assert.equal(guestCommand({...cmd,...bad},2,4,g),null);
  for(const why of ['wall','root','stop','mana','stun','far','fog']) {
    const {g,h,aim,cmd}=why==='fog'?stage('sniper',0,2):stage('rowan',0,why==='far'?3.6:2);
    if (why==='fog') Object.assign(g.heroes[3],{x:60,z:57});
    if (why==='far'||why==='fog') assert.ok(aim().warning?.hint);
    g.exec(cmd);
    if (why==='wall') g.clearStride=()=>false;
    if (why==='stop') g.exec({t:'hhalt',p:2,k:'stop'});
    if (why==='mana') h.spells.mana=0;
    if (why==='root'||why==='stun') applyUnitBuff(h,why,g.hero.id,2,{[why]:1});
    g.update(SIM_DT);
    assert.equal(h.spells.approach,undefined,why);
    assert.equal(h.x,41,why);
    assert.equal(abilityCooldown(h,0),0);
  }
});

test('a guest area order from an untouched spawn replays to the same hash',()=>{
  const g=create('rowan'), h=g.heroes[2];
  g.inputLog=[];
  const cmd=guestCommand({t:'cast',slot:0,x:h.x-13,z:h.z,stepIn:true},2,4,g);
  g.exec(cmd);
  assert.ok(h.spells.approach);
  for(let i=0;i<46;i++)g.update(SIM_DT);
  assert.ok(abilityCooldown(h,0)>0);
  assert.equal(replayShare(JSON.parse(JSON.stringify(buildShareReplay(g)))).status,'verified');
});
