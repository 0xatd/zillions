import '../scripts/resolve-three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { FIELD_PAINT, fieldCondition } from '../src/field-combat-art.js';
import { setFogViewer, visibleInFog } from '../src/fog-of-war.js';

const { Scene } = await import('three');
const { clearFieldMagic, consumeFieldEvent, syncFieldMagic } = await import('../src/field-magic.js');
const { clearFieldZones, syncFieldZones } = await import('../src/field-zones.js');
const fighters = new Set(['axe','sven','john','turtle','corvin','torren','kesh']);

function fixture(key,seat=0,reduced=false) {
  const hero = { hero:true,key,id:4,def:{melee:fighters.has(key),abilities:[]},
    x:21,z:18,facing:Math.PI/2,attackSerial:1,attackShots:[],hp:300,spells:{effects:[]} };
  const rival = { hero:true,key:'turtle',id:5,x:27,z:18,hp:300,def:{} };
  const units = [hero,rival];
  const game = { conquest:{}, castleRelations:{sides:[0,1]}, heroes:units, units,
    zombies:[], buildings:[], time:0, events:[] };
  setFogViewer(game,seat);
  const labels = [], sounds = [];
  const app = {
    scene:new Scene(), game, myHero:()=>units[seat], unitMeshes:new Map(),
    map:{ groundY:(x,z)=>.01*x+.002*z }, motionPreference:{matches:reduced},
    hitFeedback:{show:e=>labels.push(e),addSpellHit:e=>labels.push(e)},
    audio:{hitConfirm:()=>sounds.push('confirm')},
  };
  const vision = [{x:21,z:18,radius:16}];
  const visible = (x,z)=>visibleInFog(vision,x,z);
  const draw = () => syncFieldMagic(app,visible);
  const send = e => consumeFieldEvent(app,{fromId:4,heroKey:key,heroId:4,...e},vision);
  const path = {fx:21,fz:18,tx:27,tz:18,targetId:5,serial:1,kind:hero.def.melee?'melee':'hero'};
  function fire() {
    const duration = hero.def.melee ? 0 : .28;
    if (duration) hero.attackShots = [{fx:21,fz:18,t:.18,duration,id:5,rival:true,serial:1}];
    return send({type:'herorelease',duration,...path});
  }
  function impact() {
    hero.attackShots=[];
    return send({type:'heroimpact',damage:35,...path});
  }
  const shape = () => app.scene.children.flatMap(mesh=>{
    if (!mesh.visible) return [];
    const {drawRange,attributes} = mesh.geometry;
    const p = attributes.position.array.subarray(0,drawRange.count*3);
    const c = attributes.color.array.subarray(0,drawRange.count*4);
    assert.ok(p.every(Number.isFinite),'finite positions');
    assert.ok(c.every(Number.isFinite),'finite colors');
    return [...p,...c];
  });
  return {hero,rival,game,app,draw,send,fire,impact,shape,vision,labels,sounds};
}

test('all twenty signatures show a draw, flight or sweep and one impact, then release the same two batches', () => {
  const shapes = new Set();
  assert.equal(Object.keys(FIELD_PAINT).length,20);
  for (const key of Object.keys(FIELD_PAINT)) {
    const {app,game,hero,draw,fire,impact,shape,labels,sounds}=fixture(key);
    hero.attack = {t:.04,duration:.16};
    const start = JSON.stringify(game);
    draw();
    assert.ok(shape().length,key+' draw');
    assert.equal(JSON.stringify(game),start,'art never changes simulation state');
    hero.attack = null;
    draw();
    assert.equal(shape().length,0,'cancelled draw');
    fire();
    game.time = .16;
    draw();
    if (!hero.def.melee) assert.ok(shape().length,key+' flight');
    assert.equal(labels.length,0);
    impact();
    game.time+=.044;
    draw();
    assert.equal(labels.length,1);
    assert.deepEqual(sounds,['confirm']);
    const hit=shape();
    assert.ok(hit.length,key+' impact');
    shapes.add(JSON.stringify(hit));
    draw();
    assert.deepEqual(shape(),hit,'pause');
    game.time++;
    draw();
    assert.equal(shape().length,0);
    assert.equal(app.scene.children.length,2);
    let released=0;
    for (const mesh of app.scene.children) for (const x of [mesh.geometry,mesh.material])
      x.addEventListener('dispose',()=>released++);
    clearFieldMagic(app);
    assert.equal(released,4);
    assert.equal(app.scene.children.length,0);
  }
  assert.equal(shapes.size,20,'the two-layer renderer preserves the individual colors and forms');
});

