// Timed friendly modifiers. Same named buffs from multiple casters use the
// strongest contribution, not additive stacking; different buffs can combine.
export function attackHaste(unit) {
  return unit.auraHaste ?? (unit.hasteT > 0 ? unit.hasteMult || 1 : 1);
}
export function applyUnitBuff(unit,kind,source,duration,mods) {
  unit.spellBuffs ||= {};
  unit.spellBuffs[`${kind}:${source}`]={kind,t:duration,mods:{...mods}};
}
// Field commands may arrive on the precise tick a lock expires. At 30 Hz
// subtracting a whole cooldown can otherwise leave a few trillionths of
// a second, costing a full extra tick. Older modes keep their replay clock.
export const FIELD_TIME_EPSILON = 1e-8;
export function tickCombatTimer(value, dt, field) {
  const remaining = value - dt;
  return remaining <= (field ? FIELD_TIME_EPSILON : 0) ? 0 : remaining;
}

export function tickUnitBuffs(unit,dt,field = false) {
  for(const [key,buff] of Object.entries(unit.spellBuffs||{})) {
    buff.t = tickCombatTimer(buff.t, dt, field);
    if(!buff.t)delete unit.spellBuffs[key];
  }
}
export function unitBuffMod(unit,mod) {
  const groups=new Map();
  for(const buff of Object.values(unit.spellBuffs||{})) {
    if(buff.t<=0)continue;
    const value=buff.mods[mod]||0,prior=groups.get(buff.kind)||0;
    if(Math.abs(value)>Math.abs(prior))groups.set(buff.kind,value);
  }
  let total=0;for(const value of groups.values())total+=value;
  return total;
}
