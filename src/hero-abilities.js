import { tickCombatTimer } from './combat-buffs.js';

// Shared slot contract. Legacy leaders keep their original first ability.
// Authored kits use six slots: Q W E R, then the secondary bar with Q and W.
export const ABILITY_SLOT_COUNT = 6;
export const validAbilitySlot = slot => Number.isInteger(slot) && slot >= 0 && slot < ABILITY_SLOT_COUNT;
export function heroAbilities(def) {
  return Array.isArray(def?.abilities) ? def.abilities.slice(0, ABILITY_SLOT_COUNT) : [def?.ability];
}
export function heroAbilitySlot(def, position) {
  return def?.abilitySlots?.[position] ?? position;
}

export function heroAbilityEntries(def) {
  const abilities = heroAbilities(def);
  return abilities.map((_, position) => {
    const slot = heroAbilitySlot(def, position);
    return { ability: abilities[slot], slot, position };
  });
}

export function heroAbility(def, slot = 0) {
  return validAbilitySlot(slot) ? heroAbilities(def)[slot] || null : null;
}
export function abilityValue(value, rank) {
  return Array.isArray(value) ? value[Math.min(value.length - 1, rank)] : value || 0;
}

export function abilityRequiredLevel(ability, rank = 0) {
  return ability?.rankLevels?.[rank] || 1;
}

export function heroAbilityUnlocked(hero, slot = 0) {
  const ability = heroAbility(hero?.def, slot);
  return !!ability && (hero.level || 1) >= abilityRequiredLevel(ability);
}

// A roll travels farther than its protection lasts. Resolve contact at
// impact, including spells and projectiles launched before the roll began.
export function dodgeProtected(unit) {
  return !!unit.hero && unit.dodgeT > 0 && unit.dodgeIT > 0;
}

export function abilityCooldown(hero, slot = 0) {
  const value = slot === 0 ? hero.abilCd : hero.abilityCds?.[slot];
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}
export function abilityCooldowns(hero) {
  return Array.from({ length: ABILITY_SLOT_COUNT }, (_, slot) => abilityCooldown(hero, slot));
}
export function setAbilityCooldown(hero, slot, value) {
  if (!validAbilitySlot(slot)) return;
  if (!hero.abilityCds) hero.abilityCds = Array(ABILITY_SLOT_COUNT).fill(0);
  hero.abilityCds[slot] = Math.max(0, value);
  if (slot === 0) hero.abilCd = hero.abilityCds[slot];
}
export function tickAbilityCooldowns(hero, dt, field = false) {
  for (let slot = 0; slot < ABILITY_SLOT_COUNT; slot++) {
    setAbilityCooldown(hero, slot, tickCombatTimer(abilityCooldown(hero, slot), dt, field));
  }
}
