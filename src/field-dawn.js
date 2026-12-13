// Mira's coals grow into a firebird, an opening sun seal and forked
// lightning. White is reserved for a brief, localized contact.
import { FIELD_PAINT } from './field-combat-art.js';
import {
  TAU, between, clamp01, glint, glow, groundOffset, heading, lift, offset, out, ribbon, shard, streak, variation,
} from './field-strokes.js';

const fire = FIELD_PAINT.lina;
const core = {shade:fire.main,main:fire.accent,light:0xffffcd};
const plume = {shade:0x731031,main:0xd22a24,light:0xff9345};
const storm = {shade:0xb51a41,main:0xff772c,light:0xffef89};

// Two outer tongues fold around the wick. Keep the rotating inner core
// narrow enough to leave a scarlet silhouette, even with bloom enabled.
export function flame(f, foot, top, r, alpha, phase) {
  const yaw=heading(foot,top);
  for (const side of [-1,1]) {
    const spread=side*(.68+.25*Math.sin(phase+side));
    const root=offset(foot,yaw,0,r*.44*side);
    const tip=offset(between(foot,top,.73),yaw,0,spread*r*1.59);
    shard(f,root,tip,r*.64,side<0 ? plume : fire,alpha,.25);
  }
  shard(f,foot,top,r*.79,core,alpha,.28);
  glow(f,between(foot,top,.27),r*2.6,fire.main,.43*alpha);
}

export function kindle(f,p,a,t,alpha,soul) {
  const heat=clamp01(soul/7);
  const r=.23+.24*t+.068*heat;
  for (const side of [-1,1]) {
    const tilt=t*1.4+side*.71;
    const from=offset(p,a+tilt,.24,r*side);
    const tip=offset(p,a+tilt,-.09,.04*side,.15);
    streak(f.ink,from,tip,.034,plume.light,alpha,.087,core.light);
  }
  glow(f,p,r*1.36,fire.main,.58*alpha);
  glint(f,p,r*.63,core.light,alpha,.37);
}

export function fireSeed(f,p,a,t) {
  const q=f.reduced ? .37 : t;
  const tail=offset(p,a,-1.27,0,.23+.19*Math.sin(q*TAU));
  flame(f,offset(p,a,.21),tail,.278,.97,q*TAU);
  for (const side of [-1,1]) {
    const at=u=>offset(p,a,.12-1.42*u,side*(.33+.054*q)*Math.sin(u*3.78),
      .16*Math.sin(u*5.6+q*TAU+side));
    ribbon(f,at,u=>.081*(1-u*u),side===1 ? fire : plume,.95,5);
  }
  glint(f,p,.27,fire.light,.77);
}

export function flashover(f,p,a,t,alpha) {
  for (const side of [-1,1]) {
    const base=offset(p,a,.08,side*(.27+.39*t),.16*t);
    const tip=offset(base,a,.19,.23*side,.76*alpha);
    flame(f,base,tip,.19*alpha,.89*alpha,side+5*t);
  }
}

// Personal cue. A new coal rides up the side of the captain away from
// the hand. Use just one flame for a multi-target rise in the same tick.
export function takeEmber(f,cue,t,alpha) {
  const full=cue.soul===7, side=cue.soul%2 ? -1 : 1;
  const total=full ? 2 : 1;
  for (let i=0;i<total;i++) {
    const root=offset(cue.p,0,.29,(i ? -side : side)*(.69+.23*Math.sin(Math.PI*t)),.71+1.76*t);
    const tip=lift(root,full ? .59 : .39);
    flame(f,root,tip,full ? .165 : .128,alpha,t*4);
    streak(f.light,root,lift(root,-.81*t),.077,core.main,.79*alpha);
    glint(f,tip,full ? .33 : .21,core.light,alpha,.27);
  }
}

export function sparkCast(f,cue,t,alpha) {
  const {hand:p,spell,yaw:a}=cue;
  if (!f.visible(p.x,p.z)) return;
  const arc=spell==='dragon_slave';
  const up=spell==='laguna_blade';
  for (const side of [-1,1]) {
    const path=q=>offset(p,a,arc ? q*.91*t : .21*q,
      side*(.14+.48*t)*Math.sin(q*2.77),q*(arc ? .21 : up ? 1.12*t : .68*t));
    ribbon(f,path,q=>.132*(1-q*q),side<0 ? fire : core,alpha,f.low ? 4 : 8);
  }
  glint(f,p,.26+.31*alpha,core.light,alpha,.64);
  glow(f,p,.86,fire.main,.57*alpha);
}

