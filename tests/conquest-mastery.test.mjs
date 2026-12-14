import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../src/game.js';
import { CONQUEST_ID, SIM_DT, levelById } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import { abilityCooldown } from '../src/hero-abilities.js';
import { spellState, updateConquestSpells } from '../src/hero-spells.js';
import { stateHash } from '../src/lockstep-hash.js';

const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed,level.theme,level);
function party(key, snapshot = null) {
  const g = new Game(map, 'casual', [key,'rowan','torren','iska'], snapshot,level.id,'campaign',{ rngSeed:847 });
  if (snapshot) return g;
  g.zombies = [];
  g.units = [...g.heroes];
  g.heroes.forEach((hero,i) => {
    Object.assign(hero,{ x:32+4*i,z:40.5,level:4 });
    g._refreshHeroDerived(hero,false);
    spellState(hero);
    hero.hp = hero.maxHp;
    g.exec({ t:'hhalt', p:i, k:'hold' });
  });
  g.events = [];
  return g;
}

function restored(g) {
  const copy = party(g.hero.key, JSON.parse(JSON.stringify(g.snapshot())));
  assert.equal(stateHash(copy),stateHash(g));
  return copy;
}

function cast(g,slot,{x,z,id}=g.heroes[2]) {
  g.exec({ t:'cast',p:0,slot,x,z,id });
  assert.ok(abilityCooldown(g.hero,slot)>0, 'cast slot '+slot);
}
function advance(g,frames) {
  for (let i=0;i<frames;i++) updateConquestSpells(g,SIM_DT);
}
const gains = g => g.events.filter(e=>e.type==='mastery').map(e=>[e.heroId,e.abilityKey,e.gained]);

test('Fen recovers a spent Windstep only on an actual Hawkeye hit in his active Rain', () => {
  const g = party('sniper');
  cast(g,0);
  cast(g,1,{x:29,z:40.5});
  cast(g,2);
  advance(g,45);
  const copy = restored(g);
  for (const game of [g,copy]) {
    const wait = abilityCooldown(game.hero,1);
    assert.ok(wait>0);
    advance(game,15);
    assert.equal(abilityCooldown(game.hero,1),0);
    assert.deepEqual(gains(game),[[game.hero.id,'assassinate',wait]]);
  }
  assert.equal(stateHash(copy),stateHash(g));
});

test('leaving the rain, an interrupted channel, a full shield or a last-tick dodge denies the refresh', () => {
  for (const miss of ['outside','interrupted','shield','dodge','foreign']) {
    const g = party('sniper'), target = g.heroes[2];
    cast(g,0);
    cast(g,1,{x:29,z:40.5});
    cast(g,2);
    advance(g,59);
    if (miss==='outside') target.z+=4.1;
    if (miss==='interrupted') g.hero.moving=true;
    if (miss==='shield') target.shieldHp=1000;
    if (miss==='dodge') target.dodgeT=target.dodgeIT=.1;
    if (miss==='foreign') g.heroes[1].spells.effects.push(g.hero.spells.effects.shift());
    advance(g,1);
    assert.ok(abilityCooldown(g.hero,1)>0,miss);
    assert.deepEqual(gains(g),[],miss);
  }
});

test('Pell gives a partner protected by his Bastion a stronger Iron Circle shield once', () => {
  const g = party('turtle');
  cast(g,1,g.heroes[1]);
  const copy = restored(g);
  for (const game of [g,copy]) {
    cast(game,0);
    cast(game,2);
    advance(game,65);
    assert.equal(game.hero.shieldHp,45);
    assert.equal(game.heroes[1].shieldHp,80);
    assert.deepEqual(gains(game),[[game.hero.id,'iron_circle',35]]);
  }
  assert.equal(stateHash(copy),stateHash(g));
});

test('Bastion must be personal and active at entry. Existing shields are never reduced or credited twice', () => {
  for (const mode of ['no dash','expired','foreign','stronger','top up']) {
    const g = party('turtle'), ally=g.heroes[1];
    if (mode!=='no dash') cast(g,1,ally);
    const key = 'bastion:'+g.hero.id;
    if(mode==='expired') ally.spellBuffs[key].t=0;
    if(mode==='foreign') {
      ally.spellBuffs['bastion:'+ally.id]=ally.spellBuffs[key];
      delete ally.spellBuffs[key];
    }
    if(mode==='stronger') ally.shieldHp=90;
    if(mode==='top up') ally.shieldHp=68;
    cast(g,2);advance(g,4);
    assert.equal(ally.shieldHp,mode==='stronger'?90:mode==='top up'?80:45,mode);
    assert.deepEqual(gains(g).map(row=>row[2]),mode==='top up'?[12]:[],mode);
  }
});

test('one Silk Stream can mend and wound in either order, even across a JSON restore', () => {
  for(const reverse of [false,true]) {
    const g=party('vesper'), [,ally,foe]=g.heroes;
    if(reverse) [ally.x,foe.x]=[foe.x,ally.x];
    ally.hp-=100;
    cast(g,1,g.heroes[3]);
    advance(g,8);
    assert.deepEqual(gains(g),[]);
    const copy=restored(g);
    for(const game of [copy,g]){
      advance(game,30);
      assert.equal(game.hero.spells.thread,2);
      assert.deepEqual(gains(game),[[game.hero.id,'silk_stream',2]]);
    }
    assert.equal(stateHash(copy),stateHash(g));
  }
});

test('Silk Stream excludes self heals, overheal and dodged contacts and respects the thread cap', () => {
  for(const mode of ['self','full','dodge','two','three']) {
    const g=party('vesper'),[h,ally,first,last]=g.heroes;
    if(mode==='self')h.hp-=100;
    if(mode!=='self'&&mode!=='full')ally.hp-=70;
    if(mode==='dodge')for(const foe of [first,last])foe.dodgeT=foe.dodgeIT=1;
    h.spells.thread=mode==='three'?3:mode==='two'?2:0;
    cast(g,1,last);
    advance(g,32);
    assert.deepEqual(gains(g).map(row=>row[2]),mode==='two'?[1]:[],mode);
    assert.ok(h.spells.thread<=3);
  }
});
