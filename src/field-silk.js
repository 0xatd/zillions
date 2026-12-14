// Vesper's silk catches ivory light along one selvedge. The same crossing
// threads sew a wound, carry a spindle and trace the wings of Moonwake.
import { FIELD_PAINT } from './field-combat-art.js';
import {
  TAU, clamp01, glint, glow, groundOffset, lift, offset, out,
  ribbon, shard, streak, variation,
} from './field-strokes.js';

const moon = FIELD_PAINT.vesper;
const pearl = { shade:0x754397, main:0xffc0eb, light:0xffffdb };
const spun = { shade:0x371667, main:0xa66cf3, light:0xffdbfc };
const gold = { shade:0xaa5b41, main:0xffb977, light:0xfff8db };
const mint = { shade:0x2b7a80, main:0x71dfbf, light:0xeaffda };
const signs = [-1,1];

// Scalloped forewings and two tailed hindwings with their own eyespots.
// Each panel hinges at the body. On the ground it hugs the road surface.
const pattern = [
  [[.07,.23],[.22,.53],[.66,.77],[1,.88],[.97,.47],[.79,.17],[.53,.03],[.16,-.07]],
  [[.12,-.08],[.51,.021],[.72,-.19],[.78,-.47],[.62,-.68],[.48,-.72],
    [.38,-1.06],[.28,-.84],[.21,-.49]],
];

// The central pair is large enough to see the ridged outer edges,
// antennae and jewel eyes. Keep this detail off the smaller moths.
const brocade = [
  [[.052,.15],[.144,.41],[.331,.622],[.586,.746],[.748,.778],[1,.88],
    [.998,.717],[.971,.537],[.921,.468],[.907,.344],[.82,.259],[.781,.161],
    [.628,.113],[.517,.033],[.271,.01],[.16,-.07]],
  [[.12,-.08],[.514,.021],[.67,-.068],[.764,-.206],[.818,-.377],[.749,-.42],
    [.731,-.564],[.657,-.557],[.596,-.689],[.475,-.726],[.378,-1.126],
    [.309,-.972],[.278,-.795],[.217,-.723],[.187,-.46],[.137,-.319]],
];

function eyespot(f,at,panel,size,alpha) {
  const x = panel ? .47 : .646, z = panel ? -.352 : .416;
  const w = panel ? .112 : .168;
  const center = at(x,z,.055);
  if (!f.visible(center.x,center.z)) return;
  let previous;
  for (let i=0;i<=12;i++) {
    const a = i*TAU/12;
    const next = at(x+w*Math.cos(a),z+w*Math.sin(a),.052);
    if (previous) {
      const color = i<=7 ? pearl.light : gold.main;
      f.ink.triangle(previous,next,center,spun.shade,alpha,moon.shade);
      streak(f.ink,previous,next,.017*size,color,.97*alpha,.017*size);
    }
    previous = next;
  }
  glint(f,center,w*size*.96,pearl.light,alpha,.27);
}

