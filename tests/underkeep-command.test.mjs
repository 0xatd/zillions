import assert from 'node:assert/strict';
import test from 'node:test';
import { KEYBIND_VERSION, setKeybindBackend } from '../src/keybinds.js';
import { HEROES, ITEMS, quote } from '../src/underkeep/heroes.js';
import { createMatch, order } from '../src/underkeep/sim.js';
import { controls, helpKeys, keyForSlot, pickTarget, preview, skill } from '../src/underkeep/command-input.js';
import { icon, face } from '../src/underkeep/command-art.js';
import { suggest } from '../src/underkeep/command-panels.js';
import { guidance } from '../src/underkeep/command-guidance.js';
import { corner, nextCamp } from '../src/underkeep/command-map.js';

const game=key=>createMatch({seed:12,keys:[key],bots:[false,false,false,false]});

test('every targeted skill and dodge previews the actual cast point without touching the snapshot',()=>{
  for (const key of Object.keys(HEROES)) {
    for (const n of [0,1,2,3,4]) {
      for (const treasure of [false,true]) {
        const g=game(key), h=g.heroes[0], spell=skill(h,n);
        if (spell.aim==='self') continue;
        h.level=4;
        h.treasure=treasure;
        const cursor={x:53,z:34};
        const before=JSON.stringify(g);
        const aim=preview(g,h,n,cursor);
        assert.equal(JSON.stringify(g),before);
        assert.equal(aim.valid,true,key+' '+spell.name);
        assert.equal(aim.line,!!spell.line);
        const type=n===4?'dodge':'cast';
        assert.ok(order(g,0,{type,slot:n,...cursor}));
        const {tx,tz}=g.events.find(e=>e.type===type);
        assert.equal(aim.x,tx);
        assert.equal(aim.z,tz);
      }
    }
  }
});

test('point-blank landings still cast, but a directionless line or a stationary dodge does not',()=>{
  for (const [key,slot] of [['sniper',1],['turtle',0],['lina',2],['axe',3],['danny',3],['sniper',4]]) {
    const g=game(key), h=g.heroes[0], at={x:h.x,z:h.z};
    h.level=4;
    const aim=preview(g,h,slot,at);
    const expected=key!=='danny' && slot!==4;
    assert.equal(aim.valid,expected,skill(h,slot).name);
    assert.equal(order(g,0,{type:slot===4?'dodge':'cast',slot,...at}),expected);
    assert.equal(aim.x,h.x);
    assert.equal(aim.z,h.z);
  }
});

test('point spells indicate walls and cooldowns, mobility previews stop short of masonry',()=>{
  const g=game('sniper'), h=g.heroes[0];
  const wall={x:12,z:20};
  assert.equal(preview(g,h,0,wall).valid,false);
  assert.equal(order(g,0,{type:'cast',slot:0,...wall}),false);
  const open={x:19,z:32};
  h.cd[0]=1;
  assert.equal(preview(g,h,0,open).valid,false);
  h.level=4;
  Object.assign(h,{x:12,z:24});
  const leap=preview(g,h,1,wall);
  assert.equal(leap.valid,true);
  assert.ok(leap.z>wall.z && leap.z<h.z);
  assert.ok(order(g,0,{type:'cast',slot:1,...wall}));
  assert.equal(leap.z,h.z);
});

test('only visible opponents are targets in either seat, including a revealed treasure carrier',()=>{
  const g=game('sniper');
  const scene={project:(x,z)=>({x:x*30,y:z*30})};
  const pick=(seat,u)=>pickTarget(g,seat,scene,u,u.x*30,u.z*30);
  for (const seat of [0,1,2,3]) {
    assert.equal(pick(seat,g.heroes[seat^1]),null);
    const rival=g.heroes[seat^2];
    rival.hidden=true;
    assert.equal(pick(seat,rival),null);
    rival.treasure=true;
    assert.equal(pick(seat,rival),rival);
    rival.hp=0;
    assert.equal(pick(seat,rival),null);
  }
  assert.equal(pick(0,g.units[0]),g.units[0]);
});

test('close zoom picks heads, including the Warden, and prefers the nearer of overlapping bodies',()=>{
  const g=game('sniper');
  const scene={project:(x,z,y=0)=>({x:x*44,y:(z-y)*30})};
  const rival=g.heroes[2];
  Object.assign(rival,{x:40,z:34});
  const warden={kind:'boss',id:99,side:2,hp:10,x:40,z:32,radius:1.8};
  g.units=[warden];
  const pick=(x,z)=>pickTarget(g,0,scene,{x,z},x*44,z*30);
  assert.equal(pick(40,26),warden);
  assert.equal(pick(40,31),rival);
  assert.equal(pick(40,34),rival);
  assert.equal(pick(42,26),null);
  rival.hidden=true;
  assert.equal(pick(40,31),warden);
});

