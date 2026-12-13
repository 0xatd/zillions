// Eamon's wings carry a turquoise shadow like the summoned spirits.
// The long front feather takes the upstroke before the three behind it.
import { FIELD_PAINT } from './field-combat-art.js';
import {
  TAU, between, clamp01, glint, glow, groundOffset, lift, offset, out, ribbon, shard, streak, variation,
} from './field-strokes.js';

const gold=FIELD_PAINT.aaron;
const down={shade:0x287688,main:0xa4ebef,light:0xfffdec};
const balm={shade:0x166956,main:0x6ae1ac,light:0xf5ffde};

function pinions(f,p,yaw,size,beat,alpha) {
  for (const side of [-1,1]) {
    const xy=(along,across,height)=>offset(p,yaw,size*along,side*size*across,size*height);
    const elbow=xy(.06,.4,.27+.16*beat);
    const tip=xy(-.33,1-.21*beat*beat,.36+.59*beat);
    if (!f.visible(tip.x,tip.z)) continue;
    const back=xy(-.4,.36,.13+.18*beat);
    f.ink.triangle(p,elbow,back,gold.light,alpha,down.main);
    f.ink.triangle(elbow,tip,back,gold.light,alpha,down.main);
    for (let i=0;i<4;i++) {
      const t=i/4;
      const base=between(elbow,p,.81*t);
      const edge=xy(-.5-.37*t,.96-.61*t-.17*beat*beat,.29+.59*beat-.46*t);
      shard(f,base,edge,size*(.093+.043*t),i>0 ? down : gold,alpha,.42);
    }
    streak(f.light,p,elbow,.065*size,gold.main,alpha,.073*size);
    streak(f.light,elbow,tip,.082*size,gold.light,alpha);
  }
}

export function kindleSun(f,hand,yaw,t,alpha) {
  const p=offset(hand,yaw,.12);
  glow(f,p,.56+.41*t,gold.main,.55*alpha);
  glint(f,p,.28+.22*t,gold.light,.81*alpha,(1-t)*.86);
  for (let i=0;i<4;i++) {
    const a=i*TAU/4+.47;
    const ray=r=>offset(p,yaw,0,r*Math.cos(a),r*Math.sin(a));
    shard(f,ray(.68-.48*t),ray(.32-.22*t),.061,gold,alpha);
  }
}

export function dove(f,p,yaw,q) {
  const beat=f.reduced ? .34 : Math.cos(q*TAU-.5);
  pinions(f,p,yaw,.91,beat,1);
  shard(f,offset(p,yaw,-.51),offset(p,yaw,.34),.164,gold);
  glow(f,p,.39,gold.main,.43);
  glint(f,offset(p,yaw,.23),.34,gold.light,1);
}

export function scatterDown(f,p,yaw,t,alpha) {
  for (let i=0;i<5;i++) {
    const side=i%2 ? -1 : 1, spread=.32+.73*variation(i);
    const tip=offset(p,yaw,-i*.18*t,spread*side*t,(1.36-.26*i)*t-.56*t*t);
    const end=offset(tip,yaw,-.31*alpha,side*.25*alpha,.19*alpha);
    shard(f,tip,end,.074*alpha,i%2 ? down : gold,alpha);
  }
}

export function raiseSun(f,cue,t,alpha) {
  const {hand,yaw,spell}=cue;
  const choir=spell==='choir';
  const color=spell==='still_ward' ? down : spell==='mending_pulse' ? balm : gold;
  const r=choir ? .86 : .61;
  glow(f,hand,r*1.4,color.main,alpha*.63);
  glint(f,hand,r,color.light,alpha,(1-t)*.77);
  if (spell==='summon' || choir) {
    const star=lift(hand,t*.83);
    streak(f.light,hand,star,.12,color.main,alpha);
    glint(f,star,.45,color.light,alpha,.77);
  } else if (spell==='still_ward' && cue.aim && !f.reduced) {
    const path=q=>between(hand,lift(cue.aim,.58),q,.84*Math.sin(Math.PI*q));
    const progress=clamp01(t*1.42);
    ribbon(f,q=>path(progress*q),q=>q*.082,down,alpha,8);
    glint(f,path(progress),.39,down.light,alpha);
  } else if (spell==='mending_pulse') {
    pinions(f,hand,yaw,.62,t-.23,alpha);
  }
}

