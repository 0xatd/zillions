import { tenement } from './scene-env-houses.js';
import { pennant } from '../briarford-pennant.js';
import { blend, shade, sides, TAU } from '../captains/sculpt.js';
import { Stonework, facing, house, granite, stone, cut, iron, oak, brass, gold, sun } from '../briarford-heraldry.js';
import { randomPaint } from './scene-ground.js';

import { copper, gold as gilt, flash } from './scene-env-spires.js';

const amber=shade(0xffbc59,2.2);
const dark=0x3b3647;

export function bronzeBell(a,y,size,z=0,angle=0) {
  const ca=Math.cos(angle),sa=Math.sin(angle);
  const tilt=(x,h,v,c)=>[x*size,y+(1+(h-1)*ca+v*sa)*size,z+(v*ca-(h-1)*sa)*size,c];
  const rim=(h,r,c)=>Array.from({length:10},(_,j)=>{
    const t=TAU*j/10;
    const highlight=Math.max(0,Math.cos(t+.742))**12;
    const side=shade(c,.531+.791*Math.cos(t+.37)**2);
    return tilt(Math.sin(t)*r,h,Math.cos(t)*r,blend(side,flash,.429*highlight));
  });
  a.patch(gold,[
    rim(.061,.169,iron),rim(-.012,.51,0x602242),rim(.001,.669,gilt),
    rim(.085,.641,flash),rim(.116,.573,copper),rim(.235,.51,gilt),
    rim(.297,.517,flash),rim(.329,.473,copper),rim(.695,.343,0xff9226),
    rim(.717,.413,copper),rim(.778,.406,flash),rim(.858,.312,gilt),rim(.941,.142,copper),
  ],{closed:true,caps:true,flat:true});
  const at=(h,w)=>[...tilt(0,h,0).slice(0,3),size*w];
  a.tube(iron,[at(.861,.114),at(1.106,.052)],6);
  a.tube(copper,[at(.087,.065),at(-.163,.06)],6);
  a.oval(gilt,...at(-.177,.104),.119*size,.103*size,7,4);
}

// The old city's bells recur on the standards, ruined arcades and the
// final ferry wagon. The timber frame is reused for the workers' platforms.
function arcade(a,light,r,lot) {
  const scaffolding=lot==='scaffold';
  for(const s of sides) {
    const x=s*(r-.26);
    if(scaffolding) {
      for(const z of [-1,1])a.drum(x,z,[[-.1,.154,iron],[3.58,.116,oak],[3.71,.132,brass]],6);
      for(const z of [-.98,.98])a.tube(oak,[[x,.21,z,.077],[-x,3.13,z,.083]]);
      for(const y of [1.38,2.99]) for(let j=0;j<6;j++)
        a.block(j%2?oak:0xb5784c,x*.46,y,(j-2.5)*.41,r+.344,.126,.391);
    } else {
      a.course(x,0,.231,.643,.092,[[-.07,.125,granite],[.312,.116,stone],[.563,0,cut],
        [2.829,0,granite],[3.014,.131,stone],[3.19,.127,gold]]);
      a.window(facing(x,.649),1.057,.369,1.213);
    }
  }
  if(scaffolding) {
    a.block(stone,0,.012,0,r,.56,1.411);
    a.block(cut,-.19,.579,-.08,r-.39,.226,1.21);
    a.block(0x0e9aa2,0,2.527,1.078,1.17,.558,.039);
    a.crest(facing(0,1.094),2.81,.262,.018);
    return;
  }
  a.course(0,0,r,.739,.097,[[3.186,.167,stone],[3.416,.078,cut],[3.571,.078,brass],
    [3.65,.121,iron],[4.746,-r+.14,house(false).roof,-.067]]);
  a.crest(facing(0,.748),3.827,.331,.099);
  if(lot==='belfry') {
    bronzeBell(a,1.137,1.908);
    a.drum(0,0,[[-.1,.688,granite],[.314,.63,iron],[.416,.62,amber]]);
    light(0,.14,.45,.371);
  } else {
    a.block(oak,0,.036,-.167,r*2-.523,3.18,.786);
    for(let j=0;j<5;j++) {
      a.block(brass,0,.15+j*.591,.357,2*r-.586,.106,.434);
      for(let i=-5;i<=5;i++) {
        const c=[0x2f536b,0x99482f,0x883648,0xbfaa70][(i+j+8)%4];
        a.block(c,(r-.461)*i/5,.259+j*.591,.363,(r-.638)*.2,.383+.081*Math.cos(i*j+.71),.273);
      }
    }
    light(.537,.509,3.86,1.513,true);
  }
}

