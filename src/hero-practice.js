import { shoulderLabels } from './hero-pad.js';
import { hasMastery, masteryStep, stagePartner } from './mastery-drills.js';
import { abilityKeyLabel, loadBinds } from './keybinds.js';
import { advanceDrill, drillSteps } from './hero-combos.js';
import { xpForLevel } from './config.js';
import { heroAbilityEntries, setAbilityCooldown } from './hero-abilities.js';
import { spellState } from './hero-spells.js';

// A practice bout is a disposable local game. It never has a ticket, an
// input log, a saved run, a relay peer or a result. Use the normal game
// loop so orders, vision, AI, collisions and attacks behave as in a match.
export function preparePractice(game, mastery = false) {
  if (!game.conquest || game.steps || game.over) throw Error('Practice needs a fresh Conquest match');
  game.inputLog = null;
  game.practiceContacts = new Set();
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
  if (mastery) stagePartner(game);
  game.events.length = 0;
}

export function refillPractice(hero) {
  if (hero.dead) hero.reviveT = 0;
  else hero.hp = hero.maxHp;
  hero.dodgeCd = hero.dodgeT || 0;
  const state = spellState(hero);
  state.mana = hero.def.mana || 0;
  for (const { ability, slot } of heroAbilityEntries(hero.def)) {
    setAbilityCooldown(hero, slot, 0);
    if (ability.charges) state.charges[slot] = { count:ability.charges, t:0 };
  }
}

export function startsPractice(c){
  return ['cast','horder','dodge','focus','fieldOrder','callPost','callKeep','uorder','armyRally'].includes(c.t)
    || (c.t === 'hdir' && !!(c.x || c.z));
}

export function mountPractice(app, mastery = false) {
  const { game, ui } = app;
  const root = document.createElement('aside');
  root.id = 'hero-practice';
  root.setAttribute('aria-label', 'Practice controls');
  root.innerHTML = `<strong>Practice</strong>
    <button type="button" id="practice-run" title="Start the fight. Moving or casting also starts it.">Start</button>
    <button type="button" id="practice-fill" title="Restore health, mana, charges and cooldowns">Refill</button>
    <button type="button" id="practice-swap">Heroes</button>
    <button type="button" id="practice-end">Exit</button>`;
  const active = () => app.game === game && !app.netMode && !app.replay && !game.over && !app._startLock;
  // The opening is live as soon as you act. The camera, ability
  // previews and rank choices work while the opponents are waiting.
  const hero = game.heroes[0];
  if (hasMastery(hero.key)) {
    const mode = document.createElement('button');
    mode.type = 'button';
    mode.id = 'practice-mastery';
    mode.textContent = mastery ? 'Basics' : 'Mastery';
    mode.title = mastery ? 'Restart the basic drill' : 'Restart with a special challenge for your hero';
    mode.onclick = () => { if (active()) app._retryPractice(!mastery); };
    root.querySelector('strong').replaceWith(mode);
  }
  const run = root.querySelector('#practice-run');
  let waiting = true;
  function start(){
    if (!waiting) return;
    waiting=false;
    run.textContent='Retry';
    run.title='Restart the opening fight with fresh guards and heroes';
  }
  run.onclick = () => {
    if (!active()) return;
    if (waiting) start();
    else app._retryPractice();
  };
  let binds = ui._binds || loadBinds();
  let steps = drillSteps(hero.def, binds);
  let progress = { at:0 }, next;
  const update = () => {
    if (ui._binds && ui._binds !== binds) {
      binds = ui._binds;
      steps = drillSteps(hero.def, binds);
    }
    if (game.steps) start();
    progress = mastery ? masteryStep(game, progress) : advanceDrill(steps, progress, hero, game.events, game.time);
    const step = mastery ? progress : steps[progress.at];
    const key = hero.dead ? null : step?.key;
    if (!key || !next?.isConnected || next.dataset.spell !== key) {
      next?.removeAttribute('data-practice-next');
      next = key && ui.root.querySelector('.spell-tile[data-spell="' + key + '"]');
      next?.setAttribute('data-practice-next', '');
    }
    if (mastery) {
      const entry = key && heroAbilityEntries(hero.def).find(e => e.ability.key === key);
      const label = entry && (app._padActive ? shoulderLabels[entry.position] : abilityKeyLabel(binds, entry.position));
      ui.practiceHint = (label ? label + ' · ' : '') + progress.hint;
    } else if (progress.done) ui.practiceHint = 'Combo complete · Retry for a fresh fight';
    else if (!step) {
      ui.practiceHint = 'Waiting for ' + steps[progress.pending[0]].name + ' to land · Retry for a fresh fight';
    } else {
      const seconds = progress.at ? ' · ' + Math.max(1, Math.ceil(progress.until - game.time)) + 's' : '';
      const label = app._padActive ? (shoulderLabels[step.position] || 'Click right stick') : step.label;
      ui.practiceHint = (progress.at + 1) + '/' + steps.length + ' · ' + label + ' · ' + step.hint + seconds;
    }
  };
  root.querySelector('#practice-fill').onclick = () => {
    if (!active()) return;
    progress = { at:0 };
    refillPractice(hero);
    ui.showFieldBanner(hero.dead ? 'Returning to the Keep' : 'Health, mana and spells restored', 'info', 1200);
  };
  root.querySelector('#practice-swap').onclick = () => { if (active()) app._finishPractice(true); };
  root.querySelector('#practice-end').onclick = () => { if (active()) app._finishPractice(false); };
  ui.root.append(root);
  return { game, mastery, update, get waiting(){ return waiting; },
    command(c){ if(waiting && startsPractice(c)) start(); },
    dispose() {
    root.remove();
    ui.practiceHint = '';
    next?.removeAttribute('data-practice-next');
  } };
}