test('out-of-sight events neither seed a trail nor play a sound, even for an observer standing nearby', () => {
  const {app,vision,fire,impact,labels,sounds,send,draw,shape,hero,rival} = fixture('danny',1);
  vision.length = 0;
  assert.ok(fire());
  assert.ok(send({type:'cast',key:'weave',x:21,z:18}));
  assert.ok(send({type:'mend',x:21,z:18,radius:6}));
  assert.ok(impact());
  assert.equal(app._fieldMagic,undefined);
  assert.deepEqual(labels,[]);
  assert.deepEqual(sounds,[]);
  vision.push({x:27,z:18,radius:3});
  fire();
  draw();
  assert.equal(shape().length,0,'a visible target does not expose a concealed shooter');
  impact();
  const [cue]=app._fieldMagic.queue;
  assert.equal(cue.from,null,'only the local impact survives');
  vision[0].radius=13;
  hero.weaveT=2;
  hero.attack={t:.11,duration:.22};
  send({type:'cast',key:'weave',x:21,z:18});
  assert.equal(app._fieldMagic.queue.length,1,'no new marker tracking a hidden rival');
  app.game.time=1;
  draw();
  assert.equal(shape().length,0);
  hero.weaveT=0;
  hero.attack=null;
  rival.weaveT=1;
  setFogViewer(app.game,0);
  fire();
  draw();
  assert.equal(shape().length,0,'released shots cannot become trackers on hidden victims');
  impact();
  assert.equal(labels.length,1);
});

test('Watch and reconnect reconstruct a travelling shot from remaining simulation time without replaying release', () => {
  const {app,draw,hero,game,shape,vision} = fixture('iska');
  hero.dead=true;
  hero.attackShots=[{id:5,fx:21,fz:18,duration:.3,t:.14,rival:true,serial:4}];
  const snapshot=JSON.stringify(game);
  draw();
  const flight=shape();
  assert.ok(flight.length);
  assert.equal(app._fieldMagic.queue.length,0);
  clearFieldMagic(app);
  app.game=JSON.parse(snapshot);
  draw();
  assert.deepEqual(shape(),flight);
  app.game.heroes[0].attackShots[0].t-=.07;
  draw();
  assert.notDeepEqual(shape(),flight);
  vision.length=0;
  draw();
  assert.equal(shape().length,0);
});

