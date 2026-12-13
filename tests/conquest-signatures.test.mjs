import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, levelById, SIM_DT } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { stateHash } from '../src/lockstep-hash.js';
import { buildShareReplay, replayShare } from '../src/share-replay.js';
import { unitBuffMod } from '../src/combat-buffs.js';
import { advanceConquest } from '../src/conquest.js';
import { hiddenByWeave, setFogViewer } from '../src/fog-of-war.js';
import { combatTarget, tauntTarget } from '../src/hero-spells.js';

const level = levelById(CONQUEST_ID), map = new TerrainField(level.seed, level.theme, level);
const party = ['scott','john','danny','turtle'];
const match = (roster,snap=null) => new Game(map,'normal',roster,snap,level.id,'campaign',{rngSeed:1108});
const cast = (g,p=0) => g.exec({t:'cast',slot:0,p});
function run(g,ticks) { for(let i=0;i<ticks;i++)g.update(SIM_DT); }
function close(key,enemy='sniper') {
  const g = match([key,'sniper',enemy,'sniper']);
  const [hero,ally,rival] = g.heroes;
  const troop = g.units.find(u=>u.ownerSeat===2 && !u.hero);
  const guard = g.zombies.find(z=>z.type==='brute');
  g.zombies = [guard];
  for (const actor of [ally,rival,troop,guard]) Object.assign(actor,{x:40,z:40});
  Object.assign(hero,{x:39,z:40});
  return {g,hero,ally,rival,troop,guard};
}

test('Hammer stuns a group, keeps guard damage, credits only real kills and leaves allied units untouched', () => {
  const {g,hero,ally,rival,guard} = close('scott');
  guard.hp=600;
  const clone = g._spawnUnit('tiger_clone',40,40,null,2);
  clone.temp=true;
  clone.hp=5;
  const guardHp = guard.hp, enemyHp = rival.hp;
  const before = hero.xp;
  cast(g);
  assert.equal(enemyHp-rival.hp,140);
  assert.equal(guardHp-guard.hp,350);
  assert.ok(clone.dead);
  assert.equal(hero.xp,before+12,'only the nearby real soldier pays XP');
  assert.equal(unitBuffMod(rival,'stun'),1);
  assert.equal(unitBuffMod(ally,'stun'),0);
  assert.equal(ally.hp,ally.maxHp);
  cast(g,2);
  assert.equal(rival.abilCd,0,'no cast during stun');
  assert.ok(hero.abilCd>0);
  const duel = close('scott');
  duel.rival.hp=30;
  cast(duel.g);
  assert.equal(duel.hero.heroKills,1);
  assert.equal(duel.rival.heroDeaths,1);
  assert.ok(duel.hero.xp>=24);
});

test('Last Call damages rivals once, slows and staggers later arrivals, and saves ownership of the puddle', () => {
  const {g,hero,ally,rival} = close('john');
  cast(g);
  assert.equal(rival.maxHp-rival.hp,75);
  assert.equal(ally.hp,ally.maxHp);
  g._updateBrews(SIM_DT);
  assert.equal(unitBuffMod(rival,'stun'),1);
  assert.equal(unitBuffMod(rival,'speed'),-.4);
  assert.equal(unitBuffMod(ally,'speed'),0);
  const resumed = match(g.heroKeys,g.snapshot());
  assert.equal(stateHash(resumed),stateHash(g));
  for (const game of [g,resumed]) {
    assert.equal(game.brews[0].ownerSeat,0);
    const late = game.heroes[3];
    Object.assign(late,{x:hero.x+1,z:hero.z});
    game._updateBrews(1.41);
    assert.equal(unitBuffMod(late,'stun'),1);
    assert.equal(late.hp,late.maxHp);
    assert.equal(game.heroes[2].hp,rival.maxHp-75);
  }
  assert.equal(stateHash(resumed),stateHash(g));
});

