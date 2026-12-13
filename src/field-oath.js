// Aldren carries the paired gold feathers of his cloak into Stand Fast.
// His blade leaves a broad green shadow even with the sunlit edge out.
import { FIELD_PAINT } from './field-combat-art.js';
import {
  TAU, between, clamp01, glint, glow, groundOffset, heading, lift, mix, offset, out, ribbon, shard, streak, variation,
} from './field-strokes.js';

const gold=FIELD_PAINT.sven;
const pine={shade:0x113837,main:0x35a685,light:0xc2ffdb};
const steel={shade:0x384d64,main:0xa7c0cd,light:0xfffbee};
const storm={shade:0x26608f,main:0x65ccfc,light:0xe0ffff};
export const lionheart=hero=>hero.spellBuffs?.['gods_strength:'+hero.id]?.t>0;

export function greatblade(f,hero,tip,yaw,t,alpha) {
  const sun=lionheart(hero), color=sun ? gold : steel;
  const elbow=offset(tip,yaw,-.37,0,-.72);
  streak(f.light,tip,elbow,.074,color.light,alpha);
  glint(f,tip,(sun ? .42 : .21)+t*.23,color.light,alpha,.69-t*.34);
  if (sun) glow(f,tip,.83,gold.main,alpha*.49);
}

export function overhead(f,cue,age) {
  const {sword,p,from,yaw,might}=cue;
  const t=f.reduced ? .46 : out(age);
  const alpha=1-age*age;
  const size=Math.max(1.49,Math.hypot(p.x-from.x,p.z-from.z)+.64);
  const color=might ? gold : steel;
  // The far end of the fuller tips before the stroke flattens. Keep
  // the tip at hand height on the left and brush the turf on the right.
  const angle=q=>-.93+q*2.93+.69*t;
  const path=q=>{
    const a=angle(q);
    const arc=offset(from,yaw+a,size,0,1.21-1.83*q+.16*Math.cos(a));
    if (!sword || !f.visible(sword.x,sword.z)) return arc;
    return between(sword,arc,.61+.39*Math.sin(.5*Math.PI*q));
  };
  const width=q=>Math.sin(q*Math.PI)**.77;
  ribbon(f,q=>lift(path(q),-.18),q=>width(q)*.26,pine,.86*alpha,12);
  ribbon(f,path,q=>width(q)*(might ? .32 : .24),color,alpha,13);
  ribbon(f,q=>lift(path(q),.16),q=>width(q)*.051,gold,.83*alpha,11);
  const lead=path(.62-.18*t);
  glint(f,lead,might ? .57 : .34,color.light,alpha,.31);
  if (might) glow(f,lead,.87,gold.main,.57*alpha);
}

function crest(f,p,a,r,alpha) {
  const v=(x,y,d=0)=>offset(p,a,r*d,r*x,r*y);
  for (const s of [-1,1]) {
    const top=v(.19*s,.29), base=v(0,-.54);
    for (let i=0;i<3;i++) {
      const tip=v(s*(1.16-.15*i),.62-.32*i,-.17);
      const root=between(top,base,i*.32);
      const edge=between(top,base,.31+i*.32);
      f.ink.triangle(root,edge,tip,pine.shade,alpha,gold.main);
      streak(f.ink,root,tip,r*.116,gold.main,alpha,0,gold.light);
      streak(f.light,root,tip,r*.041,gold.light,.72*alpha);
    }
  }
  shard(f,v(0,-.61,.01),v(0,.55,.05),.24*r,gold,alpha,.63);
}

// Only retain badges on actual recipients. Allies outside the cast
// radius gain no badge when they enter it later.
export function standFast(f,hero,remaining) {
  const alpha=clamp01(remaining*2);
  const p=f.floor(hero.x,hero.z,.45);
  const a=hero.facing || 0;
  for (const side of [-1,1]) {
    const root=offset(p,a,-.23,side*.89);
    const tail=hero.moving && !f.reduced ? 1.34 : .54;
    const tip=offset(root,a,-tail,side*.26,.24);
    shard(f,tip,root,.12,gold,.94*alpha,.7);
    streak(f.light,lift(root,.06),tip,.061,pine.light,.71*alpha);
    streak(f.ink,lift(root,-.13),offset(tip,a,.16,0,-.13),.048,pine.main,alpha);
  }
}

