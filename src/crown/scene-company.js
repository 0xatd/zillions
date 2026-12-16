import { wildlife } from './scene-wildlife.js';
import { poseTime, windup } from './scene-timing.js';
import * as THREE from 'three';
import { rival } from './scene-opponents.js';
import { bronzeBell } from './scene-landmarks.js';
import { infantry } from './scene-actors-line.js';
import { protagonist } from './scene-actors-heroes.js';
import { Stonework, ash, iron, brass, gold, oak, sun, stone, cut } from '../briarford-heraldry.js';
import { sides, TAU } from '../captains/sculpt.js';

const spellNames = {
  sniper:['thornrain','windstep','briarward','hawkeye'],
  turtle:['bastion','laststand','iron_circle','earthfall'],
  danny:['nightthorn','weave','briar_snare','ambush'],
};

function loadWagon(a,id) {
  if(id===7) {
    for(const s of sides)for(let j=0;j<7;j++)
      a.block(iron,s*.713,.877,j*.351-1.04,.067,.98,.063);
    a.course(0,0,.81,1.167,.067,[[1.846,0,iron],[1.944,0,brass],[2.163,-.51,0x374870,-.26]]);
    a.block(iron,0,1.148,-1.126,1.42,.083,.068);
    a.block(gold,0,1.071,-1.198,.166,.147,.076);
    return 2.17;
  }
  if(id===11) {
    for(let i=0;i<9;i++) {
      const x=.45*(i%3-1), z=.683*(Math.floor(i/3)-1);
      a.oval(i%2?sun:cut,x,1.116,z,.262,.33,.37,7,4);
      a.drum(x,z,[[1.337,.122,oak],[1.407,.099,brass],[1.459,.143,sun]],6);
    }
    return 1.51;
  }
  if(id===16) {
    for(let i=0;i<12;i++) {
      const h=.897+Math.floor(i/6)*.318;
      a.block(i%3?stone:cut,i%2?.356:-.356,h,(i%3-1)*.744,.683,.315,.71);
    }
    for(const z of [-.741,.741])a.block(oak,0,1.493,z,1.41,.097,.079);
    return 1.63;
  }
  if(id===25) {
    a.block(0x22879c,0,.911,0,1.544,.116,2.31);
    for(let i=-1;i<=1;i++)for(const s of sides) {
      const x=.425*s,z=.672*i,h=1.386+(i+1)*.194;
      a.course(x,z,.247,.254,.043,[[1.016,0,stone],[h-.096,0,cut],[h,0,brass],
        [h+.032,.043,iron],[h+.336,-.221,0x2267a1]]);
    }
    a.drum(0,0,[[1.02,.187,stone],[1.917,.183,gold],[2.068,.223,cut],[2.29,.018,brass]]);
    return 2.34;
  }
  if(id===28) {
    bronzeBell(a,1.08,1.09);
    for(const x of [-.677,.677])a.block(oak,x,.843,0,.163,1.44,.204);
    a.block(brass,0,2.23,0,1.643,.144,.196);
    return 2.4;
  }
  return 0;
}

export function wagon(mission) {
  const a=new Stonework();
  a.block(oak,0,.371,0,1.57,.444,2.4);
  a.block(ash,0,.76,0,1.604,.145,2.38);
  const rib=(z,r,c)=>Array.from({length:10},(_,i)=>{
    const t=Math.PI*i/9;
    return [Math.cos(t)*r,.823+Math.sin(t)*r,z,c];
  });
  const height=loadWagon(a,mission?.id);
  if(!height)for(let j=0;j<4;j++) {
    const z=j*.563-1.1;
    a.patch(sun,[rib(z,.837,ash),rib(z+.07,.859,sun),rib(z+.41,.862,sun),rib(z+.52,.844,0xd9bc91),rib(z+.563,.827,oak)],{flat:true});
  }
  if(!height)a.block(0x095e62,0,1.635,0,.283,.034,2.261);
  for(const s of sides) {
    a.block(0x175057,.79*s,.53,0,.046,.323,2.261);
    a.block(brass,.79*s,.54,0,.052,.064,2.261);
  }
  const node=a.finish('evacuation-cart');
  const wheels=[];
  for(const x of sides)for(const z of sides) {
    const wheel=new Stonework();
    wheel.drum(0,0,[[-.1,.42,iron],[.059,.42,oak],[.086,.369,iron],[.087,.13,ash],[.12,.117,gold]],10);
    for(let i=0;i<5;i++)wheel.block(ash,0,.086,0,.079,.081,.756,i*TAU/10);
    const mesh=wheel.finish('oaken-wheel');
    mesh.position.set(x*.864,.442,z*.84);
    mesh.rotation.z=-x*Math.PI*.5;
    node.add(mesh);
    wheels.push(mesh);
  }
  return {node,turn(d){for(const wheel of wheels)wheel.rotation.x=d/.412;},height:height||1.74};
}

