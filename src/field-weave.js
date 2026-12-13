// Nix's silver crescents leave a narrow violet wake. His ambush
// carries a second edge, visible in the windup, flight and hit.
import {
  TAU, between, clamp01, glint, glow, groundOffset, heading, lift, offset,
  ribbon, shard, streak, variation,
} from './field-strokes.js';

const silver = {shade:0x423157,main:0xe4d3f4,light:0xfffbe8};
const cloak = {shade:0x1e1041,main:0x6a3f95,light:0xd588f7};
const silk = {shade:0x36235d,main:0xa279ff,light:0xffcffa};
const rose = {shade:0x721b53,main:0xff65d4,light:0xffdfc2};
const thread = {shade:0x213565,main:0x48e4d4,light:0xdfffd4};
const signs = [-1,1];

function crescent(f,p,size,turn,tilt,paint,alpha) {
  // A pointed back and two rising tips. The inner curve winds around
  // the handle in a slightly different plane to the sharpened edge.
  const arc=(q,r)=>{
    const a=turn+(q-.5)*3.84;
    const x=Math.cos(a)*size*r;
    const v=Math.sin(a)*size*r;
    return offset(p,0,Math.sin(tilt)*v,x,Math.cos(tilt)*v);
  };
  const n=f.low ? 8 : 13;
  let rim,back,line;
  for (let i=0;i<=n;i++) {
    const t=i/n, width=Math.sin(t*Math.PI);
    const edge=arc(t,1);
    const inner=arc(t,1-.49*width);
    const ridge=lift(arc(t,1-.24*width),.053*width);
    if (i) {
      f.ink.strip(rim,line,edge,ridge,paint.light,alpha,paint.main);
      f.ink.strip(line,back,ridge,inner,paint.shade,alpha,paint.main);
      streak(f.ink,rim,edge,.029,paint.light,alpha,.029);
    }
    rim=edge;back=inner;line=ridge;
  }
}

export function silverDraw(f,hand,other,yaw,q,alpha,primed) {
  for (const side of signs) {
    const p=side<0 ? hand : primed ? other : null;
    if (!p || !f.visible(p.x,p.z)) continue;
    const point=offset(p,yaw,.19,0,.04+.19*q);
    glint(f,point,primed ? .46 : .26,primed ? rose.light : silver.light,alpha,.38*side);
    glow(f,point,primed ? .89 : .53,primed ? rose.main : silk.main,.63*alpha);
    if (primed) crescent(f,point,.36,(.42+.53*q)*side,-.73,rose,.86*alpha);
  }
}

export function spinningMoon(f,p,a,t,primed) {
  const spin=f.reduced ? .63 : t*TAU*1.33;
  const turn=spin+Math.cos(a);
  crescent(f,p,primed ? .54 : .43,turn,-.87,silver,1);
  if (primed) {
    const other=offset(p,a,-.36,0,.16);
    crescent(f,other,.49,turn+Math.PI,-.97,rose,1);
    glow(f,other,.91,rose.main,.48);
  }
  const tip=offset(p,a,.193,0,.094);
  shard(f,offset(p,a,-.37),tip,.103,primed ? rose : silk,1,.63);
  glint(f,tip,.27,silver.light,.81,.48);
}

export function moonCut(f,p,t,alpha,primed) {
  const size=primed ? 1.07 : .79;
  const root=offset(p,0,.58,0,.14);
  crescent(f,root,size*(.57+.63*t),.79-1.49*t,-.67,silver,alpha);
  if (primed) {
    crescent(f,root,size*(.51+.81*t),2.28+1.46*t,-.76,rose,alpha);
    glint(f,root,.68,rose.light,alpha,.79);
  }
}

// A victim is told the exact point of contact and nothing about the
// concealed caster's direction. Both strokes are relative to the victim.
export function weaveCut(f,p,t,alpha) {
  const root=offset(p,0,.81,0,1.29);
  const size=.74+.54*t;
  crescent(f,root,size,2.23+.93*t,-.77,silk,alpha);
  for (const side of signs) {
    const end=offset(root,0,-side*size*.61,side*size*.84,side*size*.47);
    streak(f.ink,root,end,.111,thread.light,.92*alpha);
    streak(f.light,root,end,.227,thread.main,.72*alpha);
    glint(f,end,.236,silver.light,.76*alpha,.31);
  }
  glow(f,root,.71,silk.main,.64*alpha);
}

