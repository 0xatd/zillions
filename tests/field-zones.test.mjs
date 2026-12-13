import '../scripts/resolve-three.mjs';
import { setFogViewer } from '../src/fog-of-war.js';
import assert from 'node:assert/strict';
import test from 'node:test';

const { Scene } = await import('three');
const { clearFieldZones, syncFieldZones } = await import('../src/field-zones.js');
const hero = effect => ({
  hero:true, def:{ abilities:[{ delay:1, duration:8 }] }, spells:{ effects:[effect] },
});

test('zone teeth face the opposing team, wards show healing, unseen zones leave no mesh', () => {
  const field = { kind:'zone', slot:0, x:35, z:40, radius:4, t:8, delay:1 };
  const heal = { ...field, kind:'ward', x:38, heal:20 };
  const blast = { ...field, kind:'blast', x:40 };
  const game = { conquest:{}, heroes:[hero(field),hero(heal),hero(blast)], castleRelations:{sides:[0,0,1]} };
  const app = { game, scene:new Scene(), map:{ groundY:(x,z)=>.05*x+.02*z } };
  setFogViewer(game,0);
  const draw = () => syncFieldZones(app,()=>true);
  draw();
  const first = app._fieldZones.get(field), danger = app._fieldZones.get(blast);
  assert.equal(first.name,'field-zone-friendly');
  assert.equal(danger.name,'field-zone-hostile');
  assert.equal(app._fieldZones.get(heal).name,'field-zone-healing');
  const size = () => first.geometry.drawRange.count;
  const empty = size();
  field.delay=.5;
  draw();
  const half = size();
  assert.ok(half > empty);
  draw();
  assert.equal(size(),half,'pause preserves progress');
  field.delay=0;
  draw();
  assert.ok(size()>half);
  field.t=4;
  draw();
  assert.equal(size(),half);
  assert.equal(app._fieldZones.get(field),first,'reuse during a cast');
  let released = 0;
  for (const mesh of app.scene.children) for (const item of [mesh.geometry, mesh.material])
    item.addEventListener('dispose',()=>released++);
  syncFieldZones(app,x=>x<40);
  assert.equal(danger.parent,null);
  assert.equal(released,2);
  clearFieldZones(app);
  assert.equal(released,6);
  assert.equal(app.scene.children.length,0);
  setFogViewer(game,2);
  draw();
  assert.equal(app._fieldZones.get(field).name,'field-zone-hostile');
  assert.equal(app._fieldZones.get(blast).name,'field-zone-friendly');
  clearFieldZones(app);
});

test('Reprieve retains the cast rank through upgrades and restore, including the seven-second brew', () => {
  const ability={key:'brew',dur:[4,5,6,7],slow:[.4,.45,.5,.55],rankLevels:[1,2,4,6]};
  const john={hero:true,level:8,key:'john',def:{ability,abilities:[ability],legacyUpgrades:true},upgrades:{ult:2}};
  const brew={ownerSeat:0,x:26,z:40,r:4,t:3,slow:.5};
  const game={conquest:{},heroes:[john],brews:[brew]};
  const app={game,scene:new Scene(),map:{groundY:()=>0}};
  function timer() {
    syncFieldZones(app,()=>true);
    const marker=app._fieldZones.get(app.game.brews[0]);
    return marker.geometry.drawRange.count-marker.userData.base;
  }
  const half=timer();
  assert.ok(half>0);
  john.upgrades.ult=3;
  assert.equal(timer(),half,'an upgrade cannot extend an existing cast');
  app.game=structuredClone(game);
  assert.equal(timer(),half,'a restored brew uses the saved slow strength');
  app.game.brews[0]={...brew,t:3.5,slow:.55};
  assert.equal(timer(),half,'half of a seven-second brew');
  app.game.brews[0].t=7;
  assert.equal(timer(),2*half);
  clearFieldZones(app);
});

