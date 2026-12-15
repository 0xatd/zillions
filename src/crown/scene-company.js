import * as THREE from 'three';
import { companyUnit } from '../briarford-company.js';
import { captains } from '../captains/roster.js';
import { Stonework, ash, iron, brass, gold, oak, sun } from '../briarford-heraldry.js';
import { sides, TAU, shade } from '../captains/sculpt.js';

const size = {raider:1,guard:1.12,archer:1.075,scout:.93,brute:1.46,mage:1.2,champion:1.7,boss:2.08};
const spellNames = {
  sniper:['thornrain','windstep','briarward','hawkeye'],
  turtle:['bastion','laststand','ironcircle','earthfall'],
  danny:['nightthorn','weave','snare','ambush'],
};

function wagon() {
  const a=new Stonework();
  a.block(oak,0,.371,0,1.57,.444,2.4);
  a.block(ash,0,.76,0,1.604,.145,2.38);
  const rib=(z,r,c)=>Array.from({length:10},(_,i)=>{
    const t=Math.PI*i/9;
    return [Math.cos(t)*r,.823+Math.sin(t)*r,z,c];
  });
  for(let j=0;j<4;j++) {
    const z=j*.563-1.1;
    a.patch(sun,[rib(z,.837,ash),rib(z+.07,.859,sun),rib(z+.41,.862,sun),rib(z+.52,.844,0xd9bc91),rib(z+.563,.827,oak)],{flat:true});
  }
  a.block(0x095e62,0,1.635,0,.283,.034,2.261);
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
  return {node,turn(d){for(const wheel of wheels)wheel.rotation.x=d/.412;},height:1.74};
}

function raidingHelm(kind) {
  const a = new Stonework();
  const dark=0x411e33;
  const red=0xac2835;
  const ember=shade(0xff6934,2.24);
  const boss = kind==='boss';
  const brute = boss || kind==='brute' || kind==='champion';
  const seer = kind==='mage';
  const metal = boss ? 0x352435 : 0x532532;
  a.drum(0,0,[[1.51,.33,iron],[1.58,.35,brass],[1.69,.331,red],[1.81,.239,dark]]);
  for(const s of sides) {
    if(brute) {
      a.drum(.388*s,0,[[.969,.229,metal],[1.224,.345,iron],[1.314,.353,brass],[1.42,.226,red],[1.548,.086,iron]]);
      a.tube(gold,[[s*.181,1.639,0,.144],[s*.555,1.87,0,.165,.147,sun],
        [s*.632,2.203,-.126,.103,.123,gold],[s*.581,2.484,-.27,.003]],6,{flat:true});
      a.tube(ember,[[.064*s,1.391,.36,.041],[.228*s,1.468,.318,.039]],5);
    } else if(!seer) {
      a.tube(0xd68451,[[s*.181,1.636,.004,.13],[s*.477,1.798,.062,.108],[s*.518,2.139,.056,.004,.015,gold]],5);
    }
  }
  if (seer) {
    a.drum(0,0,[[1.651,.457,metal],[1.72,.477,red],[1.802,.29,iron],[2.129,.166,brass],[2.396,.02,ember]]);
    a.drum(0,-.412,[[1.268,.118,brass],[1.959,.097,red],[2.28,.16,ember],[2.434,.009,ember]]);
  }
  if (boss) {
    for(let j=0;j<5;j++) {
      const x=(j-2)*.132;
      a.stack(gold,[[1.73,.072,.071,.17,x],[2.27-.78*Math.abs(x),.011,.008,.22,x,ember]],5);
    }
    a.drum(0,0,[[1.768,.276,red],[1.878,.281,gold],[1.922,.237,iron]]);
  }
  return a.finish('cinder-mask');
}

function sentinel(unit) {
  const foe=unit.side===1;
  const ranged=unit.kind==='archer'||unit.kind==='mage'||unit.kind==='scout';
  const actor=companyUnit(ranged?'ranger':'soldier',foe);
  if(foe)actor.node.add(raidingHelm(unit.kind));
  const factor=size[unit.kind]||1;
  actor.node.scale.multiplyScalar(factor);
  return { ...actor, height:(foe?1.56:1.31)*factor };
}

function protagonist(unit) {
  const actor=(captains[unit.key] || captains.sniper)(false);
  actor.node.scale.multiplyScalar(1.055);
  return { ...actor,height:2.65 };
}

function makeActor(u) {
  const actor=u.kind==='hero' ? protagonist(u) : u.kind==='wagon' ? wagon() : sentinel(u);
  actor.surface=actor.node.children.find(m=>m.material?.name==='captain_cloth');
  actor.scale=actor.node.scale.clone();
  // Test the animated silhouette against masonry *before* drawing any
  // actor. This avoids painting the hero's back faces through its cloak.
  const color=u.kind==='hero'?0xffdf83:u.side===1?0xd8524a:0x46c9b1;
  const ghost=new THREE.MeshBasicMaterial({color,depthFunc:THREE.GreaterDepth,depthWrite:false});
  for(const part of [actor.node,...actor.node.children]) {
    if(!part.isMesh) continue;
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
  const t=g.time;
  if(u.hp<a.hp)a.hit=t;
  a.hp=u.hp;
  a.x=u.x;
  a.z=u.z;
  a.node.position.set(u.x,0,u.z);
  a.node.rotation.y+=offFace(a.node.rotation.y,u.facing)*(reduced?1:1-Math.exp(-dt*24));
  a.stride+=Math.min(.9,distance);
  a.walk+=(motion-a.walk)*(1-Math.exp(-dt*16));
  const hit=saturate(1-(t-a.hit)/.24);
  const time=t-u.attack;
  const swing=saturate(1-time/.321);
  if(a.surface?.material)a.surface.material.emissive.setRGB(.47*hit,.144*hit,.064*hit);
  if(a.pose) {
    if(u.respawn>0) a.down=Math.min(1,a.down+dt*1.5);
    else a.down=0;
    a.pose({time:t,move:a.walk,phase:a.stride/a.strideLength,
      hit,down:a.down,fromLastPose:true,reduced,
      charge: time < .085 ? saturate(time/.065) : 0, recovery: time>.065 ? swing:0,
      cast:saturate(1-(t-a.cast)/.623),skill:a.skill,triumph:g.outcome==='won'?1:0});
  } else if (a.turn) {
    a.turn(a.stride);
  } else {
    const stride=Math.sin(5.42*a.stride+u.id)*a.walk;
    a.node.position.y=reduced?0:Math.abs(stride)*.061;
    a.node.rotation.x=reduced?0:.067*a.walk-.22*hit+.167*swing;
    a.animate(t,.623*stride,Math.sin(swing*Math.PI),reduced);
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
        const key=u.kind+u.side;
        a=reserve.get(key)?.pop();
        if(!a) {
          a=makeActor(u);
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
    const actor=living.get(g.hero.id);
    if(!actor || event.type!=='cast')return;
    actor.cast=event.t;
    actor.skill=spellNames[g.hero.key]?.[event.slot]||'';
  }
  return { living, update, cue };
}
