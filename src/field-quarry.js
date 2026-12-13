// Cairn breaks open blocks of the same fired clay and green crystal
// seen in his fists. Fissures run along the terrain, including bridges.
import { FIELD_PAINT } from './field-combat-art.js';
import {
  TAU, between, clamp01, glint, glow, groundOffset, lift, mix, offset, out, ribbon, shard, streak, variation,
} from './field-strokes.js';

const bronze=FIELD_PAINT.scott;
const rock={shade:0x322c35,main:0x886251,light:0xe5b46f};
const jade={shade:0x114243,main:0x1fbead,light:0xabfff0};
const hostileEdge={shade:0x4e2027,main:0xff6651,light:0xffe2ad};

// A tapered block with a beveled crown. Paint the sides before the
// crown so the dark underside never overlaps its bright hewn planes.
function basalt(f,foot,a,width,height,alpha,hot=false) {
  const n=5;
  const tip=offset(foot,a,width*.28,0,height);
  const top=offset(tip,a,-.12*width,0,.21*width);
  const at=(i,scale,h)=>offset(h>0 ? tip : foot,a+i*TAU/n,width*scale,0,h);
  const lip=i=>at(i,.74,.067*width*(1+Math.sin(i*TAU/n)));
  let root=at(0,1,0), end=lip(0);
  for (let i=1;i<=n;i++) {
    const next=at(i,1,0), cap=lip(i);
    const edge=i%2 ? rock.main : bronze.main;
    f.ink.strip(root,next,end,cap,rock.shade,alpha,edge);
    root=next;
    end=cap;
  }
  for (let i=1;i<=n;i++) {
    const cap=lip(i);
    f.ink.triangle(end,cap,top,i%2 ? rock.main : bronze.main,alpha,rock.light);
    const color=hot ? jade.light : bronze.light;
    streak(f.ink,end,cap,.071*width,color,.77*alpha,.071*width);
    if (hot && i%2) streak(f.light,cap,at(i,1,0),.12*width,jade.main,alpha);
    end=cap;
  }
  if (hot) glint(f,top,.41*width,jade.light,alpha,.81);
}

export function loadStone(f,hand,yaw,t,alpha,charged) {
  const color=charged ? jade : bronze;
  const p=offset(hand,yaw,.13);
  for (let i=0;i<4;i++) {
    const a=i*TAU/4;
    const edge=offset(p,yaw,0,Math.cos(a),Math.sin(a));
    const at=between(p,edge,.82-.46*t);
    const base=between(at,p,.26);
    shard(f,at,base,.111,color,alpha);
    streak(f.light,at,p,.044,color.main,alpha);
  }
  glow(f,p,.42+.26*t,color.main,alpha*.66);
  glint(f,p,.28+.16*t,color.light,alpha,.52);
}

export function capstone(f,p,yaw,t,charged) {
  const a=yaw+(f.reduced ? .4 : 2.74*t);
  const size=charged ? .49 : .38;
  basalt(f,lift(p,-size*.83),a,size,size*1.56,1,charged);
  const rear=offset(p,yaw,-.61);
  for (let i=0;i<(charged ? 5 : 3);i++) {
    const phase=a+TAU*i/(charged ? 5 : 3);
    const tail=offset(rear,yaw,-.41*variation(i),.42*Math.cos(phase),.42*Math.sin(phase));
    const tip=between(tail,p,.52);
    shard(f,tail,tip,.105,charged ? jade : rock);
    if (charged) streak(f.light,tip,offset(tail,yaw,-.37),.062,jade.light,.87);
  }
}

export function crumble(f,p,t,alpha,charged=false) {
  const n=f.low ? 5 : 8;
  for (let i=0;i<n;i++) {
    const a=i*TAU/n, k=variation(i);
    const tip=offset(p,a,(.54+.79*k)*t,0,t*(1.53+k-3.18*t));
    if (!f.visible(tip.x,tip.z)) continue;
    const base=offset(tip,a,-.36,0,.21*(t-.41));
    shard(f,base,tip,.14*alpha,charged && i%2 ? jade : rock,alpha);
  }
}