function makeActor(u,mission) {
  const leader=u.kind==='champion'||u.kind==='boss';
  const actor=mission?.room==='coast'&&u.side ? wildlife(u.kind) : leader ? rival(u,mission) :
    u.kind==='hero'||u.kind==='companion' ? protagonist(u,mission) : u.kind==='wagon' ? wagon(mission) : infantry(u,mission);
  actor.surface=actor.node.children.find(m=>m.material?.name==='captain_cloth');
  actor.scale=actor.node.scale.clone();
  // Test the animated silhouette against masonry *before* drawing any
  // actor. This avoids painting the hero's back faces through its cloak.
  const color=u.kind==='hero'?0xffdf83:u.side===1?0xd8524a:0x46c9b1;
  const ghost=new THREE.MeshBasicMaterial({color,depthFunc:THREE.GreaterDepth,depthWrite:false});
  const pieces=[];
  actor.node.traverse(part=>{if(part.isMesh)pieces.push(part);});
  for(const part of pieces) {
    const copy=new THREE.Mesh(part.geometry,ghost);
    copy.renderOrder=1;
    part.add(copy);
    part.renderOrder=2;
  }
  actor.node.traverse(part=>{
    if(part.isMesh)part.frustumCulled=false;
  });
  return actor;
}

const saturate = t=>Math.max(0,Math.min(1,t));
const offFace = (from,to) => Math.atan2(Math.sin(to-from), Math.cos(to-from));

function stepActor(a,u,g,dt,reduced) {
  const motion=u.moving ? 1:0;
  const distance=Math.hypot(a.node.position.x-u.x,a.node.position.z-u.z);
  // Keep short releases fluid between the simulation's fixed ticks.
  const t=poseTime(g);
  if(u.hp<a.hp)a.hit=t;
  a.hp=u.hp;
  a.x=u.x;
  a.z=u.z;
  a.node.position.set(u.x,0,u.z);
  // A move immediately after a shot must not turn the bow away during release.
  const firing=u.shotFacing!=null && t-u.attack<windup(u.kind)+.04 && u.attack>a.cast;
  const facing=firing?u.shotFacing:u.facing;
  a.node.rotation.y+=offFace(a.node.rotation.y,facing)*(reduced?1:1-Math.exp(-dt*(firing?47:24)));
  a.stride+=Math.min(.9,distance);
  a.walk+=(motion-a.walk)*(1-Math.exp(-dt*16));
  const hit=saturate(1-(t-a.hit)/.24);
  const smash=u.smashAt<=t ? u.smashAt : -10;
  const time=t-Math.max(u.attack,u.slamAt ?? -10,smash);
  const release=windup(u.kind);
  const swing=saturate(1-(time-release)/.334);
  if(a.surface?.material)a.surface.material.emissive.setRGB(.47*hit,.144*hit,.064*hit);
  if(a.pose) {
    if(u.respawn>0) a.down=Math.min(1,a.down+dt*1.5);
    else a.down=0;
    const tell=u.strike || u.side && g.zones?.find(z=>z.id===u.id && z.side===1);
    const cast=u.strike ? 1-.42*saturate((t-tell.start)/(tell.until-tell.start))
      : tell ? saturate((tell.until-t)/(u.kind==='boss'?1.65:1.3)) : saturate(1-(t-a.cast)/.623);
    a.pose({time:t,offset:(u.id*7.279)%31,move:a.walk,phase:a.stride/a.strideLength,
      hit,down:u.openUntil>t?.25:a.down,fromLastPose:true,reduced,
      charge:time<release?saturate(time/release):0, recovery:time>=release?swing:0,
      cast,skill:a.skill,shroud:u.hidden?1:0,triumph:g.outcome===(u.side===1?'lost':'won')?1:0});
  } else if (a.turn) {
    a.turn(a.stride);
  }
}

// Wave units return to their own small per-kind pool after a short fall.
// A ten minute hold has the same resource budget as its largest battle.
export function company(world) {
  const living=new Map(), reserve=new Map();
  function update(g,dt,reduced,visible) {
    const next=new Set();
    for (const u of g.units) {
      if(u.side===1 && u.hidden) {
        const old=living.get(u.id);
        if(old)old.node.visible=false;
        continue;
      }
      let a=living.get(u.id);
      if(!a) {
        const key=u.kind+u.side+(u.jailer || (u.kind==='champion'?u.lane:''));
        a=reserve.get(key)?.pop();
        if(!a) {
          a=makeActor(u,g.mission);
          a.key=key;
          world.add(a.node);
        }
        a.node.position.set(u.x,0,u.z);
        a.node.rotation.set(0,u.facing,0);
        a.node.scale.copy(a.scale);
        Object.assign(a,{stride:0,walk:0,hit:-10,cast:-10,hp:u.hp,down:0,death:null});
        living.set(u.id,a);
      }
      a.node.visible=visible(u.x,u.z);
      if(a.node.visible)stepActor(a,u,g,dt,reduced);
      next.add(u.id);
    }
    for(const [id,a] of living) {
      if(next.has(id))continue;
      a.death??=g.time;
      const f=(g.time-a.death)/.483;
      if(a.node.visible && f<1 && !reduced) {
        a.node.rotation.x=-Math.min(1,f*1.66)*1.51;
        a.node.position.y-=dt*f*1.67;
        a.node.scale.copy(a.scale).multiplyScalar(1-f*f*.623);
      } else {
        a.node.visible=false;
        if(!reserve.has(a.key))reserve.set(a.key,[]);
        reserve.get(a.key).push(a);
        living.delete(id);
      }
    }
  }
  function cue(event,g) {
    if(event.type!=='cast'&&event.type!=='ally'&&event.type!=='dodge')return;
    const ally=event.type==='ally';
    const actor=living.get(ally?event.source:g.hero.id);
    if(!actor)return;
    actor.cast=event.t;
    actor.skill=event.type==='dodge' ? 'windstep' : ally ? {turtle:'laststand',danny:'nightthorn',vesper:'wellspring'}[g.companion.key]
      : spellNames[g.hero.key]?.[event.slot]||'';
  }
  return { living, update, cue };
}
