import { abilityCooldowns } from './hero-abilities.js';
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
// 27: opening Keep tier-0 health 4200 → 5400. Main was already at lobby
// protocol 26 and replay sim 23, so this salt matches those gates at 27.
// 28: construction timers are part of the hashed state. An older peer still
// streams gold and will fail the window immediately.
export const SIM_HASH_SALT = 28;

export function stateHash(g) {
  let h = (7 * 31 + SIM_HASH_SALT) | 0;
  h = (h * 31 + hashString(g.stance || '')) | 0;
  if (g.firstSiege) h = (h * 31 + hashString(JSON.stringify(g.firstSiege))) | 0;
  if(g.builders) h = (h * 31 + hashString(JSON.stringify(g.builders))) | 0;
  for (const plot of g.plots || []) {
    const work = plot.work;
    if (!work) continue;
    h = (h * 31 + (plot.id | 0)) | 0;
    h = (h * 31 + hashString(`${work.mode}:${work.branch || ''}:${work.owner}`)) | 0;
    h = (h * 31 + Math.round((work.left || 0) * 1000)) | 0;
    h = (h * 31 + Math.round((work.cost || 0) * 1000)) | 0;
  }
  h = (h * 31 + Math.round(g.gold)) | 0;
  h = (h * 31 + g.coins.length) | 0;
  h = (h * 31 + g.zombies.length) | 0;
  h = (h * 31 + g.units.length) | 0;
  h = (h * 31 + g.buildings.length) | 0;
  h = (h * 31 + g.stats.kills) | 0;
  for (const enemy of g.zombies) {
    for (const value of [enemy.hp,enemy.stunT||0,enemy.slowT||0,enemy.slowMul??1,enemy.killCount||0]) h=(h*31+Math.round(value*1000))|0;
    const w=enemy.windup;
    if(w) {
      h=(h*31+hashString(w.kind))|0;
      for(const v of [enemy.id,w.x,w.z,w.r,w.t,w.duration,w.damage])h=(h*31+Math.round(v*1000))|0;
    }
  }
  for (const unit of g.units) if(!unit.hero && unit.spellBuffs) h=(h*31+hashString(JSON.stringify(unit.spellBuffs)))|0;
  for (const hr of g.heroes) {
    if(hr.spellBuffs)h=(h*31+hashString(JSON.stringify(hr.spellBuffs)))|0;
    if (hr.spells) h = (h * 31 + hashString(JSON.stringify(hr.spells))) | 0;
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
