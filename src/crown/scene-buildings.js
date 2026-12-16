import { lanternTower, vault } from './scene-env-masonry.js';
import { riverGate } from './scene-env-keep.js';
import { keep } from '../briarford-keep.js';
import { post, landmark } from './scene-landmarks.js';
import { captainSight } from './scene-env-sight.js';
import { protectSight } from '../briarford-clearance.js';
import { sides, TAU } from '../captains/sculpt.js';
import { Stonework, facing, house, granite, stone } from '../briarford-heraldry.js';
import { chalk, copper, deep, dusk, ember, flash, gold, ink, rock, sea, sash, sunstone, swept } from './scene-env-spires.js';
import { randomPaint } from './scene-ground.js';

function wall(b) {
  const a=new Stonework();
  const {w,d}=b;
  const r=d/2;
  a.course(0,0,w/2,r,.09,[[-.093,0,ink],[.42,.008,dusk],[.654,-.129,rock],
    [1.568,-.092,rock],[1.814,-.079,chalk],[1.94,.036,dusk],[2.123,.064,copper],
    [2.189,.059,gold],[2.238,.031,rock]]);
  const count=Math.max(2,Math.round(w/1.28));
  for(const side of sides) {
    for(let j=0;j<count;j++) {
      const x=w*((j+.5)/count-.5);
      const h=j===0||j===count-1?.711:.433;
      const k=w/count*.303;
      a.course(x,side*(r-.156),k,.221,.071,[[2.169,.047,dusk],[2.26,.066,rock],
        [2.154+h,-.032,rock],[2.217+h,.027,chalk],[2.288+h,.036,chalk]]);
      a.block(dusk,x,1.596,side*(r-.008),.299,.414,.296);
    }
    const x=side*(w*.5-.288);
    a.course(x,0,.24,r+.029,.068,[[.049,.132,dusk],[.518,.114,rock],[.701,.066,chalk],
      [1.583,0,rock],[1.84,.092,chalk],[1.928,.079,dusk]]);
  }
  if(w>=2.25)a.banner(facing(0,r+.075),2.193,1.236,1.866,house(b.side===1));
  return a.finish('river-rampart');
}

// The twin gate horns lean over an open arch. A cut gem on the pitched
// keystone faces the camera and ties the three approaches to Fen's sun.
function gate(b,light) {
  const a=new Stonework(), paint=house(b.side===1), w=b.w/2;
  vault(a,0,0,1.114,w-.568,1.398,.556,.802,dusk,chalk,11);
  a.course(0,0,w-.251,.764,.159,[[2.793,0,ink],[3.033,.046,deep],
    [3.159,.084,sea],[3.216,.097,copper],[3.346,.097,gold]]);
  a.course(0,0,2.239,.507,.183,[[3.318,.156,deep],[3.45,.143,sea],[3.577,-.141,deep]]);
  const seal=(x,y,z,c)=>[x,3.258+y*.623+z*.76,.617-y*.765+z*.624,c];
  const badge=Array.from({length:8},(_,i)=>seal(Math.sin(i*Math.PI/4)*.942,Math.cos(i*Math.PI/4)*.957,.103));
  a.facet(deep,badge,seal(0,0,.18));
  sunstone(a,(x,y,z,c)=>seal(x,y,z+.229,c),1.118);
  for(const side of sides) {
    const x=side*(w-.331);
    a.course(x,0,.643,.921,.115,[[-.141,.13,ink],[.296,.118,dusk],[.479,.033,chalk],
      [1.512,-.065,rock],[1.636,.031,copper],[1.783,.089,gold],[2.778,-.046,rock],
      [3.034,.061,chalk],[3.187,.207,ink],[3.381,.265,copper],[3.485,.227,flash]]);
    a.tube(dusk,[[x,1.254,.883,.172],[x,2.033,1.444,.172]],5);
    a.drum(x,1.451,[[1.917,.167,ink],[2.124,.163,dusk],[2.441,.371,copper],
      [2.543,.416,gold],[2.631,.349,ember]],7);
    swept(a,x,3.358,0,1.039,1.146,1.662,-side*.359,b.side===1?paint.cloth:sea);
    for(let j=0;j<5;j++) {
      const t=(j+.38)*Math.PI/12,u=side*(w-.526)*Math.cos(t),y=1.047+1.382*Math.sin(t);
      a.stack(ink,[[y-.242,.023,.023,-.13,u,gold],[y+.003,.135,.136,-.13,u,ink],
        [y+.421,.126,.127,-.13,u,dusk]],4);
    }
    sash(a,x-side*.79,3.523,.944,-side,1.026);
    light(x,1.451,2.64,.827);
  }
  return a.finish('sun-gate');
}

function tower(b,light) {
  const a=new Stonework();
  lanternTower(a,house(b.side===1),light);
  return a.finish('watchtower');
}

function ruin(b) {
  const a=new Stonework(), rand=randomPaint(b.id+4172);
  const n=Math.min(22,Math.ceil(b.w*b.d*1.6));
  for(let i=0;i<n;i++) {
    const x=(rand()-.5)*b.w, z=(rand()-.5)*b.d;
    a.block(i%2?granite:stone,x,-.014,z,.31+rand()*.43,rand()*.46,.24+rand()*.31,rand()*TAU);
  }
  return a.finish('breach');
}

export function ramparts(world,g,p,lights) {
  return g.structures.map(b=>{
    const lightsHere=[];
    const light=(x,z,y,size,smoke=false) => {
      const point={x:b.x+x,z:b.z+z,y,size,smoke};
      lightsHere.push(point);
      lights.push(point);
    };
    let mesh, height;
    switch(b.kind) {
      case 'keep':
        if(g.mission.kind==='hold'&&g.mission.id===1) {
          mesh=riverGate(light);
          height=8.71;
          break;
        }
        mesh=keep(b.side===1,true);
        mesh.scale.set((b.w-.32)/4.94,1.076,(b.d-.4)/4.86);
        for(const s of sides)light(2.73*s,2.47,4.73,.714);
        height=7.4;
        break;
      case 'wall':
        mesh=wall(b);height=2.65;break;
      case 'tower':
        mesh=tower(b,light);height=6.41;break;
      case 'gate':
        mesh=gate(b,light);height=4.72;break;
      case 'house':
        mesh=landmark(b,light,p.lot||g.mission.biome,p);
        height=5.67;
        break;
      default:
        mesh=post(b,p.standard);height=3.62;
    }
    protectSight(mesh);
    mesh.position.set(b.x,0,b.z);
    world.add(mesh);
    return {b,mesh,height,lights:lightsHere};
  });
}

export function updateRamparts(world, buildings, g, reduced) {
  for(const object of buildings) {
    const {b,mesh}=object;
    // The wall and roofs open just around the captain when passing behind
    // them, so that a click beyond a gate keeps the whole run legible.
    const h=g.hero;
    captainSight(mesh,h);
    if(!object.ruin && b.hp<=0 && b.kind!=='post') {
      object.ruin=ruin(b);
      object.ruin.position.copy(mesh.position);
      world.add(object.ruin);
      mesh.visible=false;
      for (const light of object.lights)light.off=true;
    }
    if(mesh.userData.flag) mesh.userData.flag.update(b.side===2 ? null : b.side,g.time,reduced);
  }
}
