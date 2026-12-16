import * as THREE from 'three';
import { blooms } from './scene-bloom.js';
import { abyss } from './scene-abyss.js';
import { altars } from './scene-altars.js';
import { Stonework, facing } from '../briarford-heraldry.js';
import { protectSight } from '../briarford-clearance.js';
import { TAU, shade, sides } from '../captains/sculpt.js';
import { prisonFloor } from '../crown/scene-prison-floor.js';
import { partition } from '../crown/scene-prison-art.js';
import { prisonTheme } from '../crown/scene-prison.js';
import { mask, padlock, shard, steel, iron, glint, soot } from '../crown/scene-env-gaoler.js';
import { copper, gold, flash } from '../crown/scene-env-spires.js';
import { vault } from '../crown/scene-env-masonry.js';

export const palette={...prisonTheme('underkeep'),stone:0x7165ad,sky:0x98a8db,sun:0xc3c3e7,haze:0x100e29};
const cyan=shade(0x38ffff,2),scarlet=shade(0xda145c,1.18);

function inlay(c,{x,z,r},color,points) {
  c.save();
  c.translate(x,z);
  const wash=c.createRadialGradient(0,0,0,0,0,r*1.36);
  wash.addColorStop(0,color+'4a');
  wash.addColorStop(.57,'#1d103c8c');
  wash.addColorStop(.73,'#0a092da3');
  wash.addColorStop(1,'#06042100');
  c.fillStyle=wash;
  c.fillRect(-r*2,-r*2,r*4,r*4);
  for(const [radius,width,tint] of [[r-.36,.54,'#130d2de8'],[r-.59,.074,'#ffa436af'],
    [r-.21,.053,color],[r*.583,.072,'#b87b28af'],[r*.39,.144,'#192045']]) {
    c.beginPath();c.arc(0,0,radius,0,TAU);
    c.lineWidth=width;c.strokeStyle=tint;c.stroke();
  }
  for(let k=0;k<points*4;k++) {
    c.rotate(TAU/(points*4));
    if(k%4===0) {
      const peak=r*(k%8?.707:.878);
      for(const sign of sides) {
        c.beginPath();
        c.moveTo(0,peak);c.lineTo(sign*r*.147,r*.271);c.lineTo(0,r*.143);
        c.fillStyle=sign>0?color+'8b':'#835838cd';
        c.fill();
      }
    }
    c.beginPath();c.moveTo(0,r-.069);c.lineTo(.15,r-.35);
    c.lineTo(0,r-(k%4?.527:.767));c.lineTo(-.15,r-.35);
    c.fillStyle=k%4?'#ab7431a0':color;
    c.fill();
  }
  c.restore();
}

function mosaic(g,lights,paint) {
  const floor=prisonFloor({mission:{id:17},room:'underkeep',structures:g.structures,traps:[]},palette,lights,paint);
  // Extend the campaign's stone wash in tile coordinates, on the same map
  // before its first GPU upload. The watch dials echo the Warden's halo.
  const c=floor.material.map.image.getContext('2d');
  for(const base of g.bases) {
    const tint=base.side?'#ff567d':'#41ffe8';
    c.save();c.translate(base.x,base.z);c.scale(base.side?-1:1,1);
    const silk=c.createLinearGradient(-6,0,12,0);
    silk.addColorStop(0,tint+'82');silk.addColorStop(1,tint+'00');
    c.fillStyle=silk;c.fillRect(-6,-2.48,18,4.96);
    for(const s of sides) {
      c.fillStyle='#a77039bb';
      c.fillRect(-6,2.46*s-.081,17,.16);
      for(let i=0;i<17;i++)c.fillRect(i-5.8,2.31*s-.039,.572,.077);
    }
    c.restore();
    inlay(c,base,tint,8);
  }
  for(const place of g.camps)inlay(c,{...place,r:3.82},place.kind==='gold'?'#e59b3c':'#d9ab6f',6);
  for(const shrine of g.shrines)inlay(c,shrine,'#b07cff',8);
  inlay(c,g.vault,'#ffe06f',12);
  return floor;
}

