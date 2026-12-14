// Conquest only. The display position owns the key. The simulation slot owns
// the spell, cooldown, target and charges, even when the order differs.
import { abilityCooldown, abilityRequiredLevel, heroAbilityEntries } from './hero-abilities.js';
import { spellCooldownBase, spellManaCost, spellRank } from './hero-spells.js';
import { abilityKeyLabel, loadBinds } from './keybinds.js';
import { CAST_AHEAD, castRestriction, isQuickCast } from './field-casting.js';
import { shoulderLabels } from './hero-pad.js';
import { spellCounter } from './spell-counters.js';
import { spellEmblem } from './spell-emblems.js';
import { currentStrength } from './spell-growth.js';

const aimType = a => a.passive ? 'Passive' : a.target === 'enemy' ? 'Visible enemy'
  : a.target === 'point' ? 'Ground target' : 'Instant';
const aimed = a => a.target === 'enemy' || a.target === 'point';
const seconds = n => +n.toFixed(2) + 's';

export function spellStateForBar(hero, entry, pending, queued, game) {
  const { ability: a, slot } = entry;
  const required = abilityRequiredLevel(a);
  const cost = spellManaCost(hero, slot);
  const mana = hero.spells?.mana ?? hero.def.mana ?? 0;
  const cd = abilityCooldown(hero, slot);
  const duration = spellCooldownBase(hero, slot) * Math.max(.15, 1 - (hero.mods?.cdr || 0));
  const charges = hero.spells?.charges?.[slot];
  const count = charges?.count ?? a.charges;
  const channel = a.channel && hero.spells?.effects?.some(e => e.slot === slot && e.delay > 0);
  const wait = count === 0 ? Math.max(cd, charges?.t || 0) : cd;
  const counter = hero.level < required ? null : spellCounter(hero, entry, game);
  const block = castRestriction(hero, a, game);
  const state = hero.level < required ? 'locked'
    : a.passive ? 'passive'
    : hero.dead ? 'down'
    : channel ? 'channel'
    : queued === slot ? 'queued'
    : wait > 0 || count === 0 ? 'cooling'
    : mana < cost ? 'low'
    : block ? 'blocked'
    : pending === slot ? 'aiming' : 'ready';
  if (counter?.mode && state !== 'ready' && state !== 'aiming') {
    counter.full = false;
    counter.mode = '';
  }
  const meta = state === 'locked' ? 'Level ' + required
    : state === 'down' ? 'Down'
    : state === 'passive' ? 'Passive'
    : state === 'blocked' ? block.label
    : state === 'low' ? 'Low mana'
    : state === 'aiming' ? 'Aiming'
    : state === 'channel' ? 'Casting'
    : state === 'queued' ? 'Queued'
    : state === 'ready' && counter?.mode ? counter.mode
    : cost ? cost + ' MP' : aimType(a);
  // Refill progress remains visible even with charges left. An empty stack
  // shows time until the next charge, not the much shorter cast lockout.
  const fraction = charges?.t > 0 ? charges.t / a.recharge : cd / duration;
  return {
    state, meta, required, cost, duration, count, counter, restriction:block?.reason,
    disabled: state !== 'ready' && state !== 'aiming'
      && !(state === 'cooling' && !block && wait > 0 && wait <= CAST_AHEAD && mana >= cost),
    timer: state === 'cooling' ? (wait < 1 ? Math.ceil(wait*10)/10 : Math.ceil(wait)) + 's' : '',
    progress: Math.round(Math.min(1, fraction || 0) * 100),
  };
}

