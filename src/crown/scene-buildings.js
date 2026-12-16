import { lanternTower, vault } from './scene-env-masonry.js';
import { riverGate } from './scene-env-keep.js';
import { keep } from '../briarford-keep.js';
import { post, landmark } from './scene-landmarks.js';
import { protectSight } from '../briarford-clearance.js';
import { shade, sides, TAU } from '../captains/sculpt.js';
import { Stonework, facing, house, granite, stone, cut, iron, oak, brass, gold } from '../briarford-heraldry.js';
import { randomPaint } from './scene-ground.js';

const amber=shade(0xffbc59,2.2);


function crenellations(a,width,depth,base) {
  const count=Math.max(2,Math.round(width/.96));
  for(const side of sides) {
    for(let j=0;j<count;j++) {
      const x=width*((j+.5)/count-.5);
      const h=(j>0&&j<count-1?.294:.581)+.036*Math.sin(2.3*j);
      a.block(stone,x,base,side*depth,.56,h,.364);
      a.block(cut,x,base+h-.039,side*depth,.617,.112,.439);
      a.block(granite,x,base-.379,side*(depth+.166),.294,.374,.266);
    }
  }
}

function wall(b) {
  const a=new Stonework();
  const {w,d}=b;
  const r=d/2;
  a.course(0,0,w/2,r,.03,[[-.08,0,granite],[.46,0,stone],[.7,-.14,stone],
    [1.87,-.14,stone],[1.95,0,granite],[2.12,0,cut],[2.18,0,granite]]);
  const n=Math.max(2,Math.ceil(w/.9));
  const rand=randomPaint(6221+b.id);
  for(let i=0;i<n;i++) {
    const x=-w/2+w/n*(i+.5);
    a.block(0x83776c,x,2.18,0,w/n-.018,.056,1.17,0,.018);
    for(let row=0;row<4;row++) {
      const c=shade(row===0?granite:stone,.754+rand()*.39);
      a.block(c,x,.57+row*.319,r-.14,w/n-.018,.307,.09+rand()*.164,0,.034);
    }
  }
  for(const s of sides) {
    const x=s*(w*.5-.218);
    a.course(x,0,.198,r+.009,.055,[[.1,.121,granite],[.47,.117,stone],[.713,.037,cut],
      [1.69,0,stone],[1.86,.07,cut],[1.97,.07,granite]]);
  }
  crenellations(a,w,r-.131,2.18);
  if(w>=2.25) a.banner(facing(0,r+.015),2.116,1.02,1.68,house(b.side===1));
  return a.finish('river-rampart');
}

// An emerald sash is tied around each winch. The brass relief on the
// counterweight bears the little branching tree from the siege panels.
function winch(a,s,sash) {
  const x=1.46*s;
  for(const dx of [-.352,.352]) {
    a.block(oak,x+dx,3.25,0,.16,.615,.58);
    a.block(brass,x+dx,3.84,0,.191,.082,.64);
  }
  a.tube(oak,[[x-.58,3.72,0,.137],[x+.58,3.72,0,.137]]);
  for(const dx of [-.247,-.119,.006,.128,.25]) {
    a.tube(dx===.006?gold:0xc68b52,[[x+dx-.061,3.72,0,.251],[x+dx+.061,3.72,0,.251]],9);
  }
  const knot=x+.465*s;
  a.tube(gold,[[knot,3.72,-.21,.082],[knot,3.72,.443,.091]]);
  a.patch(sash,[[0,3.78,.29,.076],[.02,3.46,.74,.154],[-.015,3.14,.98,.139],
    [.09,2.66,1.077,.163],[.22,2.31,1.207,.08]].map(([dx,y,z,w])=>
    [[knot+s*dx-w,y,z,shade(sash,.73)],[knot+s*dx+w,y+.04,z,shade(sash,1.5)]]));
}

