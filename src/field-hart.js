// Lorn bends the shape of the antlers into the arrowhead, stasis
// prongs and split mark. Gold appears only on a confirmed crossed hit.
import { FIELD_PAINT } from './field-combat-art.js';
import {
  TAU, between, clamp01, glint, glow, groundOffset, lift, offset, out, ribbon, shard, streak, variation,
} from './field-strokes.js';

const jade = FIELD_PAINT.tynor;
const flint = { shade:0x30194c, main:0xaa70ff, light:0xfad3ff };
const gilt = { shade:0x9c451d, main:0xffb42f, light:0xfff4b0 };
const dark = { shade:0x151c38, main:0x484996, light:0xa793ff };

function tine(f,base,a,side,size,paint,alpha) {
  const at = (x,z,y) => offset(base,a,z*size,x*side*size,y*size);
  const knee = at(.44,.37,.21);
  const tip = at(.57,.99,.42);
  const brow = at(.27,.85,.39);
  if (!f.visible(tip.x,tip.z)) return;
  shard(f,base,knee,.13*size,paint,alpha,.61);
  shard(f,knee,tip,.107*size,paint,alpha,.19);
  shard(f,between(base,knee,.51),brow,.068*size,paint,alpha,.14);
  streak(f.light,knee,tip,size*.051,paint.light,alpha*.61);
}

export function antlerDraw(f,p,a,t,alpha) {
  for (const side of [-1,1]) {
    const pos = offset(p,a,-.36+.19*t,side*(.26-.23*t));
    tine(f,pos,a,side,.41+.12*t,jade,alpha);
  }
  glow(f,p,.25+.26*t,jade.main,alpha*.55);
  glint(f,p,.19+.15*t,jade.light,alpha,.4);
}

export function antlerArrow(f,p,a) {
  const nock = offset(p,a,-1.03);
  streak(f.ink,nock,p,.065,jade.shade,1,.073,jade.main);
  streak(f.light,lift(nock,.046),lift(p,.046),.031,jade.light,.93,.035);
  for (const side of [-1,1]) {
    const quill = offset(nock,a,-.12,side*.21);
    f.ink.triangle(nock,quill,offset(nock,a,.43),flint.main,1,jade.light);
    tine(f,offset(p,a,-.57),a,side,.51,jade,1);
  }
  shard(f,offset(p,a,-.35),offset(p,a,.24),.151,jade,1,.34);
  glint(f,p,.24,jade.light,.75,.31);
}

export function jadeFlecks(f,p,a,t,alpha) {
  for (const side of [-1,1]) {
    const start = offset(p,a,.21*t,.22*side,.23*t);
    const tip = offset(start,a,.38+.24*t,side*(.11+.47*t),.11+.44*t);
    if (f.visible(tip.x,tip.z)) shard(f,start,tip,.113,jade,.83*alpha);
  }
}

export function looseTines(f,cue,t,alpha) {
  const {spell,hand,yaw} = cue;
  if (!f.visible(hand.x,hand.z)) return;
  const arrow = spell==='faultline';
  const open = spell==='compression_well';
  const size = arrow ? .69 : .83;
  const paint = open ? flint : jade;
  for (const side of [-1,1]) {
    const a = yaw + side*(open ? t*1.81 : arrow ? .31 : .62-.47*t);
    const base = offset(hand,a,arrow ? t*.45 : 0,0,arrow ? -.24*t : .23*t);
    tine(f,base,a,side,size,paint,alpha);
    if (arrow && !f.reduced) {
      const end = offset(base,a,1.37,side*.75,-.37);
      if (f.visible(end.x,end.z)) streak(f.light,base,end,.17,jade.main,alpha);
    }
  }
  glint(f,hand,.47*alpha+.23,paint.light,alpha,.22);
  glow(f,hand,.87,paint.main,.59*alpha);
}

