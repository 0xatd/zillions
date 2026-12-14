import { coveredByBastion } from './field-mastery.js';
import { abilityCooldown } from './hero-abilities.js';
import { masteryReward } from './mastery-hud.js';

const goals = { sniper:'assassinate', turtle:'iron_circle', vesper:'silk_stream' };
export const hasMastery = key => Object.hasOwn(goals,key);

// Set up the opening decision. From the first click, ordinary bots choose
// their own paths and the live combat rules decide whether the play worked.
export function stagePartner(game) {
  const [hero, ally, rival] = game.heroes;
  if (hero.key === 'sniper') {
    // Let the rival face the camp. A guard running out of the opening
    // rain while Fen learns to aim was gone before the shot could land.
    const post = game.conquest.sites[0];
    if (game._safeTile(post.x+3,post.z-1.5)) {
      rival.x = post.x+3;
      rival.z = post.z-1.5;
    }
    return;
  }
  if (hero.key !== 'vesper' && hero.key !== 'turtle') return;
  const post = game.conquest.sites[0];
  const x = post.x - 3, z = post.z;
  if (!game._safeTile(x,z)) return;
  ally.x = x;
  ally.z = z;
  if (hero.key === 'vesper') ally.hp = Math.ceil(ally.maxHp * .66);
}

// Grades come only from real benefits, never from aiming or a key press.
// Read active spell state to explain what the player can still do, even if
// they used the spells in another order or several commands ran at once.
export function masteryStep(game, previous) {
  if (previous?.done) return previous;
  const [hero, partner] = game.heroes;
  const gained = game.events.find(e => e.type === 'mastery' && e.heroId === hero.id
    && e.abilityKey === goals[hero.key] && e.gained > 0);
  if (gained) return { done:true, hint:'Mastery · ' + masteryReward(gained) };
  const retry = reason => ({ hint:reason + ' · Retry' });
  if (hero.dead) return retry('You fell');
  const active = key => hero.spells.effects.find(e => e.key === key);
  if (hero.key === 'sniper') {
    const shot = active('assassinate');
    if (shot) return { hint:'Hold still · Hawkeye in ' + shot.delay.toFixed(1) + 's' };
    if (abilityCooldown(hero,2)) return retry('Hawkeye must wound a foe in your rain');
    if (!active('shrapnel')) return { key:'shrapnel', hint:'Cast rain on the rival hero' };
    if (!abilityCooldown(hero,1)) return { key:'windstep', hint:'Step back to spend Windstep' };
    return { key:'assassinate', hint:'Shoot the rival in the rain to regain Windstep' };
  }
  if (hero.key === 'turtle') {
    if (partner.dead) return retry('Your partner fell');
    if (abilityCooldown(hero,2) && !active('iron_circle')) return retry('Iron Circle ended');
    if (coveredByBastion(hero,partner)) {
      const t = Math.ceil(partner.spellBuffs['bastion:'+hero.id].t);
      if (active('iron_circle')) return { hint:'Bring your circle to your partner · ' + t + 's' };
      return { key:'iron_circle', hint:'Shield your partner for 35 extra · ' + t + 's' };
    }
    if (abilityCooldown(hero,1)) return retry('Bastion missed or expired');
    return { key:'bastion', hint:'Land beside your partner to share armor' };
  }
  const silk = active('silk_stream');
  if (silk) return { hint:silk.silk === 'mend' ? 'Ally healed · Waiting for a hit' : 'Silk Stream in flight' };
  if (abilityCooldown(hero,1)) return retry('Mend and wound with one ribbon');
  if (hero.spells.thread >= hero.def.trait.capacity) return { key:'moon_stitch', hint:'Spend thread first' };
  return { key:'silk_stream', hint:'Aim through your wounded ally into the guards' };
}
