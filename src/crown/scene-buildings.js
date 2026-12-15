import { keep } from '../briarford-keep.js';
import { pennant } from '../briarford-pennant.js';
import { protectSight } from '../briarford-clearance.js';
import { shade, sides, TAU } from '../captains/sculpt.js';
import { Stonework, facing, house, granite, stone, cut, iron, oak, brass, gold, sun } from '../briarford-heraldry.js';
import { randomPaint } from './scene-ground.js';

const amber=shade(0xffbc59,2.2);
const dark=0x3b3647;

function crenellations(a,width,depth,base) {
  const count=Math.max(2,Math.round(width/.96));
  for(const side of sides) {
    for(let j=0;j<count;j++) {
      const x=width*((j+.5)/count-.5);
      a.block(stone,x,base,side*depth,.58,.44,.36);
      a.block(cut,x,base+.39,side*depth,.64,.12,.42);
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
  for(let i=0;i<n;i++) {
    const x=-w/2+w/n*(i+.5);
    a.block(0x83776c,x,2.18,0,w/n-.018,.056,1.17,0,.018);
    for(let row=0;row<4;row++) {
      a.block((i+row)%3===0?0x837672:0xaa9075,x,.57+row*.319,r-.14,w/n-.018,.307,.14,0,.021);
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
  const at=facing(0,.919);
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
  const arc=(v,up,y,c)=>[r*Math.cos(v),1.21+1.21*Math.sin(v)+up,y,c];
  const section=(t)=>[arc(t,0,-.87,iron),arc(t,0,.87,granite),arc(t,.469,.87,stone),arc(t,.469,-.87,cut)];
  for(let i=0;i<15;i++) {
    const t=i*Math.PI/15+.004;
    a.patch(stone,[section(t),section(t+Math.PI/15-.008)],{closed:true,caps:true,flat:true});
  }
  for(const s of sides) {
    const x=(w-.34)*s;
    a.course(x,0,.46,.96,.124,[[-.11,.124,iron],[.36,.09,granite],[.48,.04,cut],
      [1.85,0,stone],[2,.077,gold],[2.11,.077,granite],[2.52,.098,stone],
      [2.67,.15,cut],[2.82,.15,granite],[3.09,.17,paint.roof],[3.24,.17,gold]]);
    a.drum(x,0,[[3.25,.238,brass],[3.67,.371,iron],[3.74,.375,gold],[3.8,.325,amber]]);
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
  a.drum(0,0,[[3.32,.712,iron],[3.45,.721,gold],[3.509,.66,paint.cloth]]);
  treeSeal(a,paint);
  return a.finish('sun-gate');
}

function tower(b,light) {
  const a=new Stonework(), paint=house(b.side===1);
  a.drum(0,0,[[-.14,1.496,dark],[.183,1.49,stone],[.312,1.48,cut],[.77,1.29,stone],
    [.90,1.31,cut],[.98,1.23,granite],[3.09,1.13,stone],[3.22,1.17,sun],[3.26,1.26,iron],
    [3.52,1.489,stone],[3.61,1.51,cut],[3.71,1.51,brass],[3.79,1.44,granite]]);
  for(let i=0;i<8;i++) {
    const angle=i*TAU/8;
    const x=Math.sin(angle)*1.27,z=Math.cos(angle)*1.27;
    const at=facing(0,0,angle,1.204);
    if(i%2===0)a.banner(at,3.044,1.09,1.842,paint);
    else a.window(at,1.56,.32,1.16);
    a.block(stone,x,3.754,z,.726,i%2?.6:.818,.42,-angle);
    a.block(i%2?cut:gold,x,i%2?4.31:4.55,z,.791,.124,.491,-angle);
  }
  a.drum(0,0,[[3.78,.992,iron],[3.89,.93,cut],[4.04,.734,granite],[4.29,.447,brass],
    [4.71,.62,iron],[4.81,.62,gold],[4.84,.47,amber]]);
  light(0,0,4.847,1.46);
  return a.finish('watchtower');
}

// Houses are impassable footprints from the mission, never decorations
// on a troop route. Each tenement has a lit dormer and a steep slate roof.
function tenement(b,light,burning) {
  const a=new Stonework(), w=b.w/2, d=b.d/2;
  const roof=house(b.side===1), east=b.x<40?1:-1;
  const slate=shade(roof.roof,.69+.13*(b.id%5));
  a.course(0,0,w-.16,d-.13,.08,[[-.11,.12,granite],[.54,.081,stone],[.69,0,oak],
    [1.84,0,cut],[1.97,.093,oak],[3,.093,stone],[3.136,.11,brass]]);
  a.block(dark,0,.161,d-.076,.728,1.736,.131);
  for(let i=0;i<3;i++) a.block(stone,0,.065*i,d+.21-.071*i,1.13-i*.09,.077,.45-i*.071);
  for (const s of sides) {
    for(const x of [.612,w-.104])a.block(oak,s*x,.48,d-.123,.139,2.56,.179);
    for(const x of [.197,.572])a.window(facing(s*x*w,d),2.16,.4,.611);
    a.window(facing(s*(w-.16),d-.124),.9,.31,.734);
    a.block(oak,0,3.072,s*(d+.018),w*2+.317,.183,.26);
  }
  for(let i=0;i<7;i++) {
    const h=3.184+i*.228;
    const r=(7-i)/7;
    a.course(0,0,w*(.43+.57*r),d*r,.05,[[h,.186,roof.slate],[h+.057,.168,slate],
      [h+.26,.019,shade(slate,.78+.12*i),-.055]]);
  }
  a.block(brass,0,4.793,0,w*1.07,.137,.188);
  // Projected bays alternate with stair towers, breaking the roofline
  // from the high camera while keeping to each blocked building lot.
  for(const side of sides) {
    const x=w*.474*side;
    a.block(cut,x,3.02,d*.764,.63,.86,.526);
    a.window(facing(x,d*.764+.264),3.25,.382,.61);
    a.course(x,d*.764,.395,.398,.031,[[3.813,0,oak],[3.89,.01,gold],[4.25,-.365,slate,0]]);
  }
  const x=east*(w-.469);
  a.drum(x,-.838,[[1.82,.473,oak],[3.56,.498,stone],[3.8,.623,brass],
    [4.036,.629,granite],[4.121,.664,cut],[4.218,.731,roof.slate],[4.42,.644,slate],
    [4.75,.4,roof.slate],[4.856,.442,slate],[5.52,.055,roof.roof],[5.827,.013,gold]]);
  for(const t of [-.783,0,.783])a.window(facing(x,-.838,t,.494),2.97,.314,.572);
  const chimney=-.742*east;
  a.block(granite,chimney,3.836,-.312,.386,1.474,.4);
  a.block(cut,chimney,5.183,-.312,.49,.18,.512);
  const scorched=burning && (b.z>45 || b.x<40);
  light(chimney,-.312,5.42,scorched?1.782:.326,scorched);
  if(burning) {
    light(.764*east,.686,4.12,b.z<50?1.359:.812,scorched);
    if(b.x>40 && b.z>45)light(.139*east,-.079,4.861,1.266);
  }
  return a.finish('tenement');
}

// Each obstructed lot gets its silhouette from the region. Sizes matter
// here: the player must be able to skirt a lot by sight, even at speed.
function landmark(b,light,biome,p) {
  if(biome==='city')return tenement(b,light,p.fire);
  const a=new Stonework(), rand=randomPaint(b.id*68271);
  const r=b.w*.5;
  if(biome==='wood' || biome==='vale') {
    const wood=biome==='wood';
    for(let i=0;i<7;i++) {
      const x=r*(rand()-.5)*1.5,z=(rand()-.5)*1.8;
      a.rock(rand,x,-.14,z,.49+rand()*.48,.85+rand(),.67,granite,0x629557);
    }
    for(const side of sides) {
      const x=side*r*.49,z=side*.283;
      const h=side<0?4.265:3.147;
      a.stack(oak,[[-.25,.46,.45,z,x],[1.15,.259,.28,z,x],[h,.093,.098,z,x]]);
      for(let j=0;j<3;j++) {
        const tint=shade(p.leaf,.64+rand()*.41);
        const u=1.25-j*.18, y=h*(.41+.218*j);
        if(wood) {
          a.stack(tint,[[y,u,u,z,x,shade(tint,.47)],[y+.24,u*.91,u*.91,z,x,tint],
            [y+h*.473,.044,.041,z,x,shade(tint,1.5)]],9,{flat:true});
        } else a.rock(rand,x+rand()-.5,y,z,u,1.26,u,tint);
      }
    }
    if(!wood) {
      a.course(0,.46,.461,.38,.09,[[.074,.189,stone],[2.63,0,granite],[3.14,-.18,stone],[3.27,-.249,gold]]);
      a.crest(facing(0,.833),2.26,.38,.05);
    }
  } else if(biome==='market') {
    const cloth=b.id%3===2?0x128591:0xb82f4f;
    for(const x of [-r+.23,0,r-.23]) for(const z of [-1.231,1.231]) {
      a.drum(x,z,[[-.13,.149,iron],[1.852,.094,oak],[2.183,.057,brass]]);
    }
    a.course(0,-.345,r-.182,.91,.085,[[.031,0,oak],[1.99,0,shade(cloth,.48)]]);
    a.block(oak,0,.083,.79,b.w-.12,.86,.761);
    for(let i=0;i<9;i++) {
      const x=(i-4)*b.w/9,u=b.w/18;
      const c=i%2?cloth:0xffce78;
      a.patch(c,[[1.887,1.312],[2.246,1.38],[2.576,.55],[3.354,0],[2.576,-.55],
        [2.246,-1.351],[1.887,-1.313]].map(([y,z])=>[[x-u,y,z,shade(c,.823)],[x+u,y,z,c]]));
      a.triangle(c,[x-u,1.89,1.311],[x+u,1.89,1.311],[x,1.689,1.314]);
      a.drum(x,.892,[[.851,.12,oak],[1.14,.157,brass],[1.153,.123,cloth],[1.184+rand()*.14,.037,0xf9ae52]],6);
    }
    a.block(brass,0,3.348,0,b.w+.214,.085,.094);
  } else {
    const charcoal=biome==='ash';
    for(const s of sides) {
      const x=s*(r-.464);
      a.course(x,0,.301,.468,.092,[[-.08,.167,granite],[.381,.164,stone],
        [.637,0,cut],[2.774,0,charcoal?granite:stone],[2.863,.092,gold],[2.986,.12,cut]]);
      if(charcoal) {
        a.rock(rand,x,.016,.55,.481,1.571,.552,dark);
        a.drum(x,0,[[2.986,.271,iron],[3.47,.426,brass],[3.493,.386,amber]]);
        light(x,0,3.47,.92,true);
      } else a.window(facing(x,.466),1.234,.396,1.181);
    }
    if(!charcoal) {
      a.course(0,0,r,.679,.136,[[2.99,.072,cut],[3.312,0,stone],[3.376,.022,gold],[4.21,-r+.231,cut,-.169]]);
      a.crest(facing(0,.694),3.446,.412,.057);
    }
    a.drum(0,0,[[0,1.29,granite],[.28,1.217,stone],[.4,.923,iron],[.63,.617,gold],
      [.792,.481,stone],[1.371,.661,brass],[1.482,.67,amber]]);
    light(0,0,1.493,charcoal?1.406:.751,charcoal);
  }
  return a.finish(biome+'-landmark');
}

function post(b) {
  const a=new Stonework();
  a.drum(0,0,[[-.07,1.059,granite],[.146,1.008,stone],[.189,.71,brass],[.49,.402,stone],[.56,.472,gold]]);
  a.drum(0,0,[[.46,.12,oak],[3.357,.097,oak],[3.4,.104,brass],[3.79,.026,sun]]);
  const mesh=a.finish('relay-pennon'), flag=pennant(b.id%3);
  flag.mesh.position.y=2.625;
  flag.mesh.scale.setScalar(.85);
  mesh.add(flag.mesh);
  mesh.userData.flag=flag;
  return mesh;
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
        mesh=keep(b.side===1,true);
        mesh.scale.set((b.w-.32)/4.94,1.076,(b.d-.4)/4.86);
        for(const s of sides)light(2.73*s,2.47,4.73,.714);
        height=7.4;
        break;
      case 'wall':
        mesh=wall(b);height=2.65;break;
      case 'tower':
        mesh=tower(b,light);height=5.1;break;
      case 'gate':
        mesh=gate(b,light);height=3.72;break;
      case 'house':
        mesh=landmark(b,light,g.mission.biome,p);
        height=5.46;
        break;
      default:
        mesh=post(b);height=3.62;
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