// Visible to the moving captain and allies only. The two outside folds
// billow independently. At rest the fabric gathers around the heels.
export function theWeave(f,hero) {
  const alpha=clamp01(hero.weaveT*3.7);
  const p=f.floor(hero.x,hero.z,.37);
  const h=hero.facing;
  const reach=f.reduced || !hero.moving ? 1.28 : 3.38;
  const paint=[thread,cloak,silk];
  for (const side of signs) {
    for (let i=0;i<3;i++) {
      const path=t=>{
        const wave=f.time*8.7-6.84*t+i*.91;
        const ahead=.35-reach*t*(1-.14*i);
        const spread=side*(.4+.39*Math.sin(i+t*2.71)+.22*t*Math.cos(wave));
        const high=1.52-.41*i-.55*t+.34*t*Math.sin(wave);
        return groundOffset(f,p,h,ahead,spread,high);
      };
      ribbon(f,path,t=>Math.sin(t*Math.PI)*(i===1 ? .294 : .081),paint[i],.83*alpha,f.low ? 8 : 13);
      if (!f.reduced) {
        const spark=path((f.time*.89+.33*i)%1);
        if (f.visible(spark.x,spark.z)) glint(f,spark,.119,silk.light,.76*alpha,.47);
      }
    }
  }
  glow(f,p,1.08,silk.main,.34*alpha,true);
}

export function partVeil(f,cue,t,alpha) {
  const {p,hand,aim,spell}=cue;
  if (spell==='weave') {
    for (const side of signs) {
      const path=q=>offset(p,side*(4.6*q+t),.51+q,0,2.01-1.66*q);
      ribbon(f,path,q=>Math.sin(q*Math.PI)*.22,side<0 ? cloak : silk,alpha,12);
    }
    return;
  }
  glint(f,hand,.38,silver.light,alpha,.57);
  if (spell!=='nightthorn' || !aim || !f.visible(aim.x,aim.z)) return;
  // Left hand casts the curse. The status itself follows its real
  // duration and disappears immediately if the victim earns a kill.
  const to=lift(aim,1.23);
  const progress=f.reduced ? .79 : clamp01(t*1.43);
  const path=q=>between(hand,to,q,.57*Math.sin(q*Math.PI));
  const edge=path(progress);
  if (!f.visible(edge.x,edge.z)) return;
  const start=Math.max(0,progress-.53);
  ribbon(f,q=>path(start+q*(progress-start)),q=>.134*q,silk,alpha,11);
  crescent(f,edge,.49,1.31-t*4.22,-.74,silver,alpha);
}

export function nightthorn(f,target,e) {
  if (!(e.t>0) || e.kills!==(target.killCount || 0)) return;
  const alpha=clamp01(e.t*3.8);
  const at=f.floor(target.x,target.z,(target.hero ? 1.67 : .94)+(target.def?.airHeight || 0));
  const mark=offset(at,0,.29,-.93,.19+.11*Math.sin(f.time*5.7));
  if (f.visible(mark.x,mark.z)) {
    crescent(f,mark,.54,3.48,-.76,cloak,alpha);
    crescent(f,lift(mark,.05),.426,3.48,-.76,rose,alpha);
    glint(f,offset(mark,0,-.06,.09,.09),.193,silver.light,.92*alpha,.49);
  }
  const low=f.floor(target.x,target.z,.33);
  for (const side of signs) {
    const path=t=>{
      const a=side*(.33+2.36*t)+f.time*1.19;
      return offset(low,a,.72+.42*t,0,.76*t+.19*Math.sin(t*3.51));
    };
    ribbon(f,path,t=>.124*Math.sin(Math.PI*t),silk,.79*alpha,8);
    const tip=path(.69);
    shard(f,tip,offset(tip,heading(low,tip),.26,0,.34),.092,rose,alpha,.29);
  }
}

