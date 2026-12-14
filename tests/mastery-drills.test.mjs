import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../src/game.js';
import { CONQUEST_ID, levelById, SIM_DT } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import { fieldTeam } from '../src/briarford.js';
import { heroAbilityEntries } from '../src/hero-abilities.js';
import { preparePractice, refillPractice } from '../src/hero-practice.js';
import { masteryStep, hasMastery } from '../src/mastery-drills.js';
import { spellCounter } from '../src/spell-counters.js';
import { masteryAim } from '../src/mastery-aim.js';
import { setFogViewer } from '../src/fog-of-war.js';

const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed, level.theme, level);
function bout(key, seed = 9217) {
  const g = new Game(map,'casual',fieldTeam([key],'casual'),null,level.id,'campaign',{rngSeed:seed});
  preparePractice(g,true);
  setFogViewer(g,0);
  const [hero,partner,target] = g.heroes;
  const post = g.conquest.sites[0];
  const entries = heroAbilityEntries(hero.def);
  let progress = masteryStep(g);
  function cast(name,{ x,z,id } = hero) {
    const entry = entries.find(e => e.ability.key === name);
    assert.equal(progress.key,name);
    g.exec({ t:'cast',p:0,slot:entry.slot,x,z,id });
  }
  function advance(n) {
    for (let i=0;i<n;i++) {
      g.update(SIM_DT);
      progress = masteryStep(g,progress);
      g.events.length = 0;
    }
    return progress;
  }
  return {g,hero,post,target,partner,cast,advance};
}

test('all three mastery lessons pay off with normal orders, bots and varied human timing', () => {
  for (const delay of [6,23,45,60]) {
    for (const key of ['sniper','turtle','vesper']) {
      const {g,hero,post,target,partner,cast,advance} = bout(key,delay*18);
      assert.equal(g.inputLog,null);
      assert.equal(hasMastery(key),true);
      if (key === 'sniper') {
        cast('shrapnel',target);
        advance(delay);
        cast('windstep',{x:hero.x-3,z:hero.z});
        advance(delay);
        cast('assassinate',target);
        assert.match(advance(3).hint,/Hold still/);
      } else if (key === 'turtle') {
        cast('bastion',partner);
        advance(delay);
        cast('iron_circle');
      } else {
        assert.ok(partner.hp<partner.maxHp);
        cast('silk_stream',post);
        assert.ok(!advance(2).done);
      }
      const result = advance(90);
      assert.ok(result.done,key+' '+delay+' '+result.hint);
      assert.match(result.hint,/Mastery/);
      assert.equal(result,advance(2));
    }
  }
});

test('self protection, a missed wave, foreign events and an interrupted shot do not pass', () => {
  assert.equal(hasMastery('rowan'),false);
  const pell = bout('turtle');
  pell.cast('bastion',{x:31,z:pell.hero.z});
  assert.match(pell.advance(3).hint,/missed/);
  pell.g.events.push({type:'mastery',heroId:pell.partner.id,abilityKey:'iron_circle',gained:35});
  assert.ok(!masteryStep(pell.g).done);
  const moth = bout('vesper');
  moth.cast('silk_stream',{x:31,z:moth.hero.z});
  assert.match(moth.advance(35).hint,/Retry/);
  const fen = bout('sniper');
  fen.cast('shrapnel',fen.target);
  fen.advance(12);
  fen.cast('windstep',{x:31,z:fen.hero.z});
  fen.advance(12);
  fen.cast('assassinate',fen.target);
  fen.advance(20);
  fen.g.exec({t:'dodge',p:0,x:1,z:0});
  assert.match(fen.advance(40).hint,/Retry/);
  assert.ok(fen.hero.dodgeCd > 0);
  refillPractice(fen.hero);
  assert.equal(fen.hero.dodgeCd,0);
});

test('the ribbon and landing highlight only eligible visible partners and foes', () => {
  const {g,hero,post,partner} = bout('vesper');
  const hints = (visible) => {
    const rings=[];
    const note = masteryAim(g,hero,hero.def.abilities[1],post,visible,(x,z) => rings.push([x,z]));
    return {note,rings};
  };
  assert.deepEqual(hints(()=>false).rings,[]);
  const ally = [[partner.x,partner.z]];
  assert.deepEqual(hints(x=>x<=partner.x).rings,ally);
  const pair = hints(()=>true);
  assert.equal(pair.rings.length,2);
  assert.match(pair.note,/in line/);
  partner.hp = partner.maxHp;
  assert.equal(hints(()=>true).rings.length,1);
  const p = bout('turtle');
  assert.match(masteryAim(p.g,p.hero,p.hero.def.abilities[1],p.partner,()=>true,()=>{}),/armor/);
  assert.equal(masteryAim(p.g,p.hero,p.hero.def.abilities[1],p.partner,()=>false,assert.fail),'');
});

test('timing badges follow real cooldowns, partner range and the actual thread spend', () => {
  const counter = ({hero,g}, slot) => spellCounter(hero,{ability:hero.def.abilities[slot],slot},g);
  const fen = bout('sniper');
  assert.equal(counter(fen,2),null);
  fen.cast('shrapnel',fen.target);
  fen.advance(3);
  assert.equal(counter(fen,2),null);
  fen.cast('windstep',{x:31,z:fen.hero.z});
  fen.advance(33);
  assert.equal(counter(fen,2).mode,'Hit in rain');
  fen.cast('assassinate',fen.target);
  assert.equal(counter(fen,2),null);

  const pell = bout('turtle');
  pell.cast('bastion',pell.partner);
  pell.advance(4);
  assert.equal(counter(pell,2).mode,'+35 shield');
  pell.partner.shieldHp = 999;
  assert.equal(counter(pell,2),null);
  pell.partner.shieldHp = 0;
  pell.partner.x -= 6;
  assert.equal(counter(pell,2),null);

  const moth = bout('vesper');
  assert.equal(counter(moth,0),null);
  moth.cast('silk_stream',moth.post);
  moth.advance(18);
  assert.equal(counter(moth,0).badge,'+'+moth.hero.spells.thread*11);
  moth.g.exec({t:'cast',p:0,slot:0,x:moth.partner.x,z:moth.partner.z});
  assert.equal(counter(moth,0),null);
});