// The wingspan follows the collision width. Sweep the pinions back and
// bend their edges as a single ridge, with the feathers streaming apart.
export function wildfire(f,p,e,ab,hostile,start) {
  const a=Math.atan2(e.dx,e.dz), r=e.radius;
  const d=Math.max(.01,ab.range-e.remaining);
  const turn=f.time*9;
  const spread=out(clamp01(d/2.14));
  const chest=lift(p,.46+.093*Math.sin(turn));
  const heart=start && d<2.14 && !f.reduced ? between(start,chest,spread) : chest;
  const tip=offset(heart,a,.53,0,.26);
  const rump=offset(heart,a,-.88*spread,0,-.07);
  shard(f,rump,tip,.37,fire,1,.53);
  shard(f,heart,tip,.226,core);
  shard(f,tip,offset(tip,a,.27,0,-.08),.123,plume);
  glint(f,lift(tip,.047),.23,core.light,.92);
  for (const side of [-1,1]) {
    const edge=groundOffset(f,p,a,-.44,r*side);
    const behind=groundOffset(f,p,a,-Math.min(2.21,d),r*.63*side);
    if (f.visible(edge.x,edge.z) && f.visible(behind.x,behind.z)) {
      const color = hostile ? 0xff6353 : 0x54f3cf;
      streak(f.ink,edge,behind,.119,color,.89,.038,plume.shade,.33);
    }
    const slope=q=>offset(heart,a,(.28-.83*q**1.8)*spread,r*side*q,
      (.26*Math.sin(q*Math.PI)+q*(.26+.43*Math.sin(turn)))*spread);
    const size=q=>.177*(1-q*.61);
    ribbon(f,slope,size,fire,.99,f.low ? 5 : 9);
    const count=f.crowded ? 3 : f.low ? 5 : 7;
    let prev=slope(0),tail=null;
    for (let i=1;i<=count;i++) {
      const t=i/count, root=slope(t);
      const wake=(.76+.83*t+.22*Math.sin(turn*.71+i))*spread;
      const end=offset(root,a,-wake,-side*(.19-.19*t),.25*Math.cos(turn-i));
      if (!f.visible(root.x,root.z) || !f.visible(end.x,end.z)) break;
      if (tail) f.ink.strip(prev,root,tail,end,plume.main,.81,plume.shade,.09);
      const inner=between(prev,root,.69);
      shard(f,inner,end,.217-.093*t,t>.49 ? plume : fire,.98,.23);
      streak(f.light,lift(inner,.06),end,.081,core.main,.94);
      if (!f.crowded && i%2) {
        const spark=offset(end,a,-.33-.36*variation(i),0,.37+.22*Math.sin(i+turn));
        if (f.visible(spark.x,spark.z)) streak(f.ink,spark,end,.056,core.light,.86);
      }
      prev=root;
      tail=end;
    }
    const trail=q=>{
      const step=Math.min(d,f.reduced ? 1.52 : 3.8)*q;
      if (start && d-step<1.2 && !f.reduced)
        return between(start,rump,clamp01((d-step)/Math.max(.01,d-.88)));
      return groundOffset(f,p,a,-step,side*(.26+.24*Math.sin(turn*.51+q*5.61)),.47+.31*Math.sin(q*Math.PI));
    };
    ribbon(f,trail,q=>.193*(1-q*q),side<0 ? fire : core,.89,f.low ? 6 : 12);
  }
  glow(f,heart,.94,fire.accent,.56);
  glow(f,p,r*1.22,fire.main,.61,true);
}

function spoke(f,p,a,size,bend,alpha) {
  const knee=offset(p,a,size*.28,size*bend*.31,.12);
  const end=offset(knee,a,size*.69,size*bend,.18);
  const low=offset(p,a,.03,size*.23);
  const high=offset(p,a,.03,size*-.23);
  f.ink.triangle(low,high,knee,plume.shade,alpha,fire.main);
  f.ink.triangle(low,knee,end,core.main,alpha,fire.light);
  f.ink.triangle(high,knee,end,plume.main,alpha,fire.main);
  streak(f.light,knee,end,.051,core.light,.82*alpha);
}

