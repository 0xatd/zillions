// Rowan coaxes a grove out of the ground. The little folded leaves,
// notched petals and bark ridges share her antler and branch colors.
import { FIELD_PAINT } from './field-combat-art.js';
import {
  TAU, between, clamp01, glint, glow, groundOffset, heading, lift, offset,
  out, ribbon, shard, streak, variation,
} from './field-strokes.js';

const leaf = FIELD_PAINT.rowan;
const bark = {shade:0x422333,main:0x95522f,light:0xe2a960};
const green = {shade:0x143535,main:0x2a8540,light:0xb4d856};
const rose = {shade:0xa32754,main:0xff7195,light:0xffd3d8};
const cream = {shade:0xdb7042,main:0xffcd95,light:0xfff4d7};
const pollen = {shade:0xaf4e23,main:0xffbf41,light:0xfff4a3};

function leaflet(f,foot,tip,w,paint,alpha) {
  const a = heading(foot,tip);
  const fold = between(foot,tip,.37,w*.67);
  for (const side of [-1,1]) {
    const edge = offset(fold,a,w*(side>0 ? .09 : .63),side*w,-.56*w);
    f.ink.triangle(foot,edge,fold,side<0 ? paint.shade : paint.main,alpha,paint.light);
    f.ink.triangle(edge,tip,fold,paint.main,alpha,side>0 ? paint.light : paint.shade);
  }
}

// A cupped bud keeps a gold seam and two closed sepals until the
// corresponding growth stage. Its silhouette survives low zoom.
function closedBud(f,p,r,a,alpha) {
  const tip = lift(p,.98*r);
  shard(f,lift(p,-.12*r),tip,.44*r,rose,alpha,.43);
  for (const side of [-1,1]) {
    const end = offset(p,a,.063*r,side*.51*r,.55*r);
    leaflet(f,lift(p,-.18*r),end,.19*r,green,alpha);
  }
  streak(f.ink,offset(p,a,.31*r),tip,.037,pollen.main,alpha);
}

function petal(f,p,a,r,open,paint,alpha) {
  const size = r*(.37+.63*open);
  const up = r*(.98-.71*open);
  const tip = offset(p,a,size,0,up);
  const fold = between(p,tip,.53,-.14*r);
  for (const s of [-1,1]) {
    const broad = offset(p,a,.71*size,s*.42*size,.83*up+.07*r);
    const notch = offset(tip,a,.074*size,s*.21*size,.137*r);
    f.ink.triangle(p,broad,fold,paint.shade,alpha,paint.main);
    f.ink.triangle(fold,broad,notch,paint.main,alpha,paint.light);
    f.ink.triangle(fold,notch,tip,paint.main,alpha,paint.light);
  }
}

export function blossom(f,p,r,angle,alpha,open=1,paint=rose) {
  for (let i=0;i<5;i++) petal(f,p,angle+i*TAU/5,r,open,paint,alpha);
  const tip = lift(p,r*(.57-.24*open));
  shard(f,lift(p,-.1*r),tip,.29*r,pollen,alpha,.61);
  glint(f,tip,r*.52,pollen.light,alpha,.37);
}

function scatter(f,p,t,alpha,radius,count) {
  if (f.reduced) return;
  for (let i=0;i<(f.low ? Math.ceil(count*.63) : count);i++) {
    const jump = variation(i+117);
    const a = i*2.41;
    const q = clamp01(t*(1.3-.38*jump));
    const at = offset(p,a,radius*q*(.66+jump*.42),.19*Math.sin(9*q+i),
      (.31+1.14*jump)*Math.sin(Math.PI*q)+q*.38);
    if (!f.visible(at.x,at.z)) continue;
    const spin = a+q*4.7;
    petal(f,at,spin,.17+.11*jump,.66,i%4 ? rose : cream,alpha);
    if (i%2) glint(f,lift(at,.23),.143,pollen.light,alpha,spin);
  }
}