function refuge(side,blue) {
  const a=new Stonework(),cloth=side?0xc51355:0x107bb5,gem=side?scarlet:cyan;
  const x=side?80:0,angle=side?-.89:.728;
  const at=facing(x,32,angle);
  a.course(0,0,5.29,3.89,.63,[[-9,.31,soot],[-1.47,.24,iron],[-1.39,.384,copper],
    [-1.03,.382,gold],[-.97,.11,iron],[-.48,.052,steel],[-.312,.044,iron],[-.095,0,glint]]);
  for(let j=0;j<3;j++) {
    a.block(steel,0,-.291,j*.391+1.192,6.11-j*.44,.757-j*.117,.478);
    a.block(gold,0,.365-j*.117,j*.391+1.433,5.78-j*.44,.051,.04);
  }
  for(const s of sides) {
    const u=s*3.97;
    a.course(u,0,1.12,.942,.36,[[-.231,.26,soot],[.72,.23,steel],[.82,.28,copper],
      [1.05,.193,gold],[1.38,-.03,iron],[4.48,-.214,cloth],[5.11,-.106,iron],
      [5.33,.16,copper],[5.55,.123,gold],[5.82,.256,steel],[5.96,.207,glint]]);
    a.banner(facing(u,1.081),5.531,1.71,3.73,{cloth});
    for(const sign of sides) {
      const edge=u+sign*.781;
      a.block(copper,edge,1.436,1.133,.132,3.351,.156);
      a.block(gold,edge,1.714,1.204,.076,3.12,.067);
      a.drum(edge,1.068,[[1.181,.193,iron],[1.393,.201,copper],[1.56,.172,gold]]);
    }
    a.drum(u,0,[[5.97,.77,iron],[6.4,.45,steel],[6.55,.77,copper],[6.73,.816,gold],[6.8,.68,gem]]);
    const [lx,,lz]=at(u,0,0);
    blue.push({x:lx,y:6.83,z:lz,size:1.61});
    for(const sign of sides) {
      const k=u+sign*.781;
      a.tube(copper,[[k,5.66,0,.218],[k+sign*.16,6.88,0,.184,.146,gold],
        [k+sign*.12,7.45,0,.014,.012,flash]],5);
    }
  }
  vault(a,0,0,4.138,3.61,3.042,.719,1.17,iron,steel,13);
  vault(a,0,1.03,4.13,3.389,2.879,.287,.38,copper,gold,13);
  a.block(iron,0,0,-.23,6.46,4.811,.22);
  for(let j=-6;j<=6;j++) {
    const h=4.21+2.96*Math.sqrt(1-(j/6.3)**2);
    a.drum(j*.493,.479,[[0,.072,gem],[h,.073,gem]],4);
    a.block(iron,j*.493,0,.071,.455,h,.486);
  }
  // A fan of individually carved brass rays breaks up the broad top
  // surface that the overhead camera sees on its approach to the gate.
  for(let j=0;j<13;j++) {
    const t=Math.PI*(j+.5)/13;
    const x=Math.cos(t)*3.918,y=4.17+Math.sin(t)*3.402;
    const angleAt=(k,z,r,c)=>[x+Math.cos(t)*k,y+Math.sin(t)*k,z,r,r,c];
    a.tube(copper,[angleAt(.363,-1.08,.092,iron),angleAt(.444,-.86,.094,gold),
      angleAt(.426,.72,.094,copper),angleAt(.481,1.11,.117,gold)],4,{flat:true});
    if(j%2===0)a.oval(flash,x+Math.cos(t)*.48,y+Math.sin(t)*.488,.142,.156,.149,.276,5,3);
  }
  a.drum(0,0,[[6.67,.989,iron],[7.88,.802,copper],[8.034,.871,gold]],6);
  a.crest(facing(0,1.83),7.31,1.11,.06);
  a.drum(0,0,[[8.001,.754,gold],[8.127,.688,flash],[8.211,.543,iron]],8);
  shard(a,0,8.117,0,.58,1.734,gem);
  const mesh=a.finish('refuge');
  mesh.position.set(x,0,32);mesh.rotation.y=angle;
  return mesh;
}


function keyShape(a,y,s) {
  const bright=shade(0xffdb47,2.33);
  const loop=[];
  for(let j=0;j<=32;j++) {
    const t=j*TAU/32,r=(.378+.091*Math.cos(4*t))*s;
    loop.push([Math.sin(t)*r,y+(.43*s)+Math.cos(t)*r,0,.089*s]);
  }
  a.tube(bright,loop,7);
  a.drum(0,0,[[y-.966*s,.106*s,gold],[y-.759*s,.091*s,bright],
    [y-.292*s,.092*s,gold],[y-.229*s,.168*s,bright],[y-.143*s,.126*s,gold],[y,.113*s,bright]],8);
  for(const i of [0,1,2])a.block(bright,.166*s,y-(.94-i*.18)*s,0,(i===1?.31:.451)*s,.114*s,.165*s);
}

