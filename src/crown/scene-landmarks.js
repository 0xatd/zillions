import { pennant } from '../briarford-pennant.js';
import { shade, sides, TAU } from '../captains/sculpt.js';
import { Stonework, facing, house, granite, stone, cut, iron, oak, brass, gold, sun } from '../briarford-heraldry.js';
import { randomPaint } from './scene-ground.js';

const amber=shade(0xffbc59,2.2);
const dark=0x3b3647;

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

export function bronzeBell(a,y,size) {
  const profile=[[0,.54,iron],[.058,.63,brass],[.117,.619,gold],[.159,.534,brass],
    [.41,.434,brass],[.764,.361,gold],[.86,.25,brass],[.92,.076,gold],[1.13,.05,iron]];
  a.drum(0,0,profile.map(([h,r,c])=>[y+h*size,r*size,c]),12);
  a.drum(0,0,[[y-.176*size,.071*size,iron],[y-.096*size,.096*size,brass],[y,.043*size,gold]]);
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
