import * as THREE from 'three';
import { protagonist } from '../crown/scene-actors-heroes.js';
import { infantry } from '../crown/scene-actors-line.js';
import { rival } from '../crown/scene-opponents.js';
import { windup } from '../crown/scene-timing.js';
import { ember } from '../captains/ember.js';
import { highlander } from '../captains/highlander.js';

const action={
  sniper:['thornrain','windstep','briarward','hawkeye'],
  turtle:['bastion','laststand','iron_circle','earthfall'],
  danny:['nightthorn','weave','briar_snare','ambush'],
  vesper:['moon_stitch','silk_stream','wellspring','moon_stitch'],
  lina:['dragon_slave','light_strike_array','fiery_soul','laguna_blade'],
  axe:['counter_helix','berserkers_call','battle_hunger','culling_blade'],
};
const prison={kind:'delve',room:'warden'};
const clamp=x=>Math.max(0,Math.min(1,x));

function rig(u) {
  if(u.kind==='boss')return rival(u,prison);
  if(u.kind!=='hero')return infantry({kind:u.kind,side:u.kind==='guard'?0:1},prison);
  if(u.key==='lina'||u.key==='axe') {
    const actor=u.key==='lina'?ember(false):highlander(false);
    actor.node.scale.multiplyScalar(1.28);
    return {...actor,height:u.key==='lina'?3.82:3.58};
  }
  return protagonist(u,prison);
}

// Draw each occluded contour against the walls before the first solid
// actor. A cloak never shows its own lining and hidden players are absent.
function dress(u) {
  const a=rig(u);
  a.scale=a.node.scale.clone();
  const pieces=[];
  a.node.traverse(o=>{if(o.isMesh)pieces.push(o);});
  const color=[0x58f2d1,0xff6884,0xcf8657][u.side];
  const mask=new THREE.MeshBasicMaterial({color,depthFunc:THREE.GreaterDepth,depthWrite:false});
  for(const part of pieces) {
    if(part.material.name==='captain_cloth')a.cloth=part.material;
    if(u.kind==='guard'&&u.side===1) {
      // Both barracks train the same spearman. Dye only blue fabric and
      // steel in Dusk livery, preserving gold trim and leather straps.
      const paint=part.geometry.attributes.color;
      for(let i=0;i<paint.count;i++) {
        const r=paint.getX(i),g=paint.getY(i),b=paint.getZ(i);
        if(b>r*2&&b>g*1.72)paint.setXYZ(i,b,g*.284+r*.384,.32*b+.73*r);
      }
    }
    const silhouette=new THREE.Mesh(part.geometry,mask);
    silhouette.renderOrder=1;
    part.add(silhouette);
    part.renderOrder=2;
    silhouette.frustumCulled=part.frustumCulled=false;
  }
  return a;
}

function move(a,u,now,dt,calm,won,tell) {
  const pos=a.node.position,rot=a.node.rotation;
  const dx=u.x-pos.x,dz=u.z-pos.z;
  const travel=Math.hypot(dx,dz);
  const snap=calm||travel>3.6||a.down;
  const d=snap?1:1-Math.exp(-dt*30);
  pos.set(pos.x+dx*d,0,pos.z+dz*d);
  if(a.leap&&!calm) {
    const f=clamp((now-a.cast)/.253);
    if(f>=1||!u.hp)a.leap=null;
    else {
      const {x,z,high}=a.leap;
      pos.set(x+(u.x-x)*f,Math.sin(f*Math.PI)*(high?1.86:.37),z+(u.z-z)*f);
    }
  }
  const firing=u.shotFacing!=null && now-a.attack<windup(u.kind)+.04 && a.attack>a.cast;
  const turn=(firing?u.shotFacing:u.facing)-rot.y;
  rot.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(snap?1:1-Math.exp(-dt*(firing?47:22)));
  a.walk+=((u.moving?1:0)-a.walk)*(1-Math.exp(-dt*17));
  a.stride+=Math.min(.85,travel*d);
  if(u.hp<a.hp)a.hurt=now;
  a.recent=Math.max(u.hp,a.recent-(now-a.hurt>.236?u.maxHp*dt*1.35:0));
  a.hp=u.hp;
  a.down=!u.hp?Math.min(1,a.down+dt*1.65):0;
  if(!a.node.visible)return;
  const hit=clamp(1-(now-a.hurt)/.235),age=now-a.attack,release=windup(u.kind);
  if(a.cloth)a.cloth.emissive.setRGB(.52*hit,.143*hit,.051*hit);
  a.pose({time:now,offset:u.id*7.279%31,move:a.walk,phase:a.stride/a.strideLength,
    down:a.down,hit,fromLastPose:true,reduced:calm,shroud:u.hidden?1:0,triumph:won?1:0,
    charge:age<release?clamp(age/release):0,recovery:age>=release?clamp(1-(age-release)/.35):0,
    cast:tell?clamp((tell.end-tell.time)/1.5):clamp(1-(now-a.cast)/.64),skill:a.skill});
}

export function company(world) {
  const live=new Map(),reserve=new Map();
  function update(units,events,g,dt,now,calm,onscreen) {
    const all=new Set([...g.heroes,...g.units].map(u=>u.id));
    const shown=new Set();
    for(const u of units) {
      shown.add(u.id);
      let a=live.get(u.id);
      if(!a) {
        const type=[u.kind,u.key,u.side].join('/');
        a=reserve.get(type)?.pop();
        if(!a) {
          a=dress(u);
          a.type=type;
          world.add(a.node);
        }
        live.set(u.id,a);
        a.node.position.set(u.x,0,u.z);
        a.node.rotation.set(0,u.facing,0);
        a.node.scale.copy(a.scale);
        Object.assign(a,{hp:u.hp,recent:u.hp,hurt:-2,cast:-2,attack:-2,skill:'',down:0,stride:0,walk:0,death:null,leap:null});
      }
      a.node.visible=onscreen(u.x,u.z);
      for(const e of events) {
        if(e.source!==u.id)continue;
        if(e.type==='strike')a.attack=now;
        if(e.type==='dodge'||e.type==='cast') {
          a.skill=e.type==='dodge'?'windstep':action[u.key]?.[e.slot]||'';
          a.cast=now;
          const dash=e.type==='dodge'||e.slot===({sniper:1,turtle:0,danny:3,lina:2,axe:3})[u.key];
          a.leap=dash?{x:e.x,z:e.z,high:e.type!=='dodge'&&(u.key==='turtle'||u.key==='axe')}:null;
        }
      }
      const tell=u.kind==='boss'&&g.zones.find(z=>z.kind==='danger'&&z.source===u.id);
      move(a,u,now,dt,calm,g.outcome?.winner===u.side,tell&&{end:tell.end,time:g.time});
    }
    // Removed creatures fall briefly and return to a per-costume pool.
    // Crossing into cover instead removes both body and silhouette at once.
    for(const [id,a] of live) {
      if(shown.has(id))continue;
      a.death??=now;
      const f=(now-a.death)/.52;
      if(!all.has(id)&&a.node.visible&&f<1&&!calm) {
        a.node.rotation.x=-Math.min(1,f*1.53)*1.48;
        a.node.position.y=-f*f*.58;
        a.node.scale.copy(a.scale).multiplyScalar(1-f*f*.81);
        continue;
      }
      a.node.visible=false;
      if(!reserve.has(a.type))reserve.set(a.type,[]);
      reserve.get(a.type).push(a);
      live.delete(id);
    }
  }
  return {update,live};
}