export function spellHelp(hero, entry, state, quick, canOrder = true) {
  const { ability: a, slot } = entry;
  const info = [];
  if (state.cost) info.push(state.cost + ' mana');
  if (a.range && aimed(a)) info.push('Range ' + a.range);
  if (a.delay) info.push(seconds(a.delay) + (a.channel ? ' channel' : a.projectileSpeed ? ' windup' : ' delay'));
  if (a.charges) info.push(state.count + '/' + a.charges + ' charges');
  else if (state.duration > 0 && !a.passive) info.push(seconds(state.duration) + ' cooldown');
  info.push(...currentStrength(hero, entry));
  if (state.counter) info.push(state.counter.text);
  const note = state.state === 'locked' ? 'Unlocks at level ' + state.required
    : state.state === 'blocked' ? state.restriction
    : state.state === 'cooling' ? 'Ready in ' + state.timer
    : state.state === 'low' ? 'Need ' + Math.ceil(state.cost - (hero.spells?.mana ?? 0)) + ' more mana'
    : state.state === 'down' ? 'Available after revival'
    : !canOrder ? 'Watching · Spell details only'
    : state.state === 'channel' ? 'Stand still to finish casting'
    : state.state === 'queued' ? 'Queued · Escape cancels'
    : state.state === 'aiming' ? 'Select a target or press again to cancel'
    : a.passive ? 'Triggers automatically'
    : aimed(a) ? 'Quick cast ' + (quick ? 'on' : 'off') + ' · Right-click to change'
    : 'Cast immediately';
  return { type: aimType(a), facts: info.join(' · '), note };
}

function makeTile(button, hero, entry) {
  const { slot, position, ability: a } = entry;
  const { tone, svg } = spellEmblem(hero.key, a.key);
  button.type = 'button';
  button.className = (slot === 0 ? 'bigaction cast' : 'hud-ability') + ' spell-tile';
  if (a.passive) button.classList.add('hud-passive');
  else if (slot) button.dataset.abilitySlot = slot;
  button.dataset.spell = a.key;
  button.dataset.tone = tone;
  button.style.setProperty('--spell-column', position + 1);
  button.setAttribute('aria-label', a.name);
  button.innerHTML = `<span class="spell-picture">${svg}</span>
    <span class="spell-curtain"></span><kbd></kbd><span class="spell-time"></span>
    <span class="spell-copy"><span class="hud-ability-name"></span><span class="hud-ability-meta"></span></span>
    <span class="spell-ranks" aria-hidden="true"></span><span class="spell-meter"></span>`;
  const name = button.querySelector('.hud-ability-name');
  // Optional breaks keep compound words legible in the narrow desktop deck.
  const split = /^(Thunder|Stone|Hearth|Night|Soul|Wind|True|Earth)(clap|bound|mist|thorn|bloom|step|flight|fall)$/.exec(a.name);
  if (split) name.append(split[1], document.createElement('wbr'), split[2]);
  else name.textContent = a.name;
  const key = button.querySelector('kbd');
  key.hidden = !!a.passive;
  return { button, entry, key, timer: button.querySelector('.spell-time'), meta: button.querySelector('.hud-ability-meta') };
}

function paintTile(row, hero, binds, pending, queued, game, pad, canOrder) {
  const { button, entry, key, timer, meta } = row;
  const state = spellStateForBar(hero, entry, pending, queued, game);
  const binding = !canOrder || entry.ability.passive ? '' : pad ? shoulderLabels[entry.position] : abilityKeyLabel(binds, entry.position);
  const quick = canOrder && !pad && isQuickCast(hero, entry.slot);
  const badge = state.counter?.badge ?? state.count;
  const deficit = state.state === 'low' ? Math.ceil(state.cost - (hero.spells?.mana ?? 0)) : 0;
  const rank = spellRank(hero, entry.slot);
  const code = [canOrder, binding, quick, rank, state.state, state.meta, state.timer, state.count, state.duration, state.restriction, badge, state.counter?.text, state.counter?.block, deficit].join('/');
  if (state.progress !== row.progress) {
    row.progress = state.progress;
    button.style.setProperty('--spell-left', state.progress + '%');
  }
  if (row.code === code) return;
  row.code = code;
  row.state = state;
  row.canOrder = canOrder;
  key.hidden = !binding;
  key.textContent = binding;
  meta.textContent = state.meta;
  timer.textContent = state.timer;
  button.querySelector('.spell-ranks').textContent = rank ? '◆'.repeat(rank) : '';
  button.disabled = !canOrder || state.disabled;
  button.dataset.state = state.state;
  if (state.cost && state.state === 'ready') button.dataset.mana = state.cost;
  else delete button.dataset.mana;
  button.toggleAttribute('data-quick', quick);
  if (badge != null) button.dataset.stock = badge;
  else delete button.dataset.stock;
  button.toggleAttribute('data-primed', !!state.counter?.full);
  button.toggleAttribute('data-slash-only', !!state.counter?.block);
  if (aimed(entry.ability)) button.setAttribute('aria-pressed', String(state.state === 'aiming'));
  const help = spellHelp(hero, entry, state, quick, canOrder);
  button.setAttribute('aria-description', [binding, help.type, help.facts, entry.ability.desc, help.note].filter(Boolean).join('. '));
}

