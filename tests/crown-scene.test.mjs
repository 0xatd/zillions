import assert from 'node:assert/strict';
import test from 'node:test';
import '../scripts/resolve-three.mjs';

const { Scene, OrthographicCamera }=await import('three');
const { campaignView }=await import('../src/crown/scene.js');
const { ramparts, updateRamparts }=await import('../src/crown/scene-buildings.js');
const { company }=await import('../src/crown/scene-company.js');
const { seasons }=await import('../src/crown/scene-ground.js');

const hero=Object.freeze({id:1,key:'sniper',side:0,kind:'hero',x:40,z:42,attack:-5,hp:200,facing:Math.PI});

function checkGeometry(root) {
  root.updateMatrixWorld(true);
  let points=0;
  root.traverse(mesh=>{
    if(!mesh.isMesh)return;
    assert.ok(mesh.matrixWorld.elements.every(Number.isFinite));
    for(const attr of Object.values(mesh.geometry.attributes))assert.ok(attr.array.every(Number.isFinite));
    points+=mesh.geometry.attributes.position.count;
  });
  assert.ok(points>100);
}

test('orders project back to the same tile after pan, zoom, resize and recenter',()=>{
  const camera=new OrthographicCamera(-1,1,1,-1,.5,160);
  const view=campaignView(camera,true);
  for(const [width,height] of [[1440,900],[1280,720],[390,844],[844,390]]) {
    const left=22, top=83;
    view.resize({left,top,width,height});
    view.center();
    view.update(hero,.016,false);
    const spot=view.project(hero.x,hero.z);
    assert.ok(Math.abs(spot.x-left-width*.5)<1);
    assert.ok((spot.y-top)/height < (height<620?.59:.69));
    if(height>720)assert.ok(view.project(40,26).y-top>70);
    for(const delta of [-212,417,-211]) {
      view.zoom(delta);
      view.pan(2,-4);
      for(const [x,z] of [[40,42],[1,63],[79,.1]]) {
        const pt=view.project(x,z);
        const tile=view.ground(pt.x,pt.y);
        assert.ok(Math.hypot(x-tile.x,z-tile.z)<1e-6);
      }
      view.center();
      view.update(hero,.03,true);
      assert.ok(view.visible(hero.x,hero.z));
    }
  }
});

test('the same wall opens for a captain and goes dark only when breached',()=>{
  const world=new Scene(), lights=[];
  const gate={kind:'gate',side:0,hp:400,w:6,d:1.6,x:40,z:38,id:9};
  const g={mission:{biome:'city'},hero,structures:[gate],time:0};
  const buildings=ramparts(world,g,seasons.city,lights);
  const [entry]=buildings;
  updateRamparts(world,buildings,g,false);
  checkGeometry(world);
  assert.equal(entry.mesh.userData.keepViewer.w,1.42);
  assert.ok(entry.mesh.visible);
  assert.ok(lights.length===2 && lights.every(l=>!l.off));
  gate.hp=0;
  updateRamparts(world,buildings,g,false);
  updateRamparts(world,buildings,g,false);
  assert.equal(entry.mesh.visible,false);
  assert.ok(lights.every(l=>l.off));
  assert.equal(world.children.length,2);
  assert.ok(entry.ruin.visible);
  checkGeometry(entry.ruin);
});

test('each region has its own landmark and its flag can change sides in place',()=>{
  const names=new Set();
  for(const [biome,palette] of Object.entries(seasons)) {
    const world=new Scene();
    const structure=(id,kind)=>({id,kind,hp:1,x:id*7,z:30,w:3,d:3,side:0});
    const post=structure(2,'post');
    const g={hero,time:1,mission:{biome},structures:[structure(1,'house'),post]};
    const entries=ramparts(world,g,palette,[]);
    for(const side of [2,1,0]) {
      post.side=side;
      updateRamparts(world,entries,g,false);
    }
    names.add(entries[0].mesh.name);
    checkGeometry(world);
  }
  assert.equal(names.size,6);
});

test('company pools fallen troops and does not reveal hidden enemies',()=>{
  const world=new Scene(), cast=company(world);
  const foe=Object.freeze({...hero,id:2,side:1,kind:'raider',facing:0});
  const step=(time,units)=>cast.update({hero,time,units:[hero,...units]},1/60,false,()=>true);
  step(0,[foe]);
  const soldier=cast.living.get(2);
  step(.1,[{...foe,hidden:true}]);
  assert.equal(soldier.node.visible,false);
  assert.equal(cast.living.size,1);
  step(.2,[foe]);
  assert.equal(cast.living.get(2),soldier);
  assert.ok(soldier.node.visible);
  step(.3,[]);
  step(1,[]);
  assert.equal(cast.living.size,1);
  step(1.5,[{...foe,id:7}]);
  assert.equal(cast.living.get(7),soldier);
  assert.equal(world.children.length,2);
  checkGeometry(world);
});

