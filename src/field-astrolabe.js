// Zarek's survey stones leave their sockets to mark bearings.
// The aperture, needles and broken plates are keyed to simulation time,
// including while an enemy can see the danger but not the caster.
import { FIELD_PAINT } from './field-combat-art.js';
import {
  TAU, between, clamp01, glint, glow, groundOffset, lift, offset, out, ribbon, shard, streak, variation,
} from './field-strokes.js';

const iris = FIELD_PAINT.tiger;
const brass = {shade:0x643556,main:0xf2a54c,light:0xfff4ac};
const glass = {shade:0x212564,main:0x5cafff,light:0xe4ffff};
const voidInk = {shade:0x1c1036,main:0x6833bf,light:0xba79ff};
const edge = {shade:0x701f89,main:0xf15bdb,light:0xffddfe};

function satellite(p,yaw,rotation,r,back = 0) {
  return offset(p,yaw,-back,Math.cos(rotation)*r,Math.sin(rotation)*r);
}

export function starDart(f,p,yaw,q) {
  const phase = f.reduced ? .4 : TAU*q;
  shard(f,offset(p,yaw,-.82),offset(p,yaw,.4),.29,iris,1,.63);
  for (let i=0;i<3;i++) {
    const a = phase + i*TAU/3;
    const bead = satellite(p,yaw,a,.36,.2);
    const tail = satellite(p,yaw,a-.62,.43,.73);
    shard(f,tail,bead,.086,i ? iris : brass,1,.73);
    glint(f,bead,.15,brass.light,.64,a);
  }
  glint(f,offset(p,yaw,.16),.31,iris.accent,.62,phase*.36);
}

export function starHit(f,p,t,alpha) {
  const q = f.reduced ? .6 : out(t);
  for (let i=0;i<3;i++) {
    const a = .32 + TAU*i/3 + q*.63;
    const tip = offset(p,a,.54+q*.75,0,.34*q);
    const root = offset(p,a,.8*q);
    shard(f,root,tip,.14*alpha,iris,alpha,.38);
    glint(f,tip,.22,brass.light,alpha,a);
  }
}

// Break a line of ground apart between two curved flanges. Cap its
// length to the distance already travelled, including out of a fog bank.
function lance(f,e,p,ab,hostile,start) {
  const yaw = Math.atan2(e.dx,e.dz), r = e.radius;
  const distance = Math.max(.04,ab.range-e.remaining);
  const trail = Math.min(f.reduced ? 1.3 : 4.05,distance);
  const tip = offset(p,yaw,.35,0,.39);
  const strand = (t,x,y) => {
    const q=offset(p,yaw,-t*trail,x,y);
    if (!start || f.reduced || distance-t*trail>2.21) return q;
    return between(start,q,out(clamp01((distance-t*trail-.46)/1.75)));
  };
  const line = t => strand(t,.085*Math.sin(t*4),.22+.12*Math.sin(t*4));
  const lip = hostile ? 0xff6b4f : 0x66f0e4;
  ribbon(f,line,t=>(.51-.23*t)*Math.sin((t*.71+.29)*Math.PI),voidInk,.84);
  const fault = t => offset(line(t),yaw,0,.11*Math.sin(t*14),.07);
  ribbon(f,fault,t=>.13*(1-t),edge,.85);
  for (const side of [-1,1]) {
    const track = t => strand(t,.91*r*side*Math.sin(t*3.11),.21+.76*t);
    const tail = t => strand(t,side*r*(.21+.67*Math.sin(t*4.3)),.42+.22*t);
    ribbon(f,track,t=>.132*Math.sin(Math.PI*t)**.55,iris,.92,f.low ? 11 : 17);
    ribbon(f,tail,t=>.056*Math.sin(Math.PI*t),brass,.89);
    const hinge = offset(p,yaw,-.82,side*(r-.05),0);
    shard(f,hinge,tip,.21,iris);
    const outer = offset(hinge,yaw,-.99,0,.09);
    if (f.visible(outer.x,outer.z)) streak(f.ink,hinge,outer,.098,lip,.95);
    const glimmer = offset(hinge,yaw,.17,0,.22);
    glint(f,glimmer,.29,lip,.89);
    if (f.reduced) continue;
    for (let j=0;j<(f.low?3:6);j++) {
      const t = (1+j*.34+f.time*3+.09*side)%1;
      const spot = offset(line(t),yaw,0,side*(.26+t),t*variation(j));
      if (!f.visible(spot.x,spot.z)) continue;
      streak(f.ink,spot,offset(spot,yaw,-.52),.08,edge.main,1-t,0,edge.light);
    }
  }
  const point = strand(Math.min(1,2.6/trail),0,.24);
  if (f.visible(point.x,point.z)) {
    shard(f,point,tip,.33,iris,1,.72);
    streak(f.light,tip,point,.095,iris.light,.94);
  }
  glint(f,tip,.53,iris.light,.86,f.time*5);
  glow(f,tip,1.05,iris.main,.46);
  glow(f,p,r*1.12,iris.main,.37,true);
}