// Each obstructed lot gets its silhouette from the region. Sizes matter
// here: the player must be able to skirt a lot by sight, even at speed.
export function landmark(b,light,biome,p) {
  if(biome==='city')return tenement(b,light,p.fire);
  const a=new Stonework(), rand=randomPaint(b.id*68271);
  const r=b.w*.5;
  if(['archive','scaffold','belfry'].includes(biome)) {
    arcade(a,light,r,biome);
  } else if(['wood','vale','birch','orchard'].includes(biome)) {
    const wood=biome==='wood'||biome==='birch';
    for(let i=0;i<7;i++) {
      const x=r*(rand()-.5)*1.5,z=(rand()-.5)*1.8;
      a.rock(rand,x,-.14,z,.49+rand()*.48,.85+rand(),.67,granite,0x629557);
    }
    for(const side of sides) {
      const x=side*r*.49,z=side*.283;
      const h=side<0?4.265:3.147;
      a.stack(biome==='birch'?cut:oak,[[-.25,.46,.45,z,x],[1.15,.259,.28,z,x],[h,.093,.098,z,x]]);
      if(biome==='birch')for(let i=0;i<4;i++) {
        const y=.36+.348*i;
        a.block(granite,x+i*.061-.081,y,z+.248,.163,.057,.049);
      }
      for(let j=0;j<3;j++) {
        const tint=shade(p.leaf,.64+rand()*.41);
        const u=1.25-j*.18, y=h*(.41+.218*j);
        if(wood) {
          a.stack(tint,[[y,u,u,z,x,shade(tint,.47)],[y+.24,u*.91,u*.91,z,x,tint],
            [y+h*.473,.044,.041,z,x,shade(tint,1.5)]],9,{flat:true});
        } else a.rock(rand,x+rand()-.5,y,z,u,1.26,u,tint);
      }
    }
    if(biome==='orchard') {
      for(let i=0;i<30;i++) {
        const t=rand()*TAU, h=rand()<.217?.079:1.75+rand()*1.277;
        const x=(rand()-.5)*2.82,z=.853+.384*Math.sin(t);
        a.oval(i%3?0xce4323:0xffed68,x,h,z,.131,.157,.141,5,3);
      }
    }
    if(biome==='vale') {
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

export function post(b,standard) {
  const a=new Stonework();
  a.drum(0,0,[[-.07,1.059,granite],[.146,1.008,stone],[.189,.71,brass],[.49,.402,stone],[.56,.472,gold]]);
  a.drum(0,0,[[.46,.12,oak],[3.357,.097,oak],[3.4,.104,brass],[3.79,.026,sun]]);
  if(standard==='wheel') {
    const ring=Array.from({length:21},(_,i)=>[Math.sin(TAU*i/20)*.83,1.46+.83*Math.cos(TAU*i/20),.328,.084]);
    a.tube(brass,ring);
    for(let i=0;i<8;i++) {
      const x=Math.sin(i*TAU/8),y=Math.cos(i*TAU/8);
      a.tube(iron,[[0,1.46,.328,.056],[x*.8,1.46+y*.8,.328,.057],[x,1.46+y,.328,.077,.077,gold]]);
    }
    a.tube(gold,[[0,1.46,.14,.178],[0,1.46,.481,.199]]);
  }
  if(standard==='lantern') {
    a.drum(0,0,[[.799,.31,iron],[1.103,.458,brass],[1.147,.377,amber],[1.831,.377,amber],[1.859,.41,iron],[2.19,.141,brass]],6);
  }
  if(standard==='bell')bronzeBell(a,.871,1.245);
  if(standard==='scales') {
    a.block(gold,0,1.846,0,2.5,.136,.146);
    for(const x of [-1,1]) {
      for(const s of sides)a.tube(brass,[[x,1.871,0,.047],[x+s*.411,1.026,0,.034]]);
      a.drum(x,0,[[.843,.152,iron],[1.008,.444,brass],[1.063,.446,gold]]);
    }
  }
  const mesh=a.finish('relay-pennon'), flag=pennant(b.id%3);
  flag.mesh.position.y=2.625;
  flag.mesh.scale.setScalar(.85);
  mesh.add(flag.mesh);
  mesh.userData.flag=flag;
  return mesh;
}
