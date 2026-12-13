// Sivra's moving pool is itself a coiled serpent. The hood opens in
// front of a travelling wave, then folds away where the tide settles.
import { FIELD_PAINT } from './field-combat-art.js';
import {
  TAU, between, clamp01, glint, glow, groundOffset, heading, lift, offset, out, ribbon, shard, streak, variation,
} from './field-strokes.js';

const jade=FIELD_PAINT.nightshed;
const ink={ shade:0x103845, main:0x147467, light:0x67dab0 };
const venom={ shade:0x266514, main:0xb2ed42, light:0xfffcab };
const pearl={ shade:0x316d8c, main:0xaaf0eb, light:0xfffee4 };
const honey={ shade:0x9a531c, main:0xffb642, light:0xffef96 };
const danger=0xff6952;

// Iridescent teardrop with two bright faces above and a dark keel.
function drop(f,p,r,alpha,paint=venom) {
  shard(f,lift(p,-r),lift(p,r*1.47),r*.76,paint,alpha,.34);
  const facet=offset(p,0,.13*r,.31*r,.14*r);
  glint(f,facet,r*.91,paint.light,.76*alpha,.24);
}

export function willowSeed(f,p,a,t,alpha) {
  for (const side of [-1,1]) {
    const base=offset(p,a,-.18,side*.49,.16);
    const bud=offset(base,a,.19,side*(-.24*t),.16-.31*t);
    streak(f.ink,base,p,.026,ink.main,alpha,.057,jade.light);
    drop(f,bud,.11,alpha);
  }
  glint(f,p,.16+.21*t,venom.light,alpha,.23);
  glow(f,p,.29+.43*t,jade.main,alpha*.53);
}

export function viperDart(f,p,a,q) {
  const phase=f.reduced ? .37 : q*TAU;
  const path=t=>offset(p,a,-1.29*t,Math.sin(t*4.61+phase)*.31*t,.19*t*Math.cos(phase+5.39*t));
  ribbon(f,path,t=>.191*(1-t*t),ink,.99,8);
  const top=offset(p,a,.31);
  shard(f,offset(p,a,-.29),top,.232,venom);
  for (const side of [-1,1]) {
    const eye=offset(p,a,.09,.16*side,.069);
    const tooth=offset(top,a,.072,.089*side,-.123);
    shard(f,offset(p,a,-.36,.22*side),eye,.091,jade);
    streak(f.ink,eye,tooth,.052,pearl.light,.98);
  }
  glint(f,top,.19,venom.light,.74);
}

export function bite(f,p,a,t,alpha) {
  for (const side of [-1,1]) {
    const jaw=offset(p,a,.16,side*(.39+.27*t),.21+.25*alpha);
    const tooth=offset(jaw,a,.21,-side*.14,-.63);
    shard(f,jaw,tooth,.117,venom,alpha,.21);
    if (!f.reduced) drop(f,offset(tooth,a,.14,0,-.42*t),.078,.92*alpha);
  }
}

export function willowCast(f,cue,t,alpha) {
  const {hand:p,yaw:a}=cue;
  if (!f.visible(p.x,p.z)) return;
  const fang=cue.spell==='faultline';
  const tide=cue.spell==='phase_brake';
  const paint=tide ? ink : fang ? venom : pearl;
  for (const side of [-1,1]) {
    const path=q=>offset(p,a,q*t*(tide ? .93 : .53),
      side*(.32+.29*t)*Math.sin(q*3.7),q*(fang ? -.39 : .8)*t);
    ribbon(f,path,q=>.147*(1-.83*q),paint,alpha,6);
    if (!tide) drop(f,path(.62),.113,alpha,paint);
  }
  glow(f,p,.86,paint.main,.49*alpha);
  glint(f,p,.43,paint.light,alpha,.24);
}

