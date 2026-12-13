// Hobb's keg rolls one full turn for every circumference of ground,
// even on a short cast. Travel, the two stuns and healing are separate
// simulation cues, so stopping at the cursor cannot leave a phantom trail.
import { FIELD_PAINT } from './field-combat-art.js';
import {
  TAU, between, clamp01, glint, glow, groundOffset, lift, mix, offset, out, ribbon, shard, streak, variation,
} from './field-strokes.js';

const radius=.61;
const ale=FIELD_PAINT.john;
export const barrelDistance=e=>Math.hypot(e.x-e.sx,e.z-e.sz);
export const halfTurns=e=>Math.floor(barrelDistance(e)/(Math.PI*radius));
const foam={shade:0xb7794a,main:0xffdf93,light:0xfff9dd};
const steam={shade:0x44796c,main:0xa5f4b1,light:0xfffed4};

function bubble(f,p,r,color,alpha) {
  if (!f.visible(p.x,p.z)) return;
  if (!f.low) glow(f,p,r*1.65,color.main,.38*alpha);
  shard(f,lift(p,-r),lift(p,r),r,color,alpha,.52);
  if (!f.low && r>.074) glint(f,offset(p,0,0,-r*.34,r*.44),r*.68,color.light,alpha);
}

function spout(f,p,yaw,rise,reach,t,color,alpha) {
  const path=q=>{
    const v=t*(.42+.58*q);
    const foot=groundOffset(f,p,yaw,(.24+.7*v)*reach,.22*v);
    return lift(foot,rise*4*v*(1-v));
  };
  const end=path(1);
  if (!f.visible(end.x,end.z)) return;
  if (!f.reduced) ribbon(f,path,q=>(.021+.071*q)*alpha,color,alpha*.9,4);
  bubble(f,end,.111*alpha,color,alpha);
}

export function tipCup(f,p,yaw,t,alpha,hits) {
  const brim=lift(p,.19);
  glint(f,brim,.23+.14*t,foam.light,alpha,.21);
  for (let i=0;i<3+hits;i++) {
    const a=i*2.399;
    const at=offset(brim,a,.11+t*.2,0,.04+(i%2 ? .33 : .19)*t);
    bubble(f,at,i<3 ? .054 : .092,i<3 ? foam : ale,alpha);
  }
}

export function tankard(f,cue,age) {
  const {from,p,yaw,evaded,blocked}=cue;
  const t=f.reduced ? .36 : out(age), alpha=1-age*age;
  const hand=cue.sword && f.visible(cue.sword.x,cue.sword.z) ? cue.sword : offset(from,yaw,.51,-.38);
  const path=q=>{
    const u=q+t*.46-.27;
    return offset(between(hand,p,u,.28*Math.sin(u*Math.PI)),yaw,0,.33*(u*u-1));
  };
  ribbon(f,path,q=>.154*Math.sin(q*Math.PI),ale,.86*alpha,6);
  if (evaded || blocked) return;
  // Splash over either shoulder, clearing the guard's raised cheek
  // plates and the edge of a shield at point-blank range.
  for (const side of [-1,1]) {
    const path=q=>{
      const u=t*(.26+.74*q);
      return offset(p,yaw,.47*u,side*1.07*u,.27+u*(2.51-2.19*u));
    };
    ribbon(f,path,q=>.12*Math.sin(q*Math.PI),foam,alpha,4);
    bubble(f,path(1),.108,ale,alpha);
  }
  for (let i=0;i<6;i++) {
    const a=yaw-.98+i*.43;
    const after=offset(p,a,(.36+variation(i)*.77)*t,0,t*(1.55-2.04*t-.14*i));
    bubble(f,after,.072+.048*variation(i),i%2 ? foam : ale,alpha);
  }
}