function call(f,cue,t,alpha) {
  const {hand,p,radius}=cue;
  glint(f,hand,.41,gold.light,alpha,.42);
  for (let i=0;i<8;i++) {
    const a=i*TAU/8;
    const at=groundOffset(f,p,a,radius*(.26+.73*t),0,.26+.39*t);
    if (!f.visible(at.x,at.z)) continue;
    const path=q=>groundOffset(f,at,a,.51*Math.sin(q*Math.PI),q*2.58-1.29,.27+.61*(1-q));
    ribbon(f,path,q=>.135*Math.sin(q*Math.PI),pine,.87*alpha,6);
    const gem=lift(at,.44);
    shard(f,at,gem,.126,gold,alpha);
    glint(f,gem,.29,gold.light,alpha,.24);
  }
}

// A gilded, faceted lion mask forms from the sun on the blade. Its
// mane opens in two halves, framing the wearer before falling away.
function lion(f,center,r,t,alpha) {
  const v=(x,y,d=0)=>offset(center,0,-.78*r*y+.62*r*d,r*x,.62*r*y+.78*r*d);
  const dark=0x4b251a;
  const brow=v(0,.56), heart=v(0,-.07), jaw=v(0,-.63);
  for (const side of [-1,1]) {
    const at=(x,y,d)=>v(side*x,y,d);
    const root=at(.21,.02), ear=at(.56,.55), eye=at(.39,.11);
    for (let i=0;i<7;i++) {
      const a=-1.47+i*.39;
      const s=.87+.14*(i%2);
      const tip=at(Math.cos(a)*s+t*.21,Math.sin(a)*s-.04,-.16);
      const base=at(.39*Math.cos(a),.51*Math.sin(a)-.13);
      const edge=at(.55*Math.cos(a+.53),.71*Math.sin(a+.53)-.16);
      f.ink.triangle(base,edge,tip,i%2 ? gold.main : dark,alpha,0xfba53e,.37*alpha);
      streak(f.light,edge,tip,.048*r,gold.light,.46*alpha);
    }
    f.ink.triangle(at(.65,.62),eye,at(.25,.41),dark,alpha,gold.main);
    f.ink.triangle(ear,brow,eye,0xab641b,alpha,gold.main);
    f.ink.triangle(brow,eye,heart,gold.light,alpha,gold.main);
    f.ink.triangle(eye,at(.49,-.18),jaw,0xffbe46,alpha,dark);
    f.ink.triangle(root,eye,jaw,gold.main,alpha,dark);
    f.ink.triangle(heart,root,jaw,gold.main,alpha,gold.light);
    const snout=at(.17,-.36);
    f.ink.triangle(snout,heart,jaw,0xffeabb,alpha,gold.main);
    streak(f.ink,eye,heart,.115*r,dark,alpha,.071*r);
    streak(f.light,at(.32,.059),at(.11,.004),.044*r,pine.light,.83*alpha);
    shard(f,at(.27,-.31),at(.18,-.54),.064*r,steel,alpha);
    streak(f.ink,at(.121,-.24),v(0,-.35),.059*r,dark,alpha,.045*r);
    shard(f,at(.16,.4),at(.42,.77),.095*r,gold,alpha);
  }
  shard(f,brow,v(0,.94),.126*r,gold,alpha);
}

export function raiseStandard(f,cue,t,alpha) {
  const {spell,hand,p}=cue;
  if (spell==='warcry') return call(f,cue,t,alpha);
  if (spell==='storm_hammer') return; // the held mallet is part of the rig
  if (spell!=='gods_strength') return;
  const center=offset(p,0,1.29,-.81*Math.sin(cue.yaw),2.01+.79*t);
  glint(f,hand,.68,gold.light,alpha,.41);
  streak(f.light,hand,center,.079,gold.main,alpha);
  glow(f,center,1.89,gold.main,.23*alpha);
  lion(f,center,.54+.84*t,t,alpha);
}

export function catchStandard(f,cue,t,alpha) {
  const p=offset(cue.p,0,.69,0,(cue.troop ? .57 : .91)+.86*t);
  crest(f,p,0,cue.troop ? .58 : .93,.96*alpha);
  glint(f,lift(p,.3),.39,gold.light,alpha);
}

export function broadSweep(f,cue,t,alpha) {
  const {p,from,yaw,radius,distance}=cue;
  const color=cue.might ? gold : pine;
  glint(f,lift(p,1.33),.51,color.light,alpha,.25);
  if (!from || !f.visible(from.x,from.z) || !(distance>0)) return;
  const origin=Math.hypot(p.x-from.x,p.z-from.z);
  const far=distance*(.17+.81*t);
  const edge=(q,height)=>{
    const side=(q-.5)*2;
    const arc=far*(1-.21*side*side);
    const reach=(origin+arc)/(origin+distance);
    return groundOffset(f,p,yaw,arc,side*radius*reach,height);
  };
  const curve=q=>Math.sin(Math.PI*q);
  ribbon(f,q=>edge(q,.67+.57*curve(q)),q=>.193*curve(q),color,.84*alpha,15);
  ribbon(f,q=>edge(q,.43+.61*curve(q)),q=>.069*curve(q),steel,.81*alpha,13);
  if (f.reduced) return;
  for (let i=0;i<5;i++) {
    const stop=edge(.25*i,.78);
    if (!f.visible(stop.x,stop.z)) continue;
    const root=between(stop,lift(p,1.16),.63);
    streak(f.light,stop,root,.098,color.main,.68*alpha);
    shard(f,between(root,stop,.68),stop,.11,gold,alpha);
  }
}

