// Alexander's field kit borrows its geometry from a surveyor's compass,
// brass scales and ruled maps. The long ruby point always marks the aim.
import {
  TAU, between, clamp01, glint, glow, groundOffset, heading, lift, offset,
  ribbon, shard, streak, variation,
} from './field-strokes.js';

const brass = { shade:0x814029, main:0xffb552, light:0xfff5c2 };
const silver = { shade:0x403651, main:0xa3cfe0, light:0xffffff };
const garnet = { shade:0x45112d, main:0xb8264b, light:0xff935d };
const glass = { shade:0x194759, main:0x59e3d5, light:0xecffff };
const sides = [-1,1];

// A bifurcated needle. Facets catch light differently to remain distinct
// against grass, water and flame.
function needle(f,a,b,w,paint,alpha) {
  const yaw = heading(a,b);
  const shoulder = between(a,b,.37,.046);
  const left=offset(shoulder,yaw,0,-w);
  const right=offset(shoulder,yaw,0,w);
  f.ink.triangle(a,left,b,paint.shade,alpha,paint.main);
  f.ink.triangle(a,right,b,paint.main,alpha,paint.light);
  streak(f.ink,a,b,.023,paint.light,alpha);
}

export function brassBolt(f,p,yaw,focus,strong=false) {
  const size=strong ? 1.51 : 1;
  const nock=offset(p,yaw,-.84*size);
  const tip=offset(p,yaw,.32*size);
  const stem=offset(p,yaw,-.23*size);
  const wood=focus ? glass : garnet;
  streak(f.ink,nock,stem,.076*size,wood.shade,1,.063*size,brass.main);
  streak(f.ink,lift(nock,.062),lift(stem,.062),.027*size,brass.light,.87,.021*size);
  shard(f,stem,tip,.113*size,brass,1,.21);
  for (const side of sides) {
    const back=offset(nock,yaw,-.137*size,side*.119*size);
    const vane=offset(nock,yaw,.32*size);
    f.ink.triangle(nock,back,vane,wood.main,1,brass.light);
    streak(f.ink,back,vane,.043*size,brass.light,1);
    const corner=offset(stem,yaw,-.076*size,.204*side*size);
    needle(f,corner,tip,.076*size,brass,1);
    if (focus || strong) {
      const end=offset(nock,yaw,-size*1.13,.263*side*size);
      if (f.visible(end.x,end.z)) streak(f.light,corner,end,.084*size,focus ? glass.main : brass.main,.93);
    }
  }
  glint(f,tip,(focus ? .39 : .22)*size,brass.light,.89,.59);
}

export function cockBow(f,hand,a,q,alpha,focus) {
  const paint = focus ? glass : brass;
  // The actor already has a physical quarrel. Light the heads of the
  // two limbs as the trigger is brought up, leaving the string clear.
  for (const side of sides) {
    const base=offset(hand,a,-.33,side*.36);
    const tip=offset(hand,a,-.16,side*(.56-.29*q));
    streak(f.light,base,tip,.032,paint.main,alpha);
    glint(f,tip,.131+.052*q,paint.light,alpha,.61);
  }
  glow(f,hand,.4+.19*q,paint.main,.49*alpha);
}

export function splitBolt(f,cue,t,alpha) {
  const {p,yaw}=cue;
  for (const side of sides) {
    const point=offset(p,yaw,.13,side*(.37+.71*t),.34+.19*side-.33*t);
    if (!f.visible(point.x,point.z)) continue;
    const end=offset(point,yaw,.31,side*.31,.11*side);
    shard(f,point,end,.103,brass,alpha,.21);
    streak(f.light,point,lift(p,.16),.066,brass.main,alpha);
  }
}

export function glassSight(f,hero,hostile) {
  const t = hero.spells.aimT;
  if (!(t>0)) return;
  const alpha=clamp01(t*3.2);
  const yaw=hero.facing;
  const paint=hostile ? garnet : glass;
  // A compass rose fixed to his feet. The last interval visibly retracts
  // as Glass Sight runs out. Its bearings continue to follow a new aim.
  for (let i=0;i<8;i++) {
    const a=yaw+i*TAU/8;
    const tip=groundOffset(f,hero,a,i===0 ? 2.12 : i%2 ? 1.41 : 1.69);
    if (!f.visible(tip.x,tip.z)) continue;
    needle(f,groundOffset(f,hero,a,1.09),tip,i===0 ? .211 : .147,
      i===0 ? paint : i%2 ? silver : brass,alpha);
  }
  for (const side of sides) {
    const q=clamp01(t/4);
    const arc=u=>groundOffset(f,hero,yaw+side*(.18+q*u*2.65),1.24);
    ribbon(f,arc,u=>.041+.019*Math.sin(Math.PI*u),paint,alpha,f.low ? 10 : 15);
    const point=arc(1);
    if (f.visible(point.x,point.z)) glint(f,point,.222,paint.light,.86*alpha,.42);
  }
}