test('travel, variable-radius ground effects and marks keep side, timing and visibility', () => {
  const {app,game,hero,rival,send,draw,shape,vision}=fixture('rowan',1);
  const zone={slot:0,key:'thorn_seed',kind:'seed',growth:1,t:6,x:25,z:18,radius:2.5};
  const pulse={slot:1,key:'caldera',kind:'pulse',t:4,x:21,z:18,radius:3.6};
  hero.def.abilities=[{key:'thorn_seed',duration:8},{key:'caldera',duration:5}];
  hero.spells.effects=[zone,pulse];
  const visible=(x,z)=>visibleInFog(vision,x,z);
  const sync=()=>syncFieldZones(app,visible);
  sync();
  const patch=app._fieldZones.get(zone);
  const pool=app._fieldZones.get(pulse);
  assert.equal(patch.name,'field-zone-hostile');
  const radius=patch.geometry.boundingSphere.radius;
  const center=pool.geometry.boundingSphere.center.x;
  zone.radius+=1;
  hero.x+=3;
  sync();
  assert.equal(patch,app._fieldZones.get(zone));
  assert.ok(patch.geometry.boundingSphere.radius>radius+.98);
  assert.ok(pool.geometry.boundingSphere.center.x>center+2.99);
  setFogViewer(game,0);
  sync();
  assert.equal(patch.parent,null);
  assert.equal(app._fieldZones.get(zone).name,'field-zone-friendly');
  clearFieldZones(app);
  hero.spells.effects=[];
  hero.def.abilities=[{key:'rime_lance',range:13}];
  hero.key='iska';
  hero.spells.effects.push({kind:'wave',slot:0,x:25,z:18,dx:1,dz:0,remaining:11,radius:1.4});
  draw();
  assert.ok(shape().length);
  vision.length=0;
  draw();
  assert.equal(shape().length,0);
  hero.spells.chill={[rival.id]:3.33};
  assert.equal(fieldCondition(rival,game.heroes,2,hero),'Chill 1.4');
  assert.equal(fieldCondition(rival,game.heroes,2,rival),'');
  assert.equal(fieldCondition(rival,game.heroes,3.34,hero),'');
  rival.spellBuffs={thorns:{kind:'thorn_root',t:.4,mods:{root:1}}};
  assert.equal(fieldCondition(rival,game.heroes,2,hero),'Root 0.4');
});

test('reduced motion preserves cast timing and suppresses particle motion, with bounded catch-up', () => {
  const counts=[];
  for (const reduced of [false,true]) {
    const {app,draw,game,hero,send,shape}=fixture('sniper',0,reduced);
    const rec={};
    app.unitMeshes.set(hero.id,rec);
    send({type:'cast',key:'windstep',x:25,z:18,targetX:25,targetZ:18});
    assert.equal(rec.cast.kind,'windstep');
    assert.equal(rec.cast.targetX,25);
    send({type:'stride',key:'windstep',fx:21,fz:18,x:25,z:18});
    game.time=.08;
    draw();
    const size=shape().length;
    assert.ok(size);
    counts.push(size);
    for (let i=0;i<160;i++) send({type:'groundstrike',abilityKey:'hammer',x:25,z:18,radius:3});
    draw();
    assert.ok(app._fieldMagic.queue.length<=56);
    assert.ok(shape().length<=12288*21);
    game.time=1;
    draw();
    assert.equal(shape().length,0);
  }
  assert.ok(counts[0]>counts[1]);
});

test('local hit confirmation uses distance to the hit and restores the event bus', () => {
  const {app,impact,vision,sounds} = fixture('sniper');
  app.audio.eventGain = 0;
  app.audio.hitConfirm = () => sounds.push(app.audio.eventGain);
  impact();
  assert.equal(sounds.length,1);
  assert.ok(sounds[0] > .8 && sounds[0] < 1);
  assert.equal(app.audio.eventGain,0);
  vision.length = 0;
  impact();
  assert.equal(sounds.length,1);
});

test('a guard projectile never draws a path to an unseen endpoint', () => {
  const {app,vision} = fixture('turtle');
  const shot = { type:'shot',kind:'ranger',fx:13,fz:18,tx:27,tz:18 };
  const consume = e => consumeFieldEvent(app,e,vision);
  assert.equal(consume(shot),false,'visible guard uses ordinary cues');
  vision[0].radius = 7;
  assert.equal(consume(shot),true,'hidden source');
  assert.equal(consume({...shot,fx:27,tx:13}),true,'hidden arrival');
  assert.equal(consume({type:'shieldproc',x:12,z:18}),true);
  assert.equal(consume({type:'weavehit',x:27,z:18}),false);
  assert.equal(app._fieldMagic,undefined);
});