// The projectile shows the actual count committed at cast, even if
// another nearby elimination has since filled the staff's sockets.
function venomFang(f,p,e,ab,hostile,start) {
  const a=Math.atan2(e.dx,e.dz),r=e.radius;
  const travel=Math.max(.01,ab.range-e.remaining);
  const n=e.essenceSpent || 0;
  const length=Math.min(travel,f.reduced ? 1.71 : 4.52);
  const scale=Math.sqrt(f.lineScale || 1);
  const path=(q,side)=>{
    const sideDist=r*(.17+.68*Math.cos(q*6.71))*side;
    const spot=groundOffset(f,p,a,-q*length,sideDist,.57+.26*Math.sin(q*TAU+side));
    if (!start || f.reduced || travel-q*length>2.72) return spot;
    return between(start,spot,out(clamp01((travel-q*length-.46)/2.26)));
  };
  for (const side of [-1,1]) {
    const axis=q=>path(q,side);
    const profile=q=>.244*(1-q*.75)*scale;
    ribbon(f,axis,profile,side===1 ? ink : jade,.97,f.low ? 9 : 15);
    const edge=groundOffset(f,p,a,-.26,r*side);
    const tip=offset(p,a,.38,.24*side,.69);
    const mouth=axis(.14);
    if (!f.visible(edge.x,edge.z) || !f.visible(mouth.x,mouth.z)) continue;
    streak(f.ink,edge,offset(edge,a,-1.14,-side*.34),.119*scale,hostile ? danger : jade.main,.87);
    shard(f,mouth,tip,.37,ink);
    const eye=offset(tip,a,-.29,.13*side,.23);
    shard(f,lift(mouth,.24),eye,.173,venom);
    glint(f,eye,.21,venom.light,1,.42);
    const fang=offset(tip,a,.17,-.146*side,-.59);
    shard(f,tip,fang,.153,pearl,1,.18);
    streak(f.light,tip,fang,.068,venom.light,.88);
    for (let j=1;j<=(f.low ? 3 : 6);j++) {
      const q=.13+.116*j,at=axis(q);
      if (!f.visible(at.x,at.z)) break;
      if (!f.crowded) scute(f,at,axis(q-.13),.21*(1-q*.44),.96);
      const barb=offset(at,a,-.24,.14*side,.31);
      streak(f.ink,at,barb,.097*(1-q*.54),venom.main,.89);
    }
  }
  for (let i=0;i<n;i++) {
    const q=(i+.55)/(n+1);
    const pos=lift(between(path(q,-1),path(q,1),.5),.43);
    if (f.visible(pos.x,pos.z)) drop(f,pos,.216,.97,honey);
  }
  glow(f,p,r*1.43,venom.main,.49,true);
}

function scute(f,p,q,width,alpha) {
  const a=heading(p,q);
  const front=offset(p,a,.18,0,.083);
  for (const side of [-1,1]) {
    const base=offset(p,a,-.046,side*width,.066);
    streak(f.ink,base,front,.053,ink.shade,alpha,.064);
    streak(f.ink,lift(base,.017),lift(front,.024),.023,venom.main,.84*alpha,.041);
  }
}

function hood(f,p,a,r,alpha,hostile) {
  const crown=offset(p,a,-.067*r,0,.92*r);
  const snout=offset(crown,a,.42*r,0,-.18*r);
  const throat=offset(p,a,.24*r,0,.37*r);
  for (const side of [-1,1]) {
    const lobe=offset(crown,a,-.29*r,side*.62*r,-.14*r);
    const broad=offset(lobe,a,-.26*r,-side*.18*r,-.43*r);
    const lip=offset(snout,a,-.09*r,side*.147*r,-.069*r);
    f.ink.strip(lobe,broad,crown,p,ink.shade,alpha,jade.main);
    f.ink.triangle(crown,broad,throat,ink.main,alpha,jade.main);
    f.ink.triangle(lip,snout,throat,venom.main,alpha,ink.main);
    f.ink.triangle(crown,lip,snout,ink.shade,alpha,jade.main);
    streak(f.ink,lobe,crown,.051*r,jade.light,alpha,.086*r);
    const spot=between(lobe,crown,.41);
    streak(f.ink,spot,throat,.083*r,hostile ? danger : venom.main,alpha,.043*r);
    glint(f,spot,.14*r,jade.light,.89*alpha);
    const fang=offset(lip,a,.053*r,side*.041*r,-.32*r);
    shard(f,lip,fang,.081*r,pearl,alpha,.18);
    const eye=offset(lip,a,-.13*r,side*.093*r,.176*r);
    shard(f,crown,eye,.174*r,ink,alpha);
    drop(f,eye,.097*r,alpha,honey);
    const fork=offset(snout,a,.24*r,.061*side*r,-.15*r);
    streak(f.ink,snout,fork,.028*r,0xe63f67,alpha);
  }
}