test('the rim grows inward only when a distant phone view would lose the arming band', () => {
  const area={kind:'pulse',slot:0,x:22,z:16,radius:4.3,t:4,delay:0};
  const game={conquest:{},heroes:[hero(area)]};
  const app={game,scene:new Scene(),map:{groundY:()=>0},camDist:37,
    renderer:{domElement:{clientHeight:900}},camera:{fov:30}};
  setFogViewer(game,0);
  const draw=()=>syncFieldZones(app,()=>true);
  draw();
  const mesh=app._fieldZones.get(area), pos=mesh.geometry.attributes.position;
  const radius=i=>Math.hypot(pos.getX(i)-area.x,pos.getZ(i)-area.z);
  const shadow=radius(0), outer=radius(6), inner=radius(8);
  assert.ok(Math.abs(outer-area.radius)<1e-4);
  assert.ok(Math.abs(outer-inner-.095)<1e-4);
  app.camDist=95;
  app.renderer.getSize=out=>out.set(844,390);
  Object.defineProperty(app.renderer.domElement,'clientHeight',{
    get() { throw new Error('forced layout in the active view'); },
  });
  draw();
  assert.equal(mesh,app._fieldZones.get(area));
  assert.equal(radius(0),shadow);
  assert.equal(radius(6),outer);
  assert.ok(outer-radius(8)>.18);
  app.camDist=37;
  draw();
  assert.equal(radius(8),inner);
});

test('Aftershock changes the same outer boundary and restarts its clock for the echo', () => {
  const shock={kind:'shock',key:'aftershock',slot:2,x:25,z:18,radius:4.4,core:2.5,delay:.25,echoDelay:.7};
  const caster=hero(shock);
  caster.def.abilities[2]={key:shock.key,delay:.25,echoDelay:.7,core:2.5,radius:4.4};
  const game={conquest:{},heroes:[caster],castleRelations:{sides:[0]}};
  const app={game,scene:new Scene(),map:{groundY:(x,z)=>.02*x+.03*z}};
  const draw=()=>syncFieldZones(app,()=>true);
  draw();
  const marker=app._fieldZones.get(shock);
  const edge=()=>{
    const {position}=marker.geometry.attributes;
    assert.ok(Math.abs(position.getY(0)-app.map.groundY(position.getX(0),position.getZ(0))-.15)<1e-5);
    return Math.hypot(position.getX(0)-shock.x,position.getZ(0)-shock.z);
  };
  assert.ok(Math.abs(edge()-2.535)<1e-5);
  assert.equal(marker.geometry.drawRange.count,marker.userData.base);
  shock.delay=.125;
  draw();
  const half=marker.geometry.drawRange.count;
  assert.ok(half>marker.userData.base);
  shock.echo=true;
  shock.delay=.7;
  draw();
  assert.equal(marker,app._fieldZones.get(shock));
  assert.ok(Math.abs(edge()-4.435)<1e-5);
  assert.equal(marker.geometry.drawRange.count,marker.userData.base);
  shock.delay=.35;
  draw();
  assert.equal(marker.geometry.drawRange.count,half);
  caster.spells.effects=[];
  draw();
  assert.equal(marker.parent,null);
});

test('overlapping pools lower glare only inside the overlap of visible rims', async () => {
  const { FieldStrokes, glow, glint } = await import('../src/field-strokes.js');
  const areas=Array.from({length:5},(_,i)=>hero({kind:'zone',slot:0,x:20+i,z:40,radius:4,t:7,delay:0}));
  const game={conquest:{},heroes:areas,castleRelations:{sides:[0,0,1,1,1]},time:1};
  const app={game,scene:new Scene(),map:{groundY:()=>0}};
  setFogViewer(game,0);
  const brush=new FieldStrokes(app.scene);
  function flare(x,visible) {
    syncFieldZones(app,visible);
    brush.begin(app,visible);
    brush.zones=app._fieldZones;
    const center=brush.floor(x,40);
    glow(brush,center,1.8,0xffbb70,.8);
    const base=brush.light.color.getW(2);
    const n=brush.light.count;
    glint(brush,center,.7,0xf5feff,.8);
    return [base,brush.light.color.getW(n)];
  }
  const full=flare(17,()=>true);
  assert.ok(full[0]>.79 && full[1]>.79);
  const [glowAlpha,spark]=flare(21,()=>true);
  assert.ok(glowAlpha<full[0]*.4);
  assert.ok(spark>glowAlpha && spark<full[1]);
  assert.deepEqual(flare(21,x=>x<22),full);
  clearFieldZones(app);
  brush.dispose();
  assert.equal(app.scene.children.length,0);
});