test('Hawkeye follows the held cast and cancels without a lingering aim line or delayed cue', () => {
  const {app,game,hero,rival,send,draw,shape,vision}=fixture('sniper',1);
  const ab={key:'assassinate',spell:'bolt',delay:2,channel:true};
  hero.def.abilities=[null,null,ab];
  const effect={key:ab.key,kind:'bolt',slot:2,channel:true,delay:2,
    sx:hero.x,sz:hero.z,x:rival.x,z:rival.z,targetId:rival.id};
  hero.spells.effects=[effect];
  send({type:'cast',x:21,z:18,slot:2,key:ab.key,targetX:27,targetZ:18});
  draw();
  const beats=[];
  app._fieldMagic.audio.play=(a,l,p,k,c)=>beats.push(c);
  const guide=shape();
  assert.ok(guide.length);
  assert.equal(app._fieldMagic.queue.length,0,'no secondary animation');
  effect.delay=1;
  draw();
  draw();
  assert.deepEqual(beats,['draw']);
  assert.notDeepEqual(shape(),guide);
  vision[0]={x:rival.x,z:rival.z,radius:4};
  draw();
  assert.ok(shape().length,'warning on defender despite hidden shooter');
  assert.ok(shape().length<guide.length,'no tether leading to shooter');
  for (const mesh of app.scene.children) {
    const {geometry}=mesh;
    const pos=geometry.attributes.position;
    for(let i=0;i<geometry.drawRange.count;i++)assert.ok(pos.getX(i)>23);
  }
  hero.spells.effects=[];
  game.time=3;
  draw();
  assert.equal(shape().length,0);
  assert.deepEqual(beats,['draw'],'cancelled cast cannot play lock or impact');
  hero.spells.effects=[{...effect,delay:.2}];
  vision[0].radius=20;
  draw();
  assert.deepEqual(beats,['draw'],'catching up never replays missed beats');
});

test('Thorn Rain follows its cast origin, then falls over the field, including through restore', () => {
  const {app,hero,game,send,draw,shape}=fixture('sniper');
  const ab={key:'shrapnel',delay:1.2,duration:10,spell:'zone',radius:4};
  hero.def.abilities=[ab];
  const effect={key:ab.key,kind:'zone',slot:0,radius:4,sx:21,sz:18,x:27,z:18,delay:.47,t:10};
  hero.spells.effects=[effect];
  send({type:'cast',x:21,z:18,slot:0,key:ab.key,targetX:27,targetZ:18});
  game.time=.73;
  draw();
  const flight=shape();
  assert.ok(flight.length);
  hero.x-=2;
  hero.facing+=1;
  draw();
  assert.deepEqual(shape(),flight);
  effect.delay=0;
  effect.t=8.3;
  game.time=2.9;
  draw();
  const rain=shape();
  assert.notDeepEqual(rain,flight);
  clearFieldMagic(app);
  app.game=JSON.parse(JSON.stringify(game));
  draw();
  assert.deepEqual(shape(),rain,'active weather is derived from duration');
  app.game.heroes[0].spells.effects=[];
  draw();
  assert.deepEqual(shape(),[]);
});

test('Waystone never exposes the other end of a crossing to either side of a fog boundary', () => {
  for (const arrival of [true,false]) {
    const {app,game,hero,vision,send,draw,shape}=fixture('draco',1);
    const ab={key:'relay_step',spell:'redeploy',delay:.65,channel:true,radius:1.6};
    const area={key:ab.key,kind:'redeploy',slot:0,delay:.16,channel:true,sx:21,sz:18,x:27,z:18,radius:1.6};
    hero.def.abilities=[ab];
    const x=arrival ? area.x : area.sx;
    vision[0]={x,z:18,radius:2.7};
    draw();
    const heard=[];
    app._fieldMagic.audio.play=(a,l,p,k,c)=>heard.push([p.x,c]);
    hero.spells.effects.push(area);
    send({type:'cast',key:ab.key,x:21,z:18,slot:0,targetX:27,targetZ:18});
    draw();
    const check = () => {
      assert.ok(shape().length);
      for (const mesh of app.scene.children) {
        const {drawRange,attributes}=mesh.geometry;
        for (let i=0;i<drawRange.count;i++) assert.ok(Math.abs(attributes.position.getX(i)-x)<2.7);
      }
    };
    check();
    hero.spells.effects=[];
    draw();
    assert.equal(shape().length,0,'breaking the channel removes both gates');
    hero.x=27;
    for (const end of [false,true]) {
      send({type:'mend',abilityKey:ab.key,slot:0,x:end?27:21,z:18,arrival:end,radius:1.6});
    }
    game.time+=.13;
    draw();
    check();
    assert.deepEqual(heard,arrival?[[27,'strike']]:[[21,'cast'],[21,'depart']]);
  }
});