// Match the simulated trapezoid. The forward limit is measured from
// the original throw, even if the target moved between release and hit.
export function rockContact(f,cue,t,alpha) {
  const {p,fan,from}=cue;
  crumble(f,p,t,alpha,!!fan);
  if (!fan || !from || !f.visible(from.x,from.z)) return;
  if (!f.visible(fan.origin.x,fan.origin.z)) return;
  const color=cue.hostile ? hostileEdge : jade;
  const n=f.low ? 5 : 7;
  const reach=fan.length*(f.reduced ? .81 : t);
  for (let i=0;i<n;i++) {
    const side=2*i/(n-1)-1;
    const path=q=>{
      const along=reach*q;
      const h=.52+.62*(1-q)+.46*Math.sin(Math.PI*q);
      return groundOffset(f,fan.origin,fan.yaw,along,side*(1+.5*along),h);
    };
    const head=path(1);
    if (!f.visible(head.x,head.z)) continue;
    const edge=i===0 || i===n-1;
    ribbon(f,path,q=>(edge ? .074 : .051)*q,edge ? color : jade,alpha*.88,f.low ? 4 : 7);
    shard(f,path(.76),head,.154,edge ? color : rock,alpha);
    if (edge) glint(f,head,.29,jade.light,alpha);
  }
}

function seam(f,origin,a,start,end,k,alpha,hot) {
  const r=end-start;
  const v=variation(Math.round(a*51));
  const bend=Math.min(r*.29,.11+.25*v)*k;
  const points=[
    groundOffset(f,origin,a,start),
    groundOffset(f,origin,a,start+(.26+.14*v)*r,.62*bend),
    groundOffset(f,origin,a,start+.48*r,-bend),
    groundOffset(f,origin,a,start+(.82-.15*v)*r,.31*bend),
    groundOffset(f,origin,a,end,-.44*bend),
  ];
  const color=hot ? jade : bronze;
  for (let i=1;i<points.length;i++) {
    const prev=points[i-1], next=points[i];
    if (!f.visible(prev.x,prev.z) || !f.visible(next.x,next.z)) continue;
    const width=(1.2-i*.13)*(.69+.41*v)*Math.min(1.6,f.lineScale || 1);
    streak(f.ink,prev,next,.17*width,rock.shade,alpha,.095*width);
    streak(f.ink,prev,next,.053*width,color.main,alpha,.032*width);
    streak(f.light,prev,next,.034*width,color.light,.64*alpha,.022*width);
    if (r<.81 || f.crowded || i!==2) continue;
    const branch=groundOffset(f,origin,a,start+r*.73,-2.69*bend);
    if (!f.visible(branch.x,branch.z)) continue;
    const chip=between(branch,prev,.59,.052);
    f.ink.triangle(next,chip,branch,rock.shade,.79*alpha,rock.main,.38*alpha);
    streak(f.ink,next,branch,.033*width,color.light,.79*alpha);
    if (!f.low) shard(f,chip,offset(chip,a,.22,-.17*k,.22),.134,rock,alpha);
  }
}

function splitEarth(f,p,r,inner,t,alpha,hot) {
  const rays=f.low ? 7 : 12;
  const pulse=4*t*(1-t);
  for (let i=0;i<rays;i++) {
    const v=variation(i+17);
    const a=TAU*(i+.29*v)/rays;
    const reach=mix(inner,r,.43+.37*out(t)+.16*v);
    const lip=groundOffset(f,p,a,reach);
    if (!f.visible(lip.x,lip.z)) continue;
    seam(f,p,a,inner,reach,i%2 ? 1 : -1,alpha,hot);
    const size=(.24+.19*v)*Math.min(1.08,.31*r);
    const root=lift(lip,-.12);
    basalt(f,root,a,size,(.19+1.07*pulse)*(.31+.91*v),alpha,hot);
    if (!f.crowded && i%2) {
      const outcrop=groundOffset(f,p,a,reach*.93,.45);
      if (f.visible(outcrop.x,outcrop.z)) basalt(f,outcrop,-a,size*.59,.19+.27*pulse,alpha);
    }
    if (f.reduced) continue;
    const dust=offset(lip,a,-.41,0,(.37+v)*pulse);
    const tail=offset(dust,a,-.21,0,-.32);
    shard(f,tail,dust,.086*alpha,i%2 ? rock : bronze,alpha);
    if (i%2) glint(f,dust,.16,jade.light,alpha,.67);
  }
  if (!inner) glow(f,lift(p,.23),r,hot ? jade.main : bronze.main,alpha*.36,true);
}