function treeSeal(a,paint) {
  const relief=shade(gold,2.1);
  const at=facing(0,1.178);
  a.facet(brass,[at(-.62,3.45,0),at(.62,3.45,0),at(.56,2.74,0),
    at(0,2.34,0),at(-.56,2.74,0)],at(0,2.94,.06));
  a.facet(paint.shadow,[at(-.55,3.38,.07),at(.55,3.38,.07),at(.49,2.781,.07),
    at(0,2.431,.07),at(-.49,2.781,.07)],at(0,2.94,.09));
  a.triangle(relief,at(-.072,2.622,.11),at(.072,2.622,.11),at(0,3.36,.11));
  for(const s of sides) {
    for(const [y,w,h] of [[2.72,.283,-.114],[2.834,.458,.195],[2.988,.311,.252]]) {
      a.triangle(relief,at(0,y-.036,.109),at(0,y+.045,.109),at(s*w,y+h,.109));
      a.triangle(relief,at(s*w*.63,y+h*.57,.109),at(s*w*.72,y+h*.74,.109),
        at(s*w*.68,y+h*1.28,.109));
    }
  }
}

function gate(b,light) {
  const paint=house(b.side===1), a=new Stonework();
  const w=b.w/2;
  // Open arch, raised portcullis, paired brass winches. The opening
  // deliberately remains clear for friendly movement in both directions.
  const r=w-.55;
  vault(a,0,0,1.21,r,1.21,.469,.87,granite,cut,15);
  for(const s of sides) {
    const x=(w-.34)*s;
    a.course(x,0,.46,.96,.124,[[-.11,.124,iron],[.36,.09,granite],[.48,.04,cut],
      [1.85,0,stone],[2,.077,gold],[2.11,.077,granite],[2.52,.098,stone],
      [2.67,.15,cut],[2.82,.15,granite],[3.09,.17,paint.roof],[3.24,.17,gold]]);
    a.drum(x,0,[[3.25,.398,brass],[3.31,.394,gold],[3.456,.243,iron],
      [3.67,.371,iron],[3.74,.375,gold],[3.8,.325,amber]]);
    for(let i=0;i<6;i++) {
      const t=i*TAU/6,u=Math.sin(t),v=Math.cos(t);
      a.tube(brass,[[x+.266*u,3.44,.266*v,.046],[x+.461*u,3.953,.461*v,.022]],4);
    }
    a.banner(facing(x,.996),2.859,.818,1.989,paint);
    winch(a,s,b.side===1?paint.cloth:0x43d88f);
    light(x,0,3.79,.93);
    for(let j=0;j<5;j++) {
      const t=(j+.51)*Math.PI/12;
      a.stack(iron,[[1.27+Math.sin(t)*1.15-.317,.012,.012,-.11,s*r*Math.cos(t),gold],
        [1.25+Math.sin(t)*1.1,.097,.097,-.11,s*r*Math.cos(t),iron],
        [1.71+Math.sin(t)*1.06,.097,.097,-.11,s*r*Math.cos(t),iron]],4);
    }
    for(let j=0;j<3;j++) a.block(oak,(j+.5)*s*w/3,2.74,0,w/3-.022,.42,1.39);
  }
  a.block(gold,0,3.11,0,b.w-.4,.144,1.56);
  a.block(paint.shadow,0,3.25,0,b.w-.4,.065,1.44);
  a.block(paint.cloth,0,3.32,0,b.w-.4,.028,.903);
  a.drum(0,0,[[3.32,.712,iron],[3.45,.721,gold],[3.509,.647,paint.shadow]]);
  for(let i=0;i<8;i++) {
    const t=i*TAU/8, u=Math.sin(t), v=Math.cos(t);
    const w=i%2?.465:.664;
    a.triangle(gold,[u*.126-v*.122,3.516,v*.126+u*.122],[w*u,3.519,w*v],
      [u*.126+v*.122,3.516,v*.126-u*.122]);
  }
  a.drum(0,0,[[3.513,.218,brass],[3.581,.182,gold],[3.679,.123,amber]]);
  treeSeal(a,paint);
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
          height=8.64;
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
        mesh=tower(b,light);height=6.2;break;
      case 'gate':
        mesh=gate(b,light);height=3.72;break;
      case 'house':
        mesh=landmark(b,light,p.lot||g.mission.biome,p);
        height=6.46;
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
    mesh.userData.keepViewer.set(h.x,1.08,h.z,h.hp>0?1:0);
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
