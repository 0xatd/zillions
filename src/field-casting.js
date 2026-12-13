import { heroAbility, abilityCooldown } from './hero-abilities.js';
import { spellManaCost } from './hero-spells.js';
import { unitBuffMod } from './combat-buffs.js';

// Keys affect keyboard shortcuts only. Clicking or tapping a spell still
// gives the player a targeting preview. Cache each preference for this tab.
const remembered = new Map();
const targeted = ab => ab?.target === 'point' || ab?.target === 'enemy';
const storageKey = (hero,slot) => 'zillions:quick:' + hero.key + ':' + heroAbility(hero.def,slot).key;

export function isQuickCast(hero, slot) {
  if (!targeted(heroAbility(hero.def,slot))) return false;
  const key = storageKey(hero,slot);
  if (!remembered.has(key)) {
    let enabled = false;
    try { enabled = localStorage.getItem(key) === '1'; } catch {}
    remembered.set(key,enabled);
  }
  return remembered.get(key);
}

export function castBarrier(hero, slot) {
  const ab = heroAbility(hero.def,slot);
  if (!ab || ab.passive) return '';
  if (unitBuffMod(hero, 'stun')) return 'Stunned. Wait before casting.';
  if (unitBuffMod(hero, 'taunt')) return 'Taunted. Wait before casting.';
  if ((ab.spell === 'stride' || ab.spell === 'redeploy' || ab.cast === 'grenade') && unitBuffMod(hero, 'root'))
    return 'Rooted. Wait before moving.';
  if (ab.spell === 'stride' && hero.dodgeT > 0) return 'Finish your roll first.';
  if (ab.channel && (hero.mx || hero.mz || hero.dodgeT > 0)) return 'Stand still to channel ' + ab.name + '.';
  const cd = abilityCooldown(hero, slot), charge = hero.spells?.charges?.[slot];
  if (cd > 0) return ab.name + ' ready in ' + Math.ceil(cd) + 's.';
  if (charge?.count === 0) return 'Next charge in ' + Math.ceil(charge.t) + 's.';
  const short = spellManaCost(hero,slot) - (hero.spells?.mana ?? hero.def.mana ?? 0);
  if (short > 0) return 'Need ' + Math.ceil(short) + ' more mana.';
  return '';
}

export function fieldHint(hero, slot) {
  const ab = heroAbility(hero.def,slot);
  if (!targeted(ab)) return '';
  const cost = spellManaCost(hero,slot);
  const delay = typeof ab.delay === 'number' && ab.delay ? ab.delay + 's delay' : '';
  return [ab.name, cost ? cost + ' mana' : '', ab.range ? 'Range ' + ab.range : '', delay,
    'Quick cast ' + (isQuickCast(hero,slot) ? 'on' : 'off') + ' · Right-click to change'].filter(Boolean).join(' · ');
}

export function bindQuickCast(ui, hero, enabled) {
  const big = ui.root.querySelector('#bigaction'), other = ui.root.querySelector('#ability-slots');
  function toggle(event) {
    const button = event.target.closest('#bigaction, [data-ability-slot]');
    if (!button || !ui.overlayHidden()) return;
    const slot = Number(button.dataset.abilitySlot || 0);
    if (!targeted(heroAbility(hero.def,slot))) return;
    event.preventDefault();
    const key = storageKey(hero,slot), on = !isQuickCast(hero,slot);
    remembered.set(key,on);
    try { localStorage.setItem(key,on ? '1' : '0'); } catch {}
    const name = heroAbility(hero.def,slot).name;
    ui.showFieldBanner(name + (on ? ' · Key casts at cursor' : ' · Key opens aim preview'), 'info', 2100);
    markQuickCast(button,hero,slot);
  }
  // Pointer lock routes a virtual pointerdown to the HUD and deliberately
  // suppresses the context menu. Use that same event on unlocked desktops.
  big.onpointerdown = other.onpointerdown = enabled
    ? event => { if (event.button === 2) toggle(event); } : null;
  big.oncontextmenu = other.oncontextmenu = enabled ? event => {
    event.preventDefault();
    if (event.button !== 2) toggle(event);
  } : null;
  if (enabled) markQuickCast(big,hero,0);
  else {
    big.removeAttribute('data-quick');
    big.removeAttribute('aria-description');
  }
}

// The first button is persistent, other slots are rebuilt only on change.
export function markQuickCast(button,hero,slot) {
  button.toggleAttribute('data-quick',isQuickCast(hero,slot));
  if (button.dataset.spell) return; // The Conquest preview also handles touch and live cooldowns.
  const hint = fieldHint(hero,slot);
  if (hint) {
    button.setAttribute('aria-description',hint);
    if (slot) button.title = heroAbility(hero.def,slot).desc + ' · ' + hint;
  } else button.removeAttribute('aria-description');
}