// The preview has no hit area. It never intercepts a spell target or an order.
function makePreview(root) {
  const tip = document.createElement('aside');
  tip.className = 'spell-preview';
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  tip.innerHTML = '<header><span class="spell-picture"></span><div><strong></strong><span class="spell-type"></span></div><kbd></kbd></header>'
    + '<div class="spell-facts"></div><p></p><div class="spell-tip-note"></div>';
  root.append(tip);
  return tip;
}

function showPreview(tip, row, hero, touch) {
  const { button, entry, state } = row;
  const info = spellHelp(hero, entry, state, isQuickCast(hero, entry.slot), row.canOrder);
  const quickHint = row.canOrder && aimed(entry.ability) && state.state === 'ready';
  tip.dataset.tone = button.dataset.tone;
  tip.querySelector('.spell-picture').innerHTML = button.querySelector('.spell-picture').innerHTML;
  tip.querySelector('strong').textContent = entry.ability.name;
  tip.querySelector('kbd').textContent = row.key.textContent;
  tip.querySelector('.spell-type').textContent = info.type;
  tip.querySelector('.spell-facts').textContent = info.facts;
  tip.querySelector('p').textContent = entry.ability.desc || '';
  tip.querySelector('.spell-tip-note').textContent = touch && quickHint ? 'Tap to aim · Tap the spell again to cancel' : info.note;
  tip.hidden = false;
  const { left, width } = button.getBoundingClientRect();
  const x = Math.min(window.innerWidth - tip.offsetWidth - 8, left + width / 2 - tip.offsetWidth / 2);
  const y = button.closest('#command-deck').getBoundingClientRect().top - tip.offsetHeight - 6;
  tip.style.left = Math.max(8, x) + 'px';
  tip.style.top = Math.max(8, y) + 'px';
}

