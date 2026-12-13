// Corvin's palette inverts in motion. The leading edge is copper,
// followed by a dark violet vane and a translucent trail.
import { FIELD_PAINT } from './field-combat-art.js';
import {
  between, clamp01, glint, glow, groundOffset, lift, offset, out,
  point, ribbon, shard, streak, variation,
} from './field-strokes.js';

const mask = FIELD_PAINT.corvin;
const raven = { shade:0x100d26, main:0x473277, light:0xa876e4 };
const copper = { shade:0x8c3a31, main:0xf3a359, light:0xfff1c9 };
const gray = { shade:0x252d39, main:0x75818d, light:0xc4c9cf };
const steel = { shade:0x633075, main:0xbb83fc, light:0xffddff };
const signs = [-1,1];

// Two unequal, notched vanes around a bent shaft. Give the stationary
// feather a richer edge than the much smaller feathers along a dash.
function feather(f,base,tip,width,alpha,lean,large=false,edge=raven) {
  if (alpha<.025 || !f.visible(tip.x,tip.z) || !f.visible(base.x,base.z)) return;
  const x = tip.x-base.x;
  const y = .63*(tip.y-base.y)-.78*(tip.z-base.z);
  const u = lean*width/Math.max(.01,Math.hypot(x,y));
  function vane(t,bend=0,ridge=0) {
    const p = between(base,tip,t);
    const d = (bend-.53*Math.sin(t*Math.PI))*u;
    return point(p.x-d*y,p.y+.63*x*d+ridge,p.z-.78*x*d);
  }
  const dark = edge===gray ? gray : raven;
  let last = base;
  const count = large ? (f.low ? 5 : 7) : 3;
  for (let i=1;i<=count;i++) {
    const t = i/count;
    const s = (i-1)/count;
    const next = vane(t,0,width*.21*Math.sin(t*Math.PI));
    const w = Math.sin(t*Math.PI)**.76;
    const a = Math.sin(s*Math.PI)**.76;
    const tip = t===1 ? 1 : t+.46/count;
    for (const side of signs) {
      const k = side<0 ? -.77 : 1;
      const split = large && i>1 && (side<0 ? i%3===0 : i%2===1);
      const before = vane(s+(split ? .55 : .46)/count,k*a*(split ? .67 : 1));
      const after = vane(tip,k*w);
      const color = side<0 ? dark.shade : edge.main;
      const rim = side<0 ? dark.main : edge.light;
      f.ink.strip(last,next,before,after,color,alpha,rim,alpha);
      if (large && i>1 && i<count) {
        const cut = vane(t-.09,k*.36*w);
        streak(f.ink,after,cut,.022,edge.light,.87*alpha);
      }
    }
    if (large || i===2) streak(f.ink,last,next,(large ? .03 : .017),
      edge===gray ? gray.light : mask.light,alpha,.013,edge===gray ? gray.main : copper.main);
    last = next;
  }
}

function fan(f,p,yaw,side,size,spread,alpha) {
  const root = offset(p,yaw,0,side*size*.19);
  const elbow = offset(root,yaw,.19*size,side*size*.81,size*.48);
  const n = f.crowded ? 3 : f.low ? 5 : 7;
  for (let i=0;i<n;i++) {
    const q = i/(n-1);
    const joint = between(root,elbow,1-q*.78);
    const tip = offset(root,yaw,size*(.11-.49*q),side*size*(1.22+.79*spread)*(.95-.46*q*q),
      size*(.129+1.56*spread-2.03*q+.36*q*q));
    feather(f,joint,tip,size*(f.low ? .237 : .181),alpha,side,false,i===0 ? copper : raven);
  }
  if (f.visible(elbow.x,elbow.z)) {
    shard(f,root,elbow,.172*size,raven,alpha,.64);
    streak(f.ink,lift(root,.154),lift(elbow,.154),.067,copper.main,alpha,.036,copper.light);
  }
}

function shed(f,p,age,alpha,count,size,yaw=0) {
  if (f.reduced || f.crowded) return;
  const n = f.low ? Math.ceil(count*.65) : count;
  for (let i=0;i<n;i++) {
    const v = variation(i+47);
    const a = yaw+i*2.364+.73*age;
    const t = clamp01(age*(.78+.66*v));
    const d = size*(.18+out(t)*(.62+.41*variation(i)));
    const y = size*(.32+v*.61)*t*(2.6-3*t);
    const base = offset(p,a,d,v*.21,y);
    const tip = offset(base,a+t*(i%2 ? -2 : 2),.51,.12,.26-.48*t);
    feather(f,base,tip,.14,.94*alpha,i%2 ? 1 : -1,false,i%4===1 ? copper : raven);
  }
}