export function thornDart(f,p,yaw,t) {
  const tip = offset(p,yaw,.39);
  const stem = offset(p,yaw,-.63);
  shard(f,stem,tip,.167,green,1,.24);
  shard(f,lift(stem,.095),tip,.069,leaf,1,.23);
  for (const side of [-1,1]) {
    const base = between(tip,stem,.48);
    const point = offset(stem,yaw,-.38,side*(.29+.06*Math.cos(t)),.06);
    leaflet(f,base,point,.128,green,1);
    shard(f,base,offset(base,yaw,-.22,side*.18,.08),.075,cream);
  }
  blossom(f,lift(stem,.12),.273,t,.98,.73);
  glint(f,tip,.231,leaf.light,.78,yaw);
}

export function blossomImpact(f,p,t,alpha) {
  const q = f.reduced ? .66 : out(t);
  blossom(f,lift(p,.13),.43+.16*q,.57*q,alpha,.26+.74*q);
  scatter(f,p,q,alpha,1.09,7);
}

export function raiseBranch(f,{hand,yaw,spell},t,alpha) {
  const great = spell==='heartwood';
  for (let i=0;i<(great ? 5 : 3);i++) {
    const a = yaw+TAU*i/(great ? 5 : 3);
    const point = offset(hand,a,.31+.61*t,0,.14+.32*Math.sin(t*3));
    if (spell==='wild_bloom') petal(f,point,a,.37,.74,rose,alpha);
    else leaflet(f,hand,point,.123,green,alpha);
    glint(f,point,.172,pollen.light,alpha,a);
  }
  if (great) blossom(f,hand,.32+.36*t,yaw,alpha,t,cream);
  glow(f,hand,.71,leaf.main,.46*alpha);
}

function planting(f,p,e,ab,from) {
  const q = clamp01(1-e.delay/ab.delay);
  if (from) {
    const angle = heading(from,p);
    const path = v=>between(from,p,v,.94*Math.sin(v*Math.PI));
    const seed = path(q);
    if (f.visible(seed.x,seed.z)) {
      const start = offset(seed,angle,-.33);
      shard(f,start,offset(seed,angle,.24),.22,bark);
      leaflet(f,seed,offset(seed,angle,-.36,.27,.33),.146,leaf,1);
      if (!f.reduced) ribbon(f,v=>path(q*(.39+.61*v)),v=>.113*v,leaf,.81,6);
      glow(f,seed,.64,leaf.main,.52);
      glint(f,seed,.29,pollen.light,.88,.46);
    }
  }
  for (let i=0;i<3;i++) {
    const a = i*TAU/3;
    const sprout = groundOffset(f,p,a,e.radius*.68);
    shard(f,sprout,offset(sprout,a,-.42,0,.26+.18*q),.117,leaf);
  }
}

