import { vault } from './scene-env-masonry.js';
import { Stonework, facing, granite, iron, brass, gold, oak } from '../briarford-heraldry.js';
import { shade, TAU, sides } from '../captains/sculpt.js';
import { bronzeBell } from './scene-landmarks.js';
import { randomPaint } from './scene-ground.js';
import { roof } from './scene-prison-sites.js';

const soot=0x191a25, steel=0x555668;
const fire=shade(0xff883e,2.4);

// Catenaries hang in the plane of the wall. Every other link turns on
// its long axis, so the silhouette changes as the arch falls away.
function chain(a,x,y,z,width,drop) {
  const n=Math.max(5,Math.ceil(width/.279));
  for(let i=0;i<=n;i++) {
    const u=i/n,h=y-4*drop*u*(1-u),slope=4*drop*(2*u-1)/width;
    const r=.101+.082*Math.abs(slope);
    const ring=Array.from({length:9},(_,j)=>{
      const t=TAU*j/8,dx=.154*Math.cos(t);
      return [x+width*u+dx,h+slope*dx+(i%2?r:.037)*Math.sin(t),z+(i%2?.037:.118)*Math.sin(t),.033];
    });
    a.tube(i%2?steel:iron,ring,4);
  }
}

function sconce(a,x,z,y,p,light,size=1) {
  a.tube(iron,[[x,y-.68,z-.317,.078],[x,y-.247,z,.093]]);
  a.drum(x,z,[[y-.424,.128,iron],[y-.167,.263,brass],[y-.126,.299,iron],
    [y-.056,.317,gold],[y,.311,p.ghost?shade(p.accent,1.8):fire]],7);
  for(let i=0;i<5;i++) {
    const u=Math.sin(i*TAU/5),v=Math.cos(i*TAU/5);
    a.tube(iron,[[x+.187*u,y-.282,z+.187*v,.043],[x+.341*u,y+.162,z+.341*v,.019]],4);
  }
  light(x,z,y,size);
}

function pier(a,x,z,h,p,w=.41) {
  a.course(x,z,w,w,.079,[[-.191,.174,soot],[.265,.154,p.stone],[.427,.14,granite],
    [.561,.027,p.dark],[.637,.027,p.stone],[h-.496,0,p.stone],[h-.43,.081,iron],
    [h-.365,.094,brass],[h-.254,.09,p.dark],[h-.12,.166,p.stone],[h,.133,granite]]);
  a.block(iron,x,.715,z+w,.181,h-1.55,.063);
  for(const y of [.837,h-.942])a.drum(x,z+w,[[y,.094,brass],[y+.092,.091,steel]],5);
}

function bars(a,left,right,z,y,h,spacing,rise=0) {
  const count=Math.ceil((right-left)/spacing);
  for(let j=0;j<count;j++) {
    const x=left+(j+.5)*(right-left)/count;
    const crown=h+rise*Math.sqrt(1-(2*(x-left)/(right-left)-1)**2);
    a.drum(x,z,[[y,.099,soot],[y+.216,.057,iron],[crown-.312,.064,steel],[crown,.093,iron]],5);
  }
  for(const v of [y+.311,h-.473])a.block(steel,(left+right)/2,v,z+.035,right-left,.113,.127);
}

// The tie on the wake-up grille is the scrap Fen kept after Highmere.
// It belongs to the barred wall so it shares the captain's cutaway.
function greenTie(a,x,y) {
  const silk=shade(0x5bef5a,3.58), fold=0x1aa86a, edge=0xdcfca4;
  a.tube(fold,[[x-.168,y+.066,.091,.127],[x,y+.028,-.143,.134],
    [x+.146,y-.037,.077,.125],[x,y-.081,.142,.126],[x-.162,y-.049,.039,.114]],6);
  a.oval(silk,x,y,-.213,.225,.192,.147,6,4);
  // One folded end is snagged over the coping.
  a.patch(silk,[[0,0,-.243],[.051,.414,-.308],[.148,.638,-.157],[.298,.654,.206],
    [.457,.428,.334]].map(([u,h,z])=>[
    [x+u-.151,y+h,z,fold],[x+u,y+h+.05,z-.041,silk],[x+u+.143,y+h,z,edge]]));
  for(const s of sides) {
    a.patch(silk,[[0,0,-.216,.081],[.117,-.161,-.321,.149],
      [.283,-.407,-.329,.179],[.497,-.769,-.441,.16],
      [.321,s<0?-1.037:-1.327,-.473,.104]].map(([u,h,z,w])=>{
        const v=x+s*u+h*.209;
        return [[v-w,y+h,z,fold],[v,y+h+.05,z-.072,silk],[v+w,y+h-.068,z,edge]];
      }));
  }
}