export function unstopper(f,cue,t,alpha) {
  const {hand,spell,aim,p,yaw}=cue;
  if (spell==='hearthmist') {
    const tip=lift(hand,.16);
    glow(f,tip,.56,steam.main,.47*alpha);
    glint(f,tip,.34,steam.light,alpha,.13);
    if (!aim || f.reduced || !f.visible(aim.x,aim.z)) return;
    const path=q=>between(tip,lift(aim,.34),q,1.03*Math.sin(q*Math.PI));
    ribbon(f,path,q=>(.11+.064*q)*Math.sin(q*Math.PI),steam,alpha*.81,11);
    for (let i=0;i<5;i++) {
      const q=(t+.21*i)%1;
      const at=offset(path(q),yaw,0,.22*Math.sin(q*TAU),.17);
      bubble(f,at,.091,foam,alpha);
    }
    return;
  }
  glint(f,hand,.38,ale.main,alpha,.52);
  if (spell==='barrel_roll') {
    if (f.reduced) return;
    const first=groundOffset(f,p,yaw,1.32,0,.64);
    streak(f.light,hand,first,.151,ale.main,alpha);
    return;
  }
  const tip=groundOffset(f,p,yaw,.57,0,.34);
  streak(f.ink,tip,hand,.19,ale.light,alpha,.039,ale.main,.3*alpha);
  glow(f,tip,1.48,ale.main,.77*alpha,true);
  if (f.reduced) return;
  for (let i=0;i<7;i++) {
    spout(f,tip,i*TAU/7,1.23+.82*variation(i),cue.radius*.53,t,ale,alpha);
  }
}

// Draw the end grain and hoops in order because these triangles share
// a translucent batch. Only the cap facing the camera needs its crest.
function keg(f,p,yaw,travel) {
  const r=radius, n=f.low ? 8 : 10;
  const turn=f.reduced ? 0 : -travel/r;
  const half=.74;
  const at=(i,across,size)=>{
    const a=turn+i*TAU/n;
    return offset(p,yaw,size*Math.cos(a),across,size*Math.sin(a));
  };
  const near=Math.sin(yaw)>0 ? -1 : 1;
  const center=offset(p,yaw,0,half*near);
  const wood=[0x743b24,0xa65a2c,0x925027,0xbb6b31];
  // The crown of a stave brightens as it turns out of the mud.
  for (let i=0;i<n;i++) {
    const a=turn+(i+.5)*TAU/n;
    if (Math.sin(a)*.78+Math.cos(yaw)*Math.cos(a)*.63<-.01) continue;
    const face=Math.sin(a)>.56;
    const color=wood[i%wood.length];
    for (const side of [-1,1]) {
      const band=(u,v,s,t,c,d)=>f.ink.strip(
        at(i,side*u,s),at(i+1,side*u,s),at(i,side*v,t),at(i+1,side*v,t),c,1,d);
      band(0,.42,r,.56,face ? 0xd98541 : color,color);
      band(.42,.55,.583,.567,0x6e3e1f,face ? 0xffd56e : 0xcf933c);
      band(.55,half,.54,.48,color,0x62331e);
      streak(f.ink,at(i,0,r),at(i,.42*side,.56),.018,0x4e2a1e,.85,.015);
      if (!f.low && face && i%2) glint(f,at(i+.5,.49*side,.59),.121,foam.light,.84,.72);
    }
  }
  for (let i=0;i<n;i++) {
    const edge=at(i,near*half,.478);
    const next=at(i+1,near*half,.478);
    f.ink.triangle(edge,next,center,i%2 ? 0x804223 : 0x954622,1,0x58291d);
    streak(f.ink,edge,next,.045,0xefba4a,1,.048);
  }
  for (let i=0;i<6;i++) {
    const tip=at(i*n/6,near*half,.328);
    streak(f.ink,center,tip,.081,0xffac34,1,0,0xffeda0);
  }
  bubble(f,center,.129,foam,1);
}

export function barrelRoll(f,p,e,hostile,hand) {
  const travel=barrelDistance(e);
  const a=Math.atan2(e.dx,e.dz);
  const u=f.reduced ? 1 : clamp01(travel/1.83);
  const h=.53+.18*Math.sin(Math.PI*u);
  const base=lift(p,h);
  const center=hand && u<1 ? between(hand,base,out(u)) : base;
  const trail=Math.min(travel,f.reduced ? .84 : 2.54);
  if (!f.visible(center.x,center.z)) return;
  for (const side of [-1,1]) {
    const path=q=>groundOffset(f,p,a,-trail*q,side*e.radius*(1-.49*q),.31+.46*(1-q)**2);
    const front=path(0);
    if (!f.visible(front.x,front.z)) continue;
    ribbon(f,path,q=>.17*(1-q*q),ale,.83,5);
    const tip=offset(front,a,-.72,side*-.24,-.29);
    streak(f.ink,front,tip,.089,hostile ? 0xff6644 : 0x56efda,1);
    for (let i=0;i<4;i++) {
      const q=f.reduced ? i/4 : (travel/2+i/4)%1;
      const drop=offset(path(q),a,0,side*.18,.51*Math.sin(Math.PI*q));
      bubble(f,drop,.09,foam,1-q);
    }
  }
  glow(f,p,1.53,ale.main,.42,true);
  keg(f,center,a,travel);
}