test('campaign captains can cast beside an animated wagon and assault party',()=>{
  for(const key of ['sniper','turtle','danny']) {
    const world=new Scene(), cast=company(world);
    const captain={...hero,key};
    const extras=['wagon','boss','brute','champion','mage','guard','archer'];
    const g={time:3,hero:captain,units:[captain,...extras.map((kind,i)=>
      ({...hero,kind,id:i+2,side:i>=1&&i<=4?1:0,moving:true}))]};
    for(let slot=0;slot<4;slot++) {
      cast.update(g,.016,false,()=>true);
      cast.cue({type:'cast',t:g.time,slot},g);
      captain.x+=.24;
      g.time+=.2;
    }
    checkGeometry(world);
    assert.equal(cast.living.size,8);
  }
});

test('principal opponents wear their own moving masks and an unobscured outline',()=>{
  const variants=[[10,'owl-visor'],[19,'sun-mask'],[24,'keeper-bell'],[29,'crown-of-spray']];
  for(const [id,mask] of variants) {
    const world=new Scene(), cast=company(world);
    const enemy={...hero,kind:'boss',id:2,side:1,facing:0};
    const g={hero,units:[enemy],time:2,mission:{id}};
    cast.update(g,.05,false,()=>true);
    const gear=cast.living.get(2).node.getObjectByName(mask);
    assert.equal(gear.parent.name,'head');
    const shell=gear.children.find(child=>child.geometry===gear.geometry);
    assert.ok(shell && shell.renderOrder<gear.renderOrder);
    const previous=gear.matrixWorld.clone();
    g.time+=.35;
    enemy.x+=.75;
    enemy.attack=g.time-.11;
    cast.update(g,.05,false,()=>true);
    checkGeometry(world);
    assert.ok(!gear.matrixWorld.equals(previous));
  }
});

test('contact shadows and warnings share one batch under the hero, without leaking hidden units',async()=>{
  const {groundMarks}=await import('../src/crown/scene-marks.js');
  const world=new Scene(), draw=groundMarks(world);
  const captain=Object.freeze({...hero,radius:.78});
  const foe=Object.freeze({...captain,id:2,kind:'boss',side:1,hidden:true});
  const zone=Object.freeze({x:40,z:40,r:4.5,side:1,kind:'boss',until:1.65});
  const g={time:.825,hero:captain,units:[captain,foe],zones:[zone]};
  draw(g,()=>true,2);
  assert.equal(world.children.length,1);
  const mesh=world.getObjectByName('ground-marks');
  assert.equal(mesh.count,3);
  const mark=mesh.geometry.getAttribute('mark');
  assert.deepEqual([0,1,2].map(i=>mark.getX(i)),[0,2,1]);
  assert.equal(mark.getY(1),.5);
  assert.ok(mesh.material.depthTest && !mesh.material.depthWrite);
  assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
  draw({...g,zones:[]},()=>false,2);
  assert.equal(mesh.count,0);
});

test('all three bridge decks sit under selection rings and above the riverbed',async()=>{
  const { Raycaster, Vector3 }=await import('three');
  const { seasonFor }=await import('../src/crown/scene-ground.js');
  const { riverbanks }=await import('../src/crown/scene-water.js');
  const mission={kind:'hold',id:1,biome:'city'};
  const world=new Scene(), lanes=[24,40,56];
  riverbanks(world,{mission,lanes,structures:[]},seasonFor(mission));
  world.updateMatrixWorld(true);
  for(const x of lanes) {
    const ray=new Raycaster(new Vector3(x,5,16.3),new Vector3(0,-1,0));
    const [deck]=ray.intersectObject(world.getObjectByName('river-crossings'));
    assert.ok(deck && deck.point.y>-.025 && deck.point.y<.014,'deck surface at '+x+' is '+deck?.point.y);
  }
});

test('thirty chapter palettes build their river, sites, cargo and standards without touching the battle',async()=>{
  const {seasonFor}=await import('../src/crown/scene-ground.js');
  const {riverbanks}=await import('../src/crown/scene-water.js');
  const regions=['city','wood','market','vale','ash','dawn'];
  const loads=new Set();
  for(let id=1;id<=30;id++) {
    const world=new Scene();
    const mission=Object.freeze({id,biome:regions[Math.floor((id-1)/5)]});
    const post=Object.freeze({id:2,kind:'post',side:2,hp:1,lane:1,x:40,z:25,w:3,d:3});
    const house=Object.freeze({...post,id:3,kind:'house',side:0,x:29,z:48});
    const cart=Object.freeze({...hero,id:4,kind:'wagon',radius:.8});
    const g=Object.freeze({mission,hero,time:0,lanes:[24,40,56],units:[hero,cart],structures:[post,house]});
    const palette=seasonFor(mission);
    const scene=ramparts(world,g,palette,[]);
    updateRamparts(world,scene,g,true);
    const cast=company(world);
    if([2,7,11,16,25,28].includes(id)) {
      cast.update(g,.016,false,()=>true);
      loads.add(cast.living.get(4).height);
    }
    const tide=riverbanks(world,g,palette);
    tide(3);
    assert.equal(world.getObjectByName('river').material.uniforms.clock.value,3);
    assert.equal(!!world.getObjectByName('floodplain'),!!palette.ford);
    checkGeometry(world);
  }
  assert.equal(loads.size,6);
});