function moth(f,p,yaw,size,fold,alpha,field=false) {
  const full = field && !f.crowded;
  const opening = Math.cos(fold), rise = Math.sin(fold);
  for (const side of signs) {
    const at = (across,ahead,y=0) => {
      const width = across*size, height = width*rise+y*size;
      return field ? groundOffset(f,p,yaw,ahead*size,side*width*opening,.21+height)
        : offset(p,yaw,ahead*size,side*width*opening,height);
    };
    for (let panel=0;panel<2;panel++) {
      const points = (full ? brocade : pattern)[panel];
      const center = panel ? at(.35,-.32,.042) : at(.42,.32,.047);
      if (!f.visible(center.x,center.z)) continue;
      let previous = at(...points[points.length-1]);
      for (let i=0;i<points.length;i++) {
        const next = at(...points[i]);
        if (f.visible(next.x,next.z) && f.visible(previous.x,previous.z)) {
          const color = panel ? spun.main : pearl.main;
          f.ink.triangle(previous,next,center,color,.84*alpha,moon.shade,.64*alpha);
          if (full || !f.low) {
            streak(f.ink,previous,next,.027*size,moon.shade,.94*alpha,.027*size);
            if (full) streak(f.ink,previous,next,.011*size,pearl.light,alpha,.011*size);
          }
          if (full && i%3===1) {
            const vein = at(points[i][0]*.56+.136,points[i][1]*.67+(panel ? -.026 : .026),.045);
            streak(f.ink,center,vein,.031*size,pearl.main,.84*alpha,.019*size);
            streak(f.ink,vein,next,.019*size,pearl.main,.84*alpha,.009*size,pearl.light);
          }
        }
        previous = next;
      }
      if (full) eyespot(f,at,panel,size,alpha);
    }
    if (full) {
      const root = at(.01,.29,.02), elbow = at(.11,.54,.028), tip = at(.23,.63,.026);
      streak(f.ink,root,elbow,.024*size,moon.shade,alpha,.016*size,pearl.main);
      streak(f.ink,elbow,tip,.016*size,pearl.main,alpha,.019*size,gold.light);
    }
  }
  const body = q=>field ? groundOffset(f,p,yaw,q*size,0,.28) : offset(p,yaw,q*size);
  shard(f,body(-.54),body(.36),size*.084,gold,alpha,.69);
}

export function weaveCrest(f,p,q,alpha,gained) {
  moth(f,p,Math.PI,.63,1.03-.91*q,alpha);
  for (const across of gained>=2 ? signs : [0]) {
    const eye=offset(p,0,-.19,across*.39);
    shard(f,lift(eye,-.26),lift(eye,.21),.093,gold,alpha);
  }
}

export function silkDraw(f,hand,yaw,q,alpha) {
  for (const side of signs) {
    const path = t=>offset(hand,yaw,.43-.86*t,side*Math.sin(Math.PI*t)*(.45-.28*q),
      Math.cos(t*Math.PI)*(.38-.11*q));
    ribbon(f,path,t=>.062*Math.sin(t*Math.PI),pearl,alpha,6);
  }
  glint(f,hand,.31+.11*q,moon.light,alpha,.56);
}

export function silkDart(f,p,yaw,q) {
  const turn = f.reduced ? 0 : Math.sin(q*TAU);
  const fold = t => {
    const x = t*2-1;
    return offset(p,yaw,.19-.74*x*x,x*.39,x*.26*turn);
  };
  ribbon(f,fold,t=>Math.sin(Math.PI*t)*.181,pearl,1,f.low ? 8 : 14);
  shard(f,offset(p,yaw,-.64),offset(p,yaw,.36),.121,spun,1,.73);
  for (const side of signs) {
    const tip = fold(side>0 ? 1 : 0);
    const edge = offset(tip,yaw,-.44,side*.16,turn*side*.26);
    streak(f.ink,tip,edge,.043,moon.light,.94);
  }
  glint(f,p,.237,moon.light,.94,.53);
}

export function silkImpact(f,p,age,alpha) {
  const q = f.reduced ? .51 : out(age);
  for (const side of signs) {
    const path = u => offset(p,u*2.87*side+1.74,q*.864,0,-.46+u*.96);
    ribbon(f,path,t=>.069*Math.sin(t*Math.PI),pearl,.91*alpha,6);
  }
}

export function silverThread(f,cue,t,alpha) {
  const base = offset(cue.p,0,.18,1.08,1.55+.67*t);
  for (let i=0;i<cue.thread;i++) {
    const spread = i-(cue.thread-1)/2;
    const tip = offset(base,0,-.171*spread,.311*spread,.086*spread);
    shard(f,lift(tip,-.34),lift(tip,.24),.093,gold,alpha,.64);
    glint(f,lift(tip,.22),.148,moon.light,alpha,.47);
  }
  glow(f,base,.63,moon.accent,.49*alpha);
}

