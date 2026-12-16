import { shade, TAU, sides } from '../captains/sculpt.js';
import { copper, gold, flash, ember } from './scene-env-spires.js';
import { soot, iron, steel, glint, mask, shard } from './scene-env-gaoler.js';
import { bronzeBell } from './scene-landmarks.js';

const magma=shade(0xff4d14,2.7), spirit=shade(0x40fcca,2.36);

function cog(a,x,z,y,r,n) {
  a.drum(x,z,[[y,.876*r,iron],[y+.221,.881*r,copper],[y+.283,.853*r,gold],
    [y+.293,.629*r,copper],[y+.317,.511*r,iron],[y+.462,.306*r,steel]],n);
  for(let i=0;i<n;i++) {
    const t=i*TAU/n;
    a.block(copper,x+Math.sin(t)*r*.936,y+.034,z+Math.cos(t)*r*.936,.34*r,.22,.35*r,-t);
    a.block(gold,x+Math.sin(t)*r*.922,y+.242,z+Math.cos(t)*r*.922,.301*r,.065,.313*r,-t);
  }
}

function furnace(a,y,r,light) {
  a.drum(0,0,[[y,r*1.38,iron],[y+.212,r*1.364,copper],[y+.314,r*1.359,gold],
    [y+.543,r*1.164,steel],[y+.715,r*.951,soot],[y+1.523,r*.948,copper],
    [y+1.739,r*1.056,iron],[y+1.967,r*1.114,gold],[y+2.149,r*.99,soot],
    [y+2.126,r*.914,magma]],12);
  for(let j=0;j<12;j++) {
    const t=j*TAU/12;
    const u=Math.sin(t),v=Math.cos(t);
    a.block(magma,u*r*.931,y+.659,v*r*.931,r*.245,1.041,.143,-t);
    const claw=(k,h,w,c)=>[u*r*k,y+h,v*r*k,w,w,c];
    const s=Math.min(.493,r*.205);
    a.tube(steel,[claw(1.183,.2,s,iron),claw(1.071,1.186,s*.681,steel),
      claw(1.073,1.775,s,copper),claw(1.031,2.234,s,gold),
      claw(.896,2.432+j%2*.302,s*.355,iron)],5,{flat:true});
  }
  if(r<2) {
    light(0,0,y+2.2,1.066);
    return;
  }
  // The broad stepped lip, slag and faceted ripples make the open
  // cauldron readable even before its banks of moving fire ignite.
  a.drum(0,0,[[y+2.119,r*.846,magma],[y+2.214,r*.659,ember],
    [y+2.138,r*.501,magma],[y+2.28,r*.218,ember]],11);
  for(const s of sides)for(const v of sides) {
    const x=s*r*1.213,z=v*r*1.213;
    a.drum(x,z,[[y,.924,iron],[y+.642,.741,steel],[y+.822,.821,gold],
      [y+1.004,.601,soot],[y+2.436,.493,copper],[y+2.692,.68,iron],
      [y+2.877,.764,gold],[y+3.162,.66,iron],[y+3.27,.508,magma]]);
    light(x,z,y+3.31,.717);
    a.tube(copper,[[x,y+1.756,z,.28],[x*.642,y+1.78,z,.352],[x*.41,y+1.271,z*.586,.322]],6,{flat:true});
  }
  for(let j=0;j<6;j++) {
    const t=j*TAU/6;
    light(Math.sin(t)*r*.525,Math.cos(t)*r*.525,y+2.269,.887+j*.1);
  }
}

function reliquary(a,x,z,y) {
  a.course(x,z,1.513,.842,.28,[[y,.129,iron],[y+.219,.114,steel],[y+.34,.029,glint],
    [y+.824,-.05,0x254962],[y+.893,.038,spirit],[y+.962,.146,iron],[y+1.124,.113,steel],
    [y+1.295,-.103,glint],[y+1.358,-.238,0x316385]]);
  a.block(spirit,x,y+1.337,z,2.428,.079,.138);
  for(const s of sides) {
    a.block(gold,x+s*1.09,y+1.273,z,.235,.16,1.426);
    a.block(copper,x+s*1.09,y+.289,z+.811,.235,.766,.167);
    shard(a,x+s*.384,y+1.371,z,.157,.552,spirit,.192*s);
  }
  shard(a,x,y+1.369,z,.314,1.209,spirit,.127);
}

// The dead are remembered with small folded boats. These lights sit
// within the raised cistern so they cannot be mistaken for pickups.
function votive(a,x,y,z,angle) {
  const pos=(u,h,v,c)=>[x+Math.cos(angle)*u+Math.sin(angle)*v,
    y+h,z-Math.sin(angle)*u+Math.cos(angle)*v,c];
  for(const s of sides) {
    for(const end of sides) {
      const tip=pos(end*1.067,.61,0,flash);
      const lo=pos(end*.488,.006,0,glint),mid=pos(0,.317,s*.442,0xffe59c);
      a.triangle(gold,tip,mid,lo);
      a.triangle(0xffb357,lo,mid,pos(0,.007,0,0xffa241));
      a.triangle(gold,tip,mid,pos(0,.274,0,0xf19541));
    }
    a.triangle(flash,pos(-.437,.246,.14*s,0xffcf5f),pos(.472,.247,.14*s,0xfffbba),
      pos(.114,.774,0,0xfffccc));
  }
  a.oval(ember,x,y+.642,z,.147,.233,.138,6,4);
}

