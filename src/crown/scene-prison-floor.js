import * as THREE from 'three';
import { surface, glaze, wetStone } from './scene-env-paint.js';
import { randomPaint } from './scene-ground.js';
import { abyss, pool } from './scene-env-pools.js';
import { TAU } from '../captains/sculpt.js';

function slab(c,rand,x,z,w,d,p) {
  const k=.034+rand()*.087;
  c.fillStyle='#181828';
  c.fillRect(x,z,w,d);
  const path=()=>{
    c.beginPath();
    c.moveTo(x+k,z);
    c.lineTo(x+w-.028-k,z);
    c.lineTo(x+w-.028,z+k*1.25);
    c.lineTo(x+w-.028,z+d-.049-k);
    c.lineTo(x+w-.034-k,z+d-.047);
    c.lineTo(x+.037+k,z+d-.047);
    c.lineTo(x+.029,z+d-.051-k);
    c.lineTo(x+.027,z+k*.66);
    c.closePath();
  };
  path();
  c.fillStyle=p.tile;
  c.fill();
  const light=rand();
  c.fillStyle=light>.5?'rgba(233,221,205,'+(.105*light)+')':'rgba(14,14,26,'+(.33*light)+')';
  c.fill();
  c.fillStyle='#eadfbd36';
  c.fillRect(x+k,z+.016,w-2*k-.039,.044);
  c.fillRect(x+.042,z+k,.031,d-2*k-.057);
  c.fillStyle='#10152765';
  c.fillRect(x+k,z+d-.109,w-2*k-.038,.071);
  c.fillRect(x+w-.068,z+k,.038,d-2*k);
  if(rand()>.888) {
    c.beginPath();
    const sx=x+w*(.146+rand()*.662);
    c.moveTo(sx,z);
    c.lineTo(sx-.16,z+d*.243);
    c.lineTo(sx+.04,z+d*.381);
    c.lineTo(sx-w*.19,z+d*.785);
    c.strokeStyle='#18182d80';c.lineWidth=.04;c.stroke();
  }
}

function sigil(c,x,z,r,color,teeth=20) {
  c.save();
  c.translate(x,z);
  c.fillStyle='#12142235';
  for(const [f,width,tint] of [[1,.144,'#11111baf'],[.957,.068,color],[.843,.073,'#11111ba8'],
    [.61,.038,color],[.362,.096,'#141420ba']]) {
    c.beginPath();c.arc(0,0,r*f,0,TAU);c.strokeStyle=tint;c.lineWidth=width;
    if(f===1)c.fill();
    c.stroke();
  }
  for(let i=0;i<teeth;i++) {
    c.rotate(TAU/teeth);
    c.fillStyle=i%4?'#100c205e':color;
    c.fillRect(-.068,r*.858,.139,r*.079);
    if(i%2)continue;
    c.beginPath();
    c.moveTo(-.221,r*.812);c.lineTo(.221,r*.812);c.lineTo(0,r*.433);
    c.closePath();c.fill();
  }
  c.restore();
}

function grille(c,x,z,r,fire) {
  c.save();
  c.translate(x,z);
  c.beginPath();c.arc(0,0,r,0,TAU);
  c.fillStyle=fire?'#811e16':'#121920';c.fill();
  c.lineWidth=.218;c.strokeStyle='#13121d';c.stroke();
  c.lineWidth=.113;c.strokeStyle=fire?'#fa8841':'#82755b';c.stroke();
  c.clip();
  for(let i=-3;i<=3;i++) {
    const u=r*i*.305;
    c.fillStyle='#24232d';c.fillRect(u-.07,-r,.151,2*r);
    c.fillStyle=fire?'#ed794e':'#626178';c.fillRect(u-.068,-r,.037,2*r);
    c.fillStyle='#151522';c.fillRect(-r,u-.054,2*r,.124);
  }
  c.restore();
}

