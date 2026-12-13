import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, HEROES, levelById, SIM_DT } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { abilityCooldown, heroAbility, heroAbilityEntries, setAbilityCooldown } from '../src/hero-abilities.js';
import { CAST_AHEAD, castBarrier, recheckCast } from '../src/field-casting.js';
import { beginApproach, checkApproach, stepApproach } from '../src/cast-approach.js';
import { guestCommand } from '../src/multiplayer-command.js';
import { applyUnitBuff } from '../src/combat-buffs.js';
import { setFogViewer } from '../src/fog-of-war.js';
import { spellState } from '../src/hero-spells.js';
import { stateHash } from '../src/lockstep-hash.js';

const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed,level.theme,level);
const create = (keys, save) => new Game(map,'normal',keys,save,level.id,'campaign',{ rngSeed:73541 });
function field(key, seat, slot) {
  const others = ['aaron','danny','draco','sven'].filter(k => k !== key);
  others.splice(seat,0,key);
  const g = create(others.slice(0,4));
  const h = g.heroes[seat], foe = g.heroes[2-seat], direction = seat ? -1 : 1;
  setFogViewer(g, 2-seat);
  g.zombies = [];
  g.units = [...g.heroes];
  for (const [p, hero] of g.heroes.entries()) {
    g.exec({ t:'hhalt', p, k:'stop' });
    Object.assign(hero, { x:28 + p * 6, z:43, cooldown:100, level:10 });
    g._refreshHeroDerived(hero, false);
    spellState(hero);
  }
  Object.assign(h, { x:seat ? 46 : 34, z:40.5 });
  Object.assign(foe, { x:h.x + direction * 1.5, z:h.z });
  const ab = heroAbility(h.def, slot);
  const input = ab.target === 'point' ? { x:foe.x, z:foe.z } : ab.target === 'enemy' ? { id:foe.id } : {};
  const raw = { t:'cast', p:seat, slot, ...input };
  const cmd = seat ? guestCommand(raw, seat, 4, g) : raw;
  assert.ok(cmd);
  const request = { actor:h, cmd, at:g.time, until:350 };
  g.events = [];
  g.inputLog = [];
  return { g, h, foe, cmd, request, ab };
}

test('all field actives accept a four-step queue and issue one legal order from either side', () => {
  for (const key of Object.keys(HEROES)) for (const seat of [0,2]) {
    const sample = field(key, seat, 0);
    for (const { ability, slot } of heroAbilityEntries(sample.h.def)) {
      if (ability.passive) continue;
      const { g, h, cmd, request } = slot === 0 ? sample : field(key, seat, slot);
      const id = key + ' ' + seat + ' ' + slot;
      setAbilityCooldown(h, slot, 5 * SIM_DT);
      assert.ok(castBarrier(h,slot,CAST_AHEAD), id);
      setAbilityCooldown(h, slot, 4 * SIM_DT);
      if (ability.charges) h.spells.charges[slot] = { count:0, t:4 * SIM_DT };
      assert.equal(castBarrier(h,slot,CAST_AHEAD), '', id);
      for (let tick = 0; tick < 4; tick++) {
        assert.equal(recheckCast(g,h,request, tick * 34), null, id);
        g.update(SIM_DT);
      }
      assert.equal(g.inputLog.length, 0, id);
      assert.equal(recheckCast(g,h,request,136), true, id);
      g.exec(cmd);
      assert.ok(abilityCooldown(h,slot) > 0, id);
      assert.equal(g.events.filter(e => e.type === 'cast' && e.heroId === h.id).length, 1, id);
      assert.equal(g.inputLog.length, 1, id);
      assert.equal(g.inputLog[0][1].p, seat, id);
      if (ability.charges) assert.equal(h.spells.charges[slot].count, 0, id);
    }
  }
});

test('a late hard lock, lost target or depleted resource cancels both queue and delivery', () => {
  for (const seat of [0,2]) for (const reason of ['stun','taunt','hidden','mana','dead','channel movement']) {
    const {g,h,foe,cmd,request} = field('alexander',seat,3);
    setAbilityCooldown(h,3,SIM_DT);
    assert.equal(recheckCast(g,h,request,0),null);
    g.update(SIM_DT);
    if (reason === 'stun' || reason === 'taunt') applyUnitBuff(h,reason,foe.id,1,{[reason]:foe.id});
    if (reason === 'hidden') foe.weaveT = 2;
    if (reason === 'mana') h.spells.mana = 0;
    if (reason === 'dead') h.dead = true;
    if (reason === 'channel movement') h.mx = 1;
    assert.equal(recheckCast(g,h,request,34), false, reason);
    // Simulate a delayed packet that left just before the lock arrived.
    const mana = h.spells.mana;
    g.exec(cmd);
    assert.equal(h.spells.mana,mana,reason);
    assert.equal(abilityCooldown(h,3),0,reason);
  }
});

