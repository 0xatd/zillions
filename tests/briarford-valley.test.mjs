import assert from 'node:assert/strict';
import test from 'node:test';
import '../scripts/resolve-three.mjs';
import { CONQUEST_ID, levelById } from '../src/config.js';

const { Matrix4, Mesh, Raycaster, Vector3 } = await import('three');
const { GameMap } = await import('../src/map.js');
const { briarfordRidge } = await import('../src/briarford-ridge.js');

function field() {
  const level = levelById(CONQUEST_ID);
  return new GameMap(level.seed, level.theme, level);
}

test('the Sun Gate follows the blocked banks, keeps the post clear and uses one static draw', () => {
  const map=field(), tiles=map.tiles.slice(), heights=map.elev.slice();
  const root=map.buildTerrain();
  const gates=root.getObjectsByProperty('name','briarford-sun-gate');
  assert.equal(gates.length,1);
  const geometry=gates[0].geometry;
  assert.ok(geometry.index.count>0 && geometry.index.count/3 < 10000);
  const pos=geometry.attributes.position;
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i), z=pos.getZ(i);
    assert.equal(map.isWalkable(Math.floor(x),Math.floor(z)),false);
    assert.ok(Math.hypot(x-38.06,z-35.52)>.94);
  }
  const fresh=field().buildTerrain().getObjectByName(gates[0].name);
  for (const key of ['position','normal','color']) {
    const attr=geometry.attributes[key];
    assert.ok(attr.array.every(Number.isFinite));
    assert.deepEqual(attr.array,fresh.geometry.attributes[key].array);
  }
  assert.deepEqual(tiles,map.tiles);
  assert.deepEqual(heights,map.elev);
});

test('the arches and reverse slope leave heroes visible on both roads into North Ridge', () => {
  const map=field(), gate=briarfordRidge(map);
  // Gameplay picking skips the decorative mesh. Use a regular raycast
  // against its actual triangles, including both sides of each arch.
  const model=new Mesh(gate.geometry,gate.material), ray=new Raycaster();
  const direction=new Vector3(0,1.05,1).normalize();
  for (const flank of [1,-1]) {
    for(let col=29;col<38;col++) {
      let z=31;
      while (!map.isWalkable(col,z)) z--;
      for (const offset of [.25,.75]) {
        const x=flank===1 ? col+offset : map.size-(col+offset);
        const feet=new Vector3(x,map.groundY(x,z+.94)+.18,z+.94);
        ray.set(feet,direction);
        assert.equal(ray.intersectObject(model).length,0,`covered at ${x},${z}`);
      }
    }
  }
});

test('the causeway follows the road grade and keeps all railings and props off playable ground', async () => {
  const map=field();
  const { briarfordFord }=await import('../src/briarford-ford.js');
  const { geometry }=briarfordFord(map);
  assert.ok(geometry.index.count>0 && geometry.index.count/3<5500);
  const pos=geometry.attributes.position;
  let planks=0;
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i), z=pos.getZ(i), y=pos.getY(i);
    if(map.isWalkable(Math.floor(x),Math.floor(z))) {
      assert.ok(Math.abs(y-map.groundY(x,z))<.08,`outside deck at ${x},${z}`);
      assert.ok(x>36 && x<44 && z>45 && z<53);
      planks++;
    }
  }
  assert.ok(planks>500);
});

test('the river follows motion preference and releases the one shore field across quality swaps', async () => {
  const { dressMaterial, disposePresentationMaterial }=await import('../src/presentation.js');
  const { briarfordWater }=await import('../src/briarford-water.js');
  const motion={matches:false};
  const media=globalThis.matchMedia;
  try {
    globalThis.matchMedia=()=>motion;
    const low=briarfordWater(field()), high=dressMaterial(low,true);
    const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <color_fragment>'};
    high.onBeforeCompile(shader);
    const {tide,riverField}=shader.uniforms;
    low.userData.time.value=12;
    assert.equal(tide.value,12);
    motion.matches=true;
    assert.equal(tide.value,0);
    assert.equal(dressMaterial(high,false),low);
    let released=0;
    riverField.value.addEventListener('dispose',()=>released++);
    disposePresentationMaterial(high);
    assert.equal(released,1);
  } finally {
    if (media) globalThis.matchMedia=media;
    else delete globalThis.matchMedia;
  }
});

test('the painted field follows the three passes, blocked terrain and grass clearings',async()=>{
  const { briarfordEarth }=await import('../src/briarford-earth.js');
  const { dressMaterial, disposePresentationMaterial }=await import('../src/presentation.js');
  const map=field(), material=briarfordEarth(map), high=dressMaterial(material,true);
  const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <color_fragment>'};
  high.onBeforeCompile(shader);
  const texture=shader.uniforms.valley.value;
  const {data,width}=texture.image;
  assert.ok(data.byteLength<128*1024);
  const read=(x,z,ch=0)=>data[4*(Math.floor(z*2)*width+Math.floor(x*2))+ch];
  for(const side of [1,-1]) {
    for(let mile=5;mile<20;mile++) {
      const x=40+side*mile;
      const flank=(23.5-mile)*.85;
      for(const z of [40.5,40.5-flank,40.5+flank]) assert.ok(read(x,z)>150);
    }
  }
  for(const z of [19.88,44.12,61.12]) assert.ok(read(34.84,z)<45);
  assert.ok(read(33,33,1)>200);
  assert.ok(read(33,49,2)>200);
  let released=0;
  texture.addEventListener('dispose',()=>released++);
  disposePresentationMaterial(high);
  assert.equal(released,1);
});

test('the orchard, forests and hedges respect the blocked footprint and preserve hero sight lines',async()=>{
  const { disposePresentationMaterial, dressMaterial }=await import('../src/presentation.js');
  const map=field(), group=map.buildTerrain().getObjectByName('briarford-woods');
  const point=new Vector3(), transform=new Matrix4();
  const blocked=(x,z)=>!map.isWalkable(Math.floor(x),Math.floor(z));
  assert.equal(group.children.length,3);
  let triangles=0;
  for(const mesh of group.children) {
    assert.ok(mesh.isInstancedMesh && mesh.count>24);
    assert.equal(mesh.material,group.children[0].material);
    triangles+=mesh.count*mesh.geometry.index.count/3;
    const pos=mesh.geometry.attributes.position;
    for(let i=0;i<mesh.count;i++) {
      mesh.getMatrixAt(i,transform);
      for(let j=0;j<pos.count;j++) {
        point.fromBufferAttribute(pos,j).applyMatrix4(transform);
        const {x,y,z}=point;
        assert.ok(Number.isFinite(x+y+z));
        assert.ok(blocked(x,z));
        // Project toward the closest lane at half a unit above road
        // height. Sample a centered camera and the two side approaches.
        const d=Math.max(0,y-.95);
        assert.ok(blocked(x,z-d) && blocked(x+.33*d,z-d) && blocked(x-.33*d,z-d));
      }
    }
  }
  assert.ok(triangles<36000);
  const high=dressMaterial(group.children[0].material,true);
  const shader={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <color_fragment>'};
  high.onBeforeCompile(shader);
  let released=0;
  shader.uniforms.leafPrint.value.addEventListener('dispose',()=>released++);
  for(const mesh of group.children) disposePresentationMaterial(mesh.material);
  assert.equal(released,1);
});