// Three flowering branches are also a count of Deep Roots. A hit
// enlarges the real area and opens one bud. The other stems stay shut.
export function thornPatch(f,p,e,ab,from) {
  if (e.delay>0) return planting(f,p,e,ab,from);
  const r = e.radius, rank = e.growth || 0;
  const alpha = clamp01(e.t*2.5);
  const raised = f.reduced ? 1 : out(clamp01((ab.duration-e.t)*3.4));
  for (let i=0;i<3;i++) {
    const a = TAU*i/3+.82;
    const path = v=>groundOffset(f,p,a+(v-.5)*2.11,r*(.77+.061*Math.sin(v*TAU)),0,.18+.17*raised*Math.sin(v*Math.PI));
    ribbon(f,path,v=>.093*Math.sin(v*Math.PI)**.68,bark,alpha,10);
    if (!f.crowded) {
      const vine = v=>offset(path(v),a+.25,.09*Math.cos(13*v),0,.09+.1*Math.sin(13*v));
      ribbon(f,vine,v=>.059*Math.sin(v*Math.PI),green,alpha,10);
    }
    for (let j=0;j<3;j++) {
      const q = .2+j*.31;
      const root = path(q);
      if (!f.visible(root.x,root.z)) continue;
      const twist = a+(q-.5)*2.09;
      const tip = offset(root,twist,-.32,.12,raised*(.52+.17*variation(i+j)));
      leaflet(f,root,offset(root,twist,.26,.36,.31),.174,green,alpha);
      if (j!==1) leaflet(f,root,offset(root,twist,-.23,-.27,.46),.13,leaf,.87*alpha);
      shard(f,root,tip,.128,leaf,alpha,.27);
      if (j!==1) continue;
      const sway = Math.sin(f.time*1.83+i)*.068;
      const crown = offset(root,twist,.13,sway,raised*(.45+.16*rank));
      const open = i<rank;
      streak(f.ink,root,crown,.073,bark.shade,alpha,.052,green.main);
      leaflet(f,between(root,crown,.34),offset(root,twist,-.26,-.36,.51),.137,leaf,alpha);
      if (open) {
        blossom(f,crown,.48,twist+sway,alpha);
        glow(f,lift(crown,.13),.68,rose.main,.23*alpha);
      } else closedBud(f,crown,.44,twist+sway,alpha);
    }
  }
}

export function bindRoot(f,hero) {
  let time = 0;
  for (const name in hero.spellBuffs) {
    const buff = hero.spellBuffs[name];
    if (buff.kind==='thorn_root') time = Math.max(time,buff.t);
  }
  if (!time) return;
  const p = f.floor(hero.x,hero.z,.32);
  const alpha = clamp01(time*3.8);
  const path = v=>offset(p,v*TAU*1.61,.83-.16*v,0,.58*v+.13*Math.sin(v*9));
  ribbon(f,path,v=>.12-.053*v,green,alpha,18);
  for (let i=0;i<5;i++) {
    const base = path(.12+.19*i);
    const tip = offset(base,heading(p,base),.38,0,.43);
    leaflet(f,base,tip,.121,leaf,alpha);
    if (!(i%2)) glint(f,tip,.16,pollen.light,alpha);
  }
}

function rootBranch(f,start,end,w,alpha) {
  // A warm ridgeline makes the branches readable against the grass.
  streak(f.ink,start,end,w,bark.shade,alpha,w*.59,bark.main);
  streak(f.ink,lift(start,w*.51),lift(end,w*.24),w*.34,bark.main,alpha,w*.21,bark.light);
}

function sapling(f,p,size,t,alpha,seed) {
  const sway = Math.sin(f.time*1.6+seed)*.094;
  const turn = seed%2 ? -1 : 1;
  const central = seed===12;
  const h = size*t;
  const elbow = offset(p,.24,-.13*size,.18*turn*size,h*.54);
  const crown = offset(p,.24,-.13*size,-.11*turn*size,h*.93);
  rootBranch(f,p,elbow,.159*size,alpha);
  rootBranch(f,elbow,crown,.112*size,alpha);
  leaflet(f,elbow,offset(elbow,.57,.21*size,turn*.42*size,.27*h),.163*size,green,alpha);
  if (central) {
    const curling = v=>offset(between(p,crown,v),v*8,.23*size);
    ribbon(f,curling,v=>.047+.029*(1-v),green,.91*alpha,11);
  }
  for (let i=-1;i<=1;i++) {
    const foot = between(elbow,crown,.49-.27*i);
    const tip = offset(crown,.29,.14*i*size,(i*.67+sway)*size,.28*h*(i ? -.31 : 1));
    rootBranch(f,foot,tip,size*.089,alpha);
    const count = f.crowded ? 2 : 4;
    for (let j=0;j<count;j++) {
      const a = TAU*j/count+i+sway;
      leaflet(f,tip,offset(tip,a,size*(.49+.19*variation(i+j+34)),0,h*(.22+.13*Math.cos(a))),.216*size,j%2 ? green : leaf,alpha);
    }
    if (i && (f.crowded || (!central && f.low))) continue;
    const bud = lift(tip,.077*size);
    blossom(f,bud,size*(i ? .28 : .38),seed+.44*i,alpha,t,cream);
    if (!i) glow(f,bud,size*.81,leaf.main,.23*alpha);
  }
  for (let i=0;i<3;i++) {
    const a = seed*.16+TAU*i/3;
    rootBranch(f,lift(p,.14*h),offset(p,a,.48*size),.108*size,alpha);
  }
}

