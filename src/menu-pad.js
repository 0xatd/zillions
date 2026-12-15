// Read buttons together so a direction plus A cannot both move and activate.
// Suppress controls already pressed when a match hands input back to results.
export function menuPadEdge(pad, previous = {}) {
  const down = index => !!pad.buttons[index]?.pressed;
  const state = {
    back: down(1), up: down(12) || pad.axes[1] < -.65, down: down(13) || pad.axes[1] > .65,
    left: down(14) || pad.axes[0] < -.65, right: down(15) || pad.axes[0] > .65, accept: down(0),
  };
  const action = previous && Object.keys(state).find(key => state[key] && !previous[key]);
  return { state, action };
}

const panels = {
  'screen-daily': { back: '.info-back', primary: '#daily-play' },
  'screen-custom': { back: '#cu-back', primary: '#cu-continue, #cu-join, #cu-stage, #cu-join-live, #cu-bots' },
  'screen-results': { back: '#b-restart', primary: '#b-solo-retry, #b-next-scenario, #b-browse-route, #b-invite-rematch, #b-siege-rematch, #b-restart' },
  'field-report': { back: '#report-close', primary: '[data-measure][aria-pressed="true"]' },
  'hero-hall': { back: '#hall-close', primary: '#hall-pick' },
  'hall-film': { back: '#film-close', primary: '#film-slow' },
  'hero-teams': { back: '#teams-close', primary: '#teams-save' },
  'a-join-dialog': { back: '#a-join-close', primary: '#a-link' },
  'account-card': { back: '#account-close', primary: '#account-close' },
};

function controls(panel) {
  return [...panel.querySelectorAll('button:enabled, summary, a[href], select:enabled, #a-link')]
    .filter(el => !el.closest('[hidden], .hidden, [inert]') && el.getClientRects().length
      && getComputedStyle(el).visibility === 'visible');
}

function cycleChoice(el, action) {
  if (el?.tagName !== 'SELECT' || !['left', 'right', 'accept'].includes(action)) return false;
  const options = [...el.options].filter(option => !option.disabled);
  if (!options.length) return true;
  const at = options.indexOf(el.selectedOptions[0]);
  el.value = options[(at + (action === 'left' ? -1 : 1) + options.length) % options.length].value;
  el.dispatchEvent(new Event('change', { bubbles:true }));
  return true;
}

// Portrait grids reflow by width and role filter. Stay in the same
// column on vertical moves, then leave the entire grid at either end.
function gridNeighbor(items, el, action) {
  if (action !== 'up' && action !== 'down') return;
  const grid = el.closest('#hall-roster,#teams-pool,#teams-seats');
  if (!grid) return;
  const cells = items.filter(item => grid.contains(item));
  const first = items.indexOf(cells[0]);
  const step = action === 'up' ? -1 : 1;
  const from = el.getBoundingClientRect();
  let next, row = Infinity, column = Infinity;
  for (const cell of cells) {
    const to = cell.getBoundingClientRect();
    const dy = (to.top - from.top) * step;
    if (dy < 1 || dy > row) continue;
    const dx = Math.abs(to.left - from.left);
    if (dy < row || dx < column) {
      next = cell;
      row = dy;
      column = dx;
    }
  }
  return next || items[step === 1 ? first + cells.length : first - 1];
}

// Use the same buttons, forms and callbacks as touch. Never fall through to
// the title when a different dialog, loading screen or battle owns input.
export function navigateMenuPad(root, action) {
  // The battle film opens as a child modal of the Hall. Back should
  // return to the captain with the same filter, tab and preview.
  const dialog = root.querySelector('dialog[open] dialog[open]') || root.querySelector('dialog[open]');
  if (root.querySelector('#deployment-screen:not(.hidden), #room-confirm:not(.hidden), #overlay.hidden')) return true;
  const panel = dialog || root.querySelector('#screen-account:not(.hidden) #account-card:not(.hidden), #screen-daily:not(.hidden), #screen-custom:not(.hidden), #screen-results:not(.hidden)');
  if (!panel) return cycleChoice(root.querySelector('#screen-account:not(.hidden) .title-siege select.is-focus'), action);
  const spec = panels[panel.id];
  if (!spec) return true;
  const items = controls(panel);
  const current = items.indexOf(document.activeElement);
  const focus = el => {
    if (!el) return;
    el.classList.add('pad-focus');
    el.focus({ preventScroll:true });
    el.scrollIntoView({ block:'nearest', inline:'nearest' });
  };
  if (action === 'back') items.find(el => el.matches(spec.back))?.click();
  else if (current < 0) focus(items.find(el => el.matches(spec.primary)) || items[0]);
  else {
    const el = items[current];
    const direction = action === 'up' || action === 'left' ? -1 : 1;
    if (cycleChoice(el, action)) return true;
    if (action === 'accept') {
      if (el.id === 'a-link') el.form.requestSubmit();
      else el.click();
      // Clicking a map replaces every row. Move to the action for the
      // selected map, but require a separate confirmation to start.
      if (el.matches('.custom-map-row, .custom-live-row')) {
        focus(controls(panel).find(button => button.matches(spec.primary)));
      }
    } else focus(gridNeighbor(items, el, action) || items[(current + direction + items.length) % items.length]);
  }
  return true;
}
