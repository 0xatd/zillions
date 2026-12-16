import { body } from '../crown/scene-target.js';
// The arena uses Highmere's orthographic lens, real-time paint and rigs.
// The renderer consumes snapshots. It keeps only its own presentation
// state so online frames can replace every simulation object atomically.
import * as THREE from 'three';
import { campaignView, firelight } from '../crown/scene.js';
import { loadPaint } from '../crown/paint.js';
import { finishes } from '../crown/scene-paint.js';
import { flames } from '../crown/scene-flame.js';
import { visible, objective } from './sim.js';
import { undercroft, palette } from './scene-vault.js';
import { company } from './scene-company.js';
import { signals } from './scene-signals.js';

function release(world,renderer,resources) {
  world.traverse(o=>{
    if(o.geometry)resources.add(o.geometry);
    if(o.material) {
      const m=o.material;
      if(m.map)resources.add(m.map);
      const atlas=renderer.properties.get(m).uniforms?.artAtlas?.value;
      if(atlas)resources.add(atlas);
      resources.add(m);
    }
    if(o.isInstancedMesh)resources.add(o);
    if(o.shadow)resources.add(o.shadow);
  });
  for(const r of resources)r.dispose();
  resources.clear();
  world.clear();
  // Pixel store state survives a renderer swap on the same canvas.
  const gl=renderer.getContext();
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  renderer.dispose();
}

export async function createScene(canvas,initial,seat) {
  const paint=await loadPaint('delve');
  const low=matchMedia('(pointer: coarse)').matches||navigator.hardwareConcurrency<=4;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const renderer=new THREE.WebGLRenderer({canvas,alpha:false,antialias:!low,powerPreference:'high-performance'});
  const world=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,.5,160);
  const view=campaignView(camera);
  world.background=new THREE.Color(palette.haze);
  world.fog=new THREE.Fog(palette.haze,76,101);
  world.add(new THREE.HemisphereLight(palette.sky,0x9564a8,.89));
  const sun=new THREE.DirectionalLight(palette.sun,1.73);
  const sky=new THREE.DirectionalLight(0x74b5ff,.62);
  sky.position.set(1,3,6);
  const rim=new THREE.PointLight(0xffdf9a,23,8.8);
  const lamps=Array.from({length:low?2:4},()=>new THREE.PointLight(0xff8932,27,9,1.68));
  world.add(sun,sun.target,sky,rim,...lamps);
  sun.castShadow=renderer.shadowMap.enabled=!low;
  Object.assign(sun.shadow.camera,{left:-30,right:30,bottom:-31,top:31,near:.1,far:126});
  sun.shadow.mapSize.set(1536,1536);
  sun.shadow.normalBias=.046;
  sun.shadow.bias=-.00042;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const lights=[],blue=[];
  const dungeon=undercroft(world,initial,lights,blue,paint);
  // Three builds a shared depth material for the sun during the shadow
  // pass. It isn't attached to the meshes or released by renderer.dispose().
  // Capture it from the masonry for the same lifetime as the other materials.
  const resources=new Set();
  if(sun.castShadow) {
    const depth=(_renderer,_mesh,_camera,_shadowCamera,_geometry,material)=>resources.add(material);
    world.traverse(o=>{if(o.isMesh&&o.castShadow)o.onBeforeShadow=depth;});
  }
  const fire=flames(world,lights,palette);
  const souls=flames(world,blue,{ghost:true,accent:0x1dcfff});
  const kindle=firelight(lamps,lights);
  const finish=finishes(world);
  const actors=company(world);
  const fx=signals(canvas,world,view);
  let elapsed=0,lastEvent=0,closed=false;
  function follow(h,dt,calm) {
    // Look into the room when leaving either gate. Bias farther from the
    // rail at maximum zoom-out without ever moving the order coordinates.
    const trim=Math.min(15,view.rect.width/view.pixels*.347);
    view.update({x:THREE.MathUtils.clamp(h.x,trim,80-trim),z:h.z+1.43},dt,calm);
  }
  function resize() {
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    const first=!view.rect;
    view.resize(rect);
    if(first)view.zoom(-208);
    const ratio=Math.min(devicePixelRatio||1,low?1.24:1.66,2080/Math.max(rect.width,rect.height));
    renderer.setPixelRatio(ratio);
    renderer.setSize(rect.width,rect.height,false);
    fx.size(rect,ratio);
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  if(view.rect)follow(initial.heroes[seat],0,true);
  const api={
    project:view.project,ground:view.ground,center:view.center,pan:view.pan,
    zoom(delta){view.zoom(Math.abs(delta)===1?105*delta:delta);},
    hover:null,aim:null,mark:fx.mark,barAt:fx.barAt,
    body:id=>body(actors.live.get(id)),
    render(g,dt) {
      if(closed||!view.rect)return;
      const calm=reduced.matches;
      dt=THREE.MathUtils.clamp(dt,0,.1);
      elapsed+=dt;
      const t=calm?0:elapsed;
      const hero=g.heroes[seat];
      const units=[...g.heroes,...g.units].filter(u=>visible(g,seat,u));
      const ids=new Set(units.map(u=>u.id));
      const seen=id=>ids.has(id)||actors.live.has(id)&&!g.heroes.some(u=>u.id===id)&&!g.units.some(u=>u.id===id);
      const events=[];
      for(const e of g.events) {
        if(e.id<=lastEvent)continue;
        lastEvent=e.id;
        if(g.time-e.time>.44)continue;
        // Never reveal someone in cover through a floating number or a cue.
        if(e.type==='strike'&&!seen(e.target))continue;
        if(e.type==='ping'?e.side===hero.side:seen(e.source)||g.bases.some(b=>b.id===e.source)||['capture','slain','unlock','camp','warning'].includes(e.type))events.push(e);
      }
      actors.update(units,events,g,dt,elapsed,calm,view.visible);
      const point=actors.live.get(hero.id)?.node.position||hero;
      follow(point,dt,calm);
      sun.target.position.copy(view.at);
      sun.position.set(view.at.x-27,36,view.at.z-31);
      rim.position.set(point.x+1.1,3.25,point.z+1.89);
      rim.intensity=hero.hp>0?23:0;
      kindle(view.at,t,dt,calm);
      dungeon(g,t,point,hero.hp>0,actors.live);
      fire(t,view,hero);
      souls(t,view,hero);
      fx.update(api,g,hero,units,actors.live,events,objective(g,seat),elapsed,calm);
      finish.update();
      renderer.render(world,camera);
    },
    dispose() {
      if(closed)return;
      closed=true;
      observer.disconnect();
      fx.dispose();
      release(world,renderer,resources);
    }
  };
  return api;
}
