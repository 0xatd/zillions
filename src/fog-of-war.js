export const MAX_VISION_SOURCES = 64;
export const HERO_VISION_RADIUS = 19;
export const TROOP_VISION_RADIUS = 11.5;
export const FOG_DARKNESS = 0.84;
export const FOG_INNER_VEIL = 0.015;
export const FOG_EDGE_SOFTNESS = 7;

// Presentation-only visibility. The simulation stays authoritative and
// unchanged; each client derives the shroud from its allied unit list.
// Keep the viewer out of serialized or lockstep state.
const viewers=new WeakMap();
export function setFogViewer(game,seat){if(game)viewers.set(game,seat);}
export function rivalInView(game,unit){
  const p=viewers.get(game),s=game?.castleRelations;
  if(!s||!Number.isInteger(p))return false;
  const owner=unit.ownerSeat??(unit.hero?game.heroes.indexOf(unit):-1);
  return owner>=0 && s.sides[owner]!==s.sides[p];
}
export function fogVisionSources(game, limit = MAX_VISION_SOURCES) {
  if (!game || !Array.isArray(game.units) || limit <= 0) return [];
  const living = game.units.filter((unit) => unit && !unit.dead && !rivalInView(game,unit));
  const heroes = living.filter((unit) => unit.hero);
  const troops = living.filter((unit) => !unit.hero);
  return [...heroes, ...troops].slice(0, limit).map((unit) => ({
    x: Number(unit.x) || 0,
    z: Number(unit.z) || 0,
    radius: unit.hero ? HERO_VISION_RADIUS : TROOP_VISION_RADIUS,
  }));
}

export function visibleInFog(sources,x,z) {
  return sources.some(s=>(s.x-x)**2+(s.z-z)**2<s.radius**2);
}