test('roots block a queued leap, relay or dash without silencing an ordinary ground spell', () => {
  for (const seat of [0,2]) for (const [key,slot,legal] of [
    ['alexander',1,false],['corvin',0,false],['torren',0,false],['draco',2,false],
    ['sniper',1,false],['scott',1,false],['turtle',1,false],['iska',0,true],['rowan',0,true],
  ]) {
    const {g,h,foe,cmd,request} = field(key,seat,slot);
    applyUnitBuff(h,'thorn_root',foe.id,1,{root:1});
    assert.equal(recheckCast(g,h,request,0),legal,key);
    g.exec(cmd);
    assert.equal(abilityCooldown(h,slot)>0,legal,key);
  }
});

test('a walking order from either side survives late arrival and saves without paying twice', () => {
  for (const seat of [0,2]) for (const [key,slot] of [
    ['sven',0],['axe',1],['axe',2],['corvin',2],['lina',2],['alexander',0],['alexander',3],['sniper',2],
  ]) {
    const {g,h,foe,request,ab} = field(key,seat,slot);
    const direction = seat ? -1 : 1;
    foe.x = h.x + direction * (ab.range + 2);
    Object.assign(g.heroes[seat + 1], { x:foe.x - direction, z:foe.z + 3 });
    const input = { t:'cast', p:seat, slot, id:foe.id, stepIn:true };
    request.cmd = seat ? guestCommand(input, seat, 4, g) : input;
    setAbilityCooldown(h,slot,4*SIM_DT);
    for (let i = 0; i < 4; i++) g.update(SIM_DT);
    assert.equal(recheckCast(g,h,request,134),true,key);
    // The same target retreats a little while the command is in transit.
    foe.x += .5 * direction;
    for (let i = 0; i < 2; i++) g.update(SIM_DT);
    g.exec(request.cmd);
    const maximum = h.spells.mana;
    for (let i = 0; i < 4; i++) g.update(SIM_DT);
    assert.ok(h.spells.approach,key);
    assert.equal(h.spells.mana, maximum);
    const saved = create(g.heroKeys, JSON.parse(JSON.stringify(g.snapshot())));
    setFogViewer(saved, seat);
    for (const run of [g,saved]) {
      const actor = run.heroes[seat];
      for (let tick = 0; tick < 45 && actor.spells.approach; tick++) run.update(SIM_DT);
      assert.equal(actor.spells.approach, undefined, key);
      assert.ok(actor.spells.mana < maximum, key);
      assert.ok(abilityCooldown(actor, slot) > 0, key);
      assert.equal(run.events.filter(e => e.type === 'cast' && e.heroId === actor.id).length,1,key);
      assert.ok(Math.hypot(actor.x - foe.x,actor.z - foe.z) <= ab.range, key);
    }
    assert.equal(stateHash(g), stateHash(saved), key);
  }
});

test('the last legal approach tile works at diagonal bearings without extending the cast radius', () => {
  for (const seat of [0,2]) for (const [key,slot] of [
    ['sven',0],['axe',1],['axe',2],['corvin',2],['lina',2],['alexander',0],['alexander',3],['sniper',2],
  ]) {
    const {g,h,foe,ab} = field(key,seat,slot);
    const ally = g.heroes[seat + 1];
    for (const gap of [3.499999,3.5,3.500001]) for (let deg = 0; deg < 360; deg += 15) {
      const angle = deg * Math.PI / 180;
      const id = [key,slot,seat,gap,deg].join(' ');
      Object.assign(h, { x:39.5, z:40.5, moving:false, spells:null, orderKind:'stop' });
      spellState(h);
      setAbilityCooldown(h,slot,0);
      foe.x = h.x + (ab.range + gap) * Math.cos(angle);
      foe.z = h.z + (ab.range + gap) * Math.sin(angle);
      Object.assign(ally, { x:foe.x - 2, z:foe.z });
      assert.equal(beginApproach(g,h,slot,foe.id),gap <= 3.5,id);
      if (gap > 3.5) continue;
      for (let tick = 0; tick < 45 && h.spells.approach; tick++) {
        g.steps++;
        checkApproach(g,h,seat);
        if (h.spells.approach) stepApproach(g,h,g.heroStats(h).speed,SIM_DT);
      }
      assert.ok(abilityCooldown(h,slot) > 0,id);
      assert.ok((h.x-foe.x)**2 + (h.z-foe.z)**2 <= ab.range**2,id);
      assert.ok(Math.hypot(h.x-39.5,h.z-40.5) <= 3.5 + 1e-9,id);
    }
  }
});