function compass(f,p,r,progress,alpha,fired) {
  const settle = f.reduced ? 1 : progress;
  const base = fired ? .29+settle*.59 : .96-settle*.38;
  for (let i=0;i<8;i++) {
    const cardinal = !(i%2);
    const a = TAU*i/8+(fired ? 0 : .58*(1-settle)**2);
    const outer = groundOffset(f,p,a,r*(cardinal ? .92 : .77));
    const q = groundOffset(f,p,a,r*base*.63,0,.35);
    const point = groundOffset(f,p,a,r*base,0,.38);
    const sides = cardinal ? .37 : .22;
    // Cut and burnished beveled brass sockets joined to a glass dial.
    streak(f.ink,outer,p,.082,glass.shade,.72*alpha,.028,glass.light);
    streak(f.light,outer,p,.032,glass.light,.6*alpha,.019);
    for (const side of [-1,1]) {
      const bevel = offset(point,a,-sides*.6,sides*side);
      f.ink.triangle(bevel,point,q,side>0?glass.main:glass.light,alpha,glass.shade);
      streak(f.ink,bevel,q,.047,brass.light,alpha,.022,brass.main);
    }
    if (cardinal) {
      shard(f,offset(outer,a,-.24),offset(outer,a,.06,0,.33),.114,brass,alpha);
      glint(f,point,.18+.19*settle,glass.light,.69*alpha,.32);
    }
    if (fired) {
      const tip = offset(outer,a,.17*settle,0,.44+settle*1.06);
      shard(f,outer,tip,.16,glass,alpha,.33);
      glint(f,tip,.26*alpha,glass.light,alpha,.57);
    } else {
      const start = offset(p,a,.3*r,0,.11);
      const end = offset(p,a+TAU/8,.3*r,0,.11);
      streak(f.ink,start,end,.053,brass.main,.92,.053,brass.light);
    }
  }
  glow(f,p,r*.9,glass.main,(fired?.65:.25)*alpha,true);
}

function aperture(f,p,r,strength,progress) {
  const count = f.low ? 18 : 32;
  // Only the central eye is opaque. Keep unit feet and target rings
  // readable through the penumbra.
  const strengthAtCenter = strength*(.31+.17*progress);
  for (let i=0;i<count;i++) {
    const a = i*TAU/count;
    const outside = s => groundOffset(f,p,s,r*.94);
    const inside = s => groundOffset(f,p,s,r*.38);
    const next = a+TAU/count;
    const l = inside(a), h = inside(next);
    f.ink.triangle(l,h,p,0x371750,strengthAtCenter,0x180c2d,.69*strength);
    f.ink.strip(l,h,outside(a),outside(next),0x4b167f,strengthAtCenter,0x6e2b9c,0);
  }
  for (let k=0;k<3;k++) {
    const bearing = k*TAU/3-f.time*.75;
    const arm = t=>groundOffset(f,p,bearing-t*3.69,r*(.87-t*.77),0,.23+.12*t);
    ribbon(f,arm,t=>(.12+.19*t)*Math.sin(Math.PI*t)**.58,voidInk,.91*strength,f.low?14:21);
    const thread = t=>groundOffset(f,p,bearing-.15-t*3.6,r*(.89-t*.73),0,.38);
    ribbon(f,thread,t=>.041*Math.sin(Math.PI*t),iris,.84*strength,f.low?11:16);
    const q = (k*.293 + f.time*.47)%1;
    const gem = arm(q);
    shard(f,lift(gem,-.06),lift(gem,.52),.135,iris,strength);
    glint(f,lift(gem,.37),.22,edge.light,strength);
    if (f.reduced) continue;
    for (let i=0;i<(f.low?3:6);i++) {
      const age = (q+i*.278)%1;
      const head = lift(arm(age),.24*(1-age));
      const end = lift(arm(age*.97),.28*(1-age));
      streak(f.light,head,end,.053,edge.light,strength);
    }
  }
  glow(f,p,.86,edge.main,.6*strength,true);
}

