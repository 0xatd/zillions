import { riverGate, riverCell, RIVER_Z, RIVER_DEPTH, DECK_WIDTH } from './river.js';

// Campaign coordinates are always measured from the northwest corner.
// Terrain art follows these same gates, avenues and thickets.
const LANES = [[24,40,56], [18,40,62], [25,39,55], [22,42,58], [19,37,54]];
const WIDTH = 81, HEIGHT = 65;
const navigation = new WeakMap();
const at = p => Math.round(p.z) * WIDTH + Math.round(p.x);

export function dist(a,b) {
  return Math.sqrt((a.x-b.x)**2 + (a.z-b.z)**2);
}

export function point(x,z) {
  return { x:Math.max(1,Math.min(79,x)), z:Math.max(1,Math.min(63,z)) };
}

// An order in open water means stop on the bank you are already on.
// A click on the rail still means the bridge. Keep spells free to aim
// across the river and let orders beyond it use the normal pathfinder.
export function walkPoint(g,u,x,z) {
  const p=point(x,z);
  if (!riverGate(g.mission) || !riverCell(g.lanes,Math.round(p.x),Math.round(p.z))) return p;
  const deck=g.lanes.find(lane=>Math.abs(lane-p.x)<=DECK_WIDTH/2);
  if (deck!=null) p.x=deck+Math.sign(p.x-deck);
  else p.z=RIVER_Z+(u.z<RIVER_Z ? -1 : 1)*Math.ceil(RIVER_DEPTH/2);
  return p;
}

// Distance to a structure is measured to its nearest face, not its center.
export function reach(unit,other) {
  if (!other.w) return dist(unit,other);
  const dx = Math.max(0,Math.abs(unit.x-other.x)-other.w/2);
  const dz = Math.max(0,Math.abs(unit.z-other.z)-other.d/2);
  return Math.sqrt(dx*dx + dz*dz);
}

export function build(g,kind,side,x,z,w,d,hp,extra = {}) {
  const s = {id:++g.lastId,kind,side,x,z,w,d,hp,maxHp:hp,attack:-10,...extra};
  g.structures.push(s);
  return s;
}

function rampart(g,side) {
  const z = g.wallZ;
  let left = 0;
  const wall = right => {
    const parts = Math.ceil((right-left)/6), width = (right-left)/parts;
    for (let i=0; i<parts; i++) build(g,'wall',side,left+(i+.5)*width,z,width,1.6,1);
  };
  for (const [i,x] of g.lanes.entries()) {
    wall(x-3);
    // The tollhouse can be outflanked to the west. The White Fort's
    // strongest crossing is its center. The dam works guard both flanks.
    const weak = {3:0,4:2,6:1}[g.mission.act];
    const gateHP = weak==null ? 2100 : weak===i ? 1660 : 2650;
    build(g,'gate',side,x,z,6,1.6,side ? gateHP : 1100,{lane:i});
    build(g,'tower',side,x+(i===2 ? 5 : -5),z+(side ? -2.5 : 2.5),3,3,side ? 625 : 560,
      { damage:side ? 19 : 14, interval:1, range:side ? 9 : 11, lane:i });
    left = x+3;
  }
  wall(80);
  if (!side) {
    const [a,b,c] = g.lanes;
    for (const x of [8,(a+b)/2,(b+c)/2,72]) build(g,'house',0,x,48,4,3,1);
    for (const x of [12,68]) build(g,'house',0,x,44,4,3,1);
    if (g.mission.id===1) {
      for (const x of [29,51]) build(g,'house',0,x,44,4,3,1);
      for (const x of [30,50]) build(g,'house',0,x,54,4,3,1);
    }
    for (const x of [10,70,(a+b)/2,(b+c)/2]) {
      if (x<31.5 || x>48.5) build(g,'house',0,x,55,4,3,1);
    }
  }
}

