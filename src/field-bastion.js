// Pell carries a leaf shield. The shape repeats at three scales, from
// the tiny badge on a protected ally to the roof over Iron Circle.
import { FIELD_PAINT } from './field-combat-art.js';
import {
  TAU, between, clamp01, glint, glow, groundOffset, lift, offset,
  out, ribbon, shard, streak, variation,
} from './field-strokes.js';

const steel = { shade:0x274464, main:0x87bad6, light:0xe9f9ff };
const ocean = { shade:0x10375a, main:0x1084ad, light:0x59f4df };
const trim = { shade:0x795629, main:0xffba4b, light:0xffefb0 };
const sky = FIELD_PAINT.turtle;
const danger = 0xff7654;

function shield(f,p,yaw,r,alpha,hostile=false,crest=false) {
  const v = (x,h,d=0)=>offset(p,yaw,d*r,x*r,h*r);
  const crown = v(0,.83), foot = v(0,-1);
  const ridge = v(0,.06,.19);
  const rim = hostile ? danger : trim.main;
  for (const side of [-1,1]) {
    const top = v(side*.74,.56);
    const heel = v(side*.61,-.43);
    f.ink.triangle(crown,top,ridge,ocean.main,alpha*.86,sky.light);
    f.ink.triangle(top,heel,ridge,ocean.shade,alpha,ocean.main);
    f.ink.triangle(heel,foot,ridge,ocean.shade,alpha,sky.main);
    const bevel = .083*r;
    streak(f.ink,crown,top,bevel,trim.light,alpha,bevel,rim);
    streak(f.ink,top,heel,bevel,rim,alpha,bevel,trim.light);
    streak(f.ink,heel,foot,bevel,trim.light,alpha,bevel,rim);
    if (crest) {
      const l = v(side*.43,.17,.13), stem = v(0,.01,.25);
      streak(f.light,l,stem,.056*r,sky.light,alpha,.047*r);
      streak(f.light,v(side*.32,-.19,.14),v(0,-.31,.21),.053*r,sky.accent,alpha,.04*r);
    }
  }
  shard(f,v(0,-.54,.19),v(0,.52,.19),r*.17,trim,alpha,.68);
}

export function shieldCrest(f,p,q,alpha) {
  shield(f,p,0,.51+.16*q,alpha);
  for (const side of [-1,1]) {
    const shoulder = offset(p,0,0,side*(.92-.24*q),.24);
    const tip = offset(shoulder,0,0,-.19*side,-.69);
    streak(f.ink,shoulder,tip,.094,trim.main,alpha,0,trim.light);
    const crown = offset(shoulder,0,-.12,-.09*side,.44);
    shard(f,shoulder,crown,.081,trim,alpha);
  }
}

// From the real upstroke of a short blade to the contact at chest
// height. Its arc stays much narrower than a cleaving greatsword.
export function sentinelCut(f,{sword,p,from,yaw,evaded,blocked},t) {
  const q = f.reduced ? .38 : out(t);
  const across = Math.sin(yaw)<0 ? -1 : 1;
  const raised = offset(from,yaw,.39,.12*across,1.74);
  const start = sword ? between(sword,raised,.51) : raised;
  const stop = offset(p,yaw,.47,-.64*across,-.73);
  const grip = offset(p,yaw,.34,.97*across,1.15);
  const strike = v => {
    // A curved edge on the way down, a straight run through the target.
    if (v>.74) return between(p,stop,(v-.74)/.26);
    const u = v/.74;
    return between(between(start,grip,u),between(grip,p,u),u);
  };
  const path = v=>strike(q*.54+v*(.8-.34*q));
  const alpha = 1-t*t;
  ribbon(f,path,v=>.24*Math.sin(Math.PI*v)**.74,steel,.93*alpha,11);
  ribbon(f,v=>offset(path(v),yaw,-.1,0,-.21),v=>.076*Math.sin(Math.PI*v),ocean,.91*alpha,9);
  const brush = v=>offset(path(v),yaw,.17,0,.14);
  ribbon(f,brush,v=>.047*Math.sin(Math.PI*v),trim,.79*alpha,9);
  glint(f,path(.62),.36*alpha,sky.light,.91*alpha,yaw);
  if (evaded || blocked) return;
  for (let i=0;i<(f.low ? 4 : 7);i++) {
    const side = (i%2 ? -1 : 1);
    const tip = offset(p,yaw,(variation(i)-.53)*.91,side*(.42+.69*q),.6*(variation(i+7)-.5)+.64*q);
    streak(f.light,tip,offset(tip,yaw,-.27,-side*.21,-.26),.057*alpha,trim.light,alpha);
  }
}