// Keep buttons stable while timers run so a cooldown tick in a neighboring
// slot cannot interrupt a held touch, take focus or drop a pending click.
export function createSpellBar(ui, hero) {
  const root = ui.root, big = root.querySelector('#bigaction');
  const dock = big.closest('.hud-actions'), slots = root.querySelector('#ability-slots');
  const heading = dock.querySelector('.hud-kicker'), priorHeading = heading.textContent;
  const entries = heroAbilityEntries(hero.def).filter(entry => entry.ability);
  const tip = makePreview(root);
  const events = new AbortController();
  const initialBinds = ui._binds || loadBinds();
  const listen = (element, type, listener, capture = false) =>
    element.addEventListener(type, listener, { signal: events.signal, capture });
  delete big.dataset.markup;
  slots.replaceChildren();
  slots.hidden = false;
  dock.classList.remove('founding-with-kit');
  dock.dataset.spells = entries.length;
  dock.style.setProperty('--spell-count', entries.length);
  heading.innerHTML = 'Spells <span>Hold for details</span>';
  const rows = entries.map(entry => {
    const button = entry.slot ? document.createElement('button') : big;
    if (entry.slot) slots.append(button);
    return makeTile(button, hero, entry);
  });

  let inspecting, touch, holdTimer, hideTimer;
  function dismiss() {
    clearTimeout(holdTimer);
    clearTimeout(hideTimer);
    tip.hidden = true;
    inspecting = touch = null;
  }
  function inspect(row, finger) {
    if (!ui.overlayHidden() || !row.state) return;
    clearTimeout(hideTimer);
    inspecting = { row, finger, code: row.code };
    showPreview(tip, row, hero, finger);
  }
  // A quick tap uses the normal click path. Inspection consumes only the
  // click belonging to the held finger, even for an instant self spell.
  let ignoreClick;
  listen(document, 'pointerdown', e => {
    ignoreClick = null;
    if (!dock.contains(e.target)) dismiss();
  }, true);
  for (const row of rows) {
    const { button } = row;
    listen(button, 'pointermove', e => {
      if (e.pointerType === 'touch') {
        if (touch && Math.hypot(e.clientX - touch.x, e.clientY - touch.y) > 12) {
          ignoreClick = button;
          dismiss();
        }
      } else if (inspecting?.row !== row && (e.movementX || e.movementY)) inspect(row, false);
    });
    listen(button, 'pointerleave', e => {
      if (e.pointerType !== 'touch' && inspecting?.row === row) dismiss();
    });
    listen(button, 'focus', () => { if (button.matches(':focus-visible')) inspect(row, false); });
    listen(button, 'blur', () => { if (!inspecting?.finger && inspecting?.row === row) dismiss(); });
    listen(button, 'pointerdown', e => {
      if (e.pointerType !== 'touch') return;
      dismiss();
      touch = { x: e.clientX, y: e.clientY };
      const peek = () => { ignoreClick = button; inspect(row, true); };
      if (button.disabled) peek();
      else holdTimer = setTimeout(peek, 350);
    });
    listen(button, 'pointercancel', dismiss);
    listen(button, 'pointerup', e => {
      if (e.pointerType !== 'touch') return;
      clearTimeout(holdTimer);
      touch = null;
      if (inspecting?.finger) hideTimer = setTimeout(dismiss, 2700);
    });
    listen(button, 'click', e => {
      if (ignoreClick === button && e.detail !== 0) {
        e.preventDefault();
        e.stopImmediatePropagation();
        ignoreClick = null;
      } else dismiss();
    }, true);
  }
  listen(dock, 'contextmenu', e => {
    if (touch || e.pointerType === 'touch') {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);
  listen(window, 'blur', dismiss);
  listen(window, 'resize', dismiss);
  function update(current, canOrder = true) {
    hero = current;
    const pending = ui.cb.pendingSpell?.();
    const binds = ui._binds || initialBinds;
    const queued = ui.cb.queuedSpell?.();
    const pad = ui.cb.usingHeroPad?.();
    for (const row of rows) paintTile(row, hero, binds, pending, queued, ui._game, pad, canOrder);
    if (!inspecting) return;
    if (!ui.overlayHidden()) dismiss();
    else if (inspecting.code !== inspecting.row.code) {
      inspecting.code = inspecting.row.code;
      showPreview(tip, inspecting.row, hero, inspecting.finger);
    }
  }
  update(hero);
  return {
    update, dismiss,
    dispose() {
      dismiss();
      events.abort();
      tip.remove();
      slots.replaceChildren();
      heading.textContent = priorHeading;
      delete dock.dataset.spells;
      dock.style.removeProperty('--spell-count');
      for (const attr of ['data-spell','data-practice-next','data-state','data-tone','data-stock','data-primed','data-quick','aria-description','aria-pressed']) big.removeAttribute(attr);
      big.style.removeProperty('--spell-column');
      big.style.removeProperty('--spell-left');
    },
  };
}