// Current position drives both the scales and the danger boundary.
// During travel, the caster never discloses the destination early.
function coil(f,p,e,ab,hostile) {
  const r=e.radius;
  const moving=e.remaining>0;
  const alpha=clamp01(e.t*3.8);
  const phase=f.time*1.38;
  const direction=Math.atan2(e.dx,e.dz);
  const age=ab.duration-e.t;
  const yaw=moving || f.reduced ? direction : direction+age*1.38;
  const body=q=>{
    const a=yaw-q*TAU*.89;
    const reach=r*(.72+.063*Math.sin(phase*2.1+q*13.6));
    return groundOffset(f,p,a,reach,0,.31+.14*(1+Math.cos(q*13.4+phase)));
  };
  const sides=f.low ? 14 : 23;
  const size=q=>.26*(1-.67*q);
  ribbon(f,body,size,ink,.94*alpha,sides);
  for (let i=0;i<sides;i++) {
    const a=TAU*i/sides;
    const next=a+TAU/sides;
    const left=groundOffset(f,p,a,r*.81),right=groundOffset(f,p,next,r*.81);
    if (!f.visible(left.x,left.z) || !f.visible(right.x,right.z)) continue;
    f.ink.triangle(left,right,p,ink.main,.12*alpha,ink.shade,.44*alpha);
    if (f.crowded && i%2) continue;
    const q=(i+.26)/sides;
    const root=body(q), tip=body(q+.037);
    if (!f.visible(root.x,root.z)) continue;
    scute(f,root,tip,size(q)*.81,.86*alpha);
  }
  const neck=body(.01);
  if (f.visible(neck.x,neck.z)) {
    const turn=moving ? 0 : f.reduced ? 1 : out(clamp01(age*2.2));
    hood(f,neck,yaw+turn*Math.PI/2,1.14-.35*turn,alpha,hostile);
  }
  const n=f.crowded ? 3 : f.low ? 6 : 10;
  for (let i=0;i<n;i++) {
    const q=(variation(i)+f.time*.74)%1;
    const base=groundOffset(f,p,i*2.4,r*(.14+.47*variation(i+3)),0,.24+.54*q);
    if (!f.visible(base.x,base.z)) continue;
    drop(f,base,.072+.116*Math.sin(q*Math.PI),alpha*(1-q*q),i%3 ? jade : venom);
  }
  glow(f,p,r*.91,jade.main,.29*alpha,true);
}

function petal(f,base,a,length,width,rise,alpha,bright) {
  const l=offset(base,a,length*.54,-width,rise*.23);
  const r=offset(base,a,length*.54,width,rise*.29);
  const mid=offset(base,a,length*.61,0,rise*.37+.079);
  const tip=offset(base,a,length,0,rise);
  if (!f.visible(tip.x,tip.z)) return;
  const paint=bright ? pearl : jade;
  f.ink.strip(base,l,mid,tip,ink.main,alpha,paint.main);
  f.ink.triangle(base,r,mid,ink.shade,alpha,paint.main);
  f.ink.triangle(r,mid,tip,paint.main,alpha,paint.light);
  streak(f.ink,mid,tip,.021,paint.light,alpha);
}