// Last Stand warns all sides of an instant taunt. Only the captain
// keeps a visible spined guard after that first shock has passed.
export function lastStand(f,{p,hostile,radius},t,alpha) {
  const r = radius || 7;
  const wave = r*(f.reduced ? .89 : .24+.66*t);
  const n = f.low ? 12 : 16;
  for (let i=0;i<n;i++) {
    const a = TAU*i/n;
    const root = groundOffset(f,p,a,wave);
    const back = groundOffset(f,p,a,wave-.54,0,.31+.39*(1-t));
    const wing = .1+.16*t;
    for (const side of [-1,1]) {
      const point = offset(root,a,0,side*wing);
      f.ink.triangle(point,root,back,hostile ? danger : sky.accent,.79*alpha,sky.main,.12*alpha);
      streak(f.ink,point,back,.063,sky.light,.81*alpha);
    }
    if (i%2) continue;
    const brace = offset(root,a,.21,0,.15);
    shard(f,brace,offset(brace,a,-.41,0,.66*(1-t)),.145,trim,alpha);
    glint(f,brace,.21,trim.light,alpha,a);
  }
  for (let i=0;i<6;i++) {
    const a = TAU*i/6+.29;
    const foot = groundOffset(f,p,a,1.38+.73*t);
    const shoulder = lift(foot,.62+.37*t);
    const spike = offset(shoulder,a,.69,0,.53);
    shield(f,shoulder,a,.59,alpha,hostile,true);
    shard(f,shoulder,spike,.174,trim,alpha);
    glint(f,spike,.24,sky.light,alpha);
    streak(f.light,shoulder,lift(shoulder,.97),.079,sky.accent,.83*alpha);
  }
  glow(f,lift(p,.3),r*.58,sky.main,.27*alpha,true);
}

export function spines(f,hero,hostile) {
  const base = f.floor(hero.x,hero.z,.8);
  const alpha = clamp01(hero.fortifyT*2.7);
  const wave = Math.sin(f.time*4)*.032;
  for (let i=0;i<6;i++) {
    const a = TAU*i/6+.29;
    const inner = offset(base,a,1.23,0,wave+.13);
    const tip = offset(inner,a,.61,0,.43);
    const root = offset(inner,a,-.11,0,-.32);
    shard(f,root,tip,.227,trim,alpha,.58);
    for (const side of [-1,1]) {
      const point = offset(inner,a,-.12,side*.49,.36);
      const top = lift(inner,.31);
      f.ink.triangle(root,top,point,ocean.shade,alpha,ocean.main);
      streak(f.ink,top,point,.052,hostile?danger:sky.accent,.91*alpha,.029,sky.light);
    }
    if (!(i%2)) glint(f,lift(tip,.02),.24,trim.light,.88*alpha);
  }
}

// At an actual hit a few of the raised thorns kick back. Short sparks
// stay beside the shield. No line points across the fog at an attacker.
export function deflect(f,{p,yaw},t) {
  const q = f.reduced ? .36 : out(t);
  const shell = offset(p,yaw,-.35,0,.59);
  shield(f,shell,yaw+Math.PI,.49,1-t);
  for (let i=-1;i<=1;i++) {
    const base = offset(shell,yaw,-.41-.67*q,i*(.41+.61*q),.45*q);
    shard(f,shell,base,.15*(1-t),trim,1-t,.25);
    glint(f,base,.19*(1-t),sky.light,1-t,i);
  }
}