export function layout(g) {
  const { kind,pattern,act } = g.mission;
  const hold = kind === 'hold', siege = kind === 'siege';
  g.lanes = [...(LANES[pattern] || LANES[0])];
  g.wallZ = hold ? 38 : siege ? 20 : 0;
  g.keep = build(g,'keep',0,40,53,9,7,hold ? 2900 : siege ? 3800 : 3150,
    {range:10, damage:hold ? 28 : 37, interval:hold ? .8 : .68});
  if (hold || siege) rampart(g, hold ? 0 : 1);
  if (siege) build(g,'keep',1,40,9,9,7,9700+act*245,
    {range:10, damage:19, interval:1});
  const offsets = [[-1,1,-1], [1,1,-1], [-1,-1,1], [1,-1,-1], [1,-1,1]][pattern] || [1,1,-1];
  for (const [i,x] of g.lanes.entries()) {
    const bias = offsets[i];
    if (kind === 'capture') {
      const z = [28,20,30][i] + bias * 5;
      build(g,'post',2,x,z,3,3,1,{ r:4.5, progress:0, lane:i });
    }
    g.brush.push({x:x+bias*4, z: hold ? 29 : 36 + bias*3, r:3.8});
    const bank=riverGate(g.mission) ? RIVER_Z+bias*(RIVER_DEPTH/2+3.5) : 16+bias*3;
    g.brush.push({x:x-bias*5, z:siege ? 27 : bank, r:3.2});
    if (g.mission.biome === 'wood') g.brush.push({x,z:27 + i*2,r:4.4});
  }
  // Vary the silhouette and the approach routes without sealing a lane.
  // The renderer dresses these footprints by biome (towns, trees, shrines).
  if (!hold) {
    const [a,b,c] = g.lanes;
    for (const [lane,col] of [9,(a+b)/2,(b+c)/2,71].entries()) {
      for (const [row,z0] of [11,24,41,53].entries()) {
        if (siege && row<2 && (lane===1 || lane===2)) continue;
        const x = Math.round(col + biasOf(lane,row,pattern));
        const z = z0 + biasOf(row,lane,pattern);
        if (g.structures.some(s=>reach({x,z},s)<4) || g.brush.some(p=>dist({x,z},p)<p.r+2.5)) continue;
        if (Math.abs(x-40)<6 && z>39) continue;
        if (g.lanes.some(px=>Math.abs(px-x)<5)) continue;
        build(g,'house',0,x,z,3+((lane+row+pattern)%2),3,1);
      }
    }
  }
}

function biasOf(row,col,pattern) { return ((3*row+col+2*pattern)%5)-2; }

// Two small walk grids, one per side. Only an allied garrison can walk
// through an intact gate. Destroying a structure invalidates both fields.
// The cache contains derived data only. A snapshot never needs it.
function grid(g,side) {
  let cache = navigation.get(g);
  if (!cache || cache.stamp !== g.breaches) {
    cache = {stamp:g.breaches};
    navigation.set(g,cache);
  }
  if (cache[side]) return cache[side];
  const river = riverGate(g.mission);
  const blocked = new Uint8Array(WIDTH*HEIGHT);
  const solids = g.structures.filter(s => s.hp > 0 && s.kind !== 'post' && !(s.kind === 'gate' && s.side === side));
  for (let z=0; z<HEIGHT; z++) {
    for (let x=0; x<WIDTH; x++) {
      if (!z || !x || z===64 || x===80 || (river && riverCell(g.lanes,x,z)) || solids.some(s =>
        Math.abs(x-s.x) < s.w/2 + .3 && Math.abs(z-s.z) < s.d/2 + .3)) blocked[z*WIDTH+x] = 1;
    }
  }
  return cache[side] = { blocked, fields:new Map() };
}

