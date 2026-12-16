import { WIDTH, DEPTH } from './map.js';

export const STEP = 1/20;
export const dist = (a,b) => Math.sqrt((a.x-b.x)**2+(a.z-b.z)**2);
// atan2 implementations can differ in the last bit. Quantize the visual
// angle at the source so it can safely participate in network checksums.
export const facing = (a,b) => Math.round(Math.atan2(b.x-a.x,b.z-a.z)*1e6)/1e6 || 0;
export const place = ({x,z}) => ({x,z});
export const actor = (g,id) => id >= 1 && id <= 4 ? g.heroes[id-1] : g.units.find(u=>u.id===id);
export const actors = g => g.heroes.concat(g.units);
export const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
export const point = (x,z) => ({ x:clamp(x,3,WIDTH-3), z:clamp(z,3,DEPTH-3) });

export function closest(list,from,test,reach=Infinity) {
  let result = null;
  for (const u of list) {
    const d = dist(from,u);
    if (d <= reach && test(u,d)) { result=u; reach=d; }
  }
  return result;
}

// One derived walk grid. Cache bounded distance fields for squads pursuing the
// same objective. Nothing here has to be sent to a peer joining mid-fight.
const COLS = WIDTH+1, SIZE = COLS*(DEPTH+1);
const at = p => Math.round(p.z)*COLS+Math.round(p.x);
const cell = index => ({ x:index%COLS, z:Math.floor(index/COLS) });
const neighbors = [1,-1,COLS,-COLS];
const maps = new WeakMap();
function mapOf(g) {
  let map = maps.get(g);
  if (!map) {
    const solid = new Uint8Array(SIZE);
    for (const wall of g.structures) {
      for (let z=Math.floor(wall.z-wall.d/2); z<=Math.ceil(wall.z+wall.d/2); z++) {
        for (let x=Math.floor(wall.x-wall.w/2); x<=Math.ceil(wall.x+wall.w/2); x++) {
          solid[z*COLS+x] = 1;
        }
      }
    }
    map = { solid, fields:new Map(), queue:new Uint16Array(SIZE) };
    maps.set(g,map);
  }
  return map;
}

// A click on masonry should stop on the nearest face of that wall.
export function floor(g,goal,from=goal) {
  const target = point(goal.x,goal.z);
  const {solid} = mapOf(g);
  if (!solid[at(target)]) return target;
  let best = null, score = Infinity;
  for (let z=Math.max(3,Math.round(target.z)-8); z<=Math.min(DEPTH-3,Math.round(target.z)+8); z++) {
    for (let x=Math.max(3,Math.round(target.x)-8); x<=Math.min(WIDTH-3,Math.round(target.x)+8); x++) {
      if (solid[z*COLS+x]) continue;
      const d = dist({x,z},target)+.04*dist({x,z},from);
      if (d < score) { best={x,z}; score=d; }
    }
  }
  return best;
}

function distances(map,target) {
  const id = at(target);
  if (map.fields.has(id)) return map.fields.get(id);
  const {queue,solid} = map;
  const result = new Uint16Array(SIZE);
  let head=0, tail=0;
  result[id]=1;
  queue[tail++]=id;
  while (head < tail) {
    const i = queue[head++];
    for (const offset of neighbors) {
      const j = i + offset;
      if (!solid[j] && !result[j]) {
        result[j]=result[i]+1;
        queue[tail++]=j;
      }
    }
  }
  if (map.fields.size >= 64) map.fields.delete(map.fields.keys().next().value);
  map.fields.set(id,result);
  return result;
}

// Actors and projectiles share the exact same line test. Walk all cells the
// segment crosses, even when it clips a corner for just a fraction of a tile.
export function clear(g,a,b) {
  const {solid} = mapOf(g);
  let x=Math.round(a.x), z=Math.round(a.z);
  const endX=Math.round(b.x), endZ=Math.round(b.z);
  const dx=b.x-a.x, dz=b.z-a.z;
  const sx=Math.sign(dx), sz=Math.sign(dz);
  const tx=dx ? Math.abs(1/dx) : Infinity, tz=dz ? Math.abs(1/dz) : Infinity;
  let nextX=dx ? (x+sx*.5-a.x)/dx : Infinity;
  let nextZ=dz ? (z+sz*.5-a.z)/dz : Infinity;
  while (x!==endX || z!==endZ) {
    if (z===endZ || (x!==endX && nextX<nextZ)) { x+=sx; nextX+=tx; }
    else { z+=sz; nextZ+=tz; }
    if (solid[z*COLS+x]) return false;
  }
  return true;
}

