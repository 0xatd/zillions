// Iska's blue-green ice forms in sixes. A spindle is a single pointed
// crystal. It opens into a snowflake and fractures into plates on impact.
import { FIELD_PAINT, frozenFor } from './field-combat-art.js';
import {
  TAU, between, clamp01, glint, glow, groundOffset, lift, offset, out,
  ribbon, shard, streak, variation,
} from './field-strokes.js';

const frost = FIELD_PAINT.iska;
const blue = { shade:0x112e76, main:0x2854af, light:0x74e6ff };
const clear = { shade:0x1f77cd, main:0x9feaff, light:0xf4ffff };
const six = TAU/6;

// Slender branches lie on the actual surface, even on a bridge ramp.
function filigree(f,p,r,turn,alpha,hostile=false) {
  for (let i=0;i<6;i++) {
    const a = turn+i*six;
    const arm = groundOffset(f,p,a,r*.56);
    const tip = groundOffset(f,p,a,r);
    if (!f.visible(tip.x,tip.z) || !f.visible(arm.x,arm.z)) continue;
    const w = Math.min(.083,.058*r);
    streak(f.ink,p,tip,w*1.9,blue.shade,alpha*.81,w*.47);
    streak(f.ink,p,tip,w,clear.main,alpha,w*.58,clear.light);
    for (const side of [-1,1]) {
      const q = groundOffset(f,p,a,.78*r,.245*r*side);
      streak(f.ink,arm,q,w*.94,clear.light,alpha,.018,hostile ? 0xff7563 : clear.main);
      if (f.low || r<1.8) continue;
      const corner = groundOffset(f,p,a,.38*r,.21*r*side);
      streak(f.ink,arm,corner,w*.64,clear.main,alpha*.75,.035);
      const bud = groundOffset(f,p,a,.9*r,.12*r*side);
      streak(f.ink,between(arm,tip,.54),bud,w*.62,clear.light,alpha*.92);
    }
  }
}

// A small diamond turns on the shaft, then throws off its outer facets.
export function spindle(f,p,yaw,t,alpha,size=1) {
  const spin = f.reduced ? .36 : t*2.33;
  const point = offset(p,yaw,.38*size);
  const hilt = offset(p,yaw,-.91*size);
  const knob = between(hilt,point,.46);
  shard(f,hilt,point,.243*size,blue,alpha,.42);
  for (let i=0;i<3;i++) {
    const angle = spin+i*TAU/3;
    const dx = Math.cos(angle)*size, dy = Math.sin(angle)*size;
    const edge = offset(knob,yaw,-.57*size,.37*dx,.37*dy);
    const fin = offset(knob,yaw,.22*size,.108*dx,.108*dy);
    shard(f,edge,fin,.086*size,clear,alpha,.68);
    streak(f.ink,fin,point,.054*size,clear.light,alpha,.013*size);
  }
  glint(f,lift(knob,.13*size),.23*size,frost.light,alpha,.27);
}

export function tipIce(f,cue,t,alpha) {
  const { hand,p,yaw,spell } = cue;
  glow(f,hand,.91,frost.accent,.51*alpha);
  if (spell === 'rime_lance') {
    for (const k of [-1,1]) {
      const q = offset(hand,yaw,.71*t,k*(.31+.48*t));
      shard(f,offset(hand,yaw,-.72,k*.31),q,.11*alpha,clear,alpha);
    }
    return;
  }
  const r = spell === 'whiteout' ? 1.43 : 1.08;
  for (let i=0;i<6;i++) {
    const a = i*six+yaw;
    const base = groundOffset(f,p,a,r*(.67+.22*t));
    const end = offset(base,a,.26,0,(.45+.53*variation(i))*t);
    shard(f,base,end,.145*alpha,blue,alpha,.36);
    if (f.reduced) continue;
    const tip = lift(end,.31+.64*t);
    streak(f.light,tip,base,.045,frost.light,alpha);
  }
  glint(f,hand,.67*alpha,frost.light,alpha,.38);
}