// A fissure travels at the speed of the simulated wave. Give the
// projectile a short descent from the actual string into the lane.
function faultline(f,p,e,ab,hostile,start) {
  const a = Math.atan2(e.dx,e.dz), r=e.radius;
  const scale = Math.sqrt(f.lineScale || 1);
  const distance = Math.max(0,ab.range-e.remaining);
  const span = Math.min(distance,f.reduced ? 1.07 : 4.66);
  const crest = lift(p,.31);
  const path = (q,d,y) => {
    const at = groundOffset(f,crest,a,-q*span,d,y);
    if (!start || distance-span*q>=2.9 || f.reduced) return at;
    const k = clamp01((distance-span*q-.84)/2.06);
    return between(start,at,out(k));
  };
  const n = f.low ? 6 : 10;
  let prev = crest;
  for (let i=1;i<=n;i++) {
    const q = i/n;
    const next = path(q,(variation(i)-.5)*.56,.3);
    if (!f.visible(next.x,next.z)) break;
    const w = (1-q*.81)*scale;
    streak(f.ink,prev,next,.29*w,flint.shade,Math.min(.9,.84*w),.24*w,flint.main);
    streak(f.light,prev,next,.087*w,jade.light,Math.min(1,w),.078*w,jade.main);
    if (i%2 && !f.reduced) {
      const side = i%4===1 ? -1 : 1;
      const tip = path(q,side*(r-.16),.34+.53*w);
      if (f.visible(tip.x,tip.z)) shard(f,next,tip,.182*w,flint,w,.23);
    }
    prev=next;
  }
  for (const side of [-1,1]) {
    const edge = offset(crest,a,-.33,side*r);
    const base = offset(crest,a,-1.1,side*.57);
    if (!f.visible(edge.x,edge.z)) continue;
    shard(f,edge,offset(crest,a,.47),.199*scale,jade);
    tine(f,base,a,side,1.11,jade,1);
    const team = hostile ? 0xff6353 : jade.main;
    ribbon(f,t=>path(t,r*side*(1-.39*t),.35),t=>.117*scale*(1-.84*t),
      {shade:dark.shade,main:team,light:jade.light},.82,f.low ? 4 : 8);
  }
  const heel = path(.63,0,.48);
  if (f.visible(heel.x,heel.z)) shard(f,heel,offset(crest,a,.62,0,.09),.23*scale,jade,1,.68);
  glow(f,crest,1.41,jade.main,.48);
  glint(f,crest,.51,jade.light,.74);
}

// The four blades pivot inward as Stasis arms. At the instant of
// arrest, the bends lift and lock in place before disintegrating.
function stasis(f,p,r,t,alpha,landed) {
  const scale = Math.sqrt(f.lineScale || 1);
  const bend = landed ? .3+.64*(1-t) : .23+.26*t;
  for (let i=0;i<4;i++) {
    const a = TAU*(i+.13)/4 + (landed ? .46 : t*.46);
    const reach = r*(landed ? .67+.19*t : .9-.24*t);
    const foot = groundOffset(f,p,a,reach);
    if (!f.visible(foot.x,foot.z)) continue;
    const elbow = offset(foot,a,.18,0,bend);
    const tip = offset(elbow,a,-.13-.34*t,0,landed ? .68 : .36);
    for (const side of [-1,1]) {
      const q = offset(foot,a,-.11,side*r*.39);
      const end = offset(elbow,a,.11,side*.41,.08);
      shard(f,q,elbow,.118*scale,dark,alpha,.79);
      shard(f,elbow,end,.094*scale,jade,alpha,.27);
      streak(f.light,lift(q,.08),lift(elbow,.17),.048,jade.light,alpha,.073);
    }
    shard(f,foot,elbow,.228*scale,dark,alpha,.32);
    shard(f,elbow,tip,.181*scale,jade,alpha,.17);
    glint(f,tip,.153+.21*t,jade.light,alpha,.39);
    const inner = groundOffset(f,p,a,landed ? .3+t*.81 : reach-.79);
    streak(f.ink,foot,inner,.147,dark.shade,alpha*.72);
    streak(f.light,lift(foot,.17),lift(inner,.1),.073,jade.main,alpha);
  }
  glow(f,p,r,jade.main,alpha*(landed ? .77 : .34),true);
}

function vortex(f,p,r,t,arming) {
  // Purple and jade strands tumble into a central faceted well.
  const speed = f.reduced ? 0 : f.time*1.82;
  const strength = arming ? .44+.38*t : t;
  const arms = f.crowded ? 2 : 3;
  for (let i=0;i<arms;i++) {
    const a = i*TAU/arms + speed;
    const at = q => groundOffset(f,p,a+q*(arming ? .71+1.57*t : 3.47),
      r*(.89-.81*q),0,.24+.43*Math.sin(q*Math.PI)**2);
    ribbon(f,at,q=>(arming ? .18 : .27)*(.15+Math.sin(q*Math.PI)),dark,.83*strength,f.low ? 7 : 14);
    if (f.crowded) continue;
    const n = f.low ? 2 : 4;
    for (let j=0;j<n;j++) {
      const q = ((j+.31)/n+f.time*.47)%1;
      const root = at(q), next = at(q+.061);
      if (!f.visible(root.x,root.z)) continue;
      const raised = lift(root,arming ? .09 : .12+.36*Math.sin(q*Math.PI));
      shard(f,raised,lift(next,.09),.108,i%2 ? flint : jade,strength);
      if (j%2) glint(f,raised,.18,jade.light,.72*strength);
    }
  }
  if (!arming) {
    // A dark center under the helix preserves the outline against grass.
    for (let i=0;i<12;i++) {
      const a = TAU*i/12;
      f.ink.triangle(offset(p,a,1.25),offset(p,a+TAU/12,1.26),p,dark.shade,0,dark.shade,strength);
    }
  }
  const apex = lift(p,arming ? .46+.36*t : .76);
  shard(f,apex,p,.31,flint,strength,.31);
  glow(f,apex,.87,flint.main,strength*.53);
}