// The tall tree sits on the far bank. Two younger trees and three
// leafy shoots leave a clear window on the contested ground.
export function heartwood(f,p,e,ab) {
  const alpha = clamp01(e.t*1.81);
  const age = ab.duration-e.t;
  const arming = e.delay>0;
  const growth = arming ? .16 : f.reduced ? 1 : out(clamp01(.16+age*1.71));
  const r = e.radius;
  for (let i=0;i<6;i++) {
    const a = Math.PI+i*TAU/6;
    const root = groundOffset(f,p,a,r*.79);
    if (!f.visible(root.x,root.z)) continue;
    const path = v=>groundOffset(f,p,a+(v-.5)*.83,r*(.82+.044*Math.sin(v*TAU)),0,.17+.11*growth);
    if (!arming) {
      ribbon(f,path,v=>.093*Math.sin(v*Math.PI)**.74,green,alpha,8);
      for (const sign of [-1,1]) {
        const toe = path(.5+.24*sign);
        leaflet(f,toe,offset(toe,a,-.29,sign*.26,.21),.117,green,alpha);
      }
    }
    if (arming) {
      leaflet(f,root,offset(root,a,.21,0,.33),.16,green,1);
      continue;
    }
    if (!i) sapling(f,root,1.56,growth,alpha,12);
    else if (i===1 || i===5) sapling(f,root,.87,growth,alpha,i);
    else {
      for (let j=-1;j<=1;j++) {
        const base = path(.5+j*.18);
        const end = offset(base,a+.63*j,.33,0,(j ? .39 : .69)*growth);
        leaflet(f,base,end,.226,j ? green : leaf,alpha);
        if (!j && !f.crowded) blossom(f,end,.302,a,alpha,growth,cream);
      }
    }
    const drift = f.reduced ? .54 : (f.time*.56+i*.277)%1;
    const firefly = offset(root,a,-.44-.96*drift,.29*Math.sin(i+TAU*drift),.28+1.24*drift);
    const pulse = Math.sin(drift*Math.PI)*alpha;
    glint(f,firefly,.216,pollen.light,pulse,.21);
    glow(f,firefly,.47,leaf.main,.41*pulse);
  }
}

export function greenPulse(f,base,r,t,alpha,hostile) {
  for (let i=0;i<5;i++) {
    const a = TAU*i/5-.37;
    const heel = groundOffset(f,base,a,r*(.68-.21*t),0,.29+.47*t);
    const top = offset(heel,a,.12,0,.56+.47*t);
    const middle = between(heel,top,.67);
    for (const side of [-1,1]) {
      const tip = offset(middle,a,.07,.27*side,.12);
      leaflet(f,heel,tip,.097,green,alpha);
    }
    streak(f.light,top,heel,.048,leaf.light,.81*alpha);
    const bud = lift(top,.18);
    if (hostile) {
      shard(f,middle,bud,.124,rose,alpha,.29);
      glint(f,bud,.22,rose.light,alpha,.23);
      continue;
    }
    glow(f,bud,.6,leaf.main,.39*alpha);
    const x = offset(bud,Math.PI/2,-.2);
    const end = offset(bud,Math.PI/2,.2);
    streak(f.ink,x,end,.062,0xddffd4,alpha,.062);
    streak(f.ink,lift(bud,-.279),lift(bud,.279),.061,0xddffd4,alpha,.061);
  }
  glow(f,base,r*.89,leaf.main,.19*alpha,true);
}