// First contact is at the leading point. The two lateral fins mark the
// full collision width and the rear blades stay behind the moving point.
function lance(f,p,e,ab,hostile) {
  const yaw = Math.atan2(e.dx,e.dz);
  const r = e.radius;
  const reach = Math.max(.05,ab.range-e.remaining);
  let trail = Math.min(reach,f.reduced ? 1.69 : 4.39);
  for (let i=1;i<=6;i++) {
    const pos = offset(p,yaw,-trail*i/6);
    if (!f.visible(pos.x,pos.z)) { trail *= (i-1)/6; break; }
  }
  const tip = lift(p,1);
  const foot = groundOffset(f,p,yaw,-trail*.75,0,.96);
  if (trail<.05) {
    glint(f,tip,.43,clear.light,.96,.32);
    return;
  }
  shard(f,foot,tip,.44,blue,1,.55);
  streak(f.light,tip,lift(foot,.36),.147,frost.main,.92,.028,clear.light);
  for (const side of [-1,1]) {
    const base = groundOffset(f,p,yaw,-trail*.45,side*r,.44);
    const peak = groundOffset(f,p,yaw,-trail*.12,side*r*.57,1.12);
    const end = groundOffset(f,p,yaw,-trail*.86,side*r*.7,.58);
    shard(f,base,peak,.24,frost,1,.28);
    shard(f,end,peak,.21,clear,.88,.52);
    const edge = groundOffset(f,p,yaw,0,side*r,.28);
    const back = groundOffset(f,p,yaw,-trail,side*r,.28);
    streak(f.ink,edge,back,.115,hostile ? 0xff665a : 0x40efdd,.97,.024,blue.shade,.19);
    streak(f.ink,edge,peak,.066,clear.light,.94);
    if (!f.reduced) for (let i=0;i<4;i++) {
      const angle = side*(i*1.86-reach*.52);
      const a = groundOffset(f,p,yaw,-trail*(.17+.17*i),r*.57*Math.cos(angle),1.03+.48*Math.sin(angle));
      shard(f,a,offset(a,yaw,-trail*.28),.125,clear,.92-i*.16,.37);
    }
  }
  glow(f,tip,.96,frost.main,.5);
  glint(f,tip,.43,clear.light,.96,.32);
  if (!f.reduced) {
    for (let d=reach%1.84;d<trail;d+=1.84) {
      const a = groundOffset(f,p,yaw,-d);
      if (f.visible(a.x,a.z)) filigree(f,a,1.04,yaw,.55*(1-d/trail));
    }
  }
}

function blizzard(f,p,e) {
  const r = e.radius;
  const alpha = clamp01(e.t*2.12);
  // Raise one additional bank of snow as the final, freezing pulse nears.
  const last = e.pulses===e.total-1;
  const drift = f.time*.69;
  const count = f.crowded ? 12 : f.low ? 22 : 41;
  for (let i=0;i<count;i++) {
    const wind = variation(i+26);
    const t = f.reduced ? .41 : (f.time*(.81+.37*wind)+variation(i))%1;
    const size = .057+.043*wind;
    const a = i*2.408+drift+t*.71;
    const h = .26+(1-t)*(2.24+.73*wind);
    const tip = groundOffset(f,p,a,r*(.19+.71*Math.sqrt(variation(i+9))),0,h);
    if (!f.visible(tip.x,tip.z)) continue;
    const fade = clamp01(Math.min(1-t,t)*6)*alpha;
    const wake = offset(tip,a,0,f.reduced ? 0 : -.27,h*.068);
    streak(f.ink,tip,wake,size,clear.light,fade,size*.23,clear.main,fade*.48);
    if (i%4===1) glint(f,tip,.18+size,clear.light,fade,.42+i);
  }
  // Loose ribbons peel into the wind. Their heights drop in front of
  // units to keep their silhouette and the ground marker readable.
  const bands = f.crowded ? 2 : f.low ? 3 : 5;
  for (let i=0;i<bands;i++) {
    const a = TAU*i/bands + drift*1.72;
    ribbon(f,q=>{
      const angle = a+1.52*q;
      const y = .38+(.48-.48*Math.cos(angle))*(.31+.76*q+(last ? .69 : 0));
      return groundOffset(f,p,angle,r*(.64+.25*q),0,y);
    },q=>Math.sin(q*Math.PI)*(.162+.108*variation(i)),clear,.75*alpha,f.low ? 8 : 13);
  }
  if (last) filigree(f,p,r*.89,0,alpha*.66);
  glow(f,p,r*.92,frost.main,.18*alpha,true);
}

export function frostField(f,p,e,ab,hostile) {
  if (e.kind==='wave') return lance(f,p,e,ab,hostile);
  if (e.delay>0) {
    const q = f.reduced ? .72 : out(clamp01(1-e.delay/ab.delay));
    if (e.key==='whiteout') {
      // The storm opens with banks of wind moving in towards the eye.
      // Ice Break's six branched cracks, by contrast, stay on the floor.
      for (let i=0;i<3;i++) {
        const a = i*TAU/3+q*.88;
        ribbon(f,t=>groundOffset(f,p,a+t*1.93,e.radius*(.92-.46*q*t),
          0,.31+.39*Math.sin(t*Math.PI)),t=>.211*Math.sin(t*Math.PI),clear,.87,f.low?9:14);
      }
      filigree(f,p,e.radius*.27,0,.62);
    } else filigree(f,p,e.radius*(.56+.39*q),0,.68+.32*q,hostile);
    glow(f,p,e.radius*.89,frost.main,.17+.17*q,true);
    for (let i=0;i<6;i++) {
      const base = groundOffset(f,p,i*six,e.radius*.81);
      const end = groundOffset(f,p,i*six,e.radius*.61,0,.37+.52*q);
      if (f.visible(base.x,base.z)) shard(f,base,end,.12+.076*q,blue,.96,.23);
    }
  } else if (e.key==='whiteout') blizzard(f,p,e);
}