// Close eight rays towards a small point. The actual last tick, not
// the interpolation, changes the open seal into a column of fire.
export function sunSeal(f,p,e,ab) {
  const q=f.reduced ? .67 : clamp01(1-e.delay/ab.delay);
  const s=out(q), r=e.radius;
  for (let i=0;i<8;i++) {
    const a=TAU*i/8+.38*s;
    const outer=groundOffset(f,p,a,r*.81);
    const inner=groundOffset(f,p,a,r*(.56-.39*s));
    if (!f.visible(outer.x,outer.z)) continue;
    const half=r*.089;
    const left=offset(outer,a,-.16,-half), right=offset(outer,a,-.16,half);
    f.ink.triangle(left,right,inner,plume.shade,.96,fire.main);
    f.ink.triangle(left,outer,inner,fire.main,.95,core.light);
    f.ink.triangle(outer,right,inner,core.main,.97,fire.light);
    streak(f.light,outer,inner,.046,core.light,.78,.031);
    if (i%2===0) glint(f,outer,.19+.14*s,core.light,.77,.52);
    if (!f.crowded) {
      const pivot=groundOffset(f,p,a+.18,r*.59);
      spoke(f,pivot,a+Math.PI*.42,.53,.47,.89);
      const tip=offset(outer,a,-.12,.29,.49*q);
      streak(f.ink,outer,tip,.078,fire.main,.91);
      streak(f.light,tip,lift(tip,.24*q),.033,fire.accent,.88);
    }
  }
  glow(f,p,r*.88,fire.main,.23+.32*s,true);
  const sun=lift(p,.58+(1-q)*1.48);
  shard(f,lift(sun,-.26),lift(sun,.31),.292,core,.98);
  glint(f,sun,.41+.26*s,fire.light,.93);
}

function breakout(f,p,r,t,alpha) {
  const n=f.crowded ? 6 : 8;
  for (let i=0;i<n;i++) {
    const a=TAU*i/n+t*.52;
    const foot=groundOffset(f,p,a,r*(.53+.28*t));
    if (!f.visible(foot.x,foot.z)) continue;
    const height=(1.13+1.26*variation(8+i))*alpha;
    const top=offset(foot,a,.32,.47,height);
    flame(f,foot,top,.34*alpha,alpha,t*5+i);
    const center=groundOffset(f,p,a,r*.29);
    spoke(f,center,a,r*.56,.29,alpha);
    if (i%2===0 && !f.reduced) {
      const crown=offset(foot,a,-.31,.43,height+.88*t);
      streak(f.ink,crown,top,.061,core.light,alpha);
      glint(f,crown,.21,core.main,alpha,.27);
    }
  }
  const width=(.16+.58*alpha);
  const summit=lift(p,4.58);
  streak(f.light,p,summit,width,fire.main,.72*alpha,.19,core.light,0);
  glint(f,lift(p,1.13+2.3*t),width*1.6,core.light,alpha,.29);
  glow(f,p,r,fire.main,.57*alpha,true);
}

// Draw a fault in three scales, successively displacing the middle of
// each segment. The local seed remains fixed while the charge drains.
function filament(f,root,end,thickness,alpha,seed,high,twig=false) {
  if (alpha<.03 || !f.visible(root.x,root.z)) return;
  const yaw=high ? .09 : heading(root,end);
  const line=[root,end], divisions=twig ? 2 : high ? 4 : 3;
  for (let level=0;level<divisions;level++) {
    const spread=(twig ? .42 : high ? 1.22 : 1.29)*Math.pow(.64,level);
    for (let i=line.length-1;i>0;i--) {
      const middle=between(line[i-1],line[i],.36+.29*variation(seed+level*19-i*7));
      const j=seed+i*3+level*17;
      const offsetX=(variation(j)-.5)*spread;
      const offsetY=(variation(j+3)-.5)*spread;
      line.splice(i,0,offset(middle,yaw,high ? offsetY*.52 : 0,offsetX,high ? 0 : offsetY*.68));
    }
  }
  const steps=line.length-1;
  const path=q=>line[Math.round(q*steps)];
  const width=q=>thickness*(twig ? 1-q*.91 : 1+Math.sin(q*Math.PI)*.32);
  ribbon(f,path,q=>width(q)*1.44,storm,alpha*.78,steps);
  for (let i=1;i<=steps;i++) {
    const u=(i-1)/steps, v=i/steps;
    const prev=line[i-1], next=line[i];
    if (!f.visible(prev.x,prev.z) || !f.visible(next.x,next.z)) break;
    const w=width(u);
    streak(f.light,prev,next,w*1.61,fire.main,alpha*.57,width(v)*1.43);
    streak(f.light,prev,next,w*.65,core.light,alpha,width(v)*.67);
    if (twig) continue;
    if (i%4===0) glow(f,next,high ? .59 : .32,fire.main,alpha*.29);
    if (f.reduced || f.crowded) continue;
    const branch=high ? i===4 || i===9 || i===12 || (!f.low && i===6) : i===3 || (!f.low && i===6);
    if(!branch) continue;
    const sign=(i%2 || i===12) ? -1 : 1;
    const tip=offset(next,yaw,high ? -.11 : .84,(high ? 1.03+.64*variation(i) : .51)*sign,high ? -1.09 : .34);
    filament(f,next,tip,.47*w,.92*alpha,seed+i,high,true);
  }
}