export const hammerTravel=(e,ab)=>Math.hypot(e.x-e.sx,e.z-e.sz)/ab.projectileSpeed;

// The handle turns around the blue stone in the head. This is the
// same pivot as the live weapon left behind at the instant of release.
function mallet(f,p,a,t,size) {
  const angle=f.reduced ? .17 : t*TAU*1.28;
  const sin=Math.sin(angle), cos=Math.cos(angle);
  const v=(x,y,z=0)=>offset(p,a,size*(sin*y+cos*x),size*z,size*(cos*y-sin*x));
  const handle=v(0,-.86);
  streak(f.ink,handle,p,.099*size,gold.shade,1,.117*size);
  streak(f.light,handle,p,.034*size,gold.light,.76,.052*size);
  shard(f,v(0,-.97),v(0,-.71),.098*size,storm);
  for (const s of [-1,1]) {
    const cap=v(s*.51,0);
    streak(f.ink,p,cap,size*.156,steel.shade,1,size*.188,gold.main);
    streak(f.ink,v(s*.34,0),cap,.234*size,0x96471a,1,.261*size,0xffcb56);
    streak(f.light,v(s*.42,.13),v(s*.42,-.13),.036*size,gold.light,1,.044*size);
  }
  shard(f,v(0,-.21,.12),v(0,.27,.12),.21*size,storm);
  glow(f,p,.78*size,storm.main,.21);
  glint(f,p,.31*size,storm.light,.77,.52);
}

export function thunderclap(f,from,to,t,hostile) {
  if (!from) return;
  const yaw=heading(from,to);
  const arc=Math.min(1.61,.22+.26*Math.hypot(from.x-to.x,from.z-to.z));
  const at=q=>between(from,to,q,(f.reduced ? .17 : arc)*Math.sin(Math.PI*q));
  const head=at(t);
  if (!f.visible(head.x,head.z)) return;
  const wake=Math.max(0,t-(f.reduced ? .16 : .48));
  const path=q=>at(mix(wake,t,q));
  ribbon(f,path,q=>.124*q,storm,.91,8);
  for (const side of [-1,1]) {
    const wind=q=>offset(path(q),yaw,0,side*.29*q,.19*Math.sin(q*TAU*1.51));
    ribbon(f,wind,q=>.039*q,hostile ? gold : steel,.8,7);
  }
  mallet(f,head,yaw,t,.56+.62*out(Math.min(1,3.9*t)));
}

function spark(f,p,tip,yaw,size,alpha) {
  const bend=offset(between(p,tip,.61),yaw,-.23,.21,.23);
  const split=offset(between(p,tip,.39),yaw,.21,-.19,.31);
  for (const [a,b] of [[p,split],[split,bend],[bend,tip]]) {
    streak(f.ink,a,b,size,storm.main,alpha,size*.87,storm.light);
    streak(f.light,a,b,size*.48,storm.light,alpha,size*.43);
  }
}

export function thunderMark(f,p,t,alpha) {
  glint(f,p,.48,storm.light,alpha,.3);
  for (let i=0;i<3;i++) {
    const a=i*TAU/3;
    spark(f,p,offset(p,a,.79*t,0,.63),a,.071,alpha);
  }
}

export function thunderImpact(f,cue,t,alpha) {
  const {p,radius,height}=cue;
  const hit=lift(p,height ?? 1.26);
  const count=f.low ? 6 : 9;
  for (let i=0;i<count;i++) {
    const a=(i+.18*variation(i))*TAU/count;
    const tip=groundOffset(f,p,a,radius*(.41+.57*t));
    if (!f.visible(tip.x,tip.z)) continue;
    spark(f,hit,tip,a,.082,alpha);
    shard(f,tip,offset(tip,a,.12,0,.71*variation(i)),.114,gold,alpha);
  }
  const top=lift(hit,1.74*alpha);
  streak(f.light,hit,top,.151,storm.light,alpha);
  glint(f,top,.51,gold.light,alpha,.59);
  glow(f,lift(p,.22),radius,storm.main,.42*alpha,true);
  glow(f,hit,1.57,storm.main,.39*alpha);
}
