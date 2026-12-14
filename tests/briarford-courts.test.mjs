import assert from 'node:assert/strict';
import test from 'node:test';
import '../scripts/resolve-three.mjs';
import { POSTS } from '../src/lane-conquest.js';
import { CAPTURE_SECONDS } from '../src/conquest.js';
const { syncBriarford } = await import('../src/briarford-art.js');
const { Group } = await import('three');

const field = (myPlayer = 0) => ({
  game:{ conquest:{ sites:POSTS.map((post,id) =>
    ({...post,id,radius:4.5,owner:null,progress:0,contested:false})) } },
  myPlayer, scene:new Group(), motionPreference:{ matches:false },
  map:{ sites:[], size:80, groundY:(x,z) => .01*x-.005*z },
});

test('painted capture paving is one grounded mesh and the true progress arc stays above it', () => {
  const app=field();
  syncBriarford(app,1);
  const meshes=app.scene.getObjectsByProperty('name','briarford-courts');
  assert.equal(meshes.length,1);
  const {position,normal}=meshes[0].geometry.attributes;
  assert.ok(position.count > 0 && position.count < 9500);
  for (let i=0;i<position.count;i++) {
    const x=position.getX(i),z=position.getZ(i),h=position.getY(i)-app.map.groundY(x,z);
    assert.ok(h>.004 && h<.057);
    assert.ok(normal.getY(i)>.98);
    assert.ok(POSTS.some(p=>Math.hypot(x-p.x,z-p.z)<4.5));
  }
  const post=app.game.conquest.sites[0];
  post.progress=CAPTURE_SECONDS*.5;
  post.claimant=1;
  syncBriarford(app,1.25);
  const { arc,flag }=app.fieldArt.posts[0];
  assert.ok(arc.visible);
  assert.equal(arc.geometry.drawRange.count,arc.geometry.index.count/2);
  assert.ok(flag.mesh.position.y<3);
  post.progress=0;
  post.owner=1;
  syncBriarford(app,1.5);
  assert.equal(arc.visible,false);
  assert.ok(flag.mesh.position.y>3);
});

test('the flags change sides for guests, and motion reduction stops cloth and vertical travel', () => {
  const app=field();
  const post=app.game.conquest.sites[2];
  post.owner=0;
  syncBriarford(app,1);
  const flag=app.fieldArt.posts[2].flag.mesh;
  const {position,color}=flag.geometry.attributes;
  const west=color.array.slice();
  const first=position.array.slice();
  app.myPlayer=3;
  syncBriarford(app,1.25);
  assert.notDeepEqual(west,color.array);
  assert.notDeepEqual(first,position.array);
  assert.ok(position.array.every(Number.isFinite));
  app.motionPreference.matches=true;
  syncBriarford(app,1.5);
  const motionless=position.array.slice();
  const y=flag.position.y;
  post.progress=2;
  post.claimant=1;
  syncBriarford(app,5);
  assert.equal(flag.position.y,y);
  assert.deepEqual(motionless,position.array);
});

test('the Keep recovery ring distinguishes safety, waiting and full health on the correct side', () => {
  const app=field(2);
  const hero={x:61,z:40,hp:200,maxHp:400,spells:{keepHealAt:95},def:{}};
  app.game.heroes=[null,null,hero];
  app.game.hqFor=seat=>seat===2?{cx:70,cz:40,hp:800,alive:true}:null;
  app.game.steps=94;
  syncBriarford(app,1);
  const mesh=app.fieldArt.recovery;
  assert.ok(mesh.visible);
  assert.equal(mesh.material.color.getHex(),0xffe4a0);
  app.game.steps++;
  app.motionPreference.matches=true;
  syncBriarford(app,2);
  assert.equal(mesh.material.color.getHex(),0xb5ffb5);
  const opacity=mesh.material.opacity;
  syncBriarford(app,4);
  assert.equal(mesh.material.opacity,opacity);
  hero.x=59;
  syncBriarford(app,4);
  assert.equal(mesh.material.color.getHex(),0x90f3ee);
  hero.hp=400;
  syncBriarford(app,4);
  assert.equal(mesh.visible,false);
  hero.hp=50;
  app.mpRole='spectator';
  syncBriarford(app,4);
  assert.equal(mesh.visible,false);
});

test('weathered paths use a single seeded draw below the targeting surface', () => {
  const a=field(), b=field();
  syncBriarford(a,1);
  syncBriarford(b,5);
  const paths = app=>app.scene.getObjectsByProperty('name','briarford-paths');
  assert.equal(paths(a).length,1);
  const v=paths(a)[0].geometry.attributes.position;
  assert.ok(v.count/3<12000);
  assert.deepEqual(v.array,paths(b)[0].geometry.attributes.position.array);
  for (let i=0;i<v.count;i++) {
    const x=v.getX(i),z=v.getZ(i);
    const height=v.getY(i)-a.map.groundY(x,z);
    assert.ok(height>=-1e-5 && height<.58);
    if (Math.abs(z-40.5)<1.6) assert.ok(height<.07);
  }
});

test('the South Ford cloth clears a crossing and returns when it no longer covers the local hero', async()=>{
  const { syncStructureSight }=await import('../src/briarford-clearance.js');
  const app=field(2);
  syncBriarford(app,1);
  const foot={x:41,y:app.map.groundY(41,52),z:52};
  const hero={id:41};
  app.game.heroes=[null,null,hero];
  app.buildingMeshes=new Map();
  app.unitMeshes=new Map([[hero.id,{mesh:{visible:true,position:foot}}]]);
  app.camera={position:{x:41,y:29,z:75}};
  const opacity=()=>{
    syncStructureSight(app);
    return app.fieldArt.posts.map(post=>post.flag.mesh.material.opacity);
  };
  const [cross,north,south]=opacity();
  assert.equal(cross,1);
  assert.equal(north,1);
  assert.ok(south>.1 && south<.32);
  assert.ok(app.fieldArt.posts[2].flag.mesh.material.forceSinglePass);
  foot.x=38;
  assert.equal(opacity()[2],1);
  foot.x=41;
  foot.z=54;
  assert.equal(opacity()[2],1);
  foot.z=52;
  hero.dead=true;
  assert.equal(opacity()[2],1);
  hero.dead=false;
  app.mpRole='spectator';
  assert.equal(opacity()[2],1);
});