test('seven dungeon interiors have distinct masonry, cages, portcullises and objectives',async()=>{
  const {prisonTheme}=await import('../src/crown/scene-prison.js');
  const {altar,partition,cellCage,portcullis,threshold}=await import('../src/crown/scene-prison-art.js');
  const styles=new Set();
  for(const room of ['cells','kiln','crypt','sluice','choir','bridge','warden']) {
    const theme=prisonTheme(room);
    styles.add(theme.tile);
    const lights=[];
    const light=(...args)=>lights.push(args);
    const wall=partition({id:5,z:40},12,6,theme,light,false);
    const cage=cellCage(theme,light);
    const post=altar({role:room==='choir'?'bell':'chain'},theme,light);
    const gate=portcullis({w:8},theme,light);
    const exit=threshold(theme,light);
    for(const piece of [wall,cage,post,gate,exit])checkGeometry(piece.mesh);
    assert.equal(gate.lock.parent,gate.mesh);
    assert.equal(exit.lock.parent,exit.mesh);
    assert.ok(lights.length>3 && lights.flat().every(Number.isFinite));
  }
  assert.equal(styles.size,7);
});

test('Pell, Nix and Vesper animate alongside Fen and the Gaoler carries his bell on his hand',()=>{
  for(const key of ['turtle','danny','vesper']) {
    const world=new Scene(), cast=company(world);
    const companion={...hero,id:2,key,kind:'companion',x:43,z:55};
    const boss={...hero,id:3,kind:'boss',side:1,phase:0,x:40,z:22};
    const g={time:2,hero,companion,units:[hero,companion,boss],mission:{kind:'delve',id:6}};
    cast.update(g,.017,false,()=>true);
    cast.cue({type:'ally',source:2,t:2},g);
    g.time+=.17;
    cast.update(g,.017,false,()=>true);
    const ally=cast.living.get(2), jailer=cast.living.get(3);
    assert.ok(ally.pose&&ally.skill);
    assert.equal(jailer.node.getObjectByName('gaoler-mask').parent.name,'head');
    assert.equal(jailer.node.getObjectByName('gaoler-bell').parent.name,'hand_l');
    assert.ok(jailer.height>ally.height*1.9);
    checkGeometry(world);
  }
});

test('torch light follows its source, keeps its phase on reorder and fades out before a move',async()=>{
  const {firelight}=await import('../src/crown/scene.js');
  const {PointLight}=await import('three');
  const sources=[0,4,8].map(x=>({x,y:2,z:0,size:1}));
  const lamps=[new PointLight(),new PointLight()];
  const cast=firelight(lamps,sources);
  cast({x:1,z:0},0,1/60,false);
  const previous=lamps.map(lamp=>lamp.intensity);
  cast({x:3,z:0},0,1/60,false);
  assert.deepEqual(lamps.map(lamp=>lamp.intensity),previous);
  assert.deepEqual(lamps.map(lamp=>lamp.position.x),[0,4]);
  for(let i=0;i<26;i++) {
    const old=lamps[0].intensity, before=lamps[0].position.x;
    cast({x:8,z:0},i/60,1/60,false);
    if(lamps[0].position.x!==before)assert.equal(lamps[0].intensity,0);
    assert.ok(Math.abs(lamps[0].intensity-old)<4.3);
  }
  assert.deepEqual(lamps.map(lamp=>lamp.position.x),[8,4]);
  for(let i=0;i<3;i++)cast({x:8,z:0},i,1/60,true);
  assert.deepEqual(lamps.map(lamp=>lamp.intensity),[36,36]);
  sources[2].off=true;
  for(let i=0;i<24;i++)cast({x:8,z:0},i,1/60,true);
  assert.deepEqual(lamps.map(lamp=>lamp.position.x),[0,4]);
});

test('a short landscape display leaves room for dungeon orders and the advancing patrol',()=>{
  const view=campaignView(new OrthographicCamera(-1,1,1,-1,.5,160),false,true);
  for(const [width,height] of [[844,390],[568,320]]) {
    view.resize({width,height,left:0,top:0});
    view.center();
    view.update({x:40,z:55},0,false);
    assert.ok(view.project(40,55).y<height-100);
    assert.ok(view.project(40,44).y>height*.24);
  }
});
