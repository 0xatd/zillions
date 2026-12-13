// Kesh fights with hot claws and carries a moving bed of lava. Flame is
// luminous at the roots. The basalt above it stays opaque and dark.
import { FIELD_PAINT } from './field-combat-art.js';
import {
  TAU, between, clamp01, glint, glow, groundOffset, lift, mix, offset,
  out, ribbon, shard, streak, variation,
} from './field-strokes.js';

const ember = FIELD_PAINT.kesh;
const fire = { shade:0xa3221c, main:0xff721c, light:0xfff69d };
const coal = { shade:0x250e22, main:0x532334, light:0xf05f29 };
const hot = { shade:0x5b1925, main:0xe83919, light:0xffbb42 };
const sides = [-1,1];

// Unchanging, convex pieces of crust. Start with a round pool, then
// bisect between each pair of vents to obtain their shared fault.
function crust() {
  const seeds = [{x:0,z:0}];
  const rim = [];
  for (let i=0;i<40;i++) {
    const a = i*TAU/40;
    rim.push({x:Math.cos(a),z:Math.sin(a)});
  }
  for (const [n,r] of [[6,.43],[12,.834]]) for (let i=0;i<n;i++) {
    const a = (i+.2+.36*variation(i))*TAU/n;
    const d = r+.12*(variation(i+n)-.5);
    seeds.push({x:d*Math.cos(a),z:d*Math.sin(a)});
  }
  return seeds.map(center=>{
    let corners = rim;
    for (const other of seeds) {
      if (center===other) continue;
      const dx = other.x-center.x, dz = other.z-center.z;
      const edge = (dx*(center.x+other.x)+dz*(center.z+other.z))*.5;
      const distance = p=>p.x*dx+p.z*dz-edge;
      const shape = [];
      let a = corners[corners.length-1];
      for (const b of corners) {
        const u = distance(a), v = distance(b);
        if ((u>0)!==(v>0)) {
          const q = u/(u-v);
          shape.push({x:mix(a.x,b.x,q),z:mix(a.z,b.z,q)});
        }
        if (v<=0) shape.push(b);
        a = b;
      }
      corners = shape;
    }
    return {center,corners};
  });
}

const plates = crust();

function fissures(f,p,r,time,heat,alpha) {
  const ground = (v,h)=>f.floor(p.x+v.x*r,p.z+v.z*r,h);
  const ink = f.ink;
  // The inner plates are thinner and their gaps dim enough to see
  // Kesh's own foot marker and those of other fighters in melee range.
  const visibility = v=>.16+.81*clamp01(((v.x-p.x)**2+(v.z-p.z)**2-.9)*.34);
  for (let i=0;i<plates.length;i++) {
    const {center,corners} = plates[i];
    const base = ground(center,.238);
    if (!f.visible(base.x,base.z)) continue;
    const flare = variation(i)*TAU;
    const pulse = f.reduced ? .51 : .5+.5*Math.sin(time*5.41+flare);
    const shrink = .86-.13*pulse-.024*heat;
    const top = lift(base,.031+.052*pulse);
    const middle = visibility(top)*alpha;
    let edge,inside,seen;
    for (let j=0;j<=corners.length;j++) {
      const next = ground(corners[j%corners.length],.236);
      const visible = f.visible(next.x,next.z);
      const upper = between(top,next,shrink,.029);
      if (seen && visible) {
        const line = (visibility(edge)+visibility(next))*.5*alpha;
        ink.triangle(edge,next,base,fire.main,line*.91,hot.shade,middle*.52);
        ink.triangle(inside,upper,top,coal.main,line*.89,coal.shade,middle*.93);
        // Two different moving fronts pass along the seam, leaving a
        // fine line of yellow between the cooling orange lips.
        if (!f.crowded || j%2) {
          const bright = .51+.38*pulse+.019*heat;
          const width = .032+.014*pulse;
          streak(ink,edge,next,width,fire.light,line*bright,width,ember.light);
          if (!f.low && j%2)
            streak(f.light,edge,next,.131,ember.main,.47*line*bright,.16);
        }
      }
      edge = next; inside = upper; seen = visible;
    }
  }
}