test('Vanguard shows the actual temporary scouts, never ordinary troops or a remote spawn', () => {
  const {app,game,hero,send,draw,shape,vision}=fixture('draco');
  const scout={id:8,ownerHeroId:hero.id,temp:true,squadId:'relay:4:18',expireT:24,x:26,z:18};
  const hidden={...scout,id:9,x:57};
  const company={...scout,id:10,squadId:'army:4:18'};
  game.units=[...game.heroes,scout,hidden,company];
  hero.def.abilities=[{key:'relief_column',spell:'reinforce',delay:.55,radius:2.2}];
  send({type:'summon',abilityKey:'relief_column',slot:0,x:26,z:18,count:2});
  assert.equal(app._fieldMagic.queue[0].positions.length,1);
  game.time+=1;
  draw();
  const fresh=shape();
  assert.ok(fresh.length);
  scout.expireT=.43;
  draw();
  assert.notDeepEqual(shape(),fresh,'the cloth shortens as the squad expires');
  scout.dead=true;
  draw();
  assert.deepEqual(shape(),[]);
  vision[0].radius=60;
  draw();
  assert.equal(shape().length,fresh.length,'a newly visible scout has only its own badge');
});

test('a clean dodge finishes the swing without a damage label, contact spark or confirmation', () => {
  for (const key of ['torren','danny']) {
    const {app,labels,sounds,hero,send,draw,shape}=fixture(key);
    const melee=hero.def.melee;
    const shot={type:'heroimpact',kind:melee?'melee':'hero',fx:21,fz:18,tx:22,tz:18,damage:0};
    send({...shot,evaded:true});
    draw();
    assert.equal(!!shape().length,melee);
    assert.deepEqual(labels,[]);
    assert.deepEqual(sounds,[]);
    const n=shape().length;
    app._fieldMagic.queue.length=0;
    send(shot);
    draw();
    assert.ok(shape().length>n,'a fully absorbed attack still glances off armor');
  }
});

test('a live and visible Torren completes the bell gesture on the slam, including for defenders', () => {
  const {app,hero,send,vision}=fixture('torren',1);
  const rec={};
  app.unitMeshes.set(hero.id,rec);
  const action={abilityKey:'bell_quake',slot:2,x:21,z:18,radius:5};
  send({...action,type:'cast'});
  assert.equal(rec.cast.kind,'bell_quake');
  send({...action,type:'groundstrike'});
  assert.deepEqual(rec.cast,{t:.39,dur:.39,kind:'bell_quake_impact'});
  rec.cast=null;
  vision.length=0;
  send({...action,type:'groundstrike'});
  assert.equal(rec.cast,null);
});