// Four linked plates close like a crooked aperture. Each sliver has
// a second, raised lip to show the bright seam about to fracture.
function collapse(f,p,r,progress) {
  const t = f.reduced ? .68 : progress;
  const distance = r*(.93-.53*t*t);
  for (let i=0;i<4;i++) {
    const yaw = TAU*i/4 + .68 + .21*t;
    const heel = groundOffset(f,p,yaw,distance,0,.41);
    const apex = offset(heel,yaw,-distance*.11,-.29,.73+1.04*out(t));
    const left = offset(heel,yaw,-.38,-.58,.63);
    const right = offset(heel,yaw,.19,.41,.76);
    f.ink.triangle(heel,left,apex,voidInk.shade,.98,iris.main);
    f.ink.triangle(heel,right,apex,iris.main,.96,edge.main);
    const crest = between(left,apex,.41,.19);
    streak(f.ink,left,apex,.112,brass.main,1,.055,brass.light);
    shard(f,left,crest,.112,brass,.95);
    streak(f.ink,right,apex,.053,edge.light,1);
    streak(f.ink,left,heel,.03,edge.light,.87,.029);
    streak(f.light,heel,apex,.052,iris.light,.52,.031);
    const bottom = groundOffset(f,p,yaw,.31*r,0,.23);
    const marker = groundOffset(f,p,yaw,.91*r);
    streak(f.ink,marker,bottom,.18,iris.shade,.88,.04);
    streak(f.light,marker,bottom,.05,edge.main,.7,.023);
    shard(f,marker,offset(marker,yaw,-.37,0,.17),.17,edge);
    glow(f,apex,.67,edge.main,.41);
    glint(f,apex,.18+t*.23,edge.light,.84,yaw);
    const seam = q=>groundOffset(f,p,yaw+q*TAU/4,distance*(1-.26*Math.sin(Math.PI*q)),0,.41+.09*Math.cos(q*TAU));
    ribbon(f,seam,q=>.121*(.3+.7*Math.cos(q*Math.PI)**2),edge,.83,6);
    const gap = groundOffset(f,p,yaw+TAU/8,r*.87);
    const aim = groundOffset(f,p,yaw+TAU/8,r*(.75-.22*t),0,.38);
    shard(f,gap,aim,.14,brass,.93);
    glint(f,aim,.2,edge.light,.8,yaw);
  }
  glow(f,p,r*.84,edge.main,.13+.29*t,true);
  glint(f,lift(p,.51),.26+t*.48,iris.light,.84,.78);
}

export function astrolabe(f,p,e,ab,hostile,start) {
  const r = e.radius;
  const progress = clamp01(1-(e.delay||0)/(ab.delay||1));
  switch (e.key) {
    case 'rift_lance':
      return lance(f,e,p,ab,hostile,start);
    case 'stillpoint':
      return compass(f,p,r,out(progress),1,false);
    case 'dread_well':
      return aperture(f,p,r,e.delay>0 ? .34+.61*progress : clamp01(e.t*2),progress);
    case 'unmake':
      return collapse(f,p,r,progress);
  }
}

