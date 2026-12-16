import test from 'node:test';
import assert from 'node:assert/strict';
import * as campaign from '../src/crown/sim.js';
import { spawn } from '../src/crown/sim-combat.js';
import * as keep from '../src/underkeep/sim.js';

// The player uses the same commands in both games. Put the same two
// stationary opponents in a clear lane and drive the public fixed ticks.
function duel(sim,key='sniper') {
  let g,h,a,b,send,step;
  if (sim===campaign) {
    g=sim.createBattle({id:1,kind:'hold'},{hero:key});
    h=g.hero;
    g.units=[h];
    a=spawn(g,'brute',47,32);
    b=spawn(g,'brute',44,32);
    a.stunUntil=b.stunUntil=100;
    send=cmd=>sim.order(g,cmd);
    step=()=>sim.advance(g,sim.STEP);
  } else {
    g=sim.createMatch({keys:[key],bots:[false,false,false,false]});
    g.units=[];
    [h,,a,b]=g.heroes;
    a.stun=b.stun=100;
    send=cmd=>sim.order(g,0,cmd);
    step=()=>sim.step(g);
  }
  g.brush=[];
  Object.assign(h,{x:40,z:32,level:4});
  Object.assign(a,{x:47,z:32,hp:1000,maxHp:1000});
  Object.assign(b,{x:44,z:32,hp:1000,maxHp:1000});
  const tick=(n=1)=>{while(n--) step();};
  const issue=(type,args={})=>assert.ok(send({type,...args}),type);
  const focus=v=>issue('attack',{target:v.id});
  return {g,h,a,b,tick,issue,focus};
}

for (const [mode,sim] of [['Campaign',campaign],['Underkeep',keep]]) {
  test(mode+' pursues a selected foe past distractions and switches focus on the order tick',()=>{
    const {h,a,b,tick,focus}=duel(sim);
    a.x=55;
    focus(a);
    tick();
    assert.ok(h.x>40 && h.moving && !h.swings);
    assert.equal(h.focusId,a.id);
    focus(b);
    assert.equal(h.focusId,b.id);
    tick();
    assert.equal(h.target,b.id);
    assert.equal(h.swings,1);
    assert.ok(b.hp<b.maxHp && !h.moving);
    focus(a);
    tick();
    assert.ok(h.moving);
    assert.equal(h.focusId,a.id);
    assert.equal(h.swings,1);
  });

  test(mode+' can kite on the next tick without turning the released shot or bypassing recovery',()=>{
    const {g,h,a,b,tick,issue,focus}=duel(sim);
    focus(a);
    tick();
    const release=h.attack, facing=h.shotFacing;
    assert.equal(release,g.time);
    assert.equal(facing,h.facing);
    issue('move',{x:35,z:32});
    tick();
    assert.ok(h.x<40 && h.moving);
    assert.notEqual(h.facing,facing);
    assert.equal(h.shotFacing,facing);
    assert.equal(h.focusId,null);
    while (g.time+sim.STEP<release+h.interval-1e-7) {
      issue('stop');
      focus(b);
      tick();
      assert.equal(h.attack,release);
      assert.equal(h.swings,1);
    }
    tick();
    assert.equal(h.swings,2);
    assert.ok(b.hp<b.maxHp);
  });

  test(mode+' distinguishes hold fire from holding position and never chases from either',()=>{
    const {g,h,a,b,tick,issue}=duel(sim);
    issue('move',{x:47,z:32});
    tick();
    issue('stop');
    assert.ok(h.holdFire && !h.goal && !h.moving);
    const x=h.x;
    tick(25);
    assert.equal(h.swings,0);
    const copy=sim===campaign ? sim.restore(g) : JSON.parse(JSON.stringify(g));
    assert.equal(sim===campaign ? copy.hero.holdFire : copy.heroes[0].holdFire,true);
    issue('hold');
    tick();
    assert.ok(h.holdPosition && !h.holdFire);
    assert.equal(h.swings,1);
    a.x=b.x=55;
    tick(20);
    assert.equal(h.x,x);
    assert.equal(h.focusId,null);
    assert.equal(h.swings,1);
  });

  test(mode+' retains an explicit victim after a sidestep but never undoes a retreat',()=>{
    const {h,a,b,tick,issue,focus}=duel(sim);
    focus(a);
    issue('dodge',{x:40,z:35});
    tick();
    assert.equal(h.target,a.id);
    assert.ok(a.hp<a.maxHp && b.hp===b.maxHp);
    b.x=55;
    issue('cast',{slot:1,x:33,z:35});
    const x=h.x;
    tick(22);
    assert.equal(h.x,x);
    assert.equal(h.target,null);
    assert.equal(h.focusId,null);
  });

  test(mode+' follows a gap closer into reach without hitting a bystander',()=>{
    const {h,a,b,tick,issue,focus}=duel(sim,'turtle');
    a.x=55;
    focus(a);
    issue('cast',{slot:0,x:a.x,z:a.z});
    const landing=h.x;
    tick();
    assert.ok(h.moving && h.x>landing);
    assert.equal(h.target,a.id);
    assert.equal(h.focusId,a.id);
    assert.equal(b.hp,b.maxHp);
  });

  test(mode+' waits in brush until an explicit hold or attack order',()=>{
    const {g,h,tick,issue}=duel(sim);
    g.brush.push({x:h.x,z:h.z,r:1.5});
    tick(5);
    assert.ok(h.hidden && !h.swings);
    issue('hold');
    tick();
    assert.ok(!h.hidden && h.swings===1);
  });

  test(mode+' attack-move sticks to one opponent, ignores a backward lure and resumes the route',()=>{
    const {h,a,b,tick,issue}=duel(sim,'turtle');
    a.x=35;
    b.x=45;
    issue('attack',{x:50,z:32});
    tick();
    assert.ok(h.goal.attack && h.moving && h.x>40);
    assert.equal(h.focusId,b.id);
    assert.equal(h.target,null);
    a.x=43;
    tick();
    assert.equal(h.focusId,b.id);
    b.hp=0;
    tick();
    assert.equal(h.focusId,a.id);
    a.x=h.x-5;
    const x=h.x;
    tick();
    assert.ok(h.moving && h.x>x);
    assert.equal(h.focusId,null);
    assert.equal(h.goal.x,50);
  });

  test(mode+' breaks a click lock when an opponent disappears and leaves the next ambush to the player',()=>{
    const {g,h,a,b,tick,issue,focus}=duel(sim,'danny');
    b.x=55;
    focus(a);
    g.brush.push({x:a.x,z:a.z,r:1.5});
    tick();
    assert.ok(a.hidden);
    assert.equal(h.target,null);
    assert.equal(h.focusId,null);
    g.brush=[];
    tick();
    a.x=44;
    focus(a);
    issue('cast',{slot:1});
    const before=h.swings;
    tick(10);
    assert.equal(h.swings,before);
    assert.ok(h.hidden);
    focus(a);
    tick(15);
    assert.ok(h.swings>before && !h.hidden);
  });
}