export function flyingBriar(f,from,to,e,ab) {
  if (e.rootT!=null || !from) return;
  const range=Math.hypot(e.sx-e.x,e.sz-e.z);
  const duration=range/ab.projectileSpeed;
  const q=clamp01(1-e.delay/Math.max(.03,duration));
  const yaw=heading(from,to);
  const path=t=>between(from,to,t,f.reduced ? .11 : .96*Math.sin(t*Math.PI));
  const head=path(q);
  if (!f.visible(head.x,head.z)) return;
  const root=offset(head,yaw,-.76,0,-.11);
  shard(f,root,offset(head,yaw,.34),.147,rose,1,.56);
  const spin=f.reduced ? .47 : q*6.31;
  for (const side of signs) {
    const curl=t=>{
      const angle=spin-t*3.63;
      const r=side*(.31+.17*Math.sin(Math.PI*t));
      return offset(path(Math.max(0,q-t*.51)),yaw,0,r*Math.cos(angle),r*Math.sin(angle));
    };
    ribbon(f,curl,t=>.111*(1-t*t),side===1 ? silk : thread,.95,9);
    const barb=offset(root,yaw,.13,side*.419,.074);
    shard(f,head,barb,.123,silver,1,.44);
  }
  glint(f,head,.42,rose.light,1,.52);
}

function thorn(f,root,a,size,alpha) {
  const bend=offset(root,a,size*.39,0,size*.54);
  const tip=offset(root,a,-.09*size,0,size);
  shard(f,root,bend,.133*size,cloak,alpha,.29);
  shard(f,bend,tip,.117*size,rose,alpha,.21);
}

function branch(f,p,a,r,seed,t,alpha) {
  const k=.16+.14*variation(seed);
  const bend=[0,k,-k*.43,k*.41];
  const reach=r*(.73+.24*t);
  let root=groundOffset(f,p,a,.04*r,0,.31);
  for (let j=1;j<=3;j++) {
    const yaw=a+bend[j];
    const tip=groundOffset(f,p,yaw,reach*(j/3),0,.26+.42*variation(7*seed+j));
    const show=f.visible(tip.x,tip.z);
    if (show && f.visible(root.x,root.z)) {
      const width=.187-.036*j;
      streak(f.ink,root,tip,width*1.34,cloak.shade,alpha,width);
      streak(f.ink,lift(root,.038),lift(tip,.038),width,cloak.main,alpha,width*.67,silk.light);
      streak(f.ink,lift(root,.079),lift(tip,.079),.031,silk.light,alpha,.026,rose.light);
      const side=(j+seed)%2 ? 1 : -1;
      const barbed=between(root,tip,.76);
      thorn(f,barbed,yaw+side*.93,.41+.26*variation(seed+j),alpha);
      // Barbs point back toward the trapped unit, hooked around an
      // upright thorn. Alternate their handedness at each joint.
      const fork=offset(barbed,yaw,-width*2.7,side*(.29+.16*variation(j)),.16);
      shard(f,barbed,fork,width,rose,alpha,.29);
      if (j===3) {
        const last=offset(tip,yaw,-.24,0,.84+.22*variation(seed));
        shard(f,tip,last,.14,silk,alpha,.37);
        glint(f,last,.25,rose.light,.88*alpha,.37);
      }
    }
    root=tip;
  }
}

export function splitSnare(f,cue,t,alpha) {
  const {p,radius:r}=cue;
  if (r>1) {
    for (let i=0;i<7;i++) branch(f,p,(i+.21)*TAU/7,r,i,t,alpha);
  } else {
    for (let i=0;i<4;i++) {
      const a=i*TAU/4+.38;
      const root=groundOffset(f,p,a,r*(.73+.44*t),0,.31);
      if (f.visible(root.x,root.z)) thorn(f,root,a,1.28,alpha);
    }
  }
  glow(f,lift(p,.29),r*.91,silk.main,.37*alpha,true);
}

// The snare and Thorn Seed share a root status. When several overlap,
// show the one that lasts longest, and use its caster to color the barbs.
export function boundBriar(f,hero,heroes) {
  let time=0, key;
  for (const name in hero.spellBuffs) {
    const buff=hero.spellBuffs[name];
    if (buff.kind!=='thorn_root' || buff.t<=time) continue;
    time=buff.t;
    key=name;
  }
  if (!time || !heroes.some(h=>h.key==='danny' && key==='thorn_root:'+h.id)) return false;
  const p=f.floor(hero.x,hero.z,.29);
  const fade=clamp01(time*4.1);
  const path=q=>offset(p,q*TAU*1.36,1.04-.28*q,0,.09+.74*q);
  ribbon(f,path,t=>.137-.059*t,cloak,fade,18);
  for (let i=0;i<6;i++) {
    const root=path(.14+i*.145);
    thorn(f,root,heading(p,root),.58,fade);
  }
  return true;
}
