import { vault } from './scene-env-masonry.js';
import { Stonework, facing, oak } from '../briarford-heraldry.js';
import { shade, TAU, sides } from '../captains/sculpt.js';
import { bronzeBell } from './scene-landmarks.js';
import { randomPaint } from './scene-ground.js';
import { roof } from './scene-prison-sites.js';

import { copper as brass, gold, flash } from './scene-env-spires.js';
import { iron, steel, soot, glint, mask, padlock, shard } from './scene-env-gaoler.js';
const fire=shade(0xff883e,2.4);

// Catenaries hang in the plane of the wall. Every other link turns on
// its long axis, so the silhouette changes as the arch falls away.
function chain(a,x,y,z,width,drop) {
  const n=Math.max(3,Math.ceil(width/.538));
  for(let i=0;i<=n;i++) {
    const u=i/n,h=y-4*drop*u*(1-u),slope=4*drop*(2*u-1)/width;
    const r=.186+.023*Math.abs(slope),length=width*.649/n;
    const ring=Array.from({length:9},(_,j)=>{
      const t=TAU*j/8,dx=length*Math.cos(t);
      const c=i%2?(j<=4?gold:brass):(j<=4?glint:steel);
      return [x+width*u+dx,h+slope*dx+(i%2?r:.059)*Math.sin(t),
        z+(i%2?-.083:r)*Math.sin(t),.073,.078,c];
    });
    a.tube(steel,ring,4);
  }
}

function sconce(a,x,z,y,p,light,size=1) {
  a.tube(iron,[[x,y-.896,z-.629,.174],[x,y-.336,z,.131]]);
  a.drum(x,z,[[y-.527,.133,iron],[y-.361,.231,brass],[y-.317,.253,gold],
    [y-.143,.409,iron],[y-.069,.438,gold],[y,.337,p.ghost?shade(p.accent,1.8):fire]],7);
  for(let i=0;i<4;i++) {
    const u=Math.sin(i*TAU/4),v=Math.cos(i*TAU/4);
    a.tube(brass,[[x+.188*u,y-.346,z+.188*v,.088],[x+.427*u,y-.054,z+.427*v,.093,.087,gold],
      [x+.488*u,y+.284,z+.488*v,.011,.014,flash]],4,{flat:true});
  }
  light(x,z,y,size);
}

function pier(a,x,z,h,p,w=.41) {
  a.course(x,z,w,w,.136,[[-.191,.229,soot],[.228,.241,p.stone],[.351,.187,steel],
    [.494,.108,brass],[.614,.129,gold],[.76,.024,p.dark],[h-.967,-.044,p.stone],
    [h-.742,.087,iron],[h-.663,.156,brass],[h-.516,.189,gold],
    [h-.367,.239,iron],[h-.102,.228,p.stone],[h,.133,glint]]);
  a.block(iron,x,.745,z+w,.194,h-1.336,.104);
  const lens=p.ghost?p.accent:p.fire?0xff5522:0xb36bff;
  a.drum(x,z,[[h-.071,w+.068,brass],[h+.081,w+.024,gold],[h+.124,w-.023,iron]],4);
  shard(a,x,h+.083,z,w*.724,.526+w*.476,shade(lens,1.38));
}

function bars(a,left,right,z,y,h,spacing,rise=0) {
  const count=Math.ceil((right-left)/spacing);
  const pitch=(right-left)/count;
  for(let j=0;j<count;j++) {
    const x=left+(j+.5)*pitch;
    const crown=h+rise*Math.sqrt(1-(2*(x-left)/(right-left)-1)**2);
    const raised=j%3===1;
    a.drum(x,z,[[y,.149,soot],[y+.379,.143,iron],[y+.626,.084,steel],
      [crown-.519,raised?.13:.096,iron],[crown-.178,.167,raised?gold:steel],[crown,.153,iron]],5);
  }
  for(const v of [y+.347,h-.462]) {
    a.block(steel,(left+right)/2,v,z+.034,right-left,.181,.174);
  }
  return (left+right)/2+pitch*(count%2?1:.5);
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
  a.course(0,0,1.427,1.789,.293,[[-.13,.095,soot],[.21,.092,p.stone],
    [.297,.072,brass],[.415,.024,gold],[.573,-.039,iron]]);
  for(const s of sides) {
    bars(a,-1.252,1.252,s*1.568,.464,2.723,.54,.916);
    for(let i=-2;i<=2;i++)a.drum(s*1.238,i*.548,[[.557,.131,steel],[2.748,.118,iron]],5);
    for(const z of [-1.54,1.54]) {
      a.course(s*1.196,z,.193,.217,.091,[[.381,.139,brass],[.753,.072,gold],
        [2.466,-.034,iron],[2.648,.087,brass],[2.779,.12,gold],[2.885,.134,iron]]);
      shard(a,s*1.196,2.864,z,.243,.75,steel,.226*s);
    }
  }
  for(const z of [-1.558,1.558]) {
    vault(a,0,z,2.716,1.114,.895,.284,.247,brass,gold,7);
  }
  for(let i=0;i<=6;i++) {
    const t=Math.PI*i/6;
    a.block(i===3?glint:steel,1.253*Math.cos(t),2.723+.953*Math.sin(t),
      0,i===3?.356:.218,.172,3.121);
  }
  a.drum(0,0,[[3.641,.247,steel],[3.781,.369,brass],[3.899,.311,gold]],8);
  a.tube(gold,Array.from({length:9},(_,i)=>[.398*Math.cos(i*TAU/8),
    4.117+.383*Math.sin(i*TAU/8),0,.116]),5,{flat:true});
  chain(a,-1.197,2.746,1.892,2.393,.992);
  mask(a,0,1.744,2.022,.564);
  chain(a,-1.21,3.124,.049,1.252,.439);
  sconce(a,1.181,1.973,2.792,p,light,1.134);
  return {mesh:a.finish('hanging-cage'),height:4.65};
}