function cistern(a,y,w,d) {
  a.course(0,0,w*.408,d*.378,.956,[[y,.366,iron],[y+.142,.341,steel],
    [y+.287,.259,copper],[y+.361,.231,gold],[y+.409,.11,iron],[y+.414,.003,0x136e9a]]);
  for(let j=0;j<7;j++) {
    const x=3.813*Math.sin(j*1.78),z=2.533*Math.cos(j*1.543);
    a.drum(x,z,[[y+.414,1.096,0x146f9d],[y+.432,.871,0x26cdca],
      [y+.441,.709,0x117e9e],[y+.453,.521,0x13819e]],12);
    votive(a,x,y+.455,z,j*.937+.347);
  }
  for(const side of sides) {
    for(const sign of sides) {
      const z=d*.275*sign,end=w*.5*side;
      a.block(steel,end,.063,z,.182,y-.024,1.442);
      a.block(copper,end+side*.125,.952,z,.133,y-1.268,.895);
      a.block(spirit,end+side*.185,1.144,z,.117,y-1.709,.36);
    }
  }
  for(const s of sides)for(const v of sides) {
    for(const f of [-1,0,1]) {
      shard(a,s*w*.393+f*.399,y+.263,v*d*.329,.537,1.842+f*.451,spirit,f*.423);
    }
  }
}

function organ(a,x,y,z,h) {
  const violet=shade(0xa944ff,1.76);
  const horn=(v,dy,r,c)=>[x,y+dy,z+v,r,r,c];
  a.tube(copper,[horn(0,0,.351,iron),horn(0,.591,.327,gold),horn(0,h-.862,.257,copper),
    horn(.076,h-.531,.27,copper),horn(.146,h-.402,.334,gold),
    horn(.31,h-.106,.393,copper),horn(.402,h,.452,gold),
    horn(.412,h+.047,.307,iron),horn(.437,h+.061,.235,violet)],7,{flat:true});
  a.block(soot,x,y+.694,z+.268,.188,.357,.097);
}

function alarm(a,y,r) {
  const scale=r*.943;
  a.drum(0,0,[[y,r*.957,iron],[y+.23,r*.955,copper],[y+.354,r*.907,gold],
    [y+.476,r*.851,iron],[y+.627,r*.781,steel]],9);
  bronzeBell(a,y+.826,scale,-r*.154,.604);
  for(const s of sides) {
    const post=s*r*.721;
    a.drum(post,-r*.219,[[y+.157,.311,iron],[y+.653,.297,gold],
      [y+.714+scale,.198,copper],[y+.974+scale,.277,gold]],6);
    shard(a,post,y+.977+scale,-r*.219,.307,.881,iron,.304*s);
  }
  a.block(iron,0,y+.757+scale,-r*.219,1.651*r,.274,.387);
  mask(a,0,y+.936+scale,.003,r*.302);
}

// Only the grounded silhouette may block orders. The furnace gallery,
// carved sarcophagi and high choir all occupy existing solid wall plots.
export function roof(a,width,depth,h,p,light) {
  const y=h+.066, r=Math.min(width,depth)*.5;
  if(r<1.063)return;
  if(p.room==='kiln') {
    furnace(a,y,r*.586,light);
  } else if(p.room==='crypt') {
    if(r>4) {
      cistern(a,y,width,depth);
      return;
    }
    const count=Math.max(1,Math.floor(width/3.976));
    const columns=Math.max(1,Math.floor(depth/2.612));
    for(let i=0;i<count;i++)for(let j=0;j<columns;j++) {
      reliquary(a,((i+.5)/count-.5)*width,((j+.5)/columns-.5)*depth,y);
    }
  } else if(p.room==='choir') {
    const count=Math.floor(width/.974);
    for(let j=0;j<count;j++) {
      const x=width*((j+.5)/count-.5);
      organ(a,x,y,-.528,1.801+2.687*Math.abs(Math.sin((j+.5)*TAU/count)));
    }
    a.block(copper,0,y+.267,-.426,width-.183,.478,.697);
    a.block(iron,0,y+.793,-.397,width-.184,.167,.784);
    a.block(gold,0,y+.938,-.397,width-.171,.093,.793);
  } else if(p.room==='sluice') {
    a.course(0,0,width*.5-.49,r-.323,.221,[[y,.122,iron],[y+.241,.156,steel],
      [y+.398,-.081,gold],[y+.404,-.17,0x00b8cc]]);
    const m=Math.floor(width/.87);
    for(let i=0;i<m;i++)a.block(steel,width*.893*((i+.5)/m-.5),y+.418,0,.186,.174,depth-.67);
    cog(a,0,0,y+.627,r*.711,11);
    for(const s of sides)cog(a,s*r*1.209,.318,y+.616,r*.421,8);
  } else if(p.room==='warden') {
    alarm(a,y,r);
  } else {
    const count=Math.ceil(width/1.376);
    for(let i=0;i<count;i++) {
      const x=width*((i+.5)/count-.5);
      a.block(steel,x,y,0,width/count-.054,.142,depth-.286);
      a.block(iron,x,y+.124,0,.185,.181,depth-.173);
    }
  }
}