export function rootGrowth(f,{p,radius,growth},t,alpha) {
  const a = TAU*(growth-1)/3+.82;
  const center = groundOffset(f,p,a,radius*.77,0,.49+t*.88);
  const end = lift(center,.59);
  streak(f.light,end,lift(center,-.71),.112,pollen.light,.59*alpha);
  blossom(f,center,.38+.15*t,a,alpha,t);
  scatter(f,center,t,alpha,.85,5);
  glow(f,center,.84,rose.main,.43*alpha);
  glint(f,end,.31,pollen.light,alpha);
}

function thornBreak(f,p,r,t,alpha,mature) {
  const count = mature ? 9 : 6;
  const q = Math.sin((.16+.84*t)*Math.PI);
  for (let i=0;i<count;i++) {
    const a = i*TAU/count-.29;
    const foot = groundOffset(f,p,a,r*(.48+.25*t));
    if (!f.visible(foot.x,foot.z)) continue;
    const shoulder = offset(foot,a,.14,.17,.42*q);
    const point = offset(shoulder,a,-.23,.17,(mature ? 1.29 : .88)*q);
    rootBranch(f,foot,shoulder,.12,alpha);
    shard(f,shoulder,point,.142,mature ? rose : leaf,alpha,.19);
    leaflet(f,shoulder,offset(shoulder,a,-.36,-.22,.31),.124,green,alpha);
    glint(f,point,.21,pollen.light,alpha*.81,.42);
  }
  scatter(f,p,t,alpha,r*.74,mature ? 16 : 6);
  glow(f,p,r*.91,mature ? rose.main : leaf.main,.36*alpha,true);
}

function wildBloom(f,p,r,t,alpha) {
  const opened = out(t);
  // One large folded flower opens low to the ground. The outer contour
  // follows a heart-shaped petal ending in a notch between two lobes.
  const profile = [
    [.16,0,.06],[.38,.129,.14],[.55,.223,.32],[.71,.263,.48],
    [.84,.217,.63],[.915,.117,.71],[.852,0,.6],
  ];
  for (let i=0;i<5;i++) {
    const a = i*TAU/5+.31;
    const length = r*(.59+.41*opened);
    const radial = (u,w,h) => groundOffset(f,p,a,length*u,w*length,.21+h*(1.36-.84*opened));
    const fold = radial(.61,0,.23);
    for (const side of [-1,1]) {
      let prev;
      const shade = side>0 ? rose.main : rose.shade;
      for (const [u,w,h] of profile) {
        const point = radial(u,w*side,h);
        if (prev) {
          f.ink.triangle(prev,point,fold,rose.main,.31*alpha,shade,.74*alpha);
          streak(f.ink,prev,point,.036,rose.main,alpha,.04,rose.light);
        }
        prev = point;
      }
      const rim = radial(.89,side*.13,.71);
      streak(f.light,fold,rim,.047,rose.light,.34*alpha);
      glint(f,rim,.19,rose.light,.74*alpha,a);
    }
    if (!f.crowded) blossom(f,lift(fold,.26),.28+.17*opened,a+t,alpha,opened);
    if (!f.reduced) {
      const high = lift(fold,.74+1.04*t);
      streak(f.light,fold,high,.068,rose.main,.54*alpha);
      glint(f,high,.28,pollen.light,alpha,a);
    }
  }
  if (!f.crowded) scatter(f,p,t,alpha,r,21);
  glow(f,p,r,rose.main,.24*alpha,true);
}

export function groveStrike(f,cue,t,alpha) {
  const p = lift(cue.p,.22);
  if (cue.spell==='wild_bloom') wildBloom(f,p,cue.radius,t,alpha);
  else thornBreak(f,p,cue.radius,t,alpha,cue.spell==='deep_roots');
}
