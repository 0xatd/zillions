import assert from 'node:assert/strict';
import test from 'node:test';
import { applyUnitBuff } from '../src/combat-buffs.js';
import { setFogViewer } from '../src/fog-of-war.js';
import { noteCombat, rollStatus, updateCombat, visibleHawkeye } from '../src/mastery-hud.js';
import { previewClip, previewMotion } from '../src/hero-preview.js';
import { HEROES } from '../src/config.js';

const match = () => {
  const heroes = [0,1,2,3].map((p)=>({
    hero:true,id:p+1,key:'sniper',x:20,z:20,ownerSeat:p,spells:{effects:[]},
  }));
  const game = { conquest:{}, castleRelations:{sides:[0,0,1,1]}, heroes, units:heroes, buildings:[], time:1 };
  setFogViewer(game,0);
  return game;
};

test('the warning follows only hostile visible Hawkeye channels aimed at this seat', () => {
  for (const seat of [0,1,2,3]) {
    const g = match();
    setFogViewer(g,seat);
    const foe = g.heroes[seat^2];
    const channel = {key:'assassinate',targetId:g.heroes[seat].id,channel:true,delay:1.5};
    foe.spells.effects.push(channel);
    g.heroes[seat^1].spells.effects.push({...channel, delay:.1});
    assert.equal(visibleHawkeye(g,seat),1.5);
    assert.equal(visibleHawkeye(g,seat^1),0);
    foe.x += 20;
    assert.equal(visibleHawkeye(g,seat),0);
    foe.x -= 20;
    foe.weaveT = 1;
    assert.equal(visibleHawkeye(g,seat),0);
    foe.weaveT = 0;
    assert.match(updateCombat({},g,seat,true,true),/Dodge just before impact/);
    applyUnitBuff(g.heroes[seat],'root',foe.id,1,{root:1});
    assert.doesNotMatch(updateCombat({},g,seat,true,true),/Dodge/);
    assert.equal(updateCombat({},g,seat,false,false),'');
    foe.spells.effects.length = 0;
    assert.equal(visibleHawkeye(g,seat),0);
  }
});

test('dodge button and payoff follow remaps, control locks, pad, local seat and match time', () => {
  const g = match(), h = g.heroes[0];
  const roll = { firstElementChild:{},lastElementChild:{},classList:{toggle(){}} };
  const ui = {roll,cb:{},_keyLabel:id => id === 'dodge' ? 'F' : '?'};
  const refresh = () => updateCombat(ui,g,0,true,true);
  assert.equal(refresh(),'');
  assert.equal(roll.firstElementChild.textContent,'F');
  assert.equal(roll.lastElementChild.textContent,'Dodge');
  assert.equal(roll.disabled,false);
  h.dodgeCd = 2.300000000001;
  ui.cb.usingHeroPad = () => true;
  refresh();
  assert.equal(roll.firstElementChild.textContent,'L3');
  assert.equal(roll.lastElementChild.textContent,'2.3s');
  assert.ok(roll.disabled);
  g.events = [{type:'evade'},{type:'evade',dodgeId:2}];
  noteCombat(ui,g,h);
  assert.equal(refresh(),'');
  g.events.push({type:'evade',dodgeId:1});
  noteCombat(ui,g,h);
  assert.equal(refresh(),'Dodged');
  g.events.unshift({type:'mastery',heroId:1,abilityKey:'silk_stream',gained:2});
  noteCombat(ui,g,h);
  assert.equal(refresh(),'+2 thread');
  assert.equal(updateCombat(ui,match(),0,true,true),'');
  g.time += 3;
  assert.equal(refresh(),'');
  updateCombat(ui,g,0,false,false);
  assert.ok(roll.hidden);
  h.dead = true;
  assert.equal(rollStatus(g,h),'Down');
});

test('a Hall victory grows once into a held salute and clears for the next action', () => {
  const clip = previewClip(HEROES.turtle,'triumph');
  assert.equal(previewMotion(clip,.55).triumph,.5);
  assert.equal(previewMotion(clip,9).triumph,1);
  assert.ok(!previewMotion(previewClip(HEROES.turtle,'run'),1).triumph);
});

test('guest warning anticipates the queued windows without extending the shot or choosing a roll', () => {
  const g = match(), foe = g.heroes[2];
  const shot = {key:'assassinate',targetId:1,delay:.61,channel:true};
  foe.spells.effects.push(shot);
  const ui = {cb:{orderLead:()=>.3}};
  assert.match(updateCombat({},g,0,true,true),/0.7s/);
  assert.equal(updateCombat(ui,g,0,true,true),'Hawkeye · Dodge now');
  assert.equal(shot.delay,.61);
  assert.ok(!g.heroes[0].dodgeT);
  shot.delay = .24;
  assert.equal(updateCombat({},g,0,true,true),'Hawkeye · Dodge now');
  assert.doesNotMatch(updateCombat(ui,g,0,true,true),/Dodge/);
  g.heroes[0].dodgeCd = 1;
  assert.doesNotMatch(updateCombat({},g,0,true,true),/Dodge/);
});

test('a relay delivering a batch just outside the reaction threshold has a full cue', () => {
  const g = match(), shot = {key:'assassinate',targetId:1,channel:true};
  g.heroes[2].spells.effects.push(shot);
  // Ticks to impact and estimated ticks until a reply, from the same
  // channel. Between receipts the guest consumes the buffered windows.
  for (const [ticks,lead] of [[33,22.42],[29,18.42],[27,16.42],[24,21.42]]) {
    shot.delay = ticks/30;
    const ui = {cb:{orderLead:()=>lead/30}};
    assert.equal(updateCombat(ui,g,0,true,true),'Hawkeye · Dodge now');
  }
});