export function hartField(f,p,e,ab,hostile,start) {
  if (e.key==='faultline') return faultline(f,p,e,ab,hostile,start);
  const t = f.reduced ? .67 : clamp01(1-e.delay/ab.delay);
  if (e.key==='phase_brake') stasis(f,p,e.radius,t,.94,false);
  if (e.key==='compression_well') {
    const arming = e.delay>0;
    vortex(f,p,e.radius,arming ? t : clamp01(e.t*2.35),arming);
  }
}

export function hartStrike(f,cue,t,alpha) {
  const p = lift(cue.p,.21), r=cue.radius;
  if (cue.spell==='phase_brake') return stasis(f,p,r,t,alpha,true);
  const n = f.low ? 8 : 13;
  for (let i=0;i<n;i++) {
    const a = (i+.43)*TAU/n-.62*t;
    const end = groundOffset(f,p,a,r*(.14+.61*(1-t)),0,.28+1.22*alpha*variation(i));
    if (!f.visible(end.x,end.z)) continue;
    const tail = offset(end,a,.42+.86*t,.46,.29);
    streak(f.ink,end,tail,.147,flint.light,alpha,0,dark.shade,.13*alpha);
    streak(f.light,end,tail,.081,jade.light,alpha);
  }
  glint(f,lift(p,.69),.58+alpha,flint.light,alpha,.54);
  glow(f,p,r*alpha,flint.main,.41*alpha,true);
}

// Guards lack a captain banner. Leave a split gem above the crest for
// the mark's owner until the simulation removes it.
export function splitGem(f,p,size) {
  for (const side of [-1,1]) {
    const root = offset(p,0,0,side*.052*size);
    const top = lift(root,.37*size), foot = lift(root,-.32*size);
    const outer = offset(p,0,0,side*.29*size);
    f.ink.triangle(top,foot,outer,flint.light,1,flint.main);
    streak(f.ink,top,outer,.042*size,flint.shade,1,.046*size);
    streak(f.ink,outer,foot,.046*size,flint.shade,1,.042*size);
  }
  glint(f,lift(p,.13*size),.21*size,jade.light,.86,.21);
}

// A mark closes on the victim, a split bursts outwards and the
// crossed strike draws a golden crown. Only the local targeting HUD draws aiming rings.
export function fracture(f,cue,t,alpha) {
  const p=lift(cue.p,cue.height);
  const scale = Math.sqrt(f.lineScale || 1);
  const mark=cue.type==='fracturemark';
  const hot=!mark && cue.crossed;
  const paint=hot ? gilt : flint;
  const rise=mark ? .91*t : .17*t;
  for (const side of [-1,1]) {
    const d = hot ? 1.23+.93*t : mark ? .87-.68*t : .88+.87*t;
    const root = offset(p,0,hot ? .54 : .22,side*d,rise);
    if (!f.visible(root.x,root.z)) continue;
    const tip = offset(root,0,-.33,side*(mark ? 0 : .41),.53);
    shard(f,root,tip,.144*scale,paint,alpha);
    if (!mark) {
      const base = offset(root,0,.34,side*-.57,-.42);
      shard(f,root,base,.172*scale,paint,alpha);
      if (hot) {
        const crown = offset(root,0,.37,side*-.26,-.28);
        tine(f,crown,Math.PI,-side,1.53*scale,gilt,alpha);
        const edge = offset(root,0,.16,side*.69,.35);
        shard(f,root,edge,.173*scale,gilt,alpha);
        streak(f.ink,crown,edge,.084,gilt.shade,alpha,.031,gilt.main);
        glow(f,crown,.57,gilt.main,.62*alpha);
      }
      glint(f,tip,.27,paint.light,.81*alpha);
    }
  }
  const core = lift(p,.14+rise);
  glint(f,core,(hot ? 1.29 : .59)*alpha,paint.light,alpha,.61);
  glow(f,core,hot ? 1.27 : .83,paint.main,alpha*.48);
}