// Each ejected clump rises, turns over and falls back into the pool.
// Drifting gold sparks detach on the way up.
function slag(f,p,angle,distance,height,t,size,alpha) {
  const where = q=>groundOffset(f,p,angle,distance*(.43+.57*q),0,
    .27+height*q*(1-q)*4);
  const tip = where(t);
  if (!f.visible(tip.x,tip.z)) return;
  const bottom = offset(tip,angle,-size*.63,0,-size*.76);
  const crown = offset(tip,angle,size*.53,0,size*1.14);
  shard(f,bottom,crown,size*.84,coal,alpha,.51);
  const start = offset(tip,angle,.32*size,0,-size);
  streak(f.ink,start,crown,size*.43,fire.light,alpha);
  if (!f.reduced) {
    const prev = where(Math.max(0,t-.16));
    streak(f.light,tip,prev,size*.77,fire.main,.91*alpha);
    if (!f.low) {
      const mote = offset(prev,angle,-size*1.17,size*.43,size*2.14);
      glint(f,mote,size*.89,fire.light,.73*alpha,.19);
    }
  }
}

export function caldera(f,p,e,heat) {
  const r = e.radius, alpha = clamp01(e.t*3.43);
  fissures(f,p,r*.935,f.time,heat,.67*alpha);
  const n = f.crowded ? 4 : f.low ? 6 : 10;
  for (let i=0;i<n;i++) {
    const a = (i+.59*variation(i))*TAU/n;
    const at = groundOffset(f,p,a,r*(.48+.37*variation(i+19)),0,.32);
    if (!f.visible(at.x,at.z)) continue;
    const q = f.reduced ? .31 : (f.time*(1.64+.5*variation(i+2))+variation(i))%1;
    const height = (.36+.54*variation(i+3)+heat*.053)*Math.sin(q*Math.PI);
    const tip = offset(at,a,.031+.26*q,0,height);
    shard(f,at,tip,.117+.047*height,hot,alpha*.89,.19);
    streak(f.light,at,tip,.152,ember.accent,.74*alpha);
    if (!f.reduced) glint(f,tip,.094+.073*q,fire.light,alpha*.76*(1-q*q),a);
  }
}

export function vent(f,cue,age,alpha) {
  const {p,radius:r,pulse=1,heat=0,final}=cue;
  const q = f.reduced ? .39 : age;
  const n = (f.crowded ? 4 : f.low ? 7 : 10)+heat;
  for (let i=0;i<n;i++) {
    const a = pulse*.47+i*TAU/n;
    const d = r*(.61+.31*variation(i));
    const u = Math.min(1,q*(1+.41*variation(i+9)));
    const high = .74+.83*variation(i+2)+(final ? .81 : .11);
    const scale = .112+.061*variation(i+3)+(final ? .047 : 0);
    slag(f,p,a,d,high,u,scale,alpha);
    const root = groundOffset(f,p,a,d*.44,0,.27);
    if (!f.visible(root.x,root.z)) continue;
    const tip = offset(root,a,.64+.37*out(u),0,.33+high*(1-u));
    streak(f.light,root,tip,scale*2.4,fire.main,alpha*.81);
    streak(f.ink,root,tip,scale*.74,fire.light,alpha*.82);
  }
  glow(f,lift(p,.43),r*.92,ember.main,.36*alpha,true);
}

// Three talons start at Kesh's raised paw. The outer claw travels
// furthest. A charged swipe leaves sparks along all three cuts.
export function warmClaws(f,hand,a,q,alpha,heat) {
  for (let i=-1;i<=1;i++) {
    const at = offset(hand,a,.036,.079*i,.123*i);
    const tip = offset(at,a,.18+.091*q,0,.082*q);
    shard(f,at,tip,.043,fire,alpha,.29);
    if (heat>0) streak(f.light,at,tip,.093,ember.main,alpha*.86);
  }
  if (heat) glow(f,hand,.29+.112*heat,ember.main,alpha*.69);
}