const NEIGHBORS = [-WIDTH, WIDTH, -1, 1];
function distanceField(map,goal) {
  const key = at(goal);
  if (map.fields.has(key)) return map.fields.get(key);
  const cells = new Uint16Array(WIDTH*HEIGHT), queue = new Uint16Array(WIDTH*HEIGHT);
  let head = 0, tail = 0;
  // A click on a building means approach its perimeter. Start the flood
  // at every closest free tile so either side of a wall can attack.
  if (!map.blocked[key]) {
    cells[key] = 1;
    queue[tail++] = key;
  } else {
    let radius = 1;
    while (!tail && radius <= 6) {
      for (let z=Math.max(1,Math.round(goal.z)-radius); z<=Math.min(63,Math.round(goal.z)+radius); z++) {
        for (let x=Math.max(1,Math.round(goal.x)-radius); x<=Math.min(79,Math.round(goal.x)+radius); x++) {
          const i=z*WIDTH+x;
          if (!map.blocked[i]) {cells[i] = 1; queue[tail++] = i;}
        }
      }
      radius++;
    }
  }
  while (head < tail) {
    const i=queue[head++];
    for (const off of NEIGHBORS) {
      const k=i+off;
      if (!map.blocked[k] && !cells[k]) {cells[k]=cells[i]+1;queue[tail++]=k;}
    }
  }
  if (map.fields.size >= 64) map.fields.delete(map.fields.keys().next().value);
  map.fields.set(key,cells);
  return cells;
}

// Walk the actual cells crossed by the segment. Fixed-interval sampling
// can miss the tip of a building corner and leave a moving hero inside it.
function clear(map,x,z,dx,dz) {
  let col=Math.round(x), row=Math.round(z);
  const endX=Math.round(x+dx), endZ=Math.round(z+dz);
  const sx=Math.sign(dx), sz=Math.sign(dz);
  const tx=dx ? Math.abs(1/dx) : Infinity, tz=dz ? Math.abs(1/dz) : Infinity;
  let nextX=dx ? (col+sx*.5-x)/dx : Infinity;
  let nextZ=dz ? (row+sz*.5-z)/dz : Infinity;
  while (col!==endX || row!==endZ) {
    if (row===endZ || (col!==endX && nextX<nextZ)) { col+=sx; nextX+=tx; }
    else { row+=sz; nextZ+=tz; }
    if (map.blocked[row*WIDTH+col]) return false;
  }
  return true;
}

// In the underground chambers, solid walls block arrows and spells as
// well as bodies. Outdoor battles keep the longer sight lines over cover.
export function visible(g,a,b) {
  return !g.room || clear(grid(g,a.side || 0),a.x,a.z,b.x-a.x,b.z-a.z);
}

export function settle(g,u) {
  const map=grid(g,u.side);
  const p=walkPoint(g,u,u.x,u.z);
  u.x=p.x;
  u.z=p.z;
  if (!map.blocked[at(u)]) return;
  const cells=distanceField(map,p);
  for (let k=0;k<cells.length;k++) {
    if (cells[k]===1) {u.x=k%WIDTH;u.z=Math.floor(k/WIDTH);return;}
  }
}

// Near a sealed gate the nearest patch of floor can be on the wrong side.
// Stay in the caller's room and leave space to see and target both actors.
export function summonPoint(g,caller,x,z) {
  const p={x,z,side:caller.side};
  settle(g,p);
  const cells=distanceField(grid(g,caller.side),caller);
  const clearance=3;
  if (cells[at(p)] && dist(caller,p)>=clearance) return p;
  let best=caller, nearest=Infinity;
  for (let i=0;i<cells.length;i++) {
    if (!cells[i]) continue;
    const col=i%WIDTH, row=Math.floor(i/WIDTH);
    if ((col-caller.x)**2+(row-caller.z)**2<clearance**2) continue;
    const distance=(col-x)**2+(row-z)**2;
    if (distance<nearest) {
      best={x:col,z:row};
      nearest=distance;
    }
  }
  return best;
}

function route(map,u,goal) {
  const cells = distanceField(map,goal), start=at(u);
  if (cells[start] <= 1) return null;
  let end = start;
  for (let n=0;n<5;n++) {
    let next = end;
    for (const off of NEIGHBORS) {
      const k = end + off;
      if (cells[k] && cells[k] < cells[next]) next=k;
    }
    if (next === end) break;
    if (!clear(map,u.x,u.z,next%WIDTH-u.x,Math.floor(next/WIDTH)-u.z)) break;
    end = next;
  }
  return {x:end%WIDTH,z:Math.floor(end/WIDTH)};
}