test('Tiger shows four separate bearings, restores a running well and freezes its spiral at reduced motion', () => {
  const {app,hero,game,draw,shape,vision}=fixture('tiger',1);
  const abilities=[
    {key:'rift_lance',spell:'wave',radius:1.55,range:12},
    {key:'stillpoint',spell:'blast',radius:2.6,delay:.55},
    {key:'dread_well',spell:'zone',radius:3.6,delay:.25,duration:6},
    {key:'unmake',spell:'blast',radius:3.8,delay:.7},
  ];
  hero.def.abilities=abilities;
  const effects=abilities.map((ab,slot)=>({
    key:ab.key,slot,kind:ab.spell,x:27,z:18,radius:ab.radius,t:ab.duration||0,
    delay:(ab.delay||0)*.46,dx:1,dz:0,remaining:6,
  }));
  vision[0]={x:27,z:18,radius:4.1};
  const bearings=new Set();
  for (const item of effects) {
    hero.spells.effects=[item];
    draw();
    assert.ok(shape().length,item.key);
    bearings.add(JSON.stringify(shape()));
    if (item.kind==='wave') {
      for (const mesh of app.scene.children) {
        const {attributes,drawRange}=mesh.geometry;
        for (let i=0;i<drawRange.count;i++) assert.ok(attributes.position.getX(i)>22);
      }
    }
  }
  assert.equal(bearings.size,4);
  hero.spells.effects=effects;
  draw();
  assert.ok(shape().length<1500*21,'one entire kit fits comfortably inside the two batches');
  const well=effects[2];
  well.delay=0;
  hero.spells.effects=[well];
  game.time=2.41;
  well.t=3.84;
  draw();
  const active=shape();
  const snapshot=JSON.stringify(game);
  clearFieldMagic(app);
  app.game=JSON.parse(snapshot);
  draw();
  assert.deepEqual(shape(),active);
  app.game.time+=.1;
  draw();
  assert.notDeepEqual(shape(),active);
  app.motionPreference.matches=true;
  draw();
  const fixed=shape();
  app.game.time+=.1;
  draw();
  assert.deepEqual(shape(),fixed);
  vision.length=0;
  draw();
  assert.deepEqual(shape(),[]);
});

test('a rapid combo keeps its actual hit values separate even on a rotated field camera', async () => {
  const {HitFeedback}=await import('../src/hit-feedback.js');
  const original=globalThis.document;
  const painted=[];
  const ctx={strokeText(){},fillText:value=>painted.push(value)};
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  try {
    for (const fieldYaw of [0,Math.PI/2,.83]) {
      const labels=new HitFeedback(new Scene());
      for (const damage of [18,21,54]) {
        labels.show({tx:21,tz:18,heroKey:'tiger',damage,field:true,fieldYaw});
        labels.update(.07);
      }
      assert.deepEqual(painted.splice(0),['18','21','54']);
      const offsets=labels.active.map(({sprite,x,z})=>
        (sprite.position.x-x)*Math.cos(fieldYaw)-(sprite.position.z-z)*Math.sin(fieldYaw));
      assert.ok(offsets[0]>.7 && offsets[1]<-.7);
      assert.ok(Math.abs(offsets[2])>1.8);
      labels.update(.01,(x,z)=>x!==21 || z!==18);
      assert.equal(labels.active.length,0,'visibility still follows the actual damage point');
    }
  } finally {
    if (original===undefined) delete globalThis.document;
    else globalThis.document=original;
  }
});

test('Turtle carries Iron Circle across the field, losing all geometry on concealment or death', () => {
  const {app,hero,draw,shape,send,vision}=fixture('turtle',1);
  const effect={key:'iron_circle',slot:2,kind:'pulse',t:5.3,interval:1,x:21,z:18,radius:4.8};
  hero.def.abilities=[null,null,{key:effect.key,spell:'pulse',radius:4.8,duration:6}];
  hero.spells.effects=[effect];
  const sync=()=>{
    draw();
    syncFieldZones(app,(x,z)=>visibleInFog(vision,x,z));
  };
  sync();
  const initial=shape();
  const zone=app._fieldZones.get(effect);
  const x=zone.geometry.boundingSphere.center.x;
  assert.equal(zone.name,'field-zone-hostile');
  hero.x+=2;
  sync();
  assert.notDeepEqual(shape(),initial);
  assert.ok(zone.geometry.boundingSphere.center.x>x+1.98);
  hero.weaveT=1;
  const heard=[];
  app._fieldMagic.audio.play=()=>heard.push('strike');
  send({type:'groundstrike',abilityKey:effect.key,slot:2,x:hero.x,z:hero.z,radius:4.8});
  sync();
  assert.deepEqual(heard,[]);
  assert.equal(app._fieldZones.size,0);
  assert.equal(shape().length,0);
  hero.weaveT=0;
  hero.dead=true;
  sync();
  assert.equal(shape().length,0);
});