export function clawCut(f,cue,age) {
  const {from,p,yaw,evaded,blocked,empowered} = cue;
  const lit = empowered==='hot_blood' && !evaded && !blocked;
  const q = f.reduced ? .48 : out(age);
  // The rig has reached the chest at the instant of impact. Reconstruct
  // the outer path from the pulled-back paw up to that actual contact.
  const start = offset(from,yaw,.28,-1.11,.83);
  const contact = cue.sword ? between(p,cue.sword,.42) : p;
  const alpha = (1-age*age)*(evaded ? .44 : 1);
  for (let i=-1;i<=1;i++) {
    const reach = evaded ? .36 : .51+.68*q;
    const end = offset(contact,yaw,.69+.119*i,reach,-.617*q+i*.28);
    const claw = t=>{
      const root = offset(start,yaw,0,.09*i,.131*i);
      const along = between(root,end,t,Math.sin(t*Math.PI)*(.21+.087*i));
      return offset(along,yaw,.83*Math.sin(t*Math.PI),-.84*Math.sin(t*Math.PI));
    };
    const path = t=>claw(.38*q+t*(1-.38*q));
    const width = lit ? .127 : .089;
    ribbon(f,path,t=>width*Math.sin(t*Math.PI),lit ? fire : ember,alpha,f.low ? 7 : 11);
    if (!evaded && !blocked) {
      const cut = offset(contact,0,.86,.26*i,.075*i+.11);
      const a = offset(cut,0,-.17,.37,.42);
      const b = offset(cut,0,.19,-.32-.39*q,-.23-.44*q);
      streak(f.ink,a,b,.076,lit ? fire.light : ember.accent,alpha,.013,ember.main);
      if (lit) streak(f.light,a,b,.171,ember.light,.71*alpha);
    }
    if (lit && f.visible(end.x,end.z)) {
      glint(f,end,.193,ember.light,alpha,.47);
      if (!f.reduced) streak(f.light,end,path(.82),.069,fire.light,alpha);
    }
  }
}

export function catchHeat(f,cue,t,alpha) {
  const heat=cue.heat || 0;
  const high = heat===4;
  const base = offset(cue.p,0,.06,-1.03,1.62+.43*t);
  for (let i=0;i<heat;i++) {
    const spread = i-(heat-1)*.5;
    const root = offset(base,0,-.087*spread,.252*spread,-.027*spread*spread);
    const point = lift(root,.29+(.14+heat*.031)*t);
    shard(f,root,point,.124,high ? fire : hot,alpha,.29);
    streak(f.light,root,point,.112,ember.accent,alpha*.83);
    if (high) glint(f,point,.146,fire.light,.81*alpha,.47);
  }
  glow(f,base,.51,ember.main,.36*alpha);
}

// The cone reaches its actual angle immediately. The inner tongues
// breathe out from the jaw while the edge breaks into discrete cinders.
function breathe(f,cue,t,alpha) {
  const {p,yaw,hand,halfAngle,range,hostile}=cue;
  const count = f.crowded ? 7 : f.low ? 10 : 15;
  const arc = halfAngle*Math.PI/180;
  const edge = a=>groundOffset(f,p,a,range,0,.237);
  const line = hostile ? 0xff5260 : 0xffaa42;
  let prev=edge(yaw-arc);
  for (let i=0;i<=count;i++) {
    const u = i/count;
    const a = yaw+(u*2-1)*arc;
    const end = edge(a);
    if (f.visible(end.x,end.z)) {
      if (i && f.visible(prev.x,prev.z)) {
        f.ink.triangle(prev,end,lift(p,.21),hot.main,alpha*.21,ember.main,alpha*.43);
        streak(f.ink,prev,end,.043,line,alpha,.043);
      }
      if (i===0 || i===count) {
        const ray = q=>groundOffset(f,p,a,range*q,0,.239);
        ribbon(f,ray,q=>.081*Math.sin(Math.PI*q),hostile ? hot : ember,alpha,7);
      }
    }
    prev = end;
    const reach = range*(.49+.288*variation(i)+.21*t);
    const tip = groundOffset(f,p,a,reach,0,.47+.68*variation(i+5)+.37*t);
    const flame = q=>{
      const center = between(hand,tip,q,.32*Math.sin(Math.PI*q));
      const curl = .41*Math.sin(q*8.8+i*1.23-t*3.91)*q;
      const crest = .24*Math.cos(t*2.4-q*6.17+i)*q;
      return offset(center,a,.16*curl,curl,crest);
    };
    const width = (.24+.24*variation(i+7))*(1-.57*t);
    ribbon(f,flame,q=>Math.sin(q*Math.PI)*width,i%2 ? hot : fire,alpha*.93,f.low ? 6 : 10);
    const core = flame(.38);
    if (f.visible(core.x,core.z))
      streak(f.light,core,flame(.81),width*.69,fire.light,alpha*.58);
    if (!f.crowded) {
      const fork = q=>offset(flame(.44+q*.56),a,.23*q,q*.32*Math.sin(i+t),q*q*.36);
      ribbon(f,fork,q=>Math.sin(q*Math.PI)*width*.56,fire,alpha*.81,5);
    }
    if (!f.reduced) {
      const u = Math.min(1,t*(.78+.62*variation(i+26)));
      slag(f,p,a,range*(.74+.24*variation(i+9)),.81+variation(i+2),u,.093+.04*variation(i),alpha);
    }
  }
  glow(f,hand,1.19,fire.light,.64*alpha);
}

