import { BATTLE_VERSION, DAILY_SIM_VERSION } from './battle-versions.js';
import { abilityCooldowns } from './hero-abilities.js';
import { simulationCoordinate } from './simulation-coordinate.js';
// The lockstep state hash.
//
// Every peer computes this over its own simulation each window and compares.
// A mismatch means the two games have diverged, and catching it early is the
// difference between a clear error and a match that quietly stops agreeing.
//
// It lives in its own module, apart from the renderer, so a check can drive it
// headless — this is the highest-consequence function in the multiplayer path
// and it must be testable without a browser.
import { EQUIP_SLOTS, MOD_KEYS, hashString } from './items.js';

// Bump when a balance change can alter a result. Peers on this build agree;
// an older build fails the window hash immediately instead of drifting later.
// 28: main's Keep tier-0 health (5400, salt 27) plus Iron Rain preparation
// in the hash. A protocol-27 peer builds the same Keep but ignores Iron Rain
// income, so it cannot share a room or a replay with this build.
// 30: build orders charge up front; pending work is timed, restored and hashed.
// 31: survival reinforcements and post-conquest squad objectives.
// 32: plot orders no longer need the hero beside the plot (a protocol-31 peer
// drops a distant `raise` and diverges), and box-selected troops take `uorder`.
// 34: the landing purse carries the Keep's price (+40 gold at tick 0); a
// salt-33 peer starts 40 gold lighter and hashes differently from window one.
// 37: Iron Rain commander keeps, occupation, alliances and wall decks.
// 39: combine the live Iron Rain rules with autonomous roster battles.
// 53: stair solids block ground routes, and a hero revived at the Keep stands
// on the plaza instead of inside the footprint. A protocol-52 peer still
// walks under ramps and revives on the Keep, so it cannot share a room.
// 54: named clearing yards stand farther from every fortress, and a Field Kiln
// on them pays gold. A protocol-53 peer still uses the old yards and never
// pays that kiln, so it cannot share a room.
// 55: construction and upgrades are crew jobs. The timer runs only while a
// builder is on the plot, and automatic work stays inside approved ground.
// A protocol-54 peer still finishes work on a timer, so it cannot share a room.
export const SIM_HASH_SALT = BATTLE_VERSION;

// Computers aim at moving units, whose last coordinate bit can differ
// across engines. Compare those points and the paths derived from them
// on the movement grid. Keep every human spell order and timer exact.
const pathKeys = new Set(['x', 'z', 'dx', 'dz', 'endX', 'endZ', 'remaining']);
function fieldPath(key, value) {
  return typeof value === 'number' && pathKeys.has(key) ? simulationCoordinate(value) : value;
}

