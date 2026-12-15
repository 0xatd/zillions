import test from 'node:test';
import assert from 'node:assert/strict';
import { placeWaypoint, updateFieldWaypoint } from '../src/field-waypoint.js';

const clear = { labels: [] };
const center = { x:720, y:450 };
const tip = { x:720, y:188 };
const panel = (left,top,right,bottom) => ({left,top,right,bottom});

function clears(point, boxes) {
  assert.ok(point);
  const { x,y,w,h } = point, gap = w === 24 ? 0 : 20;
  for (const b of boxes) {
    assert.ok(x+w/2+gap <= b.left || x-w/2-gap >= b.right ||
      y+h/2+gap <= b.top || y-h/2-gap >= b.bottom);
  }
}

test('the label anchors to the pennant and reduces to one point inside the ring', () => {
  const label = placeWaypoint(center,tip,1440,900,clear,[]);
  const held = placeWaypoint(center,tip,1440,900,clear,[],true);
  assert.ok(label.w > 80 && held.w <= 24);
  for (const p of [label,held]) {
    assert.equal(p.x,tip.x);
    assert.ok(p.y < tip.y);
    assert.equal(p.angle,Math.PI/2);
  }
});

test('offscreen landmarks point out of the view and stay above the deck', () => {
  const hud = {labels:[panel(332,728,1108,892)]};
  for (const x of [-500,2000]) for (const y of [-200,1300]) {
    const p = placeWaypoint({x,y},{x,y:y-200},1440,900,hud,[]);
    assert.ok(p.x-p.w/2 > 20 && p.x+p.w/2 < 1420);
    assert.ok(p.y-p.h/2 > 20 && p.y+p.h/2 < 708);
    assert.equal(Math.sign(Math.cos(p.angle)), Math.sign(x-center.x));
    assert.equal(Math.sign(Math.sin(p.angle)), Math.sign(y-center.y));
  }
});

test('compact landscape clears the objective, minimap, controls, visible heroes and nameplates', () => {
  const bars = [panel(22,39,546,78),panel(166,80,402,118),panel(6,165,71,230),panel(4,238,564,316)];
  const heroes = [221,337].map(x => ({x,y:128,px:x,py:128,half:34,height:24,radius:20,foot:173}));
  const goal = { x:292, y:148 }, flag = { x:293, y:52 };
  for (const here of [true,false]) for (const large of [true,false]) {
    const p = placeWaypoint(goal,flag,568,320,{labels:bars,large},heroes,here);
    clears(p,bars);
    for (const hero of heroes) clears(p,[panel(hero.x-34,104,hero.x+34,128), panel(hero.x-20,128,hero.x+20,173)]);
  }
});

test('invalid projections or a fully covered field leave the waypoint hidden', () => {
  assert.equal(placeWaypoint(center,{x:0,y:Infinity},1440,900,clear,[]),null);
  assert.equal(placeWaypoint(center,tip,88,48,clear,[]),null);
  assert.equal(placeWaypoint(center,tip,1440,900,{labels:[panel(0,0,1440,900)]},[]),null);
});

function activeMatch() {
  const game = {conquest:{}};
  const hero = {dead:false};
  const el = {hidden:false,remove(){ this.removed = true; }};
  const ui = {
    guide:{game,target:0}, root:{ classList:{contains:name => name === 'learning-conquest'} },
    overlayHidden:() => true, fieldWaypoint:{game,el}
  };
  return {game, ui, _hudInsetsCache:clear, myHero:() => hero};
}

test('intro, aim, overlays, death and absent instructions all suppress the marker', () => {
  for (const interrupt of [
    app => { app.ui.guide.waiting = true; },
    app => { app.pendingAbility = 0; },
    app => { app.ui.overlayHidden = () => false; },
    app => { app.paused = true; },
    app => { app.myHero().dead = true; },
    app => { app.ui.guide.target = null; },
    app => { app.ui.banners = { objective:{ hidden:true } }; },
  ]) {
    const app = activeMatch();
    interrupt(app);
    updateFieldWaypoint(app);
    assert.equal(app.ui.fieldWaypoint.el.hidden,true);
  }
});

test('no marker survives a rematch, exit, online session or replay', () => {
  for (const change of [
    app => { app.game = {conquest:{}}; },
    app => { app.game = null; },
    app => { app.game.over = true; },
    app => { app.ui.guide = null; },
    app => { app.mpRole = 'host'; },
    app => { app.netMode = true; },
    app => { app.replay = {}; },
  ]) {
    const app = activeMatch(), {el} = app.ui.fieldWaypoint;
    change(app);
    updateFieldWaypoint(app);
    assert.ok(el.removed);
    assert.equal(app.ui.fieldWaypoint,null);
  }
});

test('the next destination stays clear of the captured flag under the objective strip', () => {
  const bars = [panel(2,50,388,95),panel(66,101,324,145),panel(298,155,382,239),panel(6,687,384,838)];
  const ally = {x:145,y:100,px:145,py:190,half:34,height:40,radius:15,foot:140};
  const mine = {x:135,y:295,px:135,py:295,half:34,height:28,radius:22,foot:352};
  const previous = panel(148,217,196,264);
  const p = placeWaypoint({x:154,y:20},{x:154,y:-114},390,844,{labels:bars},[ally,mine],false,[previous]);
  clears(p,[...bars,previous,panel(111,150,179,190)]);
  assert.ok(p.y < 264);
  assert.ok(p.angle < 0);
});
