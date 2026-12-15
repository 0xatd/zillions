import * as THREE from 'three';
import { seasons, paintLand } from './scene-ground.js';
import { ramparts, updateRamparts } from './scene-buildings.js';
import { company } from './scene-company.js';
import { fieldPaint } from './scene-effects.js';

const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const overview=new THREE.Vector3(-.174,1.142,1).normalize();

// Orthographic projection keeps attack ranges and mouse travel independent
// of which side of the river the player sees. Every public point is CSS
// pixels relative to the client viewport, including during camera motion.
export function campaignView(camera,defend=false) {
  const at=new THREE.Vector3(), where=new THREE.Vector3();
  const unit=new THREE.Vector3(), ray=new THREE.Vector3();
  let detached=false, ready=false, factor=defend?1.095:1, height, rect;
  function resize(bounds) {
    rect=bounds;
    const aspect=rect.width/rect.height;
    height=clamp(40/aspect,23.7,35.5)*factor;
    camera.top=height/2;
    camera.bottom=-camera.top;
    camera.right=camera.top*aspect;
    camera.left=-camera.right;
    camera.updateProjectionMatrix();
  }
  function pose() {
    camera.position.copy(at).addScaledVector(overview,71);
    camera.lookAt(at);
    camera.updateMatrixWorld(true);
  }
  function center(x,z) {
    detached=Number.isFinite(x)&&Number.isFinite(z);
    if(!detached) {ready=false;return;}
    at.set(clamp(x,2,78),0,clamp(z,3,61));
    pose();
  }
  function update(hero,dt,reduced) {
    if (detached)return;
    where.set(hero.x,0,hero.z);
    // Looking past the gate reveals the incoming ranks above the wall
    // and below the objectives. Leave room at the foot for orders.
    const extra=defend ? clamp((hero.z-27)/10,0,1) : 0;
    const room=clamp((rect.height-610)/130,0,1);
    const ahead=height*(.066+room*(.048+.115*extra));
    where.z-=ahead;
    where.x+=ahead*.174;
    at.lerp(where,(reduced||!ready)?1:1-Math.exp(-dt*10.8));
    at.x=clamp(at.x,4,76);
    at.z=clamp(at.z,5,59);
    ready=true;
    pose();
  }
  function project(x,z,y=0) {
    unit.set(x,y,z).project(camera);
    return {x:rect.left+(.5+unit.x*.5)*rect.width,y:rect.top+(.5-unit.y*.5)*rect.height};
  }
  function ground(x,y) {
    ray.set((x-rect.left)*2/rect.width-1,1-(y-rect.top)*2/rect.height,0).unproject(camera);
    ray.addScaledVector(overview,-ray.y/overview.y);
    return {x:ray.x,z:ray.z};
  }
  function visible(x,z) {
    unit.set(x,0,z).project(camera);
    return Math.abs(unit.x)<1.3 && Math.abs(unit.y)<1.41;
  }
  return {
    update, resize, project, ground, visible, center,
    pan(dx,dz) { center(at.x+dx,at.z+dz); },
    zoom(delta) { factor=clamp(factor*Math.exp(delta*.0012),.63,1.48);resize(rect); },
    get pixels() {return rect.height/height;},
    get rect() {return rect;},
    get at() {return at;},
    get tilt() {return overview.y;},
  };
}

function contactTexture() {
  const data=new Uint8Array(32*32*4);
  for(let i=0;i<32*32;i++) {
    const d=Math.hypot(i%32-15.5,(i>>5)-15.5)/16;
    data.set([255,255,255,Math.round(255*Math.max(0,1-d*d)**2)],i*4);
  }
  const texture=new THREE.DataTexture(data,32,32);
  texture.magFilter=texture.minFilter=THREE.LinearFilter;
  texture.needsUpdate=true;
  return texture;
}

function contacts(world) {
  const stamp=new THREE.Matrix4(), texture=contactTexture();
  const geometry=new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2);
  const shadow=new THREE.InstancedMesh(geometry,
    new THREE.MeshBasicMaterial({map:texture,transparent:true,color:0x100e1e,opacity:.67,depthWrite:false}),160);
  shadow.name='contact';
  shadow.frustumCulled=false;
  world.add(shadow);
  return (units,visible)=>{
    let n=0;
    for(const u of units) {
      if((u.side===1&&u.hidden)||!visible(u.x,u.z)||n>=shadow.instanceMatrix.count)continue;
      const s=u.kind==='hero'?1.39:u.kind==='wagon'?1.65:Math.max(.83,u.radius*1.71);
      shadow.setMatrixAt(n++,stamp.makeScale(s,1,s*.87).setPosition(u.x,0,u.z));
    }
    shadow.count=n;
    shadow.instanceMatrix.needsUpdate=true;
  };
}