export function rush(f,{from,end,hostile,yaw,radius},t,alpha) {
  const depart = from && f.visible(from.x,from.z);
  const arrive = end && f.visible(end.x,end.z);
  if (depart) {
    for (let i=0;i<5;i++) {
      const a = i*TAU/5;
      const root = groundOffset(f,from,a,.3+.73*t);
      shard(f,root,offset(root,a,.24,0,.43*alpha),.114,steel,alpha);
    }
  }
  if (arrive) {
    const q = out(t);
    const r = (radius||3.5)*(.68+.31*q);
    const pieces = 8;
    for (let i=0;i<pieces;i++) {
      const a = i*TAU/pieces+yaw;
      const path = v => groundOffset(f,end,a+(v-.5)*.58,r,0,.22+.21*Math.sin(v*Math.PI));
      ribbon(f,path,v=>.151*Math.sin(Math.PI*v),ocean,alpha,5);
      const tip = path(.5);
      shard(f,tip,lift(tip,.48*alpha),.155,trim,alpha);
      if (!(i%2)) glint(f,lift(tip,.24*alpha),.29,sky.light,alpha,a);
    }
    glow(f,lift(end,.29),r*.87,sky.main,.29*alpha,true);
  }
  if (!arrive || !depart || f.reduced) return;
  const length = Math.hypot(end.x-from.x,end.z-from.z);
  if (length<.58) return;
  for (const side of [-1,1]) {
    const curl = v=>Math.sin(Math.PI*v);
    const trail = v=>offset(between(from,end,v),yaw,0,side*(.43+.47*curl(v)),.45+.52*curl(v)+.12*side);
    ribbon(f,trail,v=>.18*curl(v)**.63,sky,.84*alpha,11);
    ribbon(f,v=>offset(trail(v),yaw,0,side*.27,.17),v=>.061*curl(v),trim,.87*alpha,9);
    for (let j=1;j<5;j++) {
      const v=j*.19;
      const tip=offset(trail(v),yaw,.11*t,side*(.12+.31*t),.13);
      if (f.visible(tip.x,tip.z)) shard(f,offset(tip,yaw,-.27),tip,.068,steel,.76*alpha);
    }
  }
  // Each afterimage resolves nearer the arriving shield.
  for (let i=0;i<3;i++) {
    const pos = between(from,end,.18+.28*i+.18*t,.87);
    if (f.visible(pos.x,pos.z))
      shield(f,pos,yaw,.34+.073*i,alpha*(.29+.14*i),hostile);
  }
}