function burst(f,cue,t,alpha) {
  const {p,radius,spell}=cue;
  const keg=spell==='barrel_roll';
  const n=f.low ? 7 : 12;
  const color=keg ? foam : steam;
  for (let i=0;i<n;i++) {
    const a=i*TAU/n;
    const v=variation(i);
    spout(f,p,a,.96+.57*v,radius,t,i%2 ? color : steam,alpha);
    if (!keg || f.reduced || i%2) continue;
    const plank=groundOffset(f,p,a,radius*(.18+.56*t),0,.27+(1.48+v)*4*t*(1-t));
    if (!f.visible(plank.x,plank.z)) continue;
    const tip=offset(plank,a+t*4.7,.51,0,.31*Math.sin(t*TAU));
    shard(f,plank,tip,.113,ale,alpha,.36);
    streak(f.ink,plank,tip,.077,0x76391f,alpha,.042);
  }
  glow(f,lift(p,.23),radius,steam.main,alpha*.39,true);
}

export function lastDrop(f,cue,t,alpha) {
  const {p,radius,spell,soaked}=cue;
  if (spell==='hearthmist' || spell==='barrel_roll') return burst(f,cue,t,alpha);
  const second=spell==='second_wind';
  const r=second ? 1.08 : radius;
  const n=second ? (soaked ? 6 : 3) : f.low ? 7 : 11;
  for (let i=0;i<n;i++) {
    const a=TAU*i/n;
    const h=second ? (soaked ? 1.79 : 1.17)*t : .27*Math.sin(t*Math.PI);
    const root=groundOffset(f,p,a,.89*r*(second ? 1 : .51+.45*t),0,.23+h);
    if (!f.visible(root.x,root.z)) continue;
    const drop=second ? steam : i%3 ? foam : ale;
    const tail=second ? lift(root,-.82*t) : groundOffset(f,p,a,.83*r*(.34+.45*t),.33);
    streak(f.light,root,tail,.071,drop.main,alpha);
    bubble(f,root,.146,drop,alpha);
  }
}

// Uneven banks are inside the exact outer timer. Leave the center
// translucent so selection, warning lines and other spells stay legible.
function malt(f,p,r,pressure,alive) {
  const n=f.low ? 18 : 32;
  let last;
  for (let i=0;i<=n;i++) {
    const k=i%n, a=k*TAU/n;
    const size=(.63+.19*variation(k)+.043*Math.sin(k*3+f.time*2))*r;
    const lip=groundOffset(f,p,a,size);
    const edge=groundOffset(f,p,a,size-.128);
    const heart=groundOffset(f,p,a,r*.35);
    const show=f.visible(lip.x,lip.z);
    if (last?.show && show) {
      f.ink.strip(last.edge,last.lip,edge,lip,ale.main,.24*alive,ale.light,(.4+.26*pressure)*alive);
      f.ink.strip(last.heart,last.edge,heart,edge,ale.shade,.13*alive,ale.main,.28*alive);
    }
    last={lip,edge,heart,show};
  }
}

export function brewPatch(f,p,e,mist=false) {
  const r=mist ? e.radius : e.r;
  const alive=clamp01(e.t*2);
  const n=f.low ? 5 : 8;
  const color=mist ? steam : ale;
  const pressure=f.reduced || mist || !e.tickT ? 0 : clamp01(1-e.tickT/.48);
  if (!mist && !f.crowded) malt(f,p,r,pressure,alive);
  glow(f,p,r,color.main,(.11+.12*pressure)*alive,true);
  for (let i=0;i<n;i++) {
    const a=i*TAU/n+.14;
    const v=variation(i);
    const u=f.reduced ? .51 : (f.time*(.56+.39*v)+v)%1;
    const amp=Math.sin(Math.PI*u)*alive;
    const x=.52+.29*variation(i+4);
    const path=q=>{
      const h=mist ? .28+.97*q : .21+(.41+.59*pressure)*q;
      const wave=mist ? .21*Math.cos(q*TAU+u*3) : .66*q;
      return groundOffset(f,p,a,x*r, wave-.19,h);
    };
    const tip=path(u);
    if (!f.visible(tip.x,tip.z)) continue;
    ribbon(f,path,q=>(mist ? .093 : .164)*Math.sin(q*Math.PI),color,amp*.78,6);
    bubble(f,tip,mix(.104,.156,pressure),mist ? steam : foam,amp);
    if (!mist && pressure>0) glint(f,tip,.31,ale.main,pressure*alive,.35);
  }
}
