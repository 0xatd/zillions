import { DODGE_IFRAMES, SIM_DT } from './config.js';
import { unitBuffMod } from './combat-buffs.js';
import { tauntTarget } from './hero-spells.js';
import { fogVisionSources, hiddenByWeave, visibleInFog } from './fog-of-war.js';

// Viewer feedback lives on the HUD. Never retain an old match or mutate a
// spell, target or clock while watching, fast forwarding or reconnecting.
export function masteryReward(event) {
  if (!(event.gained > 0)) return '';
  switch (event.abilityKey) {
    case 'assassinate': return 'Windstep ready again';
    case 'iron_circle': return '+' + Math.round(event.gained) + ' shield for your partner';
    case 'silk_stream': return '+' + event.gained + ' thread';
    default: return '';
  }
}

export function noteCombat(ui, game, hero) {
  if (!hero || hero.dead) return;
  for (const e of game.events) {
    if (e.type === 'mastery' && e.heroId === hero.id) {
      const reward = masteryReward(e);
      if (reward) ui.combatNote = { hero, text:reward, until:game.time + 2.2 };
    } else if (e.type === 'evade' && e.dodgeId === hero.id
        && !(ui.combatNote?.hero === hero && ui.combatNote.until > game.time)) {
      ui.combatNote = { hero, text:'Dodged', until:game.time + 1 };
    }
  }
}

export function visibleHawkeye(game, seat) {
  const hero = game.heroes[seat];
  let due = Infinity;
  for (let p = seat < 2 ? 2 : 0, last = p + 2; p < last; p++) {
    const foe = game.heroes[p];
    if (foe?.key !== 'sniper' || foe.dead || hiddenByWeave(game,foe)) continue;
    for (const cast of foe.spells?.effects || []) {
      if (cast.key === 'assassinate' && cast.channel && cast.targetId === hero.id
          && cast.delay > 0 && cast.delay < due && visibleInFog(fogVisionSources(game),foe.x,foe.z)) due = cast.delay;
    }
  }
  return due === Infinity ? 0 : due;
}

export function rollStatus(game, hero) {
  if (hero.dead) return 'Down';
  if (hero.spellBuffs && unitBuffMod(hero,'stun')) return 'Stunned';
  if (hero.spellBuffs && unitBuffMod(hero,'root')) return 'Rooted';
  if (tauntTarget(game,hero)) return 'Taunted';
  if (hero.dodgeCd > 0) return (Math.ceil(hero.dodgeCd * 10 - 1e-8) / 10).toFixed(1) + 's';
  return '';
}

export function updateCombat(ui, game, seat, controlling, canOrder) {
  const hero = game.heroes[seat];
  const status = rollStatus(game,hero);
  const incoming = canOrder && !hero.dead && visibleHawkeye(game,seat);
  // The countdown describes the visible shot. Light the control one
  // reaction before impact, accounting for queued guest windows. This
  // never queues a roll, changes the cast or extends invulnerability.
  const lead = incoming && (ui.cb?.orderLead?.() || 0);
  const remaining = incoming && incoming - lead;
  // Allow for rounding to the next input tick. A packet batch can keep
  // the predicted impact one fraction of a tick away for several frames.
  const threshold = DODGE_IFRAMES + .10 + (lead > 0 ? SIM_DT : 0);
  const imminent = !!incoming && !status && remaining > 0 && remaining <= threshold;
  const button = ui.roll;
  if (button) {
    if (button.hidden !== !controlling) button.hidden = !controlling;
    const key = ui.cb?.usingHeroPad?.() ? 'L3' : ui._keyLabel('dodge');
    if (button.firstElementChild.textContent !== key) button.firstElementChild.textContent = key;
    const label = status || 'Dodge';
    if (button.lastElementChild.textContent !== label) button.lastElementChild.textContent = label;
    const disabled = !canOrder || !!status;
    if (button.disabled !== disabled) button.disabled = disabled;
    button.classList.toggle('threatened', !!incoming && !disabled);
    button.classList.toggle('imminent', imminent);
  }
  if (incoming) {
    if (imminent) return 'Hawkeye · Dodge now';
    const clock = 'Hawkeye in ' + (Math.ceil(incoming * 10 - 1e-8)/10).toFixed(1) + 's';
    if (remaining <= 0 || hero.dodgeT > 0) return clock;
    return clock + (!status ? ' · Dodge just before impact' : ' · Interrupt the shot');
  }
  const note = ui.combatNote;
  return canOrder && !hero.dead && note?.hero === hero && note.until > game.time ? note.text : '';
}