export function cellCage(p,light) {
  const a=new Stonework();
  a.course(0,0,1.46,1.831,.14,[[-.13,.07,soot],[.26,.072,p.stone],
    [.346,.03,brass],[.491,0,iron],[.557,-.066,p.stone]]);
  for(const s of sides) {
    bars(a,-1.252,1.252,s*1.591,.464,2.953,.301,.634);
    for(let i=-4;i<=4;i++)a.drum(s*1.238,i*.333,[[.557,.068,steel],[2.944,.073,iron]],5);
    for(const z of [-1.58,1.58]) {
      a.course(s*1.247,z,.123,.129,.073,[[.374,.074,brass],[.776,.028,steel],
        [2.679,.007,iron],[2.816,.071,brass],[3.027,.073,iron]]);
    }
  }
  for(const z of [-1.571,0,1.571]) {
    vault(a,0,z,2.895,1.252,.633,.164,.142,iron,brass,9);
  }
  for(let i=1;i<=9;i++) {
    const t=Math.PI*i/10;
    a.block(i===5?brass:steel,1.317*Math.cos(t),2.92+.627*Math.sin(t),0,.133,.109,3.276);
  }
  a.drum(0,0,[[3.523,.162,steel],[3.757,.266,brass],[3.793,.245,iron]],8);
  a.tube(iron,Array.from({length:11},(_,i)=>[.279*Math.cos(i*TAU/10),4.031+.305*Math.sin(i*TAU/10),0,.069]));
  chain(a,-1.197,2.88,1.871,2.393,.774);
  a.block(oak,0,1.527,1.73,.591,.627,.169);
  a.block(gold,0,1.568,1.824,.532,.537,.067);
  a.block(soot,0,1.674,1.866,.118,.259,.037);
  for(let i=0;i<7;i++) {
    a.block(i%2?oak:brass,Math.sin(i*3)*.593,.553,.644*Math.cos(i),.191,.067,.859,i*.617);
  }
  for(const s of sides)for(const z of [-1.584,1.584]) {
    a.drum(s*1.271,z,[[2.804,.172,brass],[3.079,.211,iron],[3.137,.171,gold],[3.374,.029,brass]],6);
  }
  chain(a,-1.246,3.378,.156,1.134,.624);
  sconce(a,1.187,1.83,2.692,p,light,1.104);
  return {mesh:a.finish('hanging-cage'),height:4.4};
}

function ribs(a,width,depth,height,p,rand) {
  const count=Math.max(2,Math.ceil(width/1.042));
  const n=Math.ceil(height/.584);
  a.block(p.dark,0,-.173,0,width,height+.024,depth);
  for(let row=0;row<n;row++) {
    const y=row*height/n,w=width/count;
    for(let k=0;k<=count;k++) {
      const x0=Math.max(-width/2,-width/2+w*(k-(row%2)*.5));
      const x1=Math.min(width/2,-width/2+w*(k+1-(row%2)*.5));
      if(x1-x0<.03)continue;
      const tint=shade(p.stone,.618+.522*rand());
      a.block(tint,(x0+x1)*.5,y,depth*.5,x1-x0-.026,height/n-.029,.034+.091*rand(),0,.039);
    }
  }
  a.course(0,0,width*.5,depth*.5,.025,[[height-.151,.041,iron],[height-.048,.044,p.stone],[height,0,p.dark]]);
  for(let i=0;i<count;i++)a.block(shade(p.dark,.77+rand()*.49),width*((i+.5)/count-.5),height,0,
    width/count-.034,.063,depth-.023);
}

// Walls are authored in one local frame. The caller rotates the whole
// module when a partition runs north to south instead of east to west.
export function partition(b,width,depth,p,light,outer) {
  const a=new Stonework(), rand=randomPaint(b.id*719+3349);
  const barred=(p.cells && !outer && depth<=3.6 && width>=3.51) || (p.bridge && width>=7)
    || (outer && b.z>60 && p.room==='cells');
  const h=outer?4.42:barred?2.49:2.15+Math.min(depth,3.7)*.33;
  const d=depth*.5;
  const n=Math.max(1,Math.ceil(width/5.791));
  if(barred) {
    a.block(p.dark,0,-.148,0,width,.252,depth);
    a.block(p.stone,0,.093,0,width,.229,Math.min(depth,1.27));
    if(depth>1.6)for(const sign of sides) {
      a.block(iron,0,.117,sign*(d-.094),width,.112,.24);
      for(let j=0;j<width*1.79;j++) {
        const x=-width/2+.181+j*.549;
        a.block(steel,x,.116,sign*d*.56,.088,.067,d*.92);
      }
    }
    for(let j=0;j<n;j++) {
      const pitch=(width-.476)/n, x=(width-.476)*((j+.5)/n-.5);
      const half=pitch/2-.211;
      const rise=Math.min(1.19,half*.59);
      bars(a,x-half,x+half,0,.29,h,.326,rise);
      vault(a,x,0,h-.074,half,rise,.273,.248,p.dark,p.stone,9);
      if(outer&&p.room==='cells'&&b.z>60&&j===Math.floor(n/2)) {
        const spacing=half*2/Math.ceil(half*2/.326);
        greenTie(a,x+1.5*spacing,h+rise-.304);
      }
    }
  } else {
    ribs(a,width,depth,h,p,rand);
    if(!outer)roof(a,width,depth,h,p,light);
  }
  const z=barred?0:d-.137;
  for(let i=0;i<=n;i++) {
    const x=(width-.476)*(i/n-.5);
    const peak=h+.324+(i%2?.21:0);
    pier(a,x,z,peak,p,barred?.293:.387);
    if(width>1.9 && (i+(b.id%2))%2===0) {
      sconce(a,x,z+.576,peak-.67,p,light,.97+rand()*.39);
      if(depth>1.884&&!outer&&!barred) {
        pier(a,x,-d+.206,h+.154,p,.33);
      }
    }
  }
  for(let i=0;i<n;i++) {
    const pitch=(width-.476)/n;
    if(pitch<2.6)continue;
    const left=-width*.5+.238+pitch*i;
    const x=left+pitch*.5;
    if(barred||(!p.ghost&&(i+b.id)%3===0)) {
      const span=pitch-.466;
      chain(a,left+.233,h-.247,z+.251,span,.277+.088*span);
      if(barred && depth>1.4 && i%2===0) {
        a.drum(x,.336,[[.372,.178,brass],[.921,.213,iron],[1.117,.254,gold]]);
        a.banner(facing(x,.34),2.579,.923,1.636,{cloth:0x713447});
      }
    } else if(outer) {
      a.block(soot,x,.725,d+.101,pitch*.655,2.356,.132);
      bars(a,x-pitch*.333,x+pitch*.333,d+.22,.727,2.58,.301,.892);
      vault(a,x,d+.181,2.54,pitch*.333,.89,.322,.194,p.dark,p.stone);
    } else if(p.ghost) {
      a.window(facing(x,d+.078),.758,.437,1.433);
      a.crest(facing(x,d+.148),h-.482,.231,.039);
    }
  }
  return {mesh:a.finish(barred?'cell-bars':'prison-wall'),height:h+(barred?1.54:.53)};
}

