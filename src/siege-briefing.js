// Iron Rain orders live on the battlefield. Never pause the sim or choose on
// a timer. Read the current offer again on click, including after a resync.
import { siegeBriefing } from './siege-doctrines.js';
import { isCastleBotMatch } from './lobby-computers.js';

import { formatTime } from './utils.js';

function element(tag, cls, text) {
  const el = document.createElement(tag);
  el.className = cls;
  if (text) el.textContent = text;
  return el;
}

function button(cls, text) {
  const el = element('button', cls, text);
  el.type = 'button';
  return el;
}

function mount(ui) {
  const root = element('section', 'field-orders');
  root.id = 'field-orders';
  root.setAttribute('aria-label', 'Iron Rain field orders');
  const toggle = button('field-toggle');
  const title = element('strong', 'field-title');
  const timer = element('span', 'field-timer');
  const hint = element('span', 'field-hint');
  toggle.append(title, timer, hint);
  const panel = element('div', 'field-panel');
  panel.id = 'field-panel';
  toggle.setAttribute('aria-controls', panel.id);
  root.append(toggle, panel);
  ui.root.append(root);
  const view = { root, toggle, title, timer, hint, panel };
  toggle.onclick = () => expand(view, panel.hidden);
  return view;
}

function expand(view, open) {
  view.toggle.setAttribute('aria-expanded', String(open));
  view.panel.hidden = !open;
  view.hint.textContent = open ? 'Close' : view.action;
  view.root.classList.toggle('expanded', open);
}

function cards(ui, view, state, prompt, canChoose) {
  const { panel } = view;
  panel.replaceChildren();
  const choices = element('div', 'field-cards');
  const label = prompt && !canChoose ? 'The host chooses for the team.' : prompt?.detail;
  if (label) panel.append(element('div', 'field-description', label));
  for (const option of prompt?.options || state.chosen) {
    const active = prompt && canChoose;
    const card = active ? button('field-card') : element('div', 'field-card');
    card.append(element('strong', '', option.name), element('span', '', option.detail));
    if (active) {
      card.dataset.doctrine = option.key;
      card.onclick = () => {
        if (ui._game !== view.game || view.game.over || !ui.overlayHidden()) return;
        const latest = siegeBriefing(view.game);
        const current = latest?.event || latest?.offer;
        if (current?.id !== prompt.id) return;
        ui.cb.onDoctrine(prompt.id, option.key);
        expand(view, false);
      };
    }
    choices.append(card);
  }
  panel.append(choices);
  if (prompt && state.chosen.length) {
    panel.append(element('div', 'field-history', 'Active · ' + state.chosen.map(x => x.name).join('  /  ')));
  }
}

export function updateBriefing(ui, game, player, canOrder) {
  const state = !game.over && game.level?.castleFlagship ? siegeBriefing(game) : null;
  const prompt = state?.event || state?.offer;
  if (!prompt && !state?.chosen.length) {
    if (ui._fieldOrders) {
      ui._fieldOrders.root.remove();
      ui._fieldOrders = null;
    }
    return;
  }
  const view = ui._fieldOrders ??= mount(ui);
  const canChoose = canOrder && player === 0;
  const key = [prompt?.id, state.chosen.length, canChoose].join('/');
  if (view.game !== game || view.key !== key) {
    const first = view.game !== game && !state.chosen.length && state.offer && !state.event;
    view.game = game;
    view.key = key;
    view.title.textContent = prompt?.title || 'Siege upgrades';
    view.action = !prompt ? String(state.chosen.length) : canChoose ? 'Choose' : 'View';
    view.root.classList.toggle('urgent', !!state.event);
    view.root.classList.toggle('available', !!prompt);
    cards(ui, view, state, prompt, canChoose);
    // Do not move a choice under a player's pointer when an event expires.
    // Leave the first camp prompt accessible in Defend together.
    expand(view, !!first && !isCastleBotMatch(game) && canChoose && window.innerWidth >= 1024 && window.innerHeight >= 640);
  }
  const time = state.event ? state.event.seconds + 's'
    : !view.panel.hidden && state.nextSeconds ? 'Next ≤ ' + formatTime(state.nextSeconds) : '';
  if (time !== view.timer.textContent) view.timer.textContent = time;
}
