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
  'screen-results': { back: '#b-restart', primary: '#b-next-scenario, #b-invite-rematch, #b-siege-rematch, #b-restart' },
  'a-join-dialog': { back: '#a-join-close', primary: '#a-link' },
};

function controls(panel) {
  return [...panel.querySelectorAll('button:enabled, summary, a[href], select:enabled, #a-link')]
    .filter(el => !el.closest('[hidden], .hidden, [inert]') && el.getClientRects().length
      && getComputedStyle(el).visibility === 'visible');
}

// Use the same buttons, forms and callbacks as touch. Never fall through to
// the title when a different dialog, loading screen or battle owns input.
export function navigateMenuPad(root, action) {
  const dialog = root.querySelector('dialog[open]');
  if (root.querySelector('#deployment-screen:not(.hidden), #room-confirm:not(.hidden), #overlay.hidden')) return true;
  const panel = dialog || root.querySelector('#screen-daily:not(.hidden), #screen-custom:not(.hidden), #screen-results:not(.hidden)');
  if (!panel) return false;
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
    if (el.tagName === 'SELECT' && ['left','right','accept'].includes(action)) {
      const options = [...el.options].filter(option => !option.disabled);
      if (options.length) {
        const at = options.indexOf(el.selectedOptions[0]);
        el.value = options[(at + direction + options.length) % options.length].value;
        el.dispatchEvent(new Event('change', { bubbles:true }));
      }
    } else if (action === 'accept') {
      if (el.id === 'a-link') el.form.requestSubmit();
      else el.click();
      // Clicking a map replaces every row. Move to the action for the
      // selected map, but require a separate confirmation to start.
      if (el.matches('.custom-map-row, .custom-live-row')) {
        focus(controls(panel).find(button => button.matches(spec.primary)));
      }
    } else focus(items[(current + direction + items.length) % items.length]);
  }
  return true;
}