export function anchorFeather(f,p,e,ab,hostile,route) {
  const duration = ab.duration || 3.5;
  const remaining = clamp01(e.t/duration);
  const alpha = clamp01(e.t*3.7);
  const rise = f.reduced ? 0 : clamp01(1-(duration-e.t)*3.43);
  const blocked = route==='blocked';
  const wing = blocked ? gray.light : route==='ready' ? 0xffc24e : hostile ? 0xff6047 : 0x50ffe5;
  const tilt = 2.24+.131*Math.cos(f.time*3.8);
  const end = offset(p,tilt,1.41,0,1.52+.106*Math.sin(f.time*4)+.53*rise);
  const start = lift(p,.17);
  feather(f,start,end,.34,alpha,-1,true,blocked ? gray : route==='ready' ? copper : raven);
  // The lit edge drains down the shaft over the actual return window.
  const shaft = t => {
    const bow = Math.sin(t*Math.PI);
    return offset(between(start,end,t),0,0,-.151*bow,.194*bow);
  };
  let lit = p;
  for (let i=1;i<=5;i++) {
    const next = shaft(remaining*i/5);
    streak(f.ink,lit,next,.039,blocked ? gray.shade : copper.light,alpha,.025,wing);
    lit = next;
  }
  if (blocked) {
    for (const side of signs) {
      const q = lift(p,.42);
      const a = offset(q,0,-.2,side*.38,.19);
      const b = offset(q,0,.2,-side*.38,-.19);
      streak(f.ink,a,b,.106,gray.shade,alpha,.106);
      streak(f.ink,a,b,.041,gray.light,alpha,.041);
    }
    return;
  }
  glint(f,lit,.235*alpha,mask.light,alpha,.47);
  glow(f,p,.62,wing,.35*alpha,true);
  for (const side of signs) {
    const lower = groundOffset(f,p,0,.34,side*.17);
    const high = groundOffset(f,p,0,-.049,.57*side);
    const back = groundOffset(f,p,0,-.34,side*.17);
    streak(f.ink,lower,high,.066,wing,alpha,.104,raven.shade);
    streak(f.ink,high,back,.075,raven.shade,alpha,.036,copper.light);
  }
}

export function readyQuill(f,hand,offhand,yaw,q,alpha,charged) {
  const size = charged ? .48 : .294;
  const side = offhand || offset(hand,yaw,-.11,.72,-.32);
  glint(f,hand,size*alpha,charged ? copper.main : steel.light,alpha,-.63);
  glint(f,side,size*alpha*.76,steel.main,alpha,.49);
  if (!charged) return;
  glow(f,hand,.5,copper.main,alpha*.48);
  for (const k of signs) {
    const start = offset(hand,yaw,-.61,k*(.45-.23*q),k*.19);
    streak(f.ink,start,hand,.012,copper.main,alpha,.074,copper.light,.44*alpha);
  }
}

// Track the live blade sockets at release and finish on the actual
// contact. The shorter offhand cut follows the primary by a fraction.
export function talons(f,cue,age) {
  const {from,p,yaw,sword,offhand,empowered,evaded} = cue;
  const charged = empowered==='sharp_quill';
  const t = f.reduced ? .42 : age;
  const alpha = (1-age*age)*(evaded ? .45 : 1);
  for (const side of signs) {
    const start = (side<0 ? sword : offhand) || offset(from,yaw,.39,side*.62,.03);
    const reach = offset(p,yaw,evaded ? -.31 : .24,side*.24,side*.06);
    const end = offset(p,yaw,evaded ? -.36 : .46,-side*(charged ? 1.43 : 1.12),-side*.61);
    const progress = clamp01(.64+t*.86-(side>0 ? .14 : 0));
    const tail = .36*t;
    const path = q => {
      const u = tail+q*(progress-tail);
      return between(between(start,reach,u),between(reach,end,u),u,.223*Math.sin(u*Math.PI));
    };
    const paint = charged && side<0 ? copper : steel;
    ribbon(f,path,q=>Math.sin(q*Math.PI)*.156,paint,alpha,f.low ? 7 : 11);
    const tip = path(1);
    if (f.visible(tip.x,tip.z)) glint(f,tip,.253,paint.light,.87*alpha,-.27);
  }
  if (charged && !evaded) {
    const base = offset(p,yaw,.14,-.65,.94);
    const tip = offset(p,yaw,.73,.76,-.69);
    streak(f.ink,base,tip,.143,copper.main,.88*alpha,.039,copper.light);
    shed(f,p,t,alpha,6,1.33,yaw);
  }
}