// Eight directional points are arranged on a plane facing the viewer.
// They converge at the same time as the two optical scales beneath them.
function northStar(f,p,size,paint,alpha,turn) {
  const n=f.crowded ? 4 : 8;
  for (let i=0;i<n;i++) {
    const a=i*TAU/n+turn;
    const at=(angle,d)=>{
      const x=Math.cos(angle)*d*size;
      const y=Math.sin(angle)*d*size;
      return offset(p,0,-y*.78,x,y*.63);
    };
    const core=at(a,.43);
    const tip=at(a,n===8 && i%2 ? .78 : 1.17);
    const mid=at(a,.65);
    if (!f.visible(mid.x,mid.z)) continue;
    for (const side of sides) {
      const corner=at(a+side*.183,.63);
      const color=side===1 ? paint.main : paint.light;
      f.ink.triangle(corner,mid,core,color,alpha,paint.shade);
      f.ink.triangle(corner,mid,tip,color,alpha,paint.light);
    }
  }
}

function meridian(f,from,to,q,hostile) {
  const a=from ? heading(from,to) : 0;
  const strength=.64+.34*q;
  const sight=hostile ? garnet : glass;
  const steady=f.reduced ? .53 : q;
  // Do not point toward a hidden shooter. A visible target still gets
  // the compass warning, independent of where the channel began.
  northStar(f,lift(to,.18),2.1-.83*steady,sight,strength,0);
  if (!from) return;
  const scale=f.lineScale || 1;
  const left=(.61-.47*steady)*(1+.2*(scale-1));
  const steps=Math.min(29,Math.max(6,Math.ceil(Math.hypot(to.x-from.x,to.z-from.z)*1.71)));
  for (const side of sides) {
    const path=t=>offset(between(from,to,t),a,0,side*left*(.43+.57*t),side*left*.41);
    ribbon(f,path,t=>(.041+.022*t)*scale,sight,strength,steps);
    for (let i=1;i<steps;i++) {
      const t=i/steps;
      const pos=path(t);
      if (!f.visible(pos.x,pos.z)) continue;
      const size=i%4 ? .101 : .243;
      const end=offset(pos,a,0,side*size,side*size*.42);
      streak(f.ink,pos,end,(i%4 ? .024 : .036)*scale,brass.light,strength,.019*scale);
    }
  }
  const t=.23+.61*steady;
  const center=between(from,to,t);
  if (f.visible(center.x,center.z)) {
    northStar(f,center,.81,brass,strength,.79);
    glint(f,center,.27,brass.light,strength,.22);
  }
  glint(f,from,.32+.31*q,sight.light,strength,.59);
  glow(f,from,.53+.43*q,sight.main,strength*.56);
}

export function compassAim(f,from,to,e,ability,hostile) {
  const q=clamp01(1-e.delay/ability.delay);
  if (e.key==='meridian') return meridian(f,from,to,q,hostile);
  const t=f.reduced ? .64 : q;
  if (!from) return;
  const p=between(from,to,t,.16*Math.sin(t*Math.PI));
  if (!f.visible(p.x,p.z)) return;
  const yaw=heading(from,to);
  const path=u=>between(from,p,u);
  ribbon(f,path,u=>u*u*.09,hostile ? garnet : brass,.88,9);
  brassBolt(f,p,yaw,false,true);
}