export function walk(g,u,to,speed,dt) {
  const map = grid(g,u.side);
  let target = walkPoint(g,u,to.x,to.z);
  if (!clear(map,u.x,u.z,target.x-u.x,target.z-u.z)) target = route(map,u,target);
  if (!target) return false;
  const dx=target.x-u.x, dz=target.z-u.z, distance = Math.sqrt(dx*dx + dz*dz);
  if (distance < .08) return false;
  const amount = Math.min(distance,speed*dt*(u.slowUntil > g.time ? .45 : 1));
  u.facing = Math.atan2(dx,dz);
  const next={x:u.x+dx/distance*amount,z:u.z+dz/distance*amount};
  if (map.blocked[at(next)]) return false;
  u.x=next.x;
  u.z=next.z;
  u.moving = true;
  return true;
}

export function dash(g,to,range) {
  const h = g.hero, start = {x:h.x,z:h.z};
  const d = dist(h,to);
  if (!d) return false;
  const dx=(to.x-h.x)/d, dz=(to.z-h.z)/d;
  const n = Math.ceil(Math.min(range,d)*5);
  const map = grid(g,0);
  for (let i=1; i<=n; i++) {
    const t = i/n * Math.min(range,d);
    const next = point(start.x+dx*t, start.z+dz*t);
    if (!clear(map,h.x,h.z,next.x-h.x,next.z-h.z)) break;
    h.x=next.x;h.z=next.z;
  }
  h.facing = Math.atan2(dx,dz);
  h.goal = h.target = null;
  return true;
}

// A soft body radius keeps the front line legible without making allied
// units a hard barrier to a retreating hero.
export function separate(g,units) {
  const maps = [grid(g,0),grid(g,1)];
  for (let i=0;i<units.length;i++) {
    const a = units[i];
    if (a.hp <= 0 || a.kind === 'wagon') continue;
    for (let j=i+1;j<units.length;j++) {
      const b = units[j];
      const dx = b.x-a.x;
      if (Math.abs(dx)>2.7 || b.hp <= 0 || b.kind === 'wagon') continue;
      const dz = b.z-a.z, r = (a.radius+b.radius)*1.12;
      const sq = dx*dx + dz*dz;
      if (sq >= r*r) continue;
      const d = Math.sqrt(sq);
      const ux = d ? dx/d : 1, uz = d ? dz/d : 0;
      const k = (r-d) * .32;
      if (a !== g.hero) nudge(maps[a.side],a,-ux*k,-uz*k);
      if (b !== g.hero) nudge(maps[b.side],b, ux*k, uz*k);
    }
  }
}

function nudge(map,u,dx,dz) {
  const p = point(u.x+dx,u.z+dz);
  if (clear(map,u.x,u.z,p.x-u.x,p.z-u.z)) { u.x=p.x; u.z=p.z; }
}

export function updateSight(g) {
  // Walking into brush breaks pursuit after the attack tell expires.
  // An observer inside the same thicket, a revealing ward or close contact
  // can still see you. Nix's spell defeats ordinary proximity detection.
  for (const u of g.units) {
    u.hidden = false;
    if (u.hp<=0 || u.kind==='wagon' || u.kind==='boss') continue;
    if (u.side && g.wards.some(w=>dist(w,u) <= w.r)) continue;
    if (u.vanishUntil > g.time) {u.hidden=true;continue;}
    if (u.attack + 1.25 > g.time || u.revealUntil > g.time) continue;
    const brush = g.brush.find(b=>dist(u,b)<b.r);
    if (!brush) continue;
    u.hidden = !g.units.some(other=>other.side!==u.side && other.hp>0 &&
      (dist(other,u) < 2.4 || dist(other,brush) < brush.r));
  }
}
