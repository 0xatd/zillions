// Brann's signature is the concave edge on the back of his broad blade.
// A raised steel edge becomes a pair of horns, then a hooked scar.
import { FIELD_PAINT } from './field-combat-art.js';
import {
  TAU, between, clamp01, glint, glow, groundOffset, lift, offset, out, ribbon, shard, streak, variation,
} from './field-strokes.js';

const scar = FIELD_PAINT.axe;
const brass = { shade:0x8b3311, main:0xf49a37, light:0xfff6b6 };
const iron = { shade:0x42142b, main:0xb14732, light:0xffe799 };
const sides = [-1,1];

export function hone(f,p,yaw,q,alpha) {
  const tip = offset(p,yaw,.11,0,.38*q);
  const root = offset(p,yaw,-.12,0,-.47);
  streak(f.ink,root,tip,.096,scar.main,.66*alpha,.036,brass.light);
  streak(f.light,root,tip,.043,brass.main,.78*alpha,.059,brass.light);
  glint(f,tip,.18+.23*q,brass.light,alpha,-.31);
  glow(f,p,.63,scar.main,.52*alpha);
}

export function hew(f,cue,t) {
  const {p,yaw,from,sword}=cue;
  const q=f.reduced ? .4 : out(t);
  const start=sword || offset(from,yaw,.81,-.65,1.07);
  const end=offset(p,yaw,.19,.87,-.81);
  const center=offset(p,yaw,.36,-.16,.68);
  const trail=v=>{
    const u=.49*q+.64*v;
    return between(between(start,center,u),between(center,end,u),u);
  };
  ribbon(f,trail,v=>.041+.346*Math.sin(Math.PI*v)**.75,scar,1-t*t);
  streak(f.light,trail(.63),trail(1),.13,brass.light,1-t);
  if (!f.low) {
    ribbon(f,v=>offset(trail(v),yaw,.13,.118,.093),v=>.071*Math.sin(Math.PI*v),brass,1-t,6);
  }
}

// These horns rise at the very edge of Challenge on the cast. The two
// shorter horns standing at Brann's feet reflect his actual armor timer.
function horn(f,p,yaw,side,width,height,paint,alpha) {
  const path=t=>offset(p,yaw,.24*height*t,side*width*3*t*t,height*t);
  ribbon(f,path,t=>width*(1-t*t),paint,alpha,f.low ? 4 : 7);
  streak(f.light,path(.31),path(.94),width*.25,paint.light,alpha);
}

export function challenge(f,hero) {
  const p=f.floor(hero.x,hero.z,.41);
  const alpha=clamp01(hero.fortifyT*3);
  for (const side of sides) {
    const foot=offset(p,0,.79,.81*side);
    horn(f,foot,0,side,.174,.86,iron,alpha);
    shard(f,lift(foot,-.16),lift(foot,.19),.16,brass,alpha);
  }
}

function call(f,cue,t,alpha) {
  const {p,radius:r}=cue;
  const n=f.low ? 6 : 10;
  const front=r*(.41+.59*t);
  const strength=alpha*clamp01(1.7*t+.51);
  for (let i=0;i<n;i++) {
    const a=TAU*i/n;
    const foot=groundOffset(f,p,a,front);
    if (!f.visible(foot.x,foot.z)) continue;
    const root=groundOffset(f,p,a,front*.53);
    streak(f.ink,root,foot,.015,scar.shade,0,.31,scar.main,alpha);
    streak(f.light,foot,root,.099,brass.main,strength);
    if (i%2) continue;
    for (const side of sides) horn(f,offset(foot,a,0,.16*side),a,side,.22,.62+.57*t,scar,strength);
    glint(f,foot,.29,brass.light,strength);
  }
  glow(f,lift(p,.19),front,scar.main,.49*alpha,true);
}

// Tongues of hot iron clasp the near side of the victim's base. Anchor
// the brand to the effect, so a kill or a dodge never leaves a false mark.
export function bloodOath(f,p,e,ab) {
  const q=f.reduced ? .7 : clamp01((ab.duration-e.t)*2.8);
  const alpha=clamp01(4*e.t);
  const drop=.86*(1-q)**2;
  const rise=.09*Math.sin(f.time*6.2);
  const size=Math.sqrt(f.lineScale || 1);
  const center=offset(p,0,.91,0,.59+drop+rise);
  for (const i of [-1,0,1]) {
    const root=offset(center,0,0,i*.32*size,i ? .16 : .32);
    const tip=offset(root,0,.24,-.16,i ? -.46 : -.75);
    streak(f.ink,root,tip,.21*size,scar.shade,alpha,.084*size,scar.main);
    streak(f.ink,root,tip,.127*size,scar.accent,alpha);
    if (!i) glint(f,root,.19*size,scar.light,alpha);
  }
  glow(f,center,.69,scar.main,.49*alpha);
  if (q<1) {
    for (const side of sides) {
      const foot=offset(p,0,0,side*(1.41-.51*q),.91+drop);
      horn(f,foot,0,side,.17,.66,scar,alpha*(1-q));
    }
  }
}