function hem(f,p,e,ab,hostile) {
  const yaw = Math.atan2(e.dx,e.dz);
  const r = e.radius;
  const distance = Math.max(0,ab.range-e.remaining);
  const reach = Math.min(distance,f.reduced ? 1.88 : 5.32);
  if (reach<=0) return;
  const phase = f.reduced ? .36 : distance*.73;
  const head = lift(p,.84);
  // Stagger both crossing points in height. At the same ground position
  // one strand always passes above the other.
  for (const side of signs) {
    const path = t => {
      const u = phase*.31-TAU*t;
      const width = side*r*(.87-.22*t)*Math.cos(u);
      const y = .98+.61*side*Math.sin(u);
      return groundOffset(f,p,yaw,-reach*t,width,y);
    };
    ribbon(f,path,t=>.198*(1-t*t),side<0 ? spun : pearl,.97,f.low ? 12 : 18);
    ribbon(f,t=>lift(path(t),.08),t=>.049*(1-t),gold,.95,f.low ? 11 : 17);
    const edge = t => groundOffset(f,p,yaw,-reach*t,side*r,.26);
    ribbon(f,edge,t=>.091*(1-t*t),hostile ? { ...pearl,main:0xff5a51 } : mint,.89,6);
    if (!f.reduced) for (let i=1;i<=4;i++) {
      const t = i/5;
      const point = path(t);
      if (f.visible(point.x,point.z)) glint(f,point,.216,pearl.light,1-t*.82,.29);
    }
  }
  moth(f,head,yaw,Math.min(1.07,.36+distance*.33),.29+.33*Math.sin(phase),.93);
  glow(f,head,1.13,moon.accent,.39);
  glint(f,head,.46,moon.light,.89,.31);
}

function moonwake(f,p,e,ab) {
  const opacity = clamp01(e.t*2.6);
  const t = f.reduced ? .55 : (ab.duration-e.t)%ab.interval/ab.interval;
  const q = clamp01(t);
  const pulse = f.reduced ? 0 : .5-.5*Math.cos(q*TAU);
  const fold = .038+.062*pulse;
  moth(f,p,Math.PI,e.radius*.719,fold,(.43+.147*pulse)*opacity,true);
  // Alternating pairs of small moths skim the sanctuary.
  const count = f.crowded ? 2 : f.low ? 4 : 6;
  for (let i=0;i<count;i++) {
    const turn = f.time*(.46+.19*variation(i)) + TAU*i/count;
    const h = .66+.58*Math.sin(turn*4+i)*Math.sin(turn*4+i);
    const pos = groundOffset(f,p,turn,e.radius*(.69+.16*variation(i+29)),0,h);
    if (!f.visible(pos.x,pos.z)) continue;
    const lift = f.reduced ? .42 : .13+.84*Math.abs(Math.sin(9.6*f.time+i));
    moth(f,pos,turn+Math.PI*.5,.284+.18*variation(i+8),lift,opacity);
    if (!f.low) glow(f,pos,.47,moon.accent,.41*opacity);
  }
}

export function silkField(f,p,e,ab,hostile) {
  if (e.kind==='wave') return hem(f,p,e,ab,hostile);
  if (e.delay>0) {
    const q = f.reduced ? .5 : clamp01(1-e.delay/ab.delay);
    const n = e.key==='moonwake' ? 4 : 3;
    for (let i=0;i<n;i++) {
      const a = i*TAU/n+q*.42;
      const base = groundOffset(f,p,a,e.radius*(1-.26*q));
      const tip = groundOffset(f,p,a,e.radius*.32,0,.51*q+.21);
      if (f.visible(base.x,base.z)) {
        shard(f,base,tip,.138,pearl,.89,.61);
        streak(f.light,base,tip,.063,moon.light,.87);
      }
    }
    return;
  }
  if (e.key==='moonwake') moonwake(f,p,e,ab);
}