// A short Trueflight trail ends at impact. Meridian draws all the way
// through the north point.
export function compassStrike(f,cue,t,alpha) {
  const {from,p,spell,hostile}=cue;
  const end=lift(p,cue.height ?? 1.15);
  const great=spell==='meridian';
  if (from && f.visible(from.x,from.z)) {
    const a=heading(from,end);
    const distance=Math.hypot(end.x-from.x,end.z-from.z);
    const n=Math.min(30,Math.max(7,Math.ceil(distance*1.9)));
    const start=great ? .19*t : .57+.29*t;
    const path=q=>between(from,end,start+q*(1-start));
    const spread=(great ? .48 : .19)*t;
    ribbon(f,path,q=>(.31+.69*q)*(great ? .21 : .096),brass,alpha,n);
    if (great) {
      ribbon(f,q=>lift(path(q),.063),q=>.047+.058*q,glass,alpha,n);
      for (let i=1;i<n;i+=3) {
        const point=path(i/n);
        if (f.visible(point.x,point.z)) glint(f,point,.29,brass.light,alpha,.32);
      }
      for (const side of sides) {
        const ray=q=>offset(path(q),a,0,side*spread,side*spread*.48);
        ribbon(f,ray,q=>.061*Math.sin(Math.PI*q),hostile ? garnet : brass,.89*alpha,n);
      }
      const through=offset(end,a,1.79*t);
      if (f.visible(through.x,through.z)) streak(f.light,end,through,.147,brass.light,.7*alpha);
    }
  }
  northStar(f,end,(great ? 1.25 : .71)*(.74+t),brass,alpha,.39);
  glint(f,end,great ? 1.31 : .71,brass.light,alpha,.48);
  glow(f,end,great ? 1.53 : .84,brass.main,.53*alpha);
}

export function vault(f,cue,t,alpha) {
  const from=cue.from && f.visible(cue.from.x,cue.from.z) ? cue.from : null;
  const end=cue.end && f.visible(cue.end.x,cue.end.z) ? cue.end : null;
  const yaw=cue.yaw;
  // Only draw the length travelled, clipping to both ends. Dust at the
  // visible end is independent of whether the other end was visible.
  if (from && end) {
    for (const side of sides) {
      const wake=q=>offset(between(from,end,q),yaw,0,side*.46*Math.sin(Math.PI*q),
        .29+Math.sin(q*Math.PI)*(.93-.41*t));
      ribbon(f,wake,q=>.148*Math.sin(Math.PI*q),side>0 ? garnet : brass,.83*alpha,10);
    }
  }
  for (const spot of [from,end]) if (spot) {
    for (let i=0;i<5;i++) {
      const a=i*TAU/5;
      const root=offset(spot,a,.41+.32*t,0,.29);
      const tip=offset(root,a,.57*t,0,.21+.41*variation(i));
      shard(f,root,tip,.13*alpha,brass,.79*alpha,.23);
    }
    glow(f,lift(spot,.21),.93,brass.main,.31*alpha,true);
  }
}

export function burstCompass(f,cue,t,alpha) {
  const {p,from,radius:r,hostile}=cue;
  if (from && f.visible(from.x,from.z)) {
    const path=q=>between(from,lift(p,.48),q,Math.sin(q*Math.PI)*1.17);
    ribbon(f,path,q=>.071*Math.sin(q*Math.PI),brass,alpha,12);
  }
  const glowAt=lift(p,.53);
  for (let i=0;i<12;i++) {
    const a=i*TAU/12;
    const outer=groundOffset(f,p,a,r*(.69+.29*t),0,.33);
    if (!f.visible(outer.x,outer.z)) continue;
    const root=groundOffset(f,p,a,r*(.17+.48*t),0,.26);
    const high=(i%3===0 ? 1.56 : .87)*alpha;
    const tip=lift(outer,high);
    const width=(i%3===0 ? .47 : .244)*alpha;
    needle(f,root,outer,width,i%3===0 || hostile ? garnet : brass,.95*alpha);
    shard(f,outer,tip,width*.51,brass,.86*alpha,.59);
    streak(f.light,root,outer,.21,brass.main,.76*alpha);
    if (!f.low) glint(f,tip,.29,brass.light,alpha,.63);
    const path=u=>groundOffset(f,p,a+u*TAU*.93/12,r*(.69+.29*t),0,.34);
    ribbon(f,path,u=>Math.sin(u*Math.PI)*.136,hostile ? garnet : brass,alpha,5);
  }
  glow(f,glowAt,r*.89,brass.main,.47*alpha,true);
  glint(f,glowAt,.67+alpha*.46,brass.light,alpha,.17);
}

export function openSight(f,cue,t,alpha) {
  const {hand,spell}=cue;
  if (spell==='glass_sight') northStar(f,hand,.43+.81*t,glass,alpha,.41+t*.42);
  glint(f,hand,.54,brass.light,alpha,.47);
  glow(f,hand,.76,brass.main,.43*alpha);
}