function breakSky(f,p,r,t,alpha) {
  // The four plates snap into the fault. Dark fill stays at ground
  // level so that the shock has a silhouette on grass and pale roads.
  const height = 3.84*(1-.53*t);
  const split = q => offset(p,.57,Math.sin(q*Math.PI*4)*.17,Math.sin(q*6)*.34,q*height);
  const arc = q => Math.sin(Math.PI*q)**.58;
  ribbon(f,split,q=>.56*arc(q)*alpha,voidInk,alpha,12);
  for (const side of [-1,1]) {
    const lip = q => offset(split(q),.57,0,.48*arc(q)*side*alpha);
    ribbon(f,lip,q=>.09*arc(q),edge,.94*alpha,12);
  }
  for (let i=0;i<8;i++) {
    const yaw = i*TAU/8+.22;
    let prev = p;
    for (let j=1;j<=4;j++) {
      const q = j/4;
      const fractured = groundOffset(f,p,yaw,r*q*(.56+.33*out(t)),(variation(i*4+j)-.5)*.57,.33);
      const width = .19-.12*q;
      streak(f.ink,prev,fractured,width,voidInk.shade,alpha,width*.76,iris.main);
      streak(f.light,prev,fractured,.061,edge.main,.98*alpha,.047,edge.light);
      prev = fractured;
    }
    const depth = r*(.36+.48*t);
    const rise = .32+Math.sin(t*Math.PI)*(.81+variation(27+i));
    const rock = offset(p,yaw,depth,0,rise);
    shard(f,offset(rock,yaw,-.6,0,-.32),offset(rock,yaw,.33,0,.38),.25*alpha,i%3 ? iris : brass,alpha,.48);
    glint(f,rock,.32,iris.light,alpha,.81);
    if (f.reduced) continue;
    for (let j=0;j<(f.low?2:5);j++) {
      const spin = variation(i*9+j);
      const mote = offset(p,yaw+.36*spin,depth*.86,0,rise*(.67+spin));
      streak(f.light,mote,offset(mote,yaw,-.43,0,-.38),.072*alpha,edge.light,alpha);
    }
  }
  const top = split(.73);
  glow(f,top,1.2,edge.main,.67*alpha);
  glint(f,top,.67*alpha,edge.light,alpha,.31);
  glow(f,p,r*.95,edge.main,.65*alpha,true);
}

export function starFall(f,cue,t,alpha) {
  const p = lift(cue.p,.24), r = cue.radius;
  switch (cue.spell) {
    case 'stillpoint':
      return compass(f,p,r,t,alpha,true);
    case 'dread_well':
      for (let i=0;i<3;i++) {
        const a = i*TAU/3-.84*t;
        const tip = offset(p,a,r*(.84-.66*t),0,.12);
        const tail = offset(tip,a,.33,0,.43+.68*(1-t));
        shard(f,tail,tip,.16,iris,alpha,.28);
        glint(f,tip,.43,iris.light,alpha,a);
        glow(f,tip,.69,iris.main,alpha*.6);
      }
      return;
    case 'unmake':
      return breakSky(f,p,r,t,alpha);
  }
}

export function takeBearing(f,{spell,hand,yaw},t,alpha) {
  const paint = spell==='stillpoint' ? glass : spell==='unmake' ? edge : iris;
  const r = spell==='unmake' ? 1.03 : .73;
  const d = r*(.56+.45*t);
  const c = offset(hand,yaw,.21+t*.42,0,.12);
  for (let i=0;i<3;i++) {
    const a = TAU*i/3+t;
    const gem = satellite(c,yaw,a,d);
    const next = satellite(c,yaw,a+TAU/3,d);
    streak(f.ink,gem,next,.036,brass.main,.87*alpha,.036,brass.light);
    shard(f,gem,satellite(c,yaw,a,d*.41),.081,paint,alpha);
    glint(f,gem,.18,paint.light,alpha,a);
  }
  glint(f,c,r*.63,paint.light,.92*alpha,t);
  glow(f,c,r,paint.main,.53*alpha);
}