export function finalWarning(f,p,e,ab) {
  const q=f.reduced ? .56 : clamp01(1-e.delay/ab.delay);
  const r=1.74-.84*q;
  for (const side of sides) {
    const path=t=>offset(p,0,.72+(t-.5)*.81,side*(r-.39*Math.cos(t*TAU)),.11+2.39*(1-t));
    ribbon(f,path,t=>.235*Math.sin(Math.PI*t),scar,.96);
    const fang=path(.64);
    shard(f,fang,offset(fang,0,.38,-.17*side,-.93),.133,brass,.91);
    glint(f,fang,.29,brass.light,.83);
  }
  glow(f,p,1.83,scar.main,.57,true);
}

export function bloodCast(f,cue,t,alpha) {
  const {hand,spell}=cue;
  if (spell==='counter_helix' || spell==='culling_blade') {
    if (spell==='counter_helix' || t<.77) hone(f,hand,cue.yaw,t,alpha);
    return;
  }
  if (spell==='berserkers_call') call(f,cue,t,alpha);
  if (!f.visible(hand.x,hand.z)) return;
  glint(f,hand,.39+.16*t,brass.light,alpha,-.27);
  if (spell==='battle_hunger' && cue.aim) {
    const end=offset(cue.aim,0,.73,0,1.02);
    const c=between(hand,end,.63,.69);
    for (const side of sides) {
      const path=v=>{
        const u=clamp01(1.41*t-.43+.43*v);
        const p=between(between(hand,c,u),between(c,end,u),u);
        return lift(p,.18*side*Math.sin(u*TAU));
      };
      ribbon(f,path,v=>.023+.087*v,scar,.85*alpha,f.low ? 6 : 11);
    }
  }
}

// Leave the sweep centered at the point of retaliation as the model
// turns and can already be moving away. An empty turn has no impact rim.
export function reversal(f,cue,age) {
  const {p,radius:r}=cue;
  const t=f.reduced ? .44 : clamp01(age*cue.life/.38);
  const a=TAU*t*t*(3-2*t)+cue.yaw;
  const alpha=1-age*age;
  const n=f.low ? 10 : 17;
  for (const side of sides) {
    const front=a+side*Math.PI/2;
    const path=v=>groundOffset(f,p,front-2.79*v,r-.48*v,0,.65+.92*v);
    ribbon(f,path,v=>.417*(1-v)**.61,scar,alpha,n);
    ribbon(f,v=>lift(path(v),-.17+.24*v),v=>.118*(1-v),brass,alpha,n);
    const tip=path(0);
    if (f.visible(tip.x,tip.z)) {
      const root=groundOffset(f,p,front,r*.56,0,.57);
      shard(f,root,tip,.26,brass,alpha,.72);
      glint(f,tip,.47,brass.light,alpha);
    }
  }
  if (f.low) return;
  for (let i=0;i<8;i++) {
    const yaw=TAU*i/8;
    const root=groundOffset(f,p,yaw,r-.36,0,.24);
    const tip=groundOffset(f,p,yaw,r+.41*t,0,.35+.69*variation(i)*t);
    if (f.visible(root.x,root.z)) streak(f.ink,root,tip,.071,brass.light,alpha);
  }
}

// Cut through the old warning in one sharp diagonal, just in front of
// the victim. A slow-rising brass clasp appears only on a confirmed reset.
export function finalToll(f,cue,t,alpha) {
  const {p,height}=cue;
  const center=offset(p,0,.94,0,height);
  const path=q=>offset(center,0,.37*(q-.5),2.29*(q-.45),1.26-2.37*q+.84*Math.sin(q*Math.PI));
  ribbon(f,path,v=>.078+.41*Math.sin(v*Math.PI)**1.3,scar,alpha);
  ribbon(f,v=>lift(path(v),-.18),v=>.148*Math.sin(v*Math.PI),brass,alpha);
  const tip=path(.91);
  glint(f,tip,.73,brass.light,alpha,-.42);
  glow(f,tip,1.57,scar.main,.77*alpha);
  for (let i=0;i<(f.low ? 5 : 12);i++) {
    const a=TAU*variation(i);
    const pt=groundOffset(f,tip,a,.71+variation(i+4)*1.27);
    if (!f.visible(pt.x,pt.z)) continue;
    const to=between(tip,pt,t,4*t*(1-t)*variation(i+7)*1.64);
    const root=between(tip,to,.59+.33*t);
    streak(f.ink,to,root,.129,brass.light,alpha,.026,scar.accent);
  }
}

export function victory(f,cue,t,alpha) {
  const center=offset(cue.p,0,.93,cue.refreshSide || 0,.18+.89*t);
  const tip=lift(center,.49);
  shard(f,lift(center,-.44),tip,.317,brass,alpha);
  for (const side of sides) {
    const a=offset(center,0,0,side*.15,-.23);
    horn(f,a,0,side,.17,.64,brass,alpha);
  }
  glint(f,tip,.52,brass.light,alpha,.18);
  glow(f,center,.83,brass.main,.53*alpha);
}