test('Shell Guard stays on the protected ally and stops tracking on concealment', () => {
  const {app,rival,send,draw,shape}=fixture('turtle');
  const proc={type:'shieldproc',abilityKey:'shell_guard',targetId:rival.id,x:rival.x,z:rival.z};
  // Choose an opposing viewer to exercise the stealth check.
  draw();
  const heard=[];
  app._fieldMagic.audio.play=(a,l,p,k,c,opts)=>heard.push([opts.spell,c]);
  send(proc);
  draw();
  const first=shape();
  assert.ok(first.length);
  rival.x+=1.52;
  draw();
  assert.notDeepEqual(shape(),first);
  rival.weaveT=1;
  send({...proc,x:rival.x});
  draw();
  assert.deepEqual(shape(),[]);
  assert.equal(app._fieldMagic.queue.length,0);
  assert.deepEqual(heard,[['shell_guard','strike']]);
  rival.weaveT=0;
  draw();
  assert.deepEqual(shape(),[]);
});

test('Thorns, Guard and a remaining shield are readable in priority order, including a partial absorption', () => {
  const {app,rival,send,draw}=fixture('tiger',1);
  const hit={type:'heroimpact',kind:'hero',fx:21,fz:18,tx:27,tz:18,targetId:rival.id};
  rival.fortifyT=2.31;
  rival.shieldHp=44.2;
  rival.spellBuffs={'bastion:3':{kind:'bastion',t:1.92,mods:{armor:.22}}};
  assert.equal(fieldCondition(rival,[]),'Thorns 2.4');
  draw();
  const heard=[];
  app._fieldMagic.audio.play=(a,l,p,k,c,opts)=>heard.push([k,c,opts.local]);
  send({...hit,damage:0});
  assert.deepEqual(heard,[],'a fully absorbed shot does not return damage');
  send({...hit,damage:6.3});
  assert.deepEqual(heard,[['turtle','reflect',true],['tiger','contact',false]]);
  rival.fortifyT=0;
  assert.equal(fieldCondition(rival,[]),'Guard 2.0');
  rival.spellBuffs={};
  assert.equal(fieldCondition(rival,[]),'Shield 45');
  rival.shieldHp=0;
  assert.equal(fieldCondition(rival,[]),'');
});

test('Bastion exposes just the visible end of a rush, in the sound mix and the shield trail', () => {
  for (const arrival of [false,true]) {
    const {app,hero,vision,send,draw,shape}=fixture('turtle',1);
    const center=arrival?27:21;
    vision[0]={x:center,z:18,radius:4};
    hero.def.abilities=[null,{key:'bastion',spell:'stride',radius:3.5}];
    hero.x=27;
    draw();
    const heard=[];
    app._fieldMagic.audio.play=(a,l,p,k,c)=>heard.push([p.x,c]);
    const spell={abilityKey:'bastion',key:'bastion',slot:1,radius:3.5,x:27,z:18};
    send({...spell,type:'stride',fx:21,fz:18});
    send({...spell,type:'cast',targetX:27,targetZ:18});
    draw();
    assert.deepEqual(heard,arrival?[[27,'cast']]:[[21,'depart']]);
    assert.ok(shape().length);
    for (const layer of app.scene.children) {
      const {drawRange,attributes}=layer.geometry;
      for (let i=0;i<drawRange.count;i++) {
        assert.ok(Math.abs(attributes.position.getX(i)-center)<4);
      }
    }
  }
});
