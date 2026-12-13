import {paintCaptain} from './briarford.js';
import {heroAbilityEntries} from './hero-abilities.js';
import {spellEmblem} from './spell-emblems.js';

// The shared recording stores inputs, not the effects they produced.
// Index only the chosen seat. A step-in, an interrupted channel or even
// a rejected order is useful to inspect, so label these as orders.
export function castOrders(log, seat, slot) {
  const frames = [];
  for (const [step, cmd] of log) {
    if (cmd.t !== 'cast' || (cmd.p ?? 0) !== seat || (cmd.slot ?? 0) !== slot) continue;
    if (frames.at(-1) !== step) frames.push(step);
  }
  return frames;
}

export function nextCastOrder(frames, step, previous) {
  if (!frames.length) return null;
  // After jumping, pressing the same icon again during its lead-in
  // must skip forward instead of starting the very same clip.
  const offset = previous != null && step >= previous-30 && step <= previous ? previous : step;
  return frames.find(n => n>offset) ?? frames[0];
}

export function replayCaptain(bar, state, jump) {
  const {hero, log, viewer} = state;
  if (!hero) return null;
  const row = document.createElement('div');
  row.id = 'watch-captain';
  row.innerHTML = '<span class="hero-medallion" aria-hidden="true"></span><div><b></b><small></small></div>';
  paintCaptain(row.firstElementChild,hero.key);
  const name = row.querySelector('b'), note = row.querySelector('small');
  bar.prepend(row);
  let step = state.step;
  let count = 0;
  for (const {ability,slot} of heroAbilityEntries(hero.def)) {
    if (!ability || ability.passive) continue;
    const frames = castOrders(log, viewer, slot);
    if (!frames.length) continue;
    count++;
    const icon = spellEmblem(hero.key,ability.key);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'watch-order';
    button.dataset.tone = icon.tone;
    button.dataset.spell = ability.key;
    button.innerHTML = icon.svg;
    button.title = 'Jump to ' + ability.name + ' at half speed · ' + frames.length +
      (frames.length===1 ? ' order' : ' orders');
    button.setAttribute('aria-label',button.title);
    const text = document.createElement('span');
    text.textContent = ability.name;
    button.append(text);
    let previous;
    button.onclick = () => {
      const target = nextCastOrder(frames,step,previous);
      previous = target;
      note.textContent = ability.name + ' · ' + (frames.indexOf(target)+1) + '/' + frames.length;
      jump(Math.max(0,target-30));
    };
    row.append(button);
  }
  note.textContent = count ? 'Jump to a spell order' : 'Briarford replay';
  return current => {
    step = current.step;
    const next = current.hero.def.name + ' · Lv ' + current.hero.level;
    if (name.textContent !== next) name.textContent = next;
  };
}
