import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, levelById, SIM_DT } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { stateHash } from '../src/lockstep-hash.js';
import { guestCommand } from '../src/multiplayer-command.js';
import { fogVisionSources, setFogViewer } from '../src/fog-of-war.js';
import { resolveSpellAim } from '../src/field-aim.js';
import { recheckCast } from '../src/field-casting.js';
import { heroAbility, abilityCooldown } from '../src/hero-abilities.js';
import { applyUnitBuff } from '../src/combat-buffs.js';

const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed, level.theme, level);
function match(key, snap = null) {
  return new Game(map, 'normal', [key, 'draco', 'tiger', 'turtle'], snap, level.id, 'campaign', { rngSeed: 1108 });
}

function duel(key = 'sven', slot = 0, extra = 2) {
  const g = match(key);
  const [h, ally, foe, other] = g.heroes;
  h.level = 5;
  g._refreshHeroDerived(h,false);
  setFogViewer(g,0);
  g.zombies = [];
  const ability = heroAbility(h.def,slot);
  Object.assign(h, { x:34, z:40.5 });
  Object.assign(foe, { x:h.x + ability.range + extra, z:h.z });
  Object.assign(ally, { x:foe.x - 1, z:h.z + 3 });
  for (let p=0;p<4;p++) g.exec({ t:'hhalt', k:'stop', p });
  const cmd = { t:'cast', p:0, slot, id:foe.id, stepIn:true };
  const aim = (distance=0, covered=false, touch=false) => resolveSpellAim(g,h,ability,fogVisionSources(g),{
    project:u=>({distance:u===foe?distance:u===other?21:35,world:u}),
    covered:()=>covered, ground:()=>null, touch, stepIn:true,
  });
  const ticks = n => {for(let i=0;i<n;i++) g.update(SIM_DT);};
  return {g,h,foe,other,cmd,aim,ticks,ability};
}

test('aim only offers the step on an exact visible pick, favors in-range, rechecks on buffer release',()=>{
  const {g,h,foe,other,cmd,aim} = duel();
  const pick = aim();
  assert.deepEqual(pick.input, {id:foe.id,stepIn:true});
  assert.ok(pick.approach.x>36 && pick.approach.x<36.1);
  assert.equal(aim(16).input,null);
  assert.equal(aim(16,false,true).target,foe);
  assert.equal(aim(0,true).input,null);
  Object.assign(other,{x:40,z:40.5});
  assert.deepEqual(aim().input,{id:other.id});
  const check=()=>recheckCast(g,h,{cmd,actor:h,at:g.time,until:2},1);
  assert.equal(check(),true);
  foe.weaveT=1;
  assert.equal(check(),false);
  g.exec(cmd);
  assert.equal(h.spells.approach,undefined);
});

test('walk command belongs to issuing seat and accepts no supplied endpoint or movement budget',()=>{
  const c={t:'cast',slot:0,id:16,stepIn:true};
  assert.deepEqual(guestCommand({...c,left:100},2,4),{...c,p:2});
  for(const bad of [{p:0},{stepIn:1},{stepIn:false},{x:1,z:1},{slot:undefined},{id:undefined}])
    assert.equal(guestCommand({...c,...bad},2,4),null);
});

for(const [key,slot] of [['sven',0],['axe',1],['axe',2],['corvin',2],['lina',2],['alexander',0],['alexander',3],['sniper',2]]) {
  test(key+' '+slot+' closes a short distance before spending mana and starting the clock',()=>{
    const {g,h,cmd,foe,ability,ticks}=duel(key,slot);
    const mana=h.def.mana;
    g.exec(cmd);
    assert.ok(h.spells.approach);
    assert.equal(h.spells.mana,mana);
    assert.equal(abilityCooldown(h,slot),0);
    ticks(1);
    assert.ok(h.x>34);
    const snap=JSON.parse(JSON.stringify(g.snapshot()));
    const copy=match(key,snap);
    setFogViewer(copy,3);
    assert.deepEqual(copy.heroes[0].spells.approach,h.spells.approach);
    for(let i=0;i<48;i++){
      if(h.spells.approach)assert.equal(h.spells.mana,mana);
      ticks(1);
      copy.update(SIM_DT);
      if(abilityCooldown(h,slot)>0)break;
    }
    assert.equal(h.spells.approach,undefined);
    assert.ok(abilityCooldown(h,slot)>0);
    assert.ok(h.spells.mana<mana);
    assert.ok(Math.hypot(h.x-foe.x,h.z-foe.z)<=ability.range+.0001);
    assert.equal(stateHash(copy),stateHash(g));
  });
}

test('a walk is bounded by the actual route, duration, range, visibility and available mana',()=>{
  for(const reason of ['wall','stun','root','taunt','stealth','exhausted','flee','fog','slow','lost','revive']){
    const {g,h,cmd,foe,ticks}=duel();
    g.exec(cmd);
    assert.ok(h.spells.approach);
    if(reason==='wall')g.clearStride=()=>false;
    if(['stun','root','taunt'].includes(reason))applyUnitBuff(h,reason,foe.id,2,{[reason]:foe.id});
    if(reason==='stealth')foe.weaveT=1;
    if(reason==='exhausted')h.spells.mana=0;
    if(reason==='flee')foe.x+=2;
    if(reason==='fog'){foe.x=70;foe.z=16;}
    if(reason==='slow')applyUnitBuff(h,'slow',foe.id,2,{speed:-.98});
    if(reason==='lost')foe.dead=true;
    if(reason==='revive')h.dead=true;
    ticks(reason==='slow'?48:1);
    assert.equal(h.spells.approach,undefined,reason);
    assert.equal(h.abilCd,0,reason);
  }
  const {g,h,cmd}=duel('sven',0,3.51);
  g.exec(cmd);
  assert.equal(h.spells.approach,undefined);
  assert.equal(h.orderKind,'stop');
});

test('a new player order immediately overrides the walk, while a neutral stick leaves it alone',()=>{
  for(const c of [{t:'horder',x:32,z:40,k:'move'},{t:'hhalt',k:'stop'},
    {t:'hdir',x:1,z:0},{t:'dodge',x:0,z:1},{t:'cast',slot:1},{t:'focus',id:null}]){
    const {g,h,cmd}=duel();
    g.exec(cmd);
    g.exec({t:'hdir',x:0,z:0,p:0});
    assert.ok(h.spells.approach);
    g.exec({...c,p:0});
    assert.equal(h.spells.approach,undefined,c.t);
    if(c.t==='horder')assert.equal(h.orderX,c.x);
  }
});