// Each entrance stands at its own legal spawn, even when the wings
// separate at a wall. The real sentinel can fly out before it closes.
export function spiritGate(f,p,greater,t,alpha) {
  const foot=lift(p,.22);
  const crown=lift(p,1.26+1.4*t);
  const center=lift(p,1.02+.96*t);
  const size=(greater ? 1.47 : 1.19)*(.42+.58*t);
  pinions(f,center,0,size,.85-1.19*t,alpha);
  glint(f,crown,.61-.18*t,gold.light,alpha);
  streak(f.light,foot,crown,.11*alpha,down.main,alpha,.05*alpha,gold.light);
  for (const side of [-1,1]) {
    const path=q=>offset(between(foot,crown,q),.21,0,side*.57*Math.sin(q*Math.PI));
    ribbon(f,path,q=>.072*Math.sin(q*Math.PI),gold,alpha*.92,6);
  }
  glow(f,foot,1.31,down.main,.65*alpha,true);
  if (!f.reduced) {
    for (let i=0;i<(f.low ? 3 : 6);i++) {
      const spark=offset(foot,i*2.4,.44+.41*variation(i),0,t*(1.33+variation(i)));
      streak(f.light,spark,lift(spark,-.59),.049,gold.main,alpha);
      glint(f,spark,.14,gold.light,alpha,.67);
    }
  }
}

// Keep green crosses for actual recipients. Curving flights of feathers
// reach the full radius instead of suggesting healing on empty ground.
export function benediction(f,cue,t,alpha) {
  const {p,radius,spell}=cue;
  const choir=spell==='choir', color=choir ? gold : balm;
  const rays=f.low ? 6 : choir ? 12 : 9;
  const reach=f.reduced ? .85 : .17+.81*t;
  for (let i=0;i<rays;i++) {
    const a=i*TAU/rays+.13;
    const path=q=>{
      const h=choir ? .68 : .38;
      const r=reach*(.61+.39*q);
      return groundOffset(f,p,a+.36*(1-q),r*radius,0,.23+h*(1-q*q)+.33*t);
    };
    const tip=path(1);
    if (!f.visible(tip.x,tip.z)) continue;
    ribbon(f,path,q=>.09*Math.sin(Math.PI*q),color,.87*alpha,5);
    shard(f,path(.83),tip,.095,color,alpha);
    glint(f,tip,.31,color.light,alpha,.44);
    if (choir && !f.reduced) {
      const flash=lift(tip,1.42*variation(i)*t);
      streak(f.light,tip,flash,.06,color.main,alpha);
      glint(f,flash,.24,gold.light,alpha);
    }
  }
  glow(f,lift(p,.21),reach*radius,color.main,.35*alpha,true);
}

// A quartet of pointed arches lifts over the boundary, leaving the
// center of the ward clear for heads, labels and incoming projectiles.
export function sanctuary(f,p,e,ab,hostile) {
  const ready=e.delay<=0;
  const progress=ready ? 1 : clamp01(1-e.delay/ab.delay);
  const t=f.reduced ? .64 : out(progress);
  const alive=ready ? clamp01(e.t*2) : 1;
  const r=e.radius;
  const rim=hostile ? 0xff8461 : 0x65e7ca;
  for (let i=0;i<4;i++) {
    const a=i*TAU/4;
    const breath=f.reduced ? 0 : .11*Math.cos(i*Math.PI+f.time*2);
    const height=ready ? .72+breath : 1.7-t;
    const reach=(ready ? .84 : .35+t*.49)*r;
    const path=q=>groundOffset(f,p,a+q*.53,reach-.32*Math.abs(q),0,.25+height*(1-Math.abs(q))**1.74);
    const apex=path(0);
    if (!f.visible(apex.x,apex.z)) continue;
    for (const side of [-1,1]) {
      ribbon(f,q=>path(side*q),q=>.058*(1-q*q),down,.72*alive,5);
      const outer=path(.62*side);
      if (f.visible(outer.x,outer.z)) streak(f.light,outer,apex,.044,rim,alive);
    }
    shard(f,lift(apex,-.22),lift(apex,.19),.11,gold,alive);
    glint(f,apex,.31,down.light,alive);
    if (!f.low && !f.reduced && ready) {
      const phase=(i*.36+f.time*.5)%1;
      const dust=groundOffset(f,p,a+phase*.45,r*(.52+.28*phase),0,.31+.82*phase);
      glint(f,dust,.23,down.light,alive*Math.sin(phase*Math.PI));
    }
  }
}

export function openWard(f,cue,t,alpha) {
  const {p,radius}=cue;
  for (let i=0;i<8;i++) {
    const a=i*TAU/8;
    const root=groundOffset(f,p,a,radius*(.35+.48*t));
    if (!f.visible(root.x,root.z)) continue;
    const tip=offset(root,a,.21,0,.31+1.29*t);
    streak(f.light,root,tip,.14,down.main,.84*alpha,.016);
    glint(f,tip,.28,gold.light,alpha);
  }
  glow(f,lift(p,.19),radius,down.main,alpha*.34,true);
}