function relic(treasure) {
  const a=new Stonework();
  if(treasure) {
    a.drum(0,0,[[-.33,.64,copper],[-.181,.732,flash],[-.037,.701,0xa7056f],[.074,.734,gold]]);
    for(let j=0;j<8;j++) {
      const t=j*TAU/8,x=.669*Math.sin(t),z=.669*Math.cos(t);
      a.tube(gold,[[x*.933,.016,z*.933,.273],[x,.441,z,.174,.173,flash],[x*1.19,.732+.23*(j%2),z*1.19,.021]],5);
    }
    shard(a,0,.083,0,.452,1.162,scarlet);
  } else keyShape(a,0,1.21);
  const mesh=a.finish(treasure?'sun-crown':'relic-key');
  mesh.material.emissive.setHex(treasure?0x803517:0xb47206);
  return mesh;
}

function lock() {
  const a=new Stonework();
  a.drum(0,0,[[-.137,2.011,soot],[.106,1.903,steel],[.204,1.844,copper],[.313,1.728,gold],
    [.367,1.651,iron],[.452,1.026,0x49236a]],12);
  padlock(a,0,1.237,0,1.234);
  for(const s of sides)mask(a,s*1.401,.468,-.173,.361);
  return a.finish('sealed-vault');
}

export function undercroft(world,g,lights,blue,paint) {
  const walls=[],pickups=[];
  function add(mesh) {
    walls.push(protectSight(mesh));
    world.add(mesh);
  }
  const segments=g.structures.flatMap(b=>b.d>40?sides.map(s=>({...b,z:32+s*17.6,d:24.8})):b);
  for(const b of segments) {
    const {x,z,w,d}=b,vertical=d>w;
    const outer=x-w/2<=0||x+w/2>=80||z-d/2<=0||z+d/2>=64;
    const angle=vertical?(x<40?Math.PI/2:-Math.PI/2):outer&&z>32?Math.PI:0;
    const height=outer?(z>61?.57:1):.782;
    const at=facing(x,z,angle);
    const torches=(u,v,y,size)=>{
      const [lx,,lz]=at(u,0,v);
      if(outer&&vertical&&Math.abs(lz-32)<4.9)return;
      lights.push({x:lx,z:lz,y:y*height,size});
    };
    const theme=outer?palette:{...palette,cells:Math.max(w,d)>=7,
      room:x===40?'kiln':Math.abs(z-32)<11?'warden':Math.abs(x-40)>29?'sluice':'crypt'};
    const {mesh}=partition(b,Math.max(w,d),Math.min(w,d),theme,torches,outer);
    mesh.position.set(x,0,z);
    mesh.rotation.y=angle;
    mesh.scale.y=height;
    add(mesh);
  }
  for(const base of g.bases)add(refuge(base.side,blue));
  const clouds=abyss(world,blue);
  const pollen=blooms(world,g.brush,add);
  const jewels=altars(world,g,blue,add);
  world.add(mosaic(g,lights,paint));
  const seal=lock();
  const {x:vx,z:vz}=g.vault;
  seal.position.set(g.vault.x,0,g.vault.z);
  add(seal);
  const glow=new THREE.PointLight(0xffa22e,0,12,1.75);
  world.add(glow);
  return (state,time,h,alive,actors)=>{
    seal.visible=!state.vault.open;
    clouds(time);
    pollen(time);
    jewels(state,actors,time);
    for(const w of walls)w.userData.keepViewer.set(h.x,1.071,h.z,alive?1.33:0);
    glow.position.set(vx-.62,3.19,vz+1.35);
    glow.intensity=state.vault.defeated?0:state.vault.open?24:36;
    let free=pickups.slice();
    for(const drop of state.drops) {
      const treasure=drop.kind==='treasure';
      const i=free.findIndex(a=>a.treasure===treasure);
      let part=i>=0?free.splice(i,1)[0]:null;
      if(!part) {
        part={mesh:relic(treasure),treasure};
        world.add(part.mesh);
        pickups.push(part);
      }
      const m=part.mesh;
      m.visible=true;
      m.position.set(drop.x,1.52+.162*Math.sin(time*3+drop.id),drop.z);
      m.rotation.set(-.43,-.15+.51*Math.sin(time*2),.13);
    }
    for(const part of free)part.mesh.visible=false;
  };
}
