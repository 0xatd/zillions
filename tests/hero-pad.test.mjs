import test from 'node:test';
import assert from 'node:assert/strict';
import { HeroPad, padAim } from '../src/hero-pad.js';
import { CONQUEST_ID, HEROES, SIM_DT, levelById } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { heroAbilityEntries, heroAbilitySlot } from '../src/hero-abilities.js';
import { guestCommand } from '../src/multiplayer-command.js';
import { buildShareReplay, replayShare } from '../src/share-replay.js';
import { fogVisionSources } from '../src/fog-of-war.js';

const level=levelById(CONQUEST_ID);
const field=new TerrainField(level.seed,level.theme,level);
const create=(key='sniper') => new Game(field,'normal',[key,'aaron','sven','danny'],null,level.id,'campaign',{rngSeed:1213});
const device=()=>({mapping:'standard', index:0, axes:[0,0,0,0], buttons:Array.from({length:17},()=>({pressed:false,value:0}))});
const visible = u => u;
const clear = () => false;

test('analog drift, duplicate frames and trigger jitter cannot repeat an order',()=>{
  const pad=device(), reader=new HeroPad(), hero={};
  const sample=()=>reader.sample(pad,hero,true);
  pad.axes=[.17,-.07,.06,.18];
  assert.equal(sample(),null);
  assert.equal(sample().move.amount,0);
  assert.equal(sample().aim.amount,0);
  pad.axes=[-.84,.82,.9,.1];
  const move=sample().move;
  assert.ok(move.x<-.7 && move.z>.7);
  pad.axes[0]=-.89;
  assert.equal(sample().move,move);
  pad.buttons[7].value=.57;
  assert.equal(sample().position,3);
  for (const value of [.58,.51,.48,.31]) {
    pad.buttons[7].value=value;
    const frame=sample();
    assert.equal(frame.position,null);
    assert.equal(frame.released,0);
  }
  pad.buttons[7].value=.28;
  assert.equal(sample().released,1<<7);
  assert.equal(sample().released,0);
  pad.buttons[1].pressed=true;
  pad.buttons[4].pressed=true;
  const cancel=sample();
  assert.equal(cancel.cancel,true);
  assert.equal(cancel.position,null);
});

test('paused, replaced and disconnected controllers wait for a fresh press and a neutral stick',()=>{
  const pad=device(), reader=new HeroPad();
  const hero={};
  reader.sample(pad,hero,true);
  pad.buttons[4].pressed=true;
  pad.axes[0]=1;
  assert.equal(reader.sample(pad,hero,true).position,0);
  assert.equal(reader.sample(pad,hero,false),null);
  assert.equal(reader.sample(pad,hero,true),null);
  pad.buttons[4].pressed=false;
  assert.equal(reader.sample(pad,hero,true),null);
  pad.axes[0]=0;
  reader.sample(pad,hero,true);
  assert.equal(reader.sample(pad,hero,true).released,0);
  assert.equal(reader.sample(null,hero,true),null);
  pad.buttons[5].pressed=true;
  assert.equal(reader.sample(pad,hero,true),null);
  assert.equal(reader.sample(device(),{},true),null);
  assert.equal(reader.sample({...pad,mapping:''},hero,true),null);
});

test('the four shoulders produce ordinary legal commands across the sixty-three active field spells',()=>{
  let n=0;
  for (const key of Object.keys(HEROES)) {
    for (const {ability, slot, position} of heroAbilityEntries(create(key).hero.def)) {
      if (ability.passive) continue;
      const g=create(key), [h,,foe]=g.heroes;
      g.units=[...g.heroes];
      g.zombies=[];
      Object.assign(h,{level:10,x:34.5,z:40.5});
      Object.assign(foe,{x:36.2,z:40.5});
      g._refreshHeroDerived(h,false);
      const reader=new HeroPad(), pad=device();
      reader.sample(pad,h,true);
      const control=pad.buttons[position+4];
      control.pressed=true;
      control.value=1;
      pad.axes[2]=.47;
      const frame=reader.sample(pad,h,true);
      assert.equal(heroAbilitySlot(h.def,frame.position),slot,key);
      let input={};
      if (ability.target==='enemy'||ability.target==='point') {
        const result=padAim(g,h,ability,fogVisionSources(g),frame.aim,visible,clear);
        assert.ok(result.target,ability.key);
        input=result.input;
      }
      control.pressed=false;
      control.value=0;
      assert.equal(reader.sample(pad,h,true).released,1<<(position+4));
      const command={t:'cast',slot,...input};
      assert.ok(guestCommand(command,2,4,g),ability.key);
      g.exec({...command,p:0});
      assert.ok(g.events.some(e=>e.type==='cast' && e.key===ability.key),key+' '+ability.key);
      n++;
    }
  }
  assert.equal(n,63);
});

test('the right stick steers between visible opponents and never retains a hidden, covered or offscreen one',()=>{
  const g=create('sven'), [h,ally,a,b]=g.heroes;
  g.units=[h,ally,a,b];
  g.zombies=[];
  Object.assign(h,{x:34.5,z:40.5});
  Object.assign(a,{x:37.5,z:40.5});
  Object.assign(b,{x:34.5,z:43.5});
  const stick={x:1,z:0,amount:1};
  const ab=h.def.ability;
  const select=(vision=fogVisionSources(g),project=visible,covered=clear)=>padAim(g,h,ab,vision,stick,project,covered).target;
  assert.equal(select(),a);
  assert.equal(select([],visible,clear),null);
  assert.equal(select(undefined,()=>null),null);
  assert.equal(select(undefined,visible,()=>true),null);
  Object.assign(stick,{x:0,z:1});
  assert.equal(select(),b);
  b.weaveT=1;
  assert.equal(select(),null);
  stick.amount=0;
  assert.equal(select(),a);
});

test('a full ring of stick movements travels through guest validation and replays exactly',()=>{
  const g=create(), h=g.heroes[2], reader=new HeroPad(), pad=device();
  reader.sample(pad,h,true);
  g.inputLog = [];
  let last;
  for (let i=0;i<=360;i++) {
    const t=i*Math.PI/180;
    pad.axes=[Math.cos(t),Math.sin(t),0,0];
    const move=reader.sample(pad,h,true).move;
    if (move!==last) {
      const c=guestCommand({t:'hdir',x:move.x,z:move.z,s:false},2,4,g);
      assert.ok(c);
      g.exec(c);
    }
    last=move;
    g.update(SIM_DT);
  }
  assert.ok(g.inputLog.length<=35);
  assert.equal(replayShare(JSON.parse(JSON.stringify(buildShareReplay(g)))).status,'verified');
});

test('Hobb and Sivra stop their rolling effects at the selected stick depth',()=>{
  for (const [key, spell] of [['john','wave'],['nightshed','tide']]) {
    const g=create(key), h=g.hero;
    const ab=h.def.abilities.find(a=>a.spell===spell);
    const cast=amount=>padAim(g,h,ab,fogVisionSources(g),{x:1,z:0,amount},visible,clear);
    assert.equal(cast(.5).target.x,h.x+ab.range/2);
    assert.equal(cast(1).target.x,h.x+ab.range);
  }
});