export function ravenStride(f,cue,age,alpha) {
  const {from,end,yaw,spell} = cue;
  const back = spell==='wing_recall';
  const a = from && f.visible(from.x,from.z);
  const b = end && f.visible(end.x,end.z);
  const t = f.reduced ? .44 : out(age);
  if (a) shed(f,lift(from,.74),age,alpha,5,1.22,yaw);
  if (b) {
    const chest = lift(end,.93);
    if (back) for (const side of signs) fan(f,chest,yaw,side,.94,.96-.79*t,alpha);
    glint(f,chest,.63,mask.light,alpha,.26);
    glow(f,chest,.94,mask.accent,.57*alpha);
  }
  if (!a || !b || f.reduced) return;
  for (const side of signs) {
    const mark = .51*t+(side<0 ? .13 : 0);
    const path = q => {
      const u = mark+(1-mark)*q;
      const arc = Math.sin(u*Math.PI);
      const spine = between(from,end,u,.72+arc*(back ? .86 : .36));
      const cross = side*Math.sin(.31+u*3.91);
      const spread = back ? .44 : .82;
      return offset(spine,yaw,0,cross*spread,side*(.11-.43*q));
    };
    ribbon(f,path,q=>Math.sin(q*Math.PI)*(back ? .102 : .149),back ? steel : raven,
      alpha*.88,f.low ? 8 : 14);
    const n = f.crowded ? 2 : f.low ? 4 : 6;
    for (let i=0;i<n;i++) {
      const q = (i+.42)/n;
      const p = path(q);
      const reach = .36+.79*Math.sin(q*Math.PI);
      const tip = offset(p,yaw,-.49*reach-.32*t,side*reach*(.84+.26*age),
        .46*Math.sin((q+t)*Math.PI)+.34*side);
      feather(f,p,tip,.181,alpha,side,false,i===n-1 ? copper : raven);
      if (i%2) streak(f.ink,p,path(q-.16),.039,copper.main,alpha,.018,copper.light);
    }
  }
}

// An enemy can see the descending talons even if Corvin is just inside
// the trees. No line or angle may identify his concealed location.
export function duskMark(f,p,e,ab,hostile) {
  const t = f.reduced ? .5 : clamp01(1-e.delay/ab.delay);
  const color = hostile ? 0xff6552 : copper.light;
  for (const side of signs) {
    const stem = offset(p,0,.13,side*(1.87-.54*t),2.1+.54*t);
    const tip = offset(p,0,.28,side*(1.19-.31*t),1.61-.83*t);
    if (!f.visible(stem.x,stem.z)) continue;
    feather(f,stem,tip,.287,1,-side,false,copper);
    streak(f.ink,tip,lift(tip,-.55),.118,color,1);
  }
}

export function duskStrike(f,cue,age,alpha) {
  const t = f.reduced ? .37 : out(age);
  const p = lift(cue.p,.83);
  const bright = .27+.73*alpha;
  for (const side of signs) {
    const a = offset(p,0,.91,side*1.76,2.18-.92*t);
    const b = offset(p,0,1.18,-side*1.29,-.61);
    const arc = q => {
      const u = .52*t+q*(1-.52*t);
      return between(a,b,u,-.47*Math.sin(u*Math.PI));
    };
    ribbon(f,arc,q=>Math.sin(q*Math.PI)*.189,copper,.94*alpha,f.low ? 8 : 12);
    streak(f.light,arc(.32),arc(.82),.048,copper.light,.87*alpha);
    fan(f,offset(p,0,.13,0,.58-.46*t),0,side,1.34*bright,.89-.57*t,alpha);
  }
  glow(f,p,1.07,mask.main,.71*alpha);
  glint(f,p,.83*bright,mask.light,alpha,.71);
  shed(f,p,age,alpha,9,1.81);
}

export function razorRing(f,cue,age,alpha) {
  // The slash stays at the departure point on both successful and
  // obstructed recalls. Only a real stride leaves a second trail.
  const t = f.reduced ? .39 : out(age);
  const r = cue.radius;
  for (const side of signs) {
    const a = side*Math.PI*.5+2.11*t;
    const path = q=>{
      const turn = a+q*(2.64+.61*t);
      return groundOffset(f,cue.p,turn,r*(.63+.31*q),0,.62+.34*side*Math.cos(q*Math.PI));
    };
    ribbon(f,path,q=>Math.sin(q*Math.PI)*.213,raven,.91*alpha,f.low ? 12 : 19);
    ribbon(f,q=>lift(path(q),.073),q=>Math.sin(q*Math.PI)*.071,copper,alpha,f.low ? 12 : 19);
    glint(f,path(.9),.34*alpha,mask.light,alpha,.17);
    if (!f.crowded) for (let i=0;i<4;i++) {
      const u = i*.24+.17;
      const at = path(u);
      const end = offset(at,a+u*2.97,-.69+.26*t,.51,.36-.23*t);
      feather(f,at,end,.124,alpha,side);
    }
  }
  shed(f,lift(cue.p,.84),age,alpha,7,r*.93);
}

export function razorHit(f,cue,age,alpha) {
  const {p,refreshed} = cue;
  if (refreshed) {
    const rise = f.reduced ? .72 : 1.52*out(age);
    // A newly gilded feather signals that Raven Step is available again.
    const sign = cue.refreshSide || 1;
    const start = offset(p,0,1.19,.79*sign,.53*rise);
    const end = offset(p,0,.83,2.24*sign,1.28+rise);
    feather(f,start,end,.31,alpha,-sign,true,copper);
    glint(f,end,.45,copper.light,alpha,.49);
    glow(f,end,.68,copper.main,.56*alpha);
  } else if (cue.spell!=='dusk_fall') {
    glint(f,p,.63,copper.light,alpha,.69);
    streak(f.ink,offset(p,0,.23,.68,.68),offset(p,0,.25,-.74,-.77),
      .131,mask.main,alpha,.078,copper.light);
    shed(f,p,age,alpha,4,1.39);
  }
}
