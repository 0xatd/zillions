import { xpForLevel } from './config.js';
import { heroAbilityEntries, setAbilityCooldown } from './hero-abilities.js';
import { spellState } from './hero-spells.js';

// A practice bout is a disposable local game. It never has a ticket, an
// input log, a saved run, a relay peer or a result. Use the normal game
// loop so orders, vision, AI, collisions and attacks behave as in a match.
export function preparePractice(game) {
  if (!game.conquest || game.steps || game.over) throw Error('Practice needs a fresh Conquest match');
  game.inputLog = null;
  const post = game.conquest.sites[0];
  for (const [seat, hero] of game.heroes.entries()) {
    for (let level = hero.level; level < 4; level++) game.addXp(hero, xpForLevel(level));
    spellState(hero);
    // The duelists have a short approach. Their partners come from the Keep.
    if (seat === 0 || seat === 2) {
      const x = post.x + (seat === 0 ? -6 : 7), z = post.z;
      if (game._safeTile(x, z)) {
        hero.x = x;
        hero.z = z;
      }
    }
  }
  game.events.length = 0;
}

export function refillPractice(hero) {
  if (hero.dead) hero.reviveT = 0;
  else hero.hp = hero.maxHp;
  const state = spellState(hero);
  state.mana = hero.def.mana || 0;
  for (const { ability, slot } of heroAbilityEntries(hero.def)) {
    setAbilityCooldown(hero, slot, 0);
    if (ability.charges) state.charges[slot] = { count:ability.charges, t:0 };
  }
}

export function mountPractice(app) {
  const { game, ui } = app;
  const root = document.createElement('aside');
  root.id = 'hero-practice';
  root.setAttribute('aria-label', 'Practice controls');
  root.innerHTML = `<strong>Practice</strong>
    <button type="button" id="practice-fill" title="Restore health, mana, charges and cooldowns">Refill</button>
    <button type="button" id="practice-swap">Heroes</button>
    <button type="button" id="practice-end">Exit</button>`;
  const active = () => app.game === game && !app.netMode && !app.replay && !game.over && !app._startLock;
  root.querySelector('#practice-fill').onclick = () => {
    if (!active()) return;
    const hero = game.heroes[0];
    refillPractice(hero);
    ui.showFieldBanner(hero.dead ? 'Returning to the Keep' : 'Health, mana and spells restored', 'info', 1200);
  };
  root.querySelector('#practice-swap').onclick = () => { if (active()) app._finishPractice(true); };
  root.querySelector('#practice-end').onclick = () => { if (active()) app._finishPractice(false); };
  ui.root.append(root);
  return { game, dispose:() => root.remove() };
}
