export const MAX_VISION_SOURCES = 64;
export const HERO_VISION_RADIUS = 19;
export const TROOP_VISION_RADIUS = 11.5;
export const FOG_DARKNESS = 0.84;
export const FOG_INNER_VEIL = 0.015;
const BUILDING_SIGHT_MERGE_MARGIN = 7;
export const FOG_BOUNDARY_FEATHER = 1.75;
export const FOG_EXPLORED_VEIL = 0.54;

// Presentation-only visibility. The simulation stays authoritative and
// unchanged; each client derives the shroud from its allied unit list.
// Keep the viewer out of serialized or lockstep state.
const viewers=new WeakMap();
export function setFogViewer(game,seat){if(game)viewers.set(game,seat);}
export function hiddenByWeave(game,unit){
  return !!(game?.conquest && unit?.weaveT > 0 && rivalInView(game,unit));
}
export function rivalInView(game,unit){
  const p=viewers.get(game),s=game?.castleRelations;
  if(!s||!Number.isInteger(p))return false;
  const owner=unit.ownerSeat??(unit.hero?game.heroes.indexOf(unit):-1);
  return owner>=0 && s.sides[owner]!==s.sides[p];
}
// Only actual standing colony buildings live in game.buildings. Empty plots,
// scaffolds, neutral sites and hives never grant sight. The occupancy stamp is
// invalidated by construction/destruction; restore uses a fresh Game object.
const colonyCache = new WeakMap();
const EMPTY=Object.freeze([]);
export function fogBuildingSources(game) {
  const list=game?.buildings;
  if (!list?.length) return EMPTY;
  const visionKey=game.castleRelations ? [viewers.get(game),...game.castleRelations.sides].join(':') : 'coop';
  const prior=colonyCache.get(game);
  if (Number.isFinite(game._occStamp) && prior?.list===list && prior.visionKey===visionKey && prior.stamp===game._occStamp) return prior.sources;
  const sources=[];
  for (const rank of ['keep','building','wall']) for (const b of list) {
    if (rivalInView(game,b) || !b.alive || !(b.hp>0) || !Number.isFinite(b.cx) || !Number.isFinite(b.cz)) continue;
    if ((b.kind==='hq'?'keep':b.kind==='wall'?'wall':'building')!==rank) continue;
    // Reserve enough clear ground for the whole footprint, plus a modest
    // watch around it. Rampart tiles share sources only when already clear.
    const halfDiagonal=(b.size||1)*Math.SQRT1_2;
    if (rank==='wall' && sources.some(s=>Math.hypot(s.x-b.cx,s.z-b.cz)+halfDiagonal<=s.radius-BUILDING_SIGHT_MERGE_MARGIN)) continue;
    sources.push({x:b.cx,z:b.cz,radius:Math.max(BUILDING_SIGHT_MERGE_MARGIN+halfDiagonal+1,rank==='keep'?16:rank==='wall'?10:12)});
  }
  colonyCache.set(game,{list,stamp:game._occStamp,sources,visionKey});
  return sources;
}

// Dynamic uniform budget belongs to mobile scouts alone.
export function fogMobileSources(game, limit = MAX_VISION_SOURCES) {
  if (!game || !Array.isArray(game.units) || limit <= 0) return [];
  const sources=[];
  const visibleFriend = (u) => u && !u.dead && !rivalInView(game, u);
  const addUnit = (u) => sources.push({
    x: Number(u.x) || 0, z: Number(u.z) || 0,
    radius: u.hero ? HERO_VISION_RADIUS : (u.def?.vision || TROOP_VISION_RADIUS),
  });
  // Give heroes and dedicated scouts first claim on the mobile source budget.
  for (const u of game.units) if (u?.hero && visibleFriend(u)) { addUnit(u); if (sources.length >= limit) return sources; }
  for (const u of game.units) if (!u?.hero && u?.def?.vision && visibleFriend(u)) { addUnit(u); if (sources.length >= limit) return sources; }
  for (const u of game.units) if (!u?.hero && !u?.def?.vision && visibleFriend(u)) { addUnit(u); if (sources.length >= limit) return sources; }
  return sources;
}

export function fogVisionSources(game,limit=MAX_VISION_SOURCES) {
  const mobile=fogMobileSources(game,limit);
  return limit>0 ? mobile.concat(fogBuildingSources(game)) : [];
}

// One byte per world tile. Static sight is rebuilt only when the standing
// colony changes, not per-frame and not at the expense of mobile uniforms.
export function paintBuildingSight(bytes,side,sources) {
  bytes.fill(0);
  for(const s of sources){
    const outer=s.radius,inner=Math.max(0,s.radius-FOG_BOUNDARY_FEATHER);
    const left=Math.max(0,Math.floor(s.x-outer)),right=Math.min(side-1,Math.ceil(s.x+outer));
    const top=Math.max(0,Math.floor(s.z-outer)),bottom=Math.min(side-1,Math.ceil(s.z+outer));
    for(let z=top;z<=bottom;z++)for(let x=left;x<=right;x++){
      const idx=z*side+x;
      if(bytes[idx]===255)continue;
      const t=Math.max(0,Math.min(1,(Math.hypot(x+.5-s.x,z+.5-s.z)-inner)/(outer-inner)));
      bytes[idx]=Math.max(bytes[idx],Math.round(255*(1-t*t*(3-2*t))));
    }
  }
}

// Shared presentation memory for the battlefield and its minimap. Revisit
// tiles only when a source crosses a half-tile boundary. A texture upload is
// needed only when this seat actually explores new ground.
const exploration = new WeakMap();

export function carryFogExploration(previous, game, viewer) {
  const prior = exploration.get(previous);
  if (!prior || prior.viewer !== viewer || prior.size !== game.map.size
    || previous.map.seed !== game.map.seed || previous.levelId !== game.levelId
    || previous.mode !== game.mode || previous.rngSeed !== game.rngSeed) return;
  // The replacement may have different scouts, so resample every current
  // source. The previous Game and its texture retain their own bitmap.
  exploration.set(game, { ...prior, tiles: prior.tiles.slice(), sources: [] });
}
export function rememberFog(game, sources, size = game.map.size) {
  const viewer = viewers.get(game);
  let state = exploration.get(game);
  if (!state || state.size !== size || state.viewer !== viewer) {
    state = { size, viewer, tiles: new Uint8Array(size * size), sources: [], revision: 0 };
    exploration.set(game, state);
  }
  let changed = false;
  for (let i = 0; i < sources.length; i++) {
    const { x, z, radius } = sources[i];
    const key = `${Math.floor(x * 2)}:${Math.floor(z * 2)}:${radius}`;
    if (state.sources[i] === key) continue;
    state.sources[i] = key;
    const x0 = Math.max(0, Math.floor(x - radius));
    const z0 = Math.max(0, Math.floor(z - radius));
    const x1 = Math.min(size, Math.ceil(x + radius));
    const z1 = Math.min(size, Math.ceil(z + radius));
    const radius2 = radius * radius;
    for (let row = z0; row < z1; row++) {
      const dz2 = (row + .5 - z) ** 2;
      for (let col = x0; col < x1; col++) {
        const cell = row * size + col;
        if (!state.tiles[cell] && (col + .5 - x) ** 2 + dz2 < radius2) {
          state.tiles[cell] = 255;
          changed = true;
        }
      }
    }
  }
  state.sources.length = sources.length;
  if (changed) state.revision++;
  return state;
}

export function visibleInFog(sources,x,z) {
  return sources.some(s=>(s.x-x)**2+(s.z-z)**2<s.radius**2);
}