test('each hero has a distinct face and four distinct spell emblems plus the shared dodge',()=>{
  const keys=Object.keys(HEROES);
  assert.equal(new Set(keys.map(face)).size,keys.length);
  for (const key of keys) {
    const icons=[0,1,2,3,4].map(n=>icon(key,n));
    assert.equal(new Set(icons).size,5);
    assert.equal(icons[4],icon('sniper',4));
  }
});

test('help and pack labels yield to remapped controls',t=>{
  t.after(()=>setKeybindBackend(null));
  setKeybindBackend({load:()=>({v:KEYBIND_VERSION,binds:{ability1:'1',build:'f10'}})});
  assert.equal(keyForSlot(0),'');
  assert.equal(keyForSlot(1),'2');
  assert.ok(helpKeys().some(([key,what])=>key==='F10' && /shop/.test(what)));
  assert.ok(helpKeys().some(([key,what])=>key.startsWith('1 ') && /spell/.test(what)));
});

test('an affordable recipe takes precedence over duplicate shop suggestions',()=>{
  const h=game('sniper').heroes[0];
  h.gold=500;
  const starter=suggest(h);
  assert.ok(!starter.recipe && !starter.consumable);
  h.items=[starter.key];
  const upgrade=suggest(h);
  assert.ok(ITEMS.includes(upgrade) && upgrade.recipe.includes(starter.key));
  assert.deepEqual(quote(h,upgrade.key).consumes,[0]);
});

test('the next-key watch follows the rotation without exposing inactive gold camps or reordering the snapshot',()=>{
  const g=game('sniper');
  g.camps=[
    {kind:'gold',alive:0,respawn:1,x:53,z:32},
    {kind:'key',alive:1,respawn:0,x:22,z:16},
    {kind:'key',alive:0,respawn:94,x:58,z:16},
    {kind:'key',alive:0,respawn:15,x:22,z:48},
  ];
  const before=JSON.stringify(g);
  assert.equal(corner(nextCamp(g)),'SW');
  assert.equal(JSON.stringify(g),before);
  g.camps[3].alive=3;
  assert.equal(corner(nextCamp(g)),'NE');
  g.bank=[3,3];
  assert.equal(nextCamp(g),null);
});

test('a first movement prompt disappears on an order and never comes back on an updated snapshot',()=>{
  const g=game('sniper');
  const lesson={firstElementChild:{},lastElementChild:{}};
  const button={classList:{add(){},remove(){}}};
  const guide=guidance(s=>s==='.rc-lesson'?lesson:button,0);
  guide.update(g,false);
  assert.equal(lesson.hidden,false);
  guide.used('attack');
  guide.update(structuredClone(g),false);
  assert.equal(lesson.hidden,true);
  g.time=4;
  guide.update(g,false);
  assert.equal(lesson.hidden,true);
});

test('Escape consumes an aim or panel before pausing and yields the keyboard while suspended',t=>{
  t.after(()=>setKeybindBackend(null));
  setKeybindBackend({load:()=>null});
  let current=game('sniper'), panel='', paused=false;
  const canvas={style:{},ownerDocument:{defaultView:new EventTarget()}};
  const view=canvas.ownerDocument.defaultView;
  const scene={ground:(x,z)=>({x,z})};
  const sent=[];
  const input=controls({canvas,map:{},scene,seat:0,
    on(node,type,fn){if(node===view) view.addEventListener(type,fn);},
    send(cmd){sent.push(cmd);},read:()=>paused?null:current,
    tell(msg){throw Error(msg);},pause(){paused=true;input.reset();},
    panel:()=>panel,toggle:name=>{panel=name;},
  });
  const press=key=>!view.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{key}));
  assert.equal(press('q'),true);
  assert.equal(input.arm.slot,0);
  assert.equal(press('Escape'),true);
  assert.equal(input.arm,null);
  assert.equal(paused,false);
  assert.equal(press('b'),true);
  assert.equal(panel,'shop');
  assert.equal(press('Escape'),true);
  assert.equal(panel,'');
  assert.equal(paused,false);
  assert.equal(press('Escape'),true);
  assert.equal(paused,true);
  assert.equal(press('Escape'),false);
  assert.equal(press('q'),false);
  assert.deepEqual(sent,[]);
  // A reconnect has replaced the Fen snapshot. Read the new hero's
  // instant cast on keydown, never stale aim data or a previous target.
  current=game('axe');
  paused=false;
  press('q');
  assert.equal(sent.length,1);
  assert.equal(sent[0].type,'cast');
  assert.equal(sent[0].slot,0);
  assert.equal(input.arm,null);
});