export function portcullis(b,p,light) {
  const a=new Stonework(), w=b.w*.5;
  const h=3.86;
  for(const s of sides) {
    const x=s*(w-.36);
    pier(a,x,0,h+.41,p,.494);
    sconce(a,x,.774,h-.185,p,light,1.18);
  }
  vault(a,0,0,h-.378,w-.733,1.459,.465,.47,p.dark,p.stone,15);
  a.crest(facing(0,.642),h+1.227,.476,.063);
  const mesh=a.finish('gate-jamb');
  const grill=new Stonework();
  bars(grill,-w+.691,w-.691,0,-.26,h-.314,.342,1.458);
  chain(grill,-w+.476,2.83,.397,b.w-.952,.917);
  grill.block(iron,0,1.376,.359,1.104,1.061,.228);
  grill.block(brass,0,1.419,.461,.941,.937,.089);
  grill.block(soot,0,1.555,.514,.189,.531,.034);
  grill.tube(soot,[[0,2.08,.507,.169],[0,2.08,.548,.162]]);
  const lock=grill.finish('locked-portcullis');
  mesh.add(lock);
  return {mesh,lock,height:h+1.723};
}

export function altar(b,p,light) {
  const a=new Stonework();
  a.drum(0,0,[[-.1,.906,p.dark],[.227,.909,p.stone],[.353,.78,brass],[.454,.715,iron]]);
  if(b.role==='bell') {
    for(const x of [-.841,.841])a.drum(x,0,[[-.06,.17,iron],[2.676,.119,oak],[2.864,.158,brass]]);
    a.block(gold,0,2.54,0,2.061,.171,.213);
    bronzeBell(a,.931,1.41);
  } else {
    a.drum(0,0,[[.412,.141,iron],[2.3,.139,steel],[2.42,.216,gold]]);
    const wheel=[];
    for(let i=0;i<=24;i++) {
      const u=Math.sin(TAU*i/24),v=Math.cos(TAU*i/24);
      wheel.push([u*.841,1.396+.841*v,.194,.082]);
      if(i%3===0)a.tube(brass,[[0,1.396,.194,.067],[u,1.396+v,.194,.046]]);
    }
    a.tube(iron,wheel);
  }
  light(0,.02,2.89,.561);
  return {mesh:a.finish('ritual-'+b.role),height:3};
}

export function threshold(p,light) {
  const a=new Stonework();
  for(let j=0;j<6;j++)a.block(j===5?brass:p.stone,0,j*.126,1.452-j*.57,5.744-j*.25,.145,.596);
  for(const x of [-2.217,2.217]) {
    pier(a,x,-1.12,3.69,p,.394);
    sconce(a,x,-.53,3.68,p,light,1.04);
  }
  vault(a,0,-1.076,3.41,1.983,1.558,.434,.36,p.dark,p.stone,17);
  a.block(iron,0,4.716,-.721,.854,.716,.243);
  a.crest(facing(0,-.55),5.123,.47,.013);
  const mesh=a.finish('escape-arch');
  const barsMesh=new Stonework();
  bars(barsMesh,-1.88,1.88,-1.32,.573,3.612,.28);
  const lock=barsMesh.finish('exit-bars');
  mesh.add(lock);
  return {mesh,lock,height:5.7};
}