function rubble(c,rand,b) {
  const horizontal=b.w>b.d;
  const length=horizontal?b.w:b.d;
  const count=length*5;
  for(let i=0;i<count;i++) {
    const side=i%2?-1:1;
    const across=rand()**2*1.651;
    const along=(rand()-.5)*length;
    const x=b.x+(horizontal?along:side*(b.w*.5+across));
    const z=b.z+(horizontal?side*(b.d*.5+across):along);
    const s=.045+.26*rand()**3;
    c.fillStyle='#10111e87';c.fillRect(x,z,s,s*.79);
    c.fillStyle=i%3?'#c1b7ad62':'#6358468c';c.fillRect(x,z-.061,s*.79,s*.412);
  }
}

export function prisonFloor(g,p,lights,paint={}) {
  const canvas=document.createElement('canvas'), scale=paint.floor ? 36:31;
  canvas.width=80*scale;canvas.height=64*scale;
  const c=canvas.getContext('2d',{alpha:false});
  c.scale(scale,scale);
  const rand=randomPaint(8131+g.mission.id*707);
  const wash=(x,z,r,color)=>{
    const grad=c.createRadialGradient(x,z,0,x,z,r);
    grad.addColorStop(0,color);grad.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle=grad;c.fillRect(x-r,z-r,2*r,2*r);
  };
  const height=p.bridge?.636:1.031;
  const slate=surface(c,paint.floor,p.bridge?7.9:8.8,p.bridge?1.5:2.8);
  if(slate) {
    glaze(c,p.tile,1);
    glaze(c,slate,.88);
  } else for(let row=0;row*height<64;row++) {
    let x=row%2?-.61:0;
    while(x<80) {
      const width=p.bridge?3.6:1.21+.53*rand();
      slab(c,rand,x,row*height,width,height,p);
      x+=width;
    }
  }
  // Bell halls have an inlaid processional way. The other rooms are
  // broken up by machinery or by sluice water across the thresholds.
  if(p.fire||g.room==='choir') {
    glaze(c,p.fire?'#af3525':'#aa32aa',.17);
    for(const x of [36.624,43.376])for(let j=0;j<64;j+=4) {
      c.fillStyle='#181722a5';c.fillRect(x-.147,j+.37,.294,3.26);
      c.fillStyle=p.inlay;c.fillRect(x-.067,j+.373,.134,3.24);
      c.beginPath();
      c.moveTo(x,j-.398);c.lineTo(x+.245,j);c.lineTo(x,j+.398);c.lineTo(x-.245,j);
      c.closePath();c.fill();
    }
  }
  sigil(c,40,54,4.421,p.inlay,24);
  sigil(c,40,6,3.232,p.inlay);
  if(g.room==='warden'||g.room==='choir') {
    const z=g.room==='choir'?31:25;
    sigil(c,40,z,11.86,p.inlay,40);
    sigil(c,40,z,5.42,p.inlay,24);
  }
  if(slate)glaze(c,slate,.11);
  for(let i=0;i<247;i++) {
    const x=rand()*80,z=rand()*64;
    wash(x,z,.75+rand()*4.13,i%3?'#0e101959':p.mist+'3a');
    if(i%4===0) {
      for(let j=0;j<13;j++) {
        c.fillStyle=p.mist+'3d';
        c.fillRect(x+rand()*1.28,z+rand()*.684,.09+rand()*.54,.044);
      }
    }
  }
  const water=randomPaint(g.mission.id*6307);
  const flooded=g.room==='sluice'||g.room==='crypt';
  const pools=flooded?135:61;
  for(let i=0;i<pools;i++) {
    wetStone(c,water,10+60*water(),4+56*water(),.42+1.94*water(),.25+1.31*water(),p.mist);
  }
  if(flooded) {
    for(let i=0;i<21;i++)pool(c,water,9+62*water(),5+55*water(),3+water()*5,2+water()*3,'#12c8dd');
    pool(c,water,40,54,11,3.14,'#11d3de');
  } else if(g.room==='cells') {
    pool(c,water,40,55.614,7.21,3.507,'#11d7fa');
    pool(c,water,34,49.763,4.047,1.694,'#0dbdda');
  }
  // Broken shafts of moonlight cast through the bars of the upper gallery.
  for(let z=12;z<60;z+=13) {
    c.save();
    c.translate(40,z);c.rotate(-.426);
    const shafts=c.createLinearGradient(0,-3,0,6);
    shafts.addColorStop(0,p.mist+'00');shafts.addColorStop(.394,p.mist+'39');
    shafts.addColorStop(1,p.mist+'00');
    c.fillStyle=shafts;
    for(let j=-35;j<=35;j++) {
      const x=j*1.25;
      if(rand()>.8)continue;
      c.fillRect(x,-3,.934,9);
    }
    c.restore();
  }
  for(let i=0;i<(slate?790:12700);i++) {
    const x=rand()*80,z=rand()*64;
    c.fillStyle=i%2?'#1010213b':'#f6dab224';
    c.fillRect(x,z,.041+.262*rand()**3,.04+rand()*.051);
  }
  for(const b of g.structures) {
    if(b.kind==='post') {
      wash(b.x,b.z,b.r+1.25,'#111022cc');
      sigil(c,b.x,b.z,b.r,p.inlay);
      continue;
    }
    if(b.kind==='wall') {
      rubble(c,rand,b);
      if(Math.min(b.w,b.d)<=6) {
        c.save();
        c.translate(b.x,b.z);
        for(let j=0;j<24;j++) {
          const x=(rand()-.5)*(b.w+6.2),z=(rand()-.5)*(b.d+5.8);
          const w=rand()*.354,h=rand()*.152;
          c.fillStyle=j%3?'#ccb78962':'#12121d88';c.fillRect(x,z,w,h);
        }
        c.restore();
      }
    }
    if(b.kind==='gate') {
      for(const dz of [-.76,.76]) {
        c.fillStyle='#221b35a3';c.fillRect(b.x-b.w/2,b.z+dz-.117,b.w,.223);
        c.fillStyle=p.inlay;c.fillRect(b.x-b.w/2,b.z+dz-.051,b.w,.102);
      }
      continue;
    }
    for(let j=0;j<13;j++) {
      const v=2.31-j*.172;
      c.fillStyle='#110e2013';
      c.fillRect(b.x-b.w*.5-v,b.z-b.d*.5-v,b.w+2*v,b.d+2*v);
    }
    c.fillStyle='#0b0b14';
    c.fillRect(b.x-b.w*.5,b.z-b.d*.5,b.w,b.d);
  }
  for(const t of g.traps) {
    wash(t.x,t.z,t.r+1.6,'#f2451cba');
    sigil(c,t.x,t.z,t.r,'#f28248c9');
    grille(c,t.x,t.z,t.r*.568,true);
  }
  if(g.room==='sluice'||g.room==='kiln') {
    for(let z=9;z<58;z+=8)for(const x of [20,60])grille(c,x,z,.579,false);
  }
  // Static reflected pools cover the full cell block. The corresponding
  // three-dimensional lights can move between nearby sconces cheaply.
  if(g.room==='cells'||g.room==='sluice') {
    for(const z of [8,29,52])wash(40,z,8.3,'#29889b54');
  }
  for(const s of lights) {
    const x=s.x,z=s.z;
    const glow=p.ghost?p.mist:'#ff6824';
    wash(x,z,4.8*s.size,glow+'6a');
    wash(x,z,1.56*s.size,glow+'44');
    for(let i=0;i<29;i++) {
      const f=rand();
      c.fillStyle=glow+'33';
      c.fillRect(x+(rand()-.6)*(1+f),z+f*4.184,rand()*.69,.057);
    }
  }
  if(p.bridge)abyss(c,rand);
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=4;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(80,64),new THREE.MeshLambertMaterial({map:texture}));
  mesh.rotation.x=-Math.PI/2;
  mesh.position.set(40,-.025,32);
  mesh.name='prison-floor';mesh.receiveShadow=true;
  return mesh;
}