// A six-lobed cup sits above a leafy, transparent rosette. Each spent
// essence lifts a gold stamen as the petals unfold around it.
function soulbloom(f,p,e,ab) {
  const arm=e.delay>0, r=e.radius;
  const age=clamp01((ab.duration-e.t)*3.48);
  const q=f.reduced ? .84 : arm ? clamp01(1-e.delay/ab.delay)*.46 : .46+.54*out(age);
  const fade=clamp01(e.t*2.77);
  const sway=.061*Math.sin(f.time*2.51);
  for (let i=0;i<6;i++) {
    const a=TAU*i/6+.14+sway;
    const outer=groundOffset(f,p,a,r*(.76-.08*q),0,.22);
    const at=groundOffset(f,p,a,r*.23,0,.26);
    if (!f.visible(outer.x,outer.z)) continue;
    if (arm) {
      const bud=groundOffset(f,p,a,r*(.86-.76*q),0,.35+.27*q);
      petal(f,bud,a+Math.PI,.63,.25,.28,fade,true);
      drop(f,lift(bud,.27),.139,fade);
    } else {
      const tip=offset(outer,a,.19,0,.19);
      petal(f,at,a,r*.59,.38,.12,.46*fade,false);
      petal(f,outer,a+.63,.51,.18,.26,.87*fade,false);
      glint(f,tip,.226,pearl.light,.88*fade,a);
      if (!f.low) {
        const float=(variation(i)+f.time*.55)%1;
        const mote=lift(tip,float*1.26);
        drop(f,mote,.11,.71*(1-float*float)*fade,pearl);
      }
    }
    petal(f,lift(p,.09),a+.24,.42+.67*q,.17+.22*q,1.06-.53*q+sway,fade,true);
  }
  for (let i=0;i<(e.essenceSpent || 0);i++) {
    const pos=offset(p,TAU*i/3,.26,0,.93+.26*q+sway);
    streak(f.ink,lift(p,.27),pos,.043,venom.shade,fade,.029,venom.main);
    drop(f,pos,.134,fade,honey);
  }
  glow(f,lift(p,.7),1.16,pearl.main,.43*fade);
  glow(f,p,r*.91,jade.main,.21*fade,true);
}

export function serpentField(f,p,e,ab,hostile,start) {
  if (e.kind==='tide') return coil(f,p,e,ab,hostile);
  if (e.key==='faultline') return venomFang(f,p,e,ab,hostile,start);
  if (e.key==='soulbloom') return soulbloom(f,p,e,ab);
}

export function bloomBurst(f,cue,t,alpha) {
  const p=lift(cue.p,.23), r=cue.radius;
  const n=f.low ? 6 : 12;
  for (let i=0;i<n;i++) {
    const a=TAU*i/n+t*.52;
    const base=groundOffset(f,p,a,r*(.14+.68*t),0,.31+t*(.41+variation(i)));
    if (!f.visible(base.x,base.z)) continue;
    const height=1.49*alpha;
    const q=offset(base,a,.19,0,height);
    streak(f.light,base,q,.119,pearl.main,alpha);
    drop(f,q,.167,alpha,i%3 ? pearl : venom);
  }
  glint(f,lift(p,.91),1.49*alpha,pearl.light,alpha);
  glow(f,p,r,jade.main,.53*alpha,true);
}

export function venomMark(f,cue,t,alpha) {
  const split=cue.type==='fractureburst', p=lift(cue.p,cue.height);
  for (const side of [-1,1]) {
    const d=split ? 1.04+.67*t : .93-.49*t;
    const knee=offset(p,0,.31,side*d,.47-.32*t);
    const top=offset(knee,0,-.14,side*.39,.51);
    const tip=offset(knee,0,.24,-side*.37,split ? -.91 : -.34);
    if (!f.visible(knee.x,knee.z)) continue;
    shard(f,knee,tip,split ? .21 : .117,split ? pearl : venom,alpha,.21);
    shard(f,top,knee,split ? .194 : .117,ink,alpha,.69);
    if (split) {
      glow(f,knee,.59,venom.main,alpha*.63);
      drop(f,lift(tip,-.34*t),.134,alpha);
      glint(f,tip,.38,venom.light,alpha,.53);
    }
  }
  glow(f,p,.91,venom.main,alpha*.56);
}

export function takeEssence(f,cue,age,alpha) {
  if (!cue.end || !f.visible(cue.end.x,cue.end.z)) return;
  const arc=q=>between(lift(cue.p,.71),cue.end,q*(1.68-.68*q),1.44*Math.sin(q*Math.PI));
  const at=f.reduced ? cue.end : arc(age);
  if (!f.visible(at.x,at.z)) return;
  if (!f.reduced) {
    const tail=q=>arc(Math.max(0,age-q*.23));
    ribbon(f,tail,q=>.082*(1-q),venom,.73*alpha,5);
  }
  const full=cue.count===6;
  drop(f,at,full ? .27 : .206,.94*Math.sqrt(alpha),full ? honey : venom);
  glow(f,at,.68,venom.main,alpha*.63);
}