function route(g,u,goal) {
  if (clear(g,u,goal)) return goal;
  const cells = distances(mapOf(g),goal);
  let i = at(u);
  for (let n=0;n<12;n++) {
    let next=i;
    for (const delta of neighbors) {
      const j=i+delta;
      if (cells[j] && cells[j]<cells[next]) next=j;
    }
    if (next===i || !clear(g,u,cell(next))) break;
    i=next;
  }
  return cell(i);
}

export function direction(a,b,range,extend=false) {
  const d = dist(a,b);
  if (!d) return place(a);
  const dx=b.x-a.x, dz=b.z-a.z;
  let k=extend ? range/d : Math.min(1,range/d);
  // Clip a line to the first boundary it meets. Clamping its end on just
  // one axis rotates the cast away from the cursor near an arena corner.
  if (extend) {
    if (dx) k=Math.min(k,((dx>0 ? WIDTH-3 : 3)-a.x)/dx);
    if (dz) k=Math.min(k,((dz>0 ? DEPTH-3 : 3)-a.z)/dz);
  }
  return point(a.x+dx*k,a.z+dz*k);
}

export function walk(g,u,to) {
  if (u.root || u.stun) return true;
  const target=route(g,u,to);
  const d = dist(u,target);
  if (d < .04) return false;
  const speed = u.speed * (u.slow ? .55 : 1) * (u.haste ? 1.35 : 1) * (u.treasure ? .55 : 1);
  const next=direction(u,target,speed*STEP);
  u.facing=facing(u,target);
  u.x=next.x;
  u.z=next.z;
  u.moving=true;
  return true;
}

export function slide(g,u,to,range) {
  const target=direction(u,to,range);
  const start=place(u);
  let next=target;
  if (!clear(g,start,target)) {
    let low=0, high=dist(start,target);
    for (let i=0; i<9; i++) {
      const mid=(low+high)/2;
      if (clear(g,start,direction(start,target,mid))) low=mid;
      else high=mid;
    }
    next=direction(start,target,low);
  }
  if (dist(next,start)<.08) return false;
  u.facing=facing(u,next);
  u.x=next.x;
  u.z=next.z;
  return true;
}

// Soft collision keeps melee groups readable while a hero can still escape
// a crowd. The Warden is anchored, and mobs can't push through a wall.
export function separate(g,list) {
  function nudge(u,dx,dz) {
    if (u.kind==='boss') return;
    const p=point(u.x+dx,u.z+dz);
    if (clear(g,u,p)) { u.x=p.x; u.z=p.z; }
  }
  for (let i=0; i<list.length; i++) {
    const a=list[i];
    if (a.hp<=0) continue;
    for (let j=i+1; j<list.length; j++) {
      const b=list[j];
      if (b.hp<=0) continue;
      const r=a.radius+b.radius;
      const dx=b.x-a.x, dz=b.z-a.z;
      if (Math.abs(dx)>=r || Math.abs(dz)>=r) continue;
      const d=Math.sqrt(dx*dx+dz*dz);
      if (d>=r) continue;
      const k=(r-d)*.35, x=d?dx/d*k:k, z=d?dz/d*k:0;
      nudge(a,-x,-z);
      nudge(b,x,z);
    }
  }
}

export function updateSight(g) {
  const list = actors(g);
  for (const u of list) {
    u.hidden=false;
    if (!u.hp || u.side===2 || u.treasure || u.reveal) continue;
    const cover=g.brush.find(p=>dist(u,p)<=p.r);
    if (!u.vanish && (!cover || u.attack+1.5>g.time)) continue;
    if (g.zones.some(p=>p.kind==='ward' && p.side!==u.side && dist(u,p)<=p.r)) continue;
    if (dist(u,g.bases[1-u.side])<10) continue;
    u.hidden=u.vanish>0 || !list.some(v=>v.hp && v.side===1-u.side &&
      (dist(u,v)<2.4 || dist(v,cover)<=cover.r));
  }
}

export function visible(g,seat,u) {
  return !!u && (!u.hidden || u.treasure || g.heroes[seat]?.side===u.side);
}