function release(world,renderer) {
  const resources=new Set();
  world.traverse(part=>{
    if(part.geometry)resources.add(part.geometry);
    if(part.material) {
      if(part.material.map)resources.add(part.material.map);
      resources.add(part.material);
    }
    if(part.isInstancedMesh)resources.add(part);
    if(part.shadow)resources.add(part.shadow);
  });
  for (const item of resources)item.dispose();
  world.clear();
  // Clear texture upload state before another mission reuses this canvas.
  // WebGL forbids these flags when allocating a 3D fallback texture.
  const gl=renderer.getContext();
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  renderer.dispose();
}

export function createScene(canvas,g) {
  const low = matchMedia('(pointer: coarse)').matches || navigator.hardwareConcurrency<=4;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const renderer=new THREE.WebGLRenderer({canvas,alpha:false,antialias:!low,powerPreference:'high-performance'});
  const world=new THREE.Scene();
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,.5,160);
  const view=campaignView(camera,g.mission.kind==='hold');
  const palette=seasons[g.mission.biome] || seasons.city;
  const lights=[];
  world.background=new THREE.Color(palette.haze);
  world.fog=new THREE.Fog(palette.haze,80,112);
  const night=palette.fire;
  world.add(new THREE.HemisphereLight(palette.sky,night?0xab7f83:0xf3b197,night?1.203:1.384));
  const sun=new THREE.DirectionalLight(palette.sun,night?1.87:1.998);
  world.add(sun,sun.target);
  sun.castShadow=!low;
  Object.assign(sun.shadow.camera,{left:-30,right:30,bottom:-31,top:31,near:.1,far:126});
  sun.shadow.mapSize.set(1536,1536);
  sun.shadow.normalBias=.046;
  sun.shadow.bias=-.00042;
  renderer.shadowMap.enabled=!low;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const sky=new THREE.DirectionalLight(0x77bbff,.831);
  sky.position.set(1,3,6);
  world.add(sky);
  const rim=new THREE.PointLight(0xffdf9a,18,6);
  world.add(rim);
  // Local firelight follows the three most visible sources. One light
  // per torch would force all meshes to shade the entire city every frame.
  const braziers=Array.from({length:low?1:3},()=>new THREE.PointLight(0xff813c,28,9,1.68));
  world.add(...braziers);
  paintLand(world,g,palette);
  const buildings=ramparts(world,g,palette,lights);
  const cast=company(world);
  const shade=contacts(world);
  const fx=fieldPaint(canvas,view,buildings,lights,cast,palette);
  let ended=false,weather=0;
  function size() {
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    const prev=view.rect;
    if(prev&&prev.width===rect.width&&prev.height===rect.height&&prev.left===rect.left&&prev.top===rect.top)return;
    view.resize(rect);
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,low?1.24:1.66,2080/Math.max(rect.width,rect.height)));
    renderer.setSize(rect.width,rect.height,false);
    fx.size(rect);
  }
  const observer=new ResizeObserver(size);
  observer.observe(canvas);
  size();
  if(view.rect)view.update(g.hero,0,false);
  const api = {
    project:view.project,ground:view.ground,center:view.center,zoom:view.zoom,pan:view.pan,
    hover:null,aim:null,mark:fx.mark,
    render(state,dt) {
      if(ended || !view.rect)return;
      const calm=reduced.matches;
      view.update(state.hero,dt,calm);
      sun.target.position.copy(view.at);
      sun.position.set(view.at.x-27,46,view.at.z-24);
      if(!calm)weather+=Math.min(.1,dt);
      const seconds=weather;
      rim.position.set(state.hero.x+1.1,3.25,state.hero.z+1.89);
      rim.intensity=state.hero.hp>0?16:0;
      const near=lights.filter(s=>!s.off);
      for (const s of near)s.distance=((s.x-view.at.x)**2+(s.z-view.at.z)**2)/s.size;
      near.sort((a,b)=>a.distance-b.distance);
      for(let i=0;i<braziers.length;i++) {
        const lamp=braziers[i], source=near[i];
        lamp.intensity=source ? (calm?36:36+3.8*Math.cos(seconds*6+i))*source.size : 0;
        if(source)lamp.position.set(source.x,source.y+.46,source.z+1.34);
      }
      cast.update(state,dt,calm,view.visible);
      for(const e of state.events) {
        if (e.seq>fx.last) {
          fx.receive(e,state);
          cast.cue(e,state);
        }
      }
      updateRamparts(world,buildings,state,calm);
      shade(state.units,view.visible);
      renderer.render(world,camera);
      fx.draw(api,state,seconds,calm);
    },
    dispose() {
      if(ended)return;
      ended=true;
      observer.disconnect();
      fx.dispose();
      release(world,renderer);
    }
  };
  return api;
}