test('Weave hits each rival once, breaks pursuit, conceals the caster and cannot steal a post while hidden', () => {
  const {g,hero,ally,rival,troop} = close('danny');
  g.exec({t:'horder',p:2,k:'attack',id:hero.id,x:hero.x,z:hero.z});
  assert.equal(rival.orderId,hero.id);
  cast(g);
  g._updateHeroOne(hero,SIM_DT);
  assert.equal(rival.maxHp-rival.hp,50);
  assert.equal(troop.maxHp-troop.hp,50);
  assert.equal(ally.hp,ally.maxHp);
  g._damageUnit(hero,100,null,rival);
  assert.equal(hero.hp,hero.maxHp);
  assert.equal(combatTarget(g,rival,hero.id),null);
  g._updateHeroOne(rival,SIM_DT);
  assert.equal(rival.orderId,null);
  setFogViewer(g,2);
  assert.equal(hiddenByWeave(g,hero),true);
  setFogViewer(g,1);
  assert.equal(hiddenByWeave(g,hero),false);
  const resumed = match(g.heroKeys,g.snapshot());
  for(const game of [g,resumed]) {
    const h = game.heroes[0];
    game._updateHeroOne(h,SIM_DT);
    assert.equal(game.heroes[2].hp,rival.maxHp-50+rival.def.regen*SIM_DT);
    const post=game.conquest.sites[1];
    Object.assign(h,{x:post.x,z:post.z});
    game.zombies=[];
    advanceConquest(game,1);
    assert.equal(post.progress,0);
    game._updateHeroOne(h,3);
    advanceConquest(game,1);
    assert.equal(post.claimant,0);
    assert.equal(h.stealth,false);
  }
  assert.equal(stateHash(resumed),stateHash(g));
});

test('Last Stand reflects post-armor damage once and taunts hostile troops without redirecting heroes', () => {
  const {g,hero,ally,rival,troop} = close('turtle','turtle');
  g.exec({t:'hhalt',p:2,k:'hold'});
  cast(g);
  assert.equal(tauntTarget(g,troop),hero);
  assert.equal(tauntTarget(g,rival),null);
  assert.equal(rival.orderKind,'hold');
  assert.equal(tauntTarget(g,ally),null);
  g._damageUnit(hero,100,null,rival);
  assert.equal(hero.maxHp-hero.hp,54);
  assert.ok(Math.abs((rival.maxHp-rival.hp)-54*.47*.84)<1e-8);
  const hp = rival.hp;
  g._damageUnit(hero,5,null,rival,{spell:true});
  assert.equal(rival.hp,hp,'a spell tick must not trigger thorns');
  hero.shieldHp=500;
  g._damageUnit(hero,100,null,rival);
  assert.equal(rival.hp,hp,'a fully absorbed attack cannot bounce');
  hero.shieldHp=0;
  rival.hp=3;
  g._damageUnit(hero,100,null,rival);
  assert.equal(hero.heroKills,1);
  assert.equal(rival.heroDeaths,1);
});

test('four live signatures, move, hold and stop reproduce through a save and a shared replay', () => {
  const g=match(party);
  g.inputLog=[];
  for(const p of [0,1,2,3]) cast(g,p);
  g.exec({t:'horder',p:2,k:'move',x:49,z:40});
  g.exec({t:'hhalt',p:1,k:'stop'});
  g.exec({t:'hhalt',p:3,k:'hold'});
  run(g,14);
  const resumed=match(party,g.snapshot());
  assert.equal(stateHash(resumed),stateHash(g));
  for(const game of [g,resumed])run(game,180);
  assert.equal(stateHash(resumed),stateHash(g));
  const result=replayShare(buildShareReplay(g));
  assert.equal(result.status,'verified');
  assert.equal(result.hash,stateHash(g));
});

test('Weave cues identify the caster and each contact without marking an evaded target', () => {
  for (const dodged of [false,true]) {
    const {g,hero,rival,troop,guard} = close('danny');
    if (dodged) rival.dodgeT = rival.dodgeIT = .1;
    cast(g);
    g._updateHeroOne(hero,SIM_DT);
    rival.dodgeT = rival.dodgeIT = 0;
    g._updateHeroOne(hero,SIM_DT);
    const hits = g.events.filter(e => e.type === 'weavehit');
    const targets = dodged ? [troop,guard] : [rival,troop,guard];
    assert.equal(hits.length, targets.length);
    for (const target of targets) {
      assert.deepEqual(hits.find(e => e.targetId === target.id), {
        type:'weavehit', heroId:hero.id, heroKey:'danny', slot:0, abilityKey:'weave',
        targetId:target.id, x:target.x, z:target.z,
      });
    }
  }
});
