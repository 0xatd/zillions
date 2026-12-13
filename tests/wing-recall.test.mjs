import test from 'node:test';
import assert from 'node:assert/strict';
import '../scripts/resolve-three.mjs';
import { HEROES } from '../src/config.js';
import { bannerHero } from '../src/briarford.js';
import { heroAbilityEntries } from '../src/hero-abilities.js';
import { applyUnitBuff } from '../src/combat-buffs.js';
import { advanceDrill, drills } from '../src/hero-combos.js';
import { spellStateForBar } from '../src/spell-bar.js';
import { recallBlock } from '../src/wing-recall.js';
const { Group } = await import('three');
const { markRecall } = await import('../src/recall-route.js');

function setup() {
  const def=bannerHero(HEROES.corvin);
  const feather={kind:'feather', x:20, z:40, t:2.8};
  const hero={key:def.key, id:7, def, level:4, x:25, z:40, spells:{mana:100,effects:[feather]}};
  const game={heroes:[hero], clearStride:()=>true};
  const app={game,map:{groundY:(x,z)=>.01*x+.04*z},fieldArt:{root:new Group()},myPlayer:0};
  const entry=heroAbilityEntries(def).find(a=>a.ability.key==='wing_recall');
  return {hero,feather,game,app,spell:entry.ability,read:()=>spellStateForBar(hero,entry,null,null,game)};
}

test('the return guide and instant slash follow a moving, rooted or obstructed Corvin', () => {
  const {hero,feather,game,app,read,spell}=setup();
  const check = (reason) => {
    assert.equal(recallBlock(game,hero,spell,feather),reason);
    const view=read();
    assert.equal(view.meta,reason?'Slash only':'Return');
    assert.equal(view.disabled,false);
    assert.equal(view.counter.full,!reason);
    assert.equal(view.counter.badge,'3s');
    markRecall(app);
    assert.equal(app.fieldArt.recall.visible,!reason);
  };
  check('');
  const mesh=app.fieldArt.recall;
  hero.x=30;
  check('');
  assert.equal(app.fieldArt.recall,mesh);
  const v=mesh.geometry.attributes.position;
  for (let i=0;i<mesh.geometry.drawRange.count;i++) {
    assert.ok(v.getX(i)>feather.x && v.getX(i)<hero.x);
    assert.ok(Math.abs(v.getY(i)-app.map.groundY(v.getX(i),v.getZ(i))-.146)<.0001);
  }
  hero.x=30.01;check('Too far');
  hero.x=20.2;check('At feather');
  hero.x=25;game.clearStride=()=>false;check('Blocked path');
  hero.dodgeT=.3;check('Dodging');
  applyUnitBuff(hero,'root',7,1,{root:1});check('Rooted');
});

test('only the owner has a route and only while the return is available', () => {
  const {hero,feather,app,read}=setup();
  markRecall(app);
  const mesh=app.fieldArt.recall;
  for (const [object,field,value] of [
    [hero,'level',1],[hero,'dead',true],[hero.spells,'mana',1],[feather,'t',0],
    [app,'mpRole','spectator'],[app,'replay',true],[app,'myPlayer',1],
  ]) {
    const before=object[field];
    object[field]=value;
    markRecall(app);
    assert.equal(mesh.visible,false,field);
    if (object===hero.spells) assert.equal(read().counter.full,false);
    object[field]=before;
    markRecall(app);
    assert.equal(mesh.visible,true,field);
  }
});

test('a slash alone, plain attack or expired return cannot finish the feather drill', () => {
  const {hero,feather}=setup();
  const step = {type:'stride',heroId:7,key:'raven_step'};
  const hit = {type:'heroimpact',fromId:7,damage:3};
  const special = {...hit,empowered:'sharp_quill'};
  const back = {type:'stride',heroId:7,key:'wing_recall'};
  const tick = (...events)=>advanceDrill(drills.corvin,{at:0},hero,events,3);
  assert.equal(tick(step,hit).at,1);
  assert.equal(tick(step,special).until,5.8);
  assert.equal(tick(step,special,{...back,type:'cast'}).done,undefined);
  feather.t=0;
  assert.equal(tick(step,special).at,0);
  assert.ok(tick(step,special,back).done);
});