// An articulated shell built around a clear central opening. The rim
// follows the ground while the upper lip is carried by the captain.
// Each hinged panel breathes just after the matching impact beat.
export function ironCircle(f,p,e,hostile) {
  const r = e.radius, n = 12;
  const remaining = clamp01(e.t*2.5);
  const beat = f.reduced ? .38 : (e.t/(e.interval || 1))%1;
  const pressure = .73+.27*beat*beat;
  const side = hostile ? danger : sky.accent;
  const at = i => {
    const a = TAU*i/n;
    const base = groundOffset(f,p,a,r*.952);
    const shoulder = groundOffset(f,p,a,r*.906,0,.39+pressure*(i%2 ? .83 : 1.16));
    const crown = offset(p,a,r*.65,0,pressure*(i%2 ? 2.56 : 2.14));
    return {base,shoulder,crown};
  };
  let prev = at(0);
  for (let i=1;i<=n;i++) {
    const cur = at(i);
    const wash = (.15+.09*beat*beat)*remaining;
    const edge = remaining*(.69+.22*beat);
    const chime = !(i%2);
    const a = i*TAU/n;
    f.ink.strip(prev.base,cur.base,prev.shoulder,cur.shoulder,ocean.shade,wash,side,wash*.53);
    f.ink.strip(prev.shoulder,cur.shoulder,prev.crown,cur.crown,sky.main,wash*.76,sky.light,.035*remaining);
    streak(f.ink,prev.base,cur.base,.062,ocean.shade,.91*remaining,.065,sky.main);
    streak(f.ink,prev.shoulder,cur.shoulder,.044,side,edge,.029,sky.light);
    streak(f.ink,cur.shoulder,cur.crown,.034,chime ? trim.light : sky.light,.68*edge,.023,side,.26*edge);
    streak(f.ink,prev.crown,cur.crown,.033,sky.light,edge*.45,.029,side,.39*edge);
    streak(f.ink,cur.base,cur.shoulder,chime?.074:.034,chime ? trim.main : ocean.main,edge,.04,sky.light);
    if (chime) {
      shield(f,cur.shoulder,a,.56,edge,hostile,true);
      glint(f,lift(cur.shoulder,.42),.19+.13*beat,trim.light,edge,a);
      glow(f,cur.shoulder,.78,sky.main,.28*remaining);
    } else {
      shard(f,lift(cur.crown,-.19),lift(cur.crown,.26),.114,trim,.79*edge);
      glint(f,cur.crown,.17,sky.light,edge);
    }
    prev = cur;
  }
}

export function ironPulse(f,{p,radius,hostile},t,alpha) {
  const side = hostile ? danger : sky.accent;
  for (let i=0;i<6;i++) {
    const a = TAU*i/6;
    const q = f.reduced ? .87 : out(t);
    const radial = v=>groundOffset(f,p,a+v*.09,radius*(.38+.53*q)*(.67+.33*v),0,.27+.37*v);
    const head = radial(1);
    const heel = radial(0);
    const width = .16+.11*t;
    for (const s of [-1,1]) {
      const ridge = offset(head,a,-.33,s*width,.12);
      f.ink.triangle(head,ridge,heel,side,.84*alpha,sky.main,0);
      streak(f.ink,head,ridge,.043,sky.light,alpha);
    }
    if (!f.reduced) {
      const up = offset(head,a,0,0,.26+.39*q);
      streak(f.light,head,up,.048,side,alpha);
      glint(f,up,.2,sky.light,alpha,.4);
    }
  }
  glow(f,lift(p,.25),radius*.86,sky.main,.18*alpha,true);
}

// This is the shield proc on the actual protected unit. The cast that
// created the field can be far outside this viewer's sight.
export function receiveShield(f,{p,spell,hostile},t,alpha) {
  const shell = spell==='shell_guard';
  const center = offset(p,.17,.74,.59,.88+.54*t);
  const size = (shell ? .76 : .57)*(.74+.26*t);
  shield(f,center,.14,size,alpha,hostile,true);
  glint(f,lift(center,size*.76),.34,trim.light,alpha,.57);
  glow(f,center,size*1.2,sky.accent,.22*alpha);
  for (const s of [-1,1]) {
    const out = offset(center,.14,.03,size*s*.94);
    streak(f.light,out,lift(out,.39*alpha),.056*alpha,sky.light,alpha);
  }
}

export function armorBadge(f,hero,hostile) {
  let guard = 0;
  for (const name in hero.spellBuffs) {
    const buff = hero.spellBuffs[name];
    if (buff.kind==='bastion' || buff.kind==='shell_guard')
      guard = Math.max(guard,buff.t);
  }
  if (guard<=0 || hero.fortifyT>0) return;
  const p = f.floor(hero.x,hero.z,.49+.037*Math.cos(f.time*4));
  const alpha = clamp01(guard*2.4);
  for (const side of [-1,1]) {
    const pos = offset(p,.16,.22,side*1.02);
    shield(f,pos,.16+side*.52,.36,alpha,hostile);
    glint(f,lift(pos,.28),.16,sky.accent,alpha,.24*side);
  }
}