export function breatheFire(f,cue,t,alpha) {
  if (cue.spell==='cinder_fan') return breathe(f,cue,t,alpha);
  const {hand,p}=cue;
  const heart = lift(p,1.27);
  if (cue.spell==='kiln_heart') {
    for (const side of sides) {
      const turn = q=>offset(heart,side*(.23+q*3.39+t),(.42+.59*q)*(1-t*.31),0,q*.81);
      ribbon(f,turn,q=>.111*Math.sin(Math.PI*q),fire,alpha,8);
    }
    glint(f,heart,.57+.39*t,fire.light,alpha,.39);
  } else {
    const tip = lift(hand,.27+1.21*t);
    streak(f.light,hand,tip,.266,ember.main,.68*alpha);
    glint(f,tip,.35,fire.light,.81*alpha,.16);
  }
}

export function kilnHeart(f,cue,t,alpha) {
  const {p,radius:r,heat=0}=cue;
  const heart = lift(p,.94);
  // Pull sparks back through the scorched area as the health returns.
  const n = f.low ? 8 : 12;
  for (let i=0;i<n;i++) {
    const a = TAU*(i+.26)/n;
    const path = q=>groundOffset(f,p,a+q*.74,r*(1-q*.79),0,.26+q*.74);
    ribbon(f,path,q=>(.147+.021*heat)*Math.sin(q*Math.PI),hot,alpha*.81,f.low ? 5 : 8);
    const spark = path(t);
    if (f.visible(spark.x,spark.z)) glint(f,spark,.286,fire.light,alpha,.43);
  }
  // One distinct column of white fire for each charge actually spent.
  for (let i=0;i<heat;i++) {
    const a = TAU*i/heat+.64;
    const root = groundOffset(f,p,a,r*.73,0,.29);
    if (!f.visible(root.x,root.z)) continue;
    const top = offset(root,a,.41*t,.26*Math.sin(i+4.1*t),.71+.36*heat+.22*Math.sin(t*Math.PI));
    const inner = between(root,top,.74,.17);
    for (const side of sides) {
      const roll=q=>offset(between(root,top,q),a,.23*Math.sin(q*Math.PI+t*2.53),
        side*.33*Math.sin(q*Math.PI*1.63+t*2.37)*(1-q));
      ribbon(f,roll,q=>.263*(1-q*q),side===1 ? fire : hot,alpha,7);
    }
    streak(f.ink,root,inner,.21*alpha,fire.light,.91*alpha);
    streak(f.light,root,top,.56,fire.main,alpha*.87);
    glow(f,root,.75,ember.accent,.63*alpha,true);
  }
  glow(f,heart,1.41+.167*heat,ember.accent,.71*alpha);
}

export function scorch(f,p,t,alpha) {
  for (let i=0;i<4;i++) {
    const a = TAU*(i+.17)/4;
    const base = offset(p,a,.23+.35*t,0,-.32);
    const tip = offset(base,a,.19*t,0,.54+variation(i)*.41);
    shard(f,base,tip,.116*alpha,hot,alpha,.19);
    streak(f.light,base,tip,.097,fire.light,.81*alpha);
  }
  glow(f,p,.73,fire.main,.46*alpha);
}