export function earthfall(f,cue,t,alpha) {
  const {p,spell,radius,hand}=cue;
  glow(f,hand,.71,jade.main,.51*alpha);
  glint(f,hand,.54,jade.light,alpha,.68);
  if (spell==='hammer') {
    const foot=lift(p,.23);
    streak(f.light,hand,foot,.17,jade.light,alpha);
    splitEarth(f,p,radius,0,t,alpha,true);
  } else if (spell==='aftershock' && !f.reduced) {
    for (let i=0;i<3;i++) {
      const a=i*TAU/3;
      const at=offset(hand,a,.84-.46*t,0,-.26);
      shard(f,at,lift(at,.35),.12,bronze,alpha);
      streak(f.light,at,hand,.05,bronze.main,alpha);
    }
  }
}

export function stonebound(f,cue,t,alpha) {
  const {from,end,yaw}=cue;
  if (!from || !f.visible(from.x,from.z)) return;
  for (let i=0;i<5;i++) {
    const a=i*1.27;
    const at=groundOffset(f,from,a,.63+t*.43);
    basalt(f,at,a,.22+.13*variation(i),.24+.36*t,alpha);
  }
  if (!end || !f.visible(end.x,end.z) || f.reduced) return;
  for (const side of [-1,1]) {
    const path=q=>{
      const curve=Math.sin(Math.PI*q);
      const at=between(from,end,q,.49+curve*1.78);
      return offset(at,yaw,0,side*(.26+.32*curve));
    };
    ribbon(f,path,q=>.11*Math.sin(Math.PI*q),jade,.87*alpha,10);
    for (let i=1;i<5;i++) {
      const root=path(i/5);
      if (!f.visible(root.x,root.z)) continue;
      shard(f,root,offset(root,yaw,-.38,side*.33,-.23),.13,bronze,alpha);
    }
  }
}

// The second wave has a safe eye. Its inner edge is 70% of the
// original central strike, and the teeth point AWAY from that eye.
function eye(f,p,r,hostile,progress) {
  const n=f.low ? 24 : 32;
  const color=hostile ? hostileEdge : jade;
  const width=.14*(f.lineScale || 1);
  const at=(i,rise)=>groundOffset(f,p,i*TAU/n,r+rise);
  let start=at(0,0), lip=at(0,width);
  for (let i=1;i<=n;i++) {
    const end=at(i,0), rim=at(i,width);
    if (f.visible(start.x,start.z) && f.visible(end.x,end.z)) {
      f.ink.strip(start,lip,end,rim,color.shade,1);
      const front=between(start,lip,.57), back=between(end,rim,.57);
      f.ink.strip(start,front,end,back,color.main,1);
      if (i%(n/8)===0) {
        const tip=at(i-.5,width+.21+.26*progress);
        f.ink.triangle(lip,rim,tip,color.main,.84,color.light);
      }
    }
    start=end;
    lip=rim;
  }
}

// The outer edge and countdown use the same timer bands as other
// spells. Only draw fissures within the area about to be struck.
export function shockWarning(f,p,e,ab,hostile) {
  const progress=clamp01(1-e.delay/(e.echo ? e.echoDelay : ab.delay));
  const t=f.reduced ? .67 : progress;
  const r=e.echo ? e.radius : e.core;
  const inner=e.echo ? e.core*.7 : 0;
  if (inner) eye(f,p,inner,hostile,t);
  const n=f.low ? 6 : 9;
  for (let i=0;i<n;i++) {
    const a=(i+.23*variation(i))*TAU/n;
    const far=mix(inner,r,.24+.51*t+.13*variation(i+6));
    seam(f,p,a,inner,far,i%2 ? 1 : -1,.57+.34*t,e.echo && !hostile);
    const tip=groundOffset(f,p,a,r*.89);
    if (!f.visible(tip.x,tip.z)) continue;
    shard(f,tip,lift(tip,.19+.34*t),.12,bronze,.73+.21*t);
  }
}

export function shock(f,cue,t,alpha) {
  splitEarth(f,cue.p,cue.radius,cue.inner || 0,t,alpha,!!cue.inner || cue.spell==='stonebound');
}