// A needle crosses between both margins. Each extra thread earned by a
// basic attack places another visible stitch beside the white center seam.
export function moonStitch(f,cue,t,alpha) {
  const { p,radius:r,thread=0 } = cue;
  const turn = .86;
  for (const side of signs) {
    const path = q => {
      const width = r*(.54+.34*t)*Math.sin(q*Math.PI);
      return groundOffset(f,p,turn,r*(q*1.63-.82),side*width,.22+width*.16);
    };
    ribbon(f,path,q=>.217*Math.sin(q*Math.PI),pearl,alpha,f.low ? 9 : 14);
    const eye = path(.54);
    if (f.visible(eye.x,eye.z)) glint(f,eye,.47,moon.light,alpha,.37);
  }
  for (let i=0;i<=thread;i++) {
    const x = (i-thread*.5)*.87;
    const drift = i%2 ? -.1 : .1;
    const side = i%2 ? -1 : 1;
    const seam = q => groundOffset(f,p,turn,x+.49*(q-.5),r*(q-.5)*side*(1.15-.44*t),
      .26+Math.sin(q*Math.PI)*(.41+drift));
    ribbon(f,seam,q=>.106*Math.sin(q*Math.PI),i ? gold : pearl,.92*alpha,6);
    const needle = seam(t);
    if (f.visible(needle.x,needle.z)) glint(f,needle,.26,moon.light,.94*alpha,.59);
  }
  const center = lift(p,.41+.31*t);
  glow(f,center,r*.91,moon.main,.32*alpha,true);
  if (!f.crowded) moth(f,center,Math.PI,.33+.72*t,.19+.64*t,alpha);
}

export function moonPulse(f,cue,t,alpha) {
  const { p,radius:r,pulse=1 } = cue;
  const bright = cue.final;
  const advance = r*(.16+.74*t);
  const n = f.crowded ? 4 : f.low ? 6 : 9;
  for (let i=0;i<n;i++) {
    const a = TAU*(i+(pulse%2)*.5)/n;
    const path = q => groundOffset(f,p,a+q*TAU*.84/n,advance,0,.26+.26*Math.sin(q*Math.PI));
    ribbon(f,path,q=>Math.sin(q*Math.PI)*(bright ? .179 : .131),bright ? gold : pearl,
      alpha*.91,f.low ? 4 : 7);
    const point = path(.42);
    if (!f.visible(point.x,point.z)) continue;
    const up = lift(point,.28+t*(.61+variation(i)*.73));
    streak(f.light,up,point,.046,moon.light,.71*alpha);
    glint(f,up,.23+(bright ? .17 : .06),moon.light,alpha,.52);
  }
  glow(f,lift(p,.28),advance,moon.accent,(bright ? .31 : .19)*alpha,true);
}

export function spinSilk(f,cue,t,alpha) {
  const { hand,spell,yaw } = cue;
  const lift = spell==='moonwake';
  for (const side of signs) {
    const path = q=>{
      const theta = side*(q*3.79+t*2.46);
      const pos = offset(hand,yaw,q*t*1.16,side*.17,q*(lift ? 1.41 : .59)*t);
      return offset(pos,theta,.51*q,side*.13*q);
    };
    ribbon(f,path,q=>Math.sin(Math.PI*q)*.071,pearl,alpha,f.low ? 6 : 10);
    glint(f,path(1),.16,moon.light,alpha,.47);
  }
  glow(f,hand,.91,moon.accent,.48*alpha);
}

export function trailSilk(f,hero) {
  if (!hero.moving || f.reduced) return;
  let strength = 0;
  for (const name in hero.spellBuffs) {
    const buff = hero.spellBuffs[name];
    if (buff.kind==='moonwake') strength = Math.max(strength,buff.t);
  }
  if (!strength) return;
  const alpha = clamp01(strength*2.43);
  for (const side of signs) {
    const path = q=>groundOffset(f,hero,hero.facing,-.26-1.26*q,side*(.69+.21*q),
      .53+.21*Math.sin(f.time*9-.3+q*3.31));
    ribbon(f,path,q=>.087*(1-q),mint,.87*alpha,6);
    glint(f,path(.27),.184,moon.light,alpha,.22);
  }
}
