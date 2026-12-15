import test from 'node:test';
import assert from 'node:assert/strict';
import { KEYBIND_VERSION, setKeybindBackend } from '../src/keybinds.js';
import { label, pickFoe, slotLabel } from '../src/crown/command-input.js';
import { mapPoint } from '../src/crown/command-map.js';
import { emblem, spells } from '../src/crown/command-art.js';
import { spellBook } from '../src/crown/command-banner.js';
import { synthFieldSound } from '../src/field-audio.js';

const enemy = {side:1,hp:10,radius:.5,x:24,z:20,kind:'raider'};
const scene = {project:(x,z)=>({x:x*12,y:z*12})};

test('a click reaches a visible enemy through a crowd, preserving brush cover',()=>{
  const unit={...enemy,x:24.4};
  const g={
    units:[{...enemy,hidden:true},{...enemy,side:0},{...enemy,hp:0},unit],
    structures:[],
  };
  assert.equal(pickFoe(g,scene,enemy,288,240,false),unit);
  unit.hidden=true;
  assert.equal(pickFoe(g,scene,enemy,288,240,true),undefined);
});

test('touch tolerates an imprecise tap, and a larger target cannot steal a direct hit',()=>{
  const boss={...enemy,x:26,radius:1.25,kind:'boss'};
  const g={units:[boss,enemy],structures:[]};
  assert.equal(pickFoe(g,scene,enemy,288,240,true),enemy);
  const ground={x:22,z:20};
  assert.equal(pickFoe(g,scene,ground,264,240,false),undefined);
  assert.equal(pickFoe(g,scene,ground,264,240,true),enemy);
});

test('structures respect actual footprints, team and destruction',()=>{
  const gate={side:1,kind:'gate',x:40,z:20,w:6,d:2,hp:100};
  const g={units:[],structures:[{...gate,kind:'wall'},{...gate,side:0},gate]};
  const point={x:42.9,z:20};
  assert.equal(pickFoe(g,scene,point,10,10,false),gate);
  assert.equal(pickFoe(g,scene,{...point,x:43.1},10,10,false),undefined);
  gate.hp=0;
  assert.equal(pickFoe(g,scene,point,10,10,false),undefined);
});

test('the minimap maps CSS pixels after a resize, independent of drawing resolution',()=>{
  const map={width:320,height:256,getBoundingClientRect:()=>({x:30,y:400,width:180,height:144})};
  assert.deepEqual(mapPoint(map,{clientX:120,clientY:472}),{x:40,z:32});
});

test('equipment slot numbers yield to rebound commands',t=>{
  t.after(()=>setKeybindBackend(null));
  setKeybindBackend({load:()=>null});
  assert.deepEqual(Array.from({length:6},(_,slot)=>slotLabel(slot)),['1','2','3','4','5','6']);
  setKeybindBackend({load:()=>({v:KEYBIND_VERSION,binds:{ability1:'1'}})});
  assert.equal(label('ability1'),'1');
  assert.equal(slotLabel(0),'');
});

test('room upgrades affect the displayed cooldown and aim without mutating a fresh run',()=>{
  const base=Array.from({length:4},()=>Object.freeze({detail:'Spell',cooldown:8,radius:2}));
  const book=spellBook(base,[
    {slot:1,key:'gale',name:'Second Wind',detail:'Dash.'},
    {slot:3,key:'pierce',name:'Skybreaker',detail:'Pierce.'},
    {slot:3,key:'echo',name:'Eagle Echo',detail:'Refresh.'},
  ]);
  assert.equal(book[1].cooldown,5);
  assert.equal(book[3].radius,4);
  assert.match(book[3].detail,/Skybreaker[\s\S]+Eagle Echo/);
  assert.equal(spellBook(base,[])[1].cooldown,8);
  assert.equal(base[3].radius,2);
});

test('each campaign hero has four distinct emblems and playable spell cues',()=>{
  for(const [hero,book] of Object.entries(spells)) {
    const images=book.map((_,i)=>emblem(hero,i));
    assert.equal(new Set(images).size,4);
    for (const [key,spell,beat='cast'] of book) {
      const cue=synthFieldSound(key,beat,spell);
      assert.ok(cue.some(n=>Math.abs(n)>.001),spell+' is audible');
      assert.ok(cue.every(Number.isFinite),spell+' has only finite samples');
    }
  }
});