// Small and large fracturing pieces follow different arcs. A reduced
// motion hit stays assembled and simply loses opacity.
export function breakIce(f,p,t,alpha,large=false) {
  const q = f.reduced ? .44 : t;
  const n = f.crowded ? 3 : f.low ? 5 : 8;
  const size = large ? 1.46 : .93;
  for (let i=0;i<n;i++) {
    const a = i*2.403;
    const v = variation(i+7);
    const d = size*(.43+v*.49)*out(q);
    const y = q*((.9+variation(i+3))*1.81-3.22*q);
    const chip = offset(p,a,d+.13,0,y*size);
    if (!f.visible(chip.x,chip.z)) continue;
    const end = offset(chip,a,.17+v*.31,0,.22-.48*q);
    shard(f,chip,end,.113*size*alpha,frost,alpha,.26+.34*v);
    if (i%2) glint(f,end,.19*size,clear.light,alpha,.73);
  }
  if (large) glow(f,p,1.26,frost.main,.64*alpha);
}

// Whiteout rolls outwards in alternating drifts, then the fourth
// pulse and Ice Break drive rigid, angular slabs up through the snow.
export function iceStrike(f,cue,t,alpha) {
  const { p,radius:r,spell,final,pulse=1 } = cue;
  const breaking = spell==='ice_break' || final;
  const turn = pulse%2 && !breaking ? six*.5 : 0;
  const amount = breaking ? 1 : .44;
  const center = lift(p,.26);
  if (breaking) filigree(f,center,r*.92,0,alpha*.72);
  for (let i=0;i<6;i++) {
    const a = i*six+turn;
    const rise = clamp01(t*3+.32)*(.16+.84*alpha);
    const d = r*(breaking ? .56 : .16+.57*t);
    const base = groundOffset(f,p,a,d,0,.11);
    const tip = offset(base,a,r*(.16+.11*t),0,rise*(1.16+.93*variation(i))*amount);
    if (!f.visible(tip.x,tip.z) || !f.visible(base.x,base.z)) continue;
    const size = (.25+.19*amount)*(.21+.79*alpha);
    shard(f,base,tip,size,blue,alpha,.32);
    const face = offset(between(base,tip,.27),a,-size*.09,size*.57,.36*size);
    streak(f.ink,face,tip,size*.65,clear.main,alpha,.046,clear.light);
    if (!f.crowded) for (const side of [-1,1]) {
      const foot = offset(base,a,-.17,side*.18);
      const cap = offset(between(base,tip,.68),a,-.23,side*size*1.28);
      shard(f,foot,cap,size*.57,frost,alpha,.31);
    }
    glint(f,tip,.36*alpha,clear.light,alpha,.29);
    if (!breaking && !f.crowded) {
      const q = groundOffset(f,p,a+six,d);
      const b = groundOffset(f,p,a+six*.48,d+.25,0,.23+.29*alpha);
      streak(f.ink,base,b,.073,clear.main,.76*alpha,.139,clear.light);
      streak(f.ink,b,q,.139,clear.light,.76*alpha,.069,clear.main);
    }
  }
  glow(f,center,r,frost.main,.36*alpha,true);
  if (breaking) breakIce(f,lift(center,.48),t,alpha,true);
}

export function winterTouch(f,hero,heroes,time,viewer) {
  const frozen = frozenFor(hero,heroes);
  if (frozen>0) {
    const alpha = clamp01(frozen*4);
    const p = f.floor(hero.x,hero.z,.27);
    for (let i=0;i<6;i++) {
      const a = i*six+.48;
      const height = (.96+.29*variation(i)-.28*Math.cos(a))*alpha;
      const base = offset(p,a,.69);
      const tip = offset(p,a,1.06,0,height);
      shard(f,base,tip,.21*alpha,frost,.86*alpha,.23);
      const next = offset(p,a+six,.86,0,.68*height);
      f.ink.triangle(base,tip,next,blue.main,.27*alpha,clear.light,.49*alpha);
      if (!f.low) glint(f,tip,.19,frost.light,.61*alpha,.62);
    }
    return;
  }
  if (viewer?.key!=='iska' || viewer.dead) return;
  const left = (viewer.spells?.chill?.[hero.id] || 0)-time;
  if (left<=0) return;
  const p = f.floor(hero.x,hero.z,.24);
  const alpha = clamp01(left*2.83);
  for (const side of [-1,1]) {
    const base = offset(p,0,.14,side*1.19);
    const tip = offset(base,0,.07,side*.092,.56);
    shard(f,base,tip,.144,frost,alpha,.53);
    glint(f,tip,.158,frost.light,alpha,.18);
  }
}