// An opening in the sky anchors the first fork. Face the fixed view so
// the cut remains legible when the sun is backed by a cliff or tower.
function lens(f,p,r,alpha,hostile=false) {
  const color=hostile ? 0xff6353 : fire.accent;
  const n=f.low ? 10 : 14;
  const edge=(a,d)=>offset(p,0,-.78*Math.sin(a)*d,Math.cos(a)*d,.63*Math.sin(a)*d);
  for (let i=0;i<n;i++) {
    const a=TAU*i/n;
    const left=edge(a,r),right=edge(a+TAU/n,r);
    f.ink.triangle(left,right,p,color,alpha*.86,core.light,alpha);
    if (i%2) continue;
    const ray=edge(a,r*(1.71+variation(i)));
    streak(f.light,left,ray,.047,color,alpha*.87);
  }
  glow(f,p,2.61*r,fire.main,alpha*.61);
  glint(f,p,r*1.62,core.light,alpha,.3);
}

const stormRoot=p=>offset(p,.41,-.49,0,5.29);

export function gatherStorm(f,p,e,ab,hostile) {
  const q=f.reduced ? .61 : clamp01(1-e.delay/ab.delay);
  const high=lift(p,.41+(1-q)*1.74);
  const sun=stormRoot(p);
  if (f.visible(sun.x,sun.z)) lens(f,sun,.22+.26*q,.38+.62*q,hostile);
  const color=hostile ? 0xff6353 : fire.accent;
  for (const side of [-1,1]) {
    const root=offset(high,0,.13,side*(.38+.54*q),0);
    const knee=offset(root,0,.11,side*.18,-.49);
    const end=offset(knee,0,.06,-side*.29,-.63);
    if (!f.visible(root.x,root.z)) continue;
    shard(f,root,knee,.107,plume,.93);
    streak(f.ink,knee,end,.089,color,.91);
    glint(f,root,.29,core.light,.81,.26);
  }
  glow(f,high,.74,fire.accent,.5);
}

export function dawnStrike(f,cue,t,alpha) {
  if (cue.spell==='light_strike_array') return breakout(f,lift(cue.p,.22),cue.radius,t,alpha);
  const p=lift(cue.p,cue.height || 1.17);
  const crown=stormRoot(p);
  const scale=Math.sqrt(f.lineScale || 1);
  const narrowed=f.reduced ? .59 : 1-.63*t;
  const flash=alpha*narrowed;
  if (cue.from && f.visible(cue.from.x,cue.from.z)) filament(f,cue.from,p,.068*narrowed*scale,flash,19,false);
  if (f.visible(crown.x,crown.z)) {
    lens(f,crown,.53*narrowed,alpha,cue.hostile);
    filament(f,crown,p,.116*narrowed*scale,alpha,73,true);
  }
  const n=f.low ? 6 : 10;
  for (let i=0;i<n;i++) {
    const a=TAU*i/n;
    const base=offset(p,a,.36+.49*t,0,-.43);
    const low=offset(base,a,.36+.26*t,.19,.27*alpha);
    if (!f.visible(low.x,low.z)) continue;
    const top=offset(low,a,.27,.41,(.6+1.34*variation(i))*alpha);
    shard(f,base,top,.158*alpha,fire,alpha,.23);
    streak(f.light,low,top,.081,core.light,alpha);
  }
  glint(f,p,1.94*flash,core.light,alpha,.37);
  glow(f,p,1.79,core.main,.77*flash);
  glow(f,lift(cue.p,.17),2.24,fire.main,.79*flash,true);
}