function ribs(a,width,depth,height,p,rand) {
  const count=Math.max(2,Math.ceil(width/1.774));
  const n=Math.ceil(height/.971);
  a.block(p.dark,0,-.173,0,width,height+.024,depth);
  for(let row=0;row<n;row++) {
    const y=row*height/n,w=width/count;
    for(let k=0;k<=count;k++) {
      const x0=Math.max(-width/2,-width/2+w*(k-(row%2)*.5));
      const x1=Math.min(width/2,-width/2+w*(k+1-(row%2)*.5));
      if(x1-x0<.03)continue;
      const tint=shade(p.stone,.758+.487*rand());
      a.block(tint,(x0+x1)*.5,y,depth*.5,x1-x0-.026,height/n-.029,.112+.144*rand(),0,.128);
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
      const tie=bars(a,x-half,x+half,0,.29,h,.548,rise);
      vault(a,x,0,h-.074,half,rise,.363,.304,p.dark,p.stone,7);
      if(outer&&p.room==='cells'&&b.z>60&&j===Math.floor(n/2)) {
        greenTie(a,tie,h+rise-.132);
      }
    }
  } else {
    ribs(a,width,depth,h,p,rand);
    if(!outer)roof(a,width,depth,h,p,light);
  }
  const z=barred?0:d-.137;
  for(let i=0;i<=n;i++) {
    const x=(width-.476)*(i/n-.5);
    const peak=h+.211+(i%2?.238:0);
    pier(a,x,z,peak,p,barred?.323:.415);
    if(width>1.9 && (i+(b.id%2))%2===0) {
      sconce(a,x,z+.723,peak-.677,p,light,.97+rand()*.39);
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
      chain(a,left+.233,h-.247,z+.386,span,.221+.125*span);
      if(barred && depth>1.4 && i%2===0) {
        a.drum(x,.336,[[.372,.178,brass],[.921,.213,iron],[1.117,.254,gold]]);
        a.banner(facing(x,.34),2.559,1.016,1.82,{cloth:0x782472});
      }
    } else if(outer) {
      a.block(soot,x,.725,d+.101,pitch*.655,2.356,.132);
      bars(a,x-pitch*.333,x+pitch*.333,d+.22,.727,2.58,.491,.892);
      vault(a,x,d+.181,2.54,pitch*.333,.89,.322,.194,p.dark,p.stone);
    } else if(p.ghost) {
      a.window(facing(x,d+.078),.758,.437,1.433);
      a.crest(facing(x,d+.148),h-.482,.231,.039);
    }
  }
  return {mesh:a.finish(barred?'cell-bars':'prison-wall'),height:h+(barred?1.62:1.31)};
}

export function portcullis(b,p,light) {
  const a=new Stonework(), w=b.w*.5;
  const h=3.86;
  for(const s of sides) {
    const x=s*(w-.36);
    pier(a,x,0,h+.41,p,.494);
    sconce(a,x,.882,h-.237,p,light,1.18);
  }
  vault(a,0,0,h-.378,w-.733,1.459,.642,.576,p.dark,p.stone,11);
  mask(a,0,h+1.383,.633,1.023);
  const mesh=a.finish('gate-jamb');
  const grill=new Stonework();
  bars(grill,-w+.691,w-.691,0,-.26,h-.314,.569,1.458);
  chain(grill,-w+.476,2.83,.397,b.w-.952,.917);
  padlock(grill,0,1.727,.774,.944);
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
  mask(a,0,5.092,-.574,.784);
  const mesh=a.finish('escape-arch');
  const barsMesh=new Stonework();
  bars(barsMesh,-1.88,1.88,-1.32,.573,3.612,.49,.946);
  const lock=barsMesh.finish('exit-bars');
  mesh.add(lock);
  return {mesh,lock,height:5.7};
}