export function stateHash(g) {
  const salt = g.mode === 'daily' ? DAILY_SIM_VERSION : SIM_HASH_SALT;
  let h = (7 * 31 + salt) | 0;
  if (g.soloTrial) h = (h * 31 + 1) | 0;
  if (g.mode === 'survival') h = (h * 31 + (g.steps | 0)) | 0; // post-conquest reinforcement clock
  if (g.protectedEconomy) h = (h * 31 + 1) | 0;
  if (g.castleBotsV2) h = (h * 31 + 60) | 0;
  if (g.computerSeats && Object.keys(g.computerSeats).length) h = (h * 31 + hashString(JSON.stringify(g.computerSeats))) | 0;
  if(g.castleRelations)h=(h*31+hashString(JSON.stringify([g.castleRelations,g.heroes.map(u=>u.raidSeat!=null?[u.raidSeat,u.raidSite??null]:null)])))|0;
  if (g.conquest) {
    h = (h * 31 + (g.steps | 0)) | 0; // post skirmishes and guard ties
    h = (h * 31 + g.nextId) | 0;
    h = (h * 31 + hashString(JSON.stringify(g.conquest))) | 0;
    // A pending siege shot uses the structure id, independent of its plot.
    for (const b of g.buildings) h = (h * 31 + b.id) | 0;
    // Brew centers inherit the caster's position, even for human seats.
    h = (h * 31 + hashString(JSON.stringify(g.brews.map(b => [
      b.ownerSeat, simulationCoordinate(b.x), simulationCoordinate(b.z), b.r, b.t, b.slow, b.tickT,
    ])))) | 0;
    for (const hero of g.heroes) h = (h * 31 + hashString(JSON.stringify([
      hero.weaveT || 0, hero.weaveDmg || 0, hero.weaveHits, hero.fortifyT, hero.fortifyArmor, hero.fortifyThorns,
    ]))) | 0;
    // The next hostile aura pulse determines both troop damage and leech.
    for (const hero of g.heroes) if (hero._auraT) h = (h * 31 + hashString(hero.id + ':' + hero._auraT)) | 0;
    // A held sprint changes the first step after a roll, even before
    // the captain's position can reveal a missing release command.
    for (const hero of g.heroes) if (hero.sprint) h = (h * 31 + hero.id) | 0;
    // The active protection window and roll travel have separate clocks.
    // Round the normalized direction to ignore Math.hypot's last bit.
    for (const hero of g.heroes) if (hero.dodgeCd > 0 || hero.dodgeT > 0) {
      h = (h * 31 + hashString(JSON.stringify([hero.id, hero.dodgeT, hero.dodgeIT, hero.dodgeCd,
        Math.round(hero.dodgeX * 1e9), Math.round(hero.dodgeZ * 1e9)]))) | 0;
    }
    // Battle Hunger ends on the target's next kill. Heroes retain that
    // counter across revives even while absent from the active units list.
    for (const u of g.heroes) if (u.killCount) h = (h * 31 + hashString(u.id + ':' + u.killCount)) | 0;
    // Shields persist outside the current aura and absorb future damage.
    // Heroes can leave the active unit list temporarily during a respawn.
    for (const hero of g.heroes) if (hero.shieldHp) h = (h * 31 + hashString(hero.id + ':' + Math.round(hero.shieldHp * 1024))) | 0;
    for (const z of g.zombies) if (z.dead) h = (h * 31 + z.id) | 0;
    for (const u of g.units) {
      if (u.dead) h = (h * 31 + u.id) | 0;
      if (!u.hero && u.shieldHp) h = (h * 31 + hashString(u.id + ':' + Math.round(u.shieldHp * 1024))) | 0;
      if (u.auraArmor) h = (h * 31 + Math.round(u.auraArmor * 10000)) | 0;
      if (u.hero && u.hasteMult > 1) h = (h * 31 + hashString(JSON.stringify([u.hasteT, u.hasteMult]))) | 0;
      // Recasting replaces one captain's helpers. Scouts and spirits also
      // have their own expiry and per-rank stats, independent of the owner.
      if (u.temp && u.ownerHeroId != null) h = (h * 31 + hashString(JSON.stringify([
        u.key, u.ownerHeroId, Math.round(u.expireT * 1024), u.def.hp, u.def.dmg, u.def.range,
        u.def.rof, u.def.speed, u.squadId, u.squadIndex, u.squadSize,
      ]))) | 0;
      if (u.conquestPost >= 0 && u.key === 'ranger') h = (h * 31 + u.ownerSeat + 1) | 0;
      if (u.conquestPost === -1) h = (h * 31 + Math.round(u.expireT * 1024)) | 0;
      if (!u.hero && u.killCount) h = (h * 31 + hashString(u.id + ':' + u.killCount)) | 0;
      for (const value of [u.id, u.x, u.z, u.hp, u.cooldown, u.conquestPost ?? -1]) {
        h = (h * 31 + Math.round(value * 1024)) | 0;
      }
    }
    for (const p of g.plots) if (p.musterT != null) h = (h * 31 + Math.round(p.musterT * 1000)) | 0;
  }
  if(g.commanderBases){
    h=(h*31+hashString(JSON.stringify(g.commanderBases)))|0;
    if(g.castleCapture)h=(h*31+hashString(JSON.stringify(g.castleCapture)))|0;
    if(g.castleExpansions?.length)h=(h*31+hashString(JSON.stringify(g.castleExpansions)))|0;
    for(const p of g.plots){if(p.gate && p.gateOpen)h=(h*31+527)|0;h=(h*31+p.id)|0;h=(h*31+(p.ownerSeat??-1))|0;}
    for(const b of g.buildings){h=(h*31+b.plotId)|0;h=(h*31+Math.round(b.hp*256))|0;}
    for(const u of g.units)if(!u.hero)h=(h*31+(u.ownerSeat??-1))|0;
  }
  if (!g.commanderBases && g.castleExpansions?.length) h = (h * 31 + hashString(JSON.stringify(g.castleExpansions))) | 0;
  if (!g.commanderBases && g.level?.castleFlagship) {
    for (const p of g.plots) if (p.gate && p.gateOpen) h = (h * 31 + p.id + 527) | 0;
  }
  if (g.level?.castleFlagship) h=(h*31+hashString(JSON.stringify([g.ironRain?.lastStronghold??null,g.castleQuests??null])))|0;
  if (g.ironRain?.longSiege) h = (h * 31 + 1 + Math.round((g.boss?.roarT || 0) * 1000)) | 0;
  if (g.siegeDoctrine) {
    const { start, choices, finalAt, events } = g.siegeDoctrine;
    h = (h * 31 + hashString(JSON.stringify([g.steps, start, choices, finalAt, events.map(e => [e.at, e.type, e.choice])]))) | 0;
  }
  if (g.ironRain) h = (h * 31 + hashString(JSON.stringify([Math.round(g.ironRain.prep * 1000), g.ironRain.commanderReleased]))) | 0;
  h = (h * 31 + hashString(g.stance || '')) | 0;
  if (g.worldArmy?.length) h = (h*31 + hashString(JSON.stringify([g.worldArmy,g.expeditionLosses,g.worldArmyDeployed])))|0;
  if (g.armyRally) h = (h * 31 + hashString(JSON.stringify(g.armyRally))) | 0;
  if (g.firstSiege) h = (h * 31 + hashString(JSON.stringify(g.firstSiege))) | 0;
  // A claim in progress: a peer that lost it (hero driven off) must fail the check here.
  if (g.claims?.length) h = (h * 31 + hashString(JSON.stringify(g.claims.map((c) => [c.p, c.site, Math.round(c.t * 1000)])))) | 0;
  if (g.builderOpening) h = (h * 31 + 1) | 0;
  if (g.instantTownClaim) h = (h * 31 + 2) | 0;
  if(g.builders) h = (h * 31 + hashString(JSON.stringify(g.builders))) | 0;
  for (const plot of g.plots || []) {
    const work = plot.work;
    if (!work) continue;
    h = (h * 31 + (plot.id | 0)) | 0;
    h = (h * 31 + hashString(`${work.mode}:${work.branch || ''}:${work.owner}`)) | 0;
    if (work.manualCrew) h = (h * 31 + 1) | 0;
    h = (h * 31 + Math.round((work.left || 0) * 1000)) | 0;
    h = (h * 31 + (work.player | 0)) | 0;
    h = (h * 31 + Math.round((work.hp || 0) * 1000)) | 0;
    h = (h * 31 + Math.round((work.cost || 0) * 1000)) | 0;
  }
  for (const nest of g.nests || []) if (nest.specialistReadyAt != null) {
    h = (h * 31 + nest.id) | 0;
    h = (h * 31 + Math.round(nest.specialistReadyAt * 1000)) | 0;
  }
  h = (h * 31 + Math.round(g.gold)) | 0;
  h = (h * 31 + g.coins.length) | 0;
  h = (h * 31 + g.zombies.length) | 0;
  h = (h * 31 + g.units.length) | 0;
  h = (h * 31 + g.buildings.length) | 0;
  h = (h * 31 + g.stats.kills) | 0;
  for (const enemy of g.zombies) {
    for (const value of [enemy.hp,enemy.stunT||0,enemy.slowT||0,enemy.slowMul??1,enemy.killCount||0,enemy.state??0,enemy.targetU?.id||0]) h=(h*31+Math.round(value*1000))|0;
    if (enemy.fieldSlows) h = (h * 31 + hashString(JSON.stringify(enemy.fieldSlows))) | 0;
    const w=enemy.windup;
    if(w) {
      h=(h*31+hashString(w.kind))|0;
      for(const v of [enemy.id,w.x,w.z,w.r,w.t,w.duration,w.damage,w.targetId||0])h=(h*31+Math.round(v*1000))|0;
    }
  }
  for (const unit of g.units) {
    if (!unit.def?.air && !unit.def?.vehicle && !unit.def?.antiAir) continue;
    h = (h * 31 + hashString(`${unit.id}:${unit.key}:${unit.rosterUpgrade || ''}`)) | 0;
    for (const value of [unit.x, unit.z, unit.hp, unit.cooldown]) h = (h * 31 + Math.round(value * 64)) | 0;
    if (unit.sortiePhase) {
      h = (h * 31 + hashString(unit.sortiePhase)) | 0;
      for (const value of [...unit.sortieTarget, ...unit.sortieExit]) h = (h * 31 + Math.round(value * 64)) | 0;
    }
  }
  for (const unit of g.units) {
    if (!unit.deck) continue;
    const { id, climb, mode, path } = unit.deck;
    const state = [unit.id, id, Math.round(climb * 10000)];
    if (mode) state.push(mode, ...(path || []).map(tile => tile.id));
    h = (h * 31 + hashString(JSON.stringify(state))) | 0;
  }
  for (const unit of g.units) if(!unit.hero && unit.spellBuffs) h=(h*31+hashString(JSON.stringify(unit.spellBuffs)))|0;
  for (const unit of g.units) if(unit.expeditionOwner != null) h=(h*31+hashString(JSON.stringify([unit.id,unit.expeditionOwner,unit.hp])))|0;
  // Muster origin controls garrison placement. Hash it alongside hold orders
  // so peers detect a different defensive assignment before troops move.
  for (const unit of g.units) if (!unit.hero && (unit.camp != null || unit.holdOrder || unit.focusId != null)) {
    h = (h * 31 + hashString(JSON.stringify([unit.id, unit.camp ?? 0, Math.round(unit.holdX * 64), Math.round(unit.holdZ * 64), unit.holdOrder ? 1 : 0, unit.focusId ?? 0]))) | 0;
  }
  for (const hr of g.heroes) {
    if (g.castleRelations) h = (h * 31 + hashString(JSON.stringify([
      hr.heroKills, hr.heroAssists, hr.heroDeaths, hr.heroHits, hr.heroRewardStep, hr.xp, hr.reviveT,
    ]))) | 0;
    if(hr.spellBuffs)h=(h*31+hashString(JSON.stringify(hr.spellBuffs)))|0;
    if (hr.spells) {
      const computer = g.conquest && g.computerSeats?.[g.heroes.indexOf(hr)];
      // Only the distance walked is derived from moving coordinates.
      // A person's ground point, target, deadline and slot stay exact.
      const walk = g.conquest && hr.spells.approach;
      const spells = walk ? {
        ...hr.spells, approach: { ...walk, left: simulationCoordinate(walk.left) },
      } : hr.spells;
      h = (h * 31 + hashString(JSON.stringify(spells, computer ? fieldPath : null))) | 0;
    }
    for (const cd of abilityCooldowns(hr)) h = (h * 31 + Math.round(cd * 1000)) | 0;
    h=(h*31+(hr.focusId??0))|0;
    h=(h*31+hashString(JSON.stringify([hr.orderKind,!!hr.moving,hr.mx||0,hr.mz||0,hr.attack||null,hr.attackShots||[],hr.attackRecovery||0,hr.attackSerial||0,hr.cooldown])))|0;
    if (hr.orderX != null && hr.orderZ != null) {
      h = (h * 31 + Math.round(hr.orderX * 64) + Math.round(hr.orderZ * 64) * 3) | 0;
      h = (h * 31 + (hr.orderKind === 'attack' ? 2 : 1)) | 0;
      h = (h * 31 + (hr.orderId ?? 0)) | 0;
    }
    h = (h * 31 + Math.round(hr.x * 8) + Math.round(hr.z * 8) * 7 + hr.level * 131) | 0;
    for (const v of Object.values(hr.upgrades || {})) h = (h * 31 + v * 17) | 0;
    // Gear and the Lattice reach the hash too. Two peers holding different
    // weapons or different builds must fail the check before window 0
    // rather than drift apart at minute six, and a forged item key cannot
    // survive a peer regenerating the same key and getting something else.
    for (const slot of EQUIP_SLOTS) {
      const key = (hr.equipment || {})[slot];
      if (key) h = (h * 31 + hashString(key)) | 0;
    }
    for (const id of hr.doctrines || []) h = (h * 31 + hashString(id)) | 0;
    h = (h * 31 + (hr.activeSet || 0) * 977) | 0;
    // The Lattice itself, not just the doctrines hanging off it. Hashing
    // equipment and doctrine ids alone let two peers carry different tree
    // damage and health and still agree — the divergence would only surface
    // later through combat outcomes, which is exactly what this exists to
    // catch early.
    //
    // Both sets are hashed, so a difference pinned to the sheathed set is
    // caught before it is ever drawn. MOD_KEYS gives a stable order that does
    // not depend on how either peer happened to build the bag.
    for (const bag of hr.treeSets || (hr.treeMods ? [hr.treeMods] : [])) {
      const mods = bag && bag.mods ? bag.mods : bag;
      for (const key of MOD_KEYS) {
        const value = (mods && mods[key]) || 0;
        if (value) h = (h * 31 + hashString(key) + Math.round(value * 1000)) | 0;
      }
      for (const id of (bag && bag.doctrines) || []) h = (h * 31 + hashString(id)) | 0;
    }
    const w = hr.weapon;
    if (w) {
      h = (h * 31 + Math.round(w.dmg * 16) + Math.round(w.rof * 64) * 3 + Math.round(w.range * 16) * 7) | 0;
      for (const [type, share] of Object.entries(w.types || {})) {
        h = (h * 31 + hashString(type) + Math.round(share * 1000)) | 0;
      }
    }
  }
  // Daily Siege only. Campaign and co-op hashes must not move when this is absent.
  if (g.mode === 'daily') {
    h = (h * 31 + (g.dailyWave | 0)) | 0;
    h = (h * 31 + (g.dailyCleared | 0)) | 0;
    h = (h * 31 + Math.round((g.time || 0) * 10)) | 0;
    const keep = g.hq;
    h = (h * 31 + (keep && keep.alive ? Math.round(keep.hp) : 0)) | 0;
    for (const enemy of g.zombies) if (enemy.dailyWave != null) h = (h * 31 + (enemy.dailyWave | 0)) | 0;
  }
  return h;
}
