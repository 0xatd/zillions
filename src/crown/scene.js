import { coastScene, coastPalette } from './scene-coast.js';
import { body } from './scene-target.js';
import { flames } from './scene-flame.js';
import * as THREE from 'three';
import { finishes } from './scene-paint.js';
import { seasonFor, paintLand } from './scene-ground.js';
import { ramparts, updateRamparts } from './scene-buildings.js';
import { groundMarks } from './scene-marks.js';
import { company } from './scene-company.js';
import { prison, prisonTheme } from './scene-prison.js';
import { fieldPaint } from './scene-effects.js';

const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const overview=new THREE.Vector3(-.174,1.041,1).normalize();

// Orthographic projection keeps attack ranges and mouse travel independent
// of which side of the river the player sees. Every public point is CSS
// pixels relative to the client viewport, including during camera motion.
export function campaignView(camera,defend=false,delve=false,lockup=false) {
  const at=new THREE.Vector3(), where=new THREE.Vector3();
  const unit=new THREE.Vector3(), ray=new THREE.Vector3();
  let detached=false, ready=false, factor=defend ? .926:lockup ? .87:delve ? .693:1, height, rect;
  function resize(bounds) {
    rect=bounds;
    const aspect=rect.width/rect.height;
    const widePhone=aspect>1.55 && rect.height<500;
    const margin=widePhone ? (delve ? 1.39 : defend ? 1.25 : 1) : aspect<1 ? 1.095 : 1;
    height=clamp(40/aspect,23.7,35.5)*factor*margin;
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
  function update(hero,dt,reduced,jailer) {
    if (detached)return;
    where.set(hero.x,0,hero.z);
    // Looking past the gate reveals the incoming ranks above the wall
    // and below the objectives. Leave room at the foot for orders.
    const extra=defend ? clamp((hero.z-27)/10,0,1) : delve ? clamp((hero.z-45)/10,0,1) : 0;
    const room=clamp((rect.height-610)/130,0,1);
    const climb=delve&&rect.height<500 ? .093:.031;
    const min=rect.width<rect.height ? .026 : .066+climb*extra;
    let ahead=height*(min+room*(.114-min+.115*extra));
    if(lockup && rect.height>=620) ahead+=height*.074*extra;
    if(jailer && rect.height>=620) {
      // Frame the entire warning without detaching or pushing Fen
      // under the command deck. Keep a manual camera untouched.
      const offset=(hero.z-jailer.z)*overview.z+(hero.x-jailer.x)*overview.x;
      const weight=clamp((16-Math.hypot(hero.x-jailer.x,hero.z-jailer.z))/5,0,1);
      ahead+=(clamp(offset*.57+.9,-height*.18,height*.274)-ahead)*weight;
    }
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

function release(world,renderer) {
  const resources=new Set();
  world.traverse(part=>{
    if(part.geometry)resources.add(part.geometry);
    if(part.material) {
      if(part.material.map)resources.add(part.material.map);
      // The masonry shader holds the shared paint atlas in a compiled
      // uniform. Release its GPU allocation with the mission, leaving
      // the loaded image available for the next visit on this canvas.
      const atlas=renderer.properties.get(part.material).uniforms?.artAtlas?.value;
      if(atlas)resources.add(atlas);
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

// A torch keeps its phase while the camera moves past it. A lit source
// wins close distance ties. The lamp must go dark before it changes
// position so that approaching a doorway cannot flash an entire room.
export function firelight(lamps,sources) {
  const slots=lamps.map(lamp=>({lamp,source:null,level:0}));
  let initial=true;
  return (at,seconds,dt,calm)=>{
    const pending=sources.filter(s=>!s.off);
    for(const source of pending) {
      const distance=(source.x-at.x)**2+(source.z-at.z)**2;
      const current=slots.some(slot=>slot.source===source);
      source.score=distance/(source.size*(current?1.17:1));
    }
    pending.sort((a,b)=>a.score-b.score);
    const next=new Set(pending.slice(0,slots.length));
    const step=clamp(dt,0,.05)*5.8;
    for(const slot of slots) {
      if(!slot.source)continue;
      if(next.delete(slot.source))slot.level=Math.min(1,slot.level+step);
      else {
        slot.level=Math.max(0,slot.level-step);
        if(!slot.level)slot.source=null;
      }
    }
    for(const slot of slots) {
      const lamp=slot.lamp;
      if(!slot.source&&next.size) {
        const source=next.values().next().value;
        next.delete(source);
        slot.source=source;
        slot.level=initial?1:0;
        lamp.position.set(source.x,source.y+.46,source.z+1.34);
      }
      if(!slot.source) {lamp.intensity=0;continue;}
      const s=slot.source;
      const phase=s.x+s.z*4;
      const pulse=calm?36:36+3.8*Math.cos(seconds*6+phase);
      lamp.intensity=pulse*s.size*slot.level;
    }
    initial=false;
  };
}

export function createScene(canvas,g,paint={}) {
  const low = matchMedia('(pointer: coarse)').matches || navigator.hardwareConcurrency<=4;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const renderer=new THREE.WebGLRenderer({canvas,alpha:false,antialias:!low,powerPreference:'high-performance'});
  const world=new THREE.Scene();
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,.5,160);
  const delve=g.mission.kind==='delve';
  const view=campaignView(camera,g.mission.kind==='hold',delve,g.room==='cells'||!!g.coast);
  const palette=g.coast?coastPalette:delve?prisonTheme(g.room):seasonFor(g.mission);
  const lights=[];
  world.background=new THREE.Color(palette.haze);
  world.fog=new THREE.Fog(palette.haze,76,104);
  const night=palette.fire||delve;
  world.add(new THREE.HemisphereLight(palette.sky,night?0x9564a8:0xf3b197,delve ? .842:night?1.092:1.384));
  const sun=new THREE.DirectionalLight(palette.sun,delve?1.62:night?2.18:1.998);
  world.add(sun,sun.target);
  sun.castShadow=!low;
  Object.assign(sun.shadow.camera,{left:-30,right:30,bottom:-31,top:31,near:.1,far:126});
  sun.shadow.mapSize.set(1536,1536);
  sun.shadow.normalBias=.046;
  sun.shadow.bias=-.00042;
  renderer.shadowMap.enabled=!low;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const sky=new THREE.DirectionalLight(0x74b5ff,delve ? .62:.825);
  sky.position.set(1,3,6);
  world.add(sky);
  const rim=new THREE.PointLight(0xffdf9a,18,delve?8.8:6);
  world.add(rim);
  const allyLight=delve&&!low?new THREE.PointLight(0x6cf5e9,10,5.9):null;
  if(allyLight)world.add(allyLight);
  // Local firelight follows the three most visible sources. One light
  // per torch would force all meshes to shade the entire city every frame.
  const braziers=Array.from({length:delve?(low?2:5):low?1:3},()=>new THREE.PointLight(palette.accent||0xff813c,28,9,1.68));
  world.add(...braziers);
  const room=g.coast?coastScene(world,g,lights,sun,paint):delve?prison(world,g,palette,lights,paint):null;
  const ripples=delve?null:paintLand(world,g,palette,paint);
  const buildings=room?.buildings||ramparts(world,g,palette,lights);
  const flicker=flames(world,lights,palette);
  const kindle=firelight(braziers,lights);
  const finish=finishes(world);
  const cast=company(world);
  const shade=groundMarks(world);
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
    hover:null,aim:null,mark:fx.mark,barAt:fx.barAt,
    body:id=>body(cast.living.get(id)),
    render(state,dt) {
      if(ended || !view.rect)return;
      const calm=reduced.matches;
      const duel=state.room==='cells' && state.units.find(u=>u.jailer && u.hp && !u.hidden &&
        Math.hypot(state.hero.x-u.x,state.hero.z-u.z)<16);
      view.update(state.hero,dt,calm,duel);
      sun.target.position.copy(view.at);
      sun.position.set(view.at.x-27,36,view.at.z-31);
      if(!calm)weather+=Math.min(.1,dt);
      const seconds=weather;
      if(ripples)ripples(seconds);
      rim.position.set(state.hero.x+1.1,3.25,state.hero.z+1.89);
      rim.intensity=state.hero.hp>0?(g.coast?12:delve?23:16):0;
      if(allyLight) {
        allyLight.position.set(state.companion.x-.51,2.96,state.companion.z+1.077);
        allyLight.intensity=state.companion.hp>0 ? (g.coast?6:11):0;
      }
      kindle(view.at,seconds,dt,calm);
      cast.update(state,dt,calm,view.visible);
      for(const e of state.events) {
        if (e.seq>fx.last) {
          fx.receive(e,state);
          cast.cue(e,state);
        }
      }
      if(room)room.update(state,dt,seconds,calm);
      else updateRamparts(world,buildings,state,calm);
      shade(state,view.visible,api.hover);
      flicker(seconds,view,state.hero);
      finish.update();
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
