// Bottom-bar command slot and hero-select gestures. Presentation only.
//
// The right-hand command row shows one set of buttons: army stances, or build
// orders when a plot, a building group, or an external builder action list is
// active. A later builders change fills that list through `setBuildCommands`
// on the UI. This module does not issue simulation orders.

export const HERO_SELECT_DOUBLE_MS = 350;

// One press selects the hero. A second press inside the window also centers
// the camera. A dead hero has nothing to select, so the key centers instead.
export function heroKeyIntent({ now = 0, last = 0, alive = true } = {}) {
  const repeat = last > 0 && now - last <= HERO_SELECT_DOUBLE_MS && now >= last;
  if (!alive) return 'center';
  return repeat ? 'select-center' : 'select';
}

// `build` wins over stances. External actions (the builders slot) win over
// the plot card when both are present; the UI hides the other row.
export function commandRowMode({ plotSelected = false, groupOrders = false, buildActions = null } = {}) {
  if (Array.isArray(buildActions) && buildActions.length) return 'build';
  if (plotSelected || groupOrders) return 'build';
  return 'stance';
}

export function normalizeCommandActions(actions) {
  if (!Array.isArray(actions)) return [];
  return actions.filter(Boolean).map((action, index) => ({
    id: String(action.id ?? index),
    label: String(action.label || 'Order'),
    hotkey: String(action.hotkey || ''),
    detail: action.detail ? String(action.detail) : '',
    disabled: !!action.disabled,
    pressed: !!action.pressed,
    title: action.title ? String(action.title) : '',
  }));
}

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

// Stance-shaped buttons. `data-command-id` is the hook the builders change
// handles via `onCommandAction`. Hotkey text is the visible label, same as F1–F4.
export function commandButtonsHtml(actions) {
  return normalizeCommandActions(actions).map((action) => `<button type="button" class="command-action" data-command-id="${esc(action.id)}"${action.disabled ? ' disabled' : ''} aria-pressed="${action.pressed ? 'true' : 'false'}"${action.title ? ` title="${esc(action.title)}"` : ''}>
    <b>${esc(action.hotkey)}</b><span class="hud-command-name">${esc(action.label)}</span>${action.detail ? `<small>${esc(action.detail)}</small>` : ''}
  </button>`).join('');
}

// One cell per selected unit, Warcraft/StarCraft style. Click selects that unit.
export function unitGridHtml(units) {
  return (units || []).map((unit) => {
    const maxHp = Number(unit.maxHp) || 0;
    const pct = maxHp ? Math.max(0, Math.min(100, (Number(unit.hp) || 0) / maxHp * 100)) : 0;
    const name = unit.name || 'Unit';
    const mark = unit.icon || name.slice(0, 1);
    return `<button type="button" class="unit-cell" data-select-unit="${Number(unit.id) || 0}" title="${esc(name)}" aria-label="${esc(name)}"><i>${esc(mark)}</i><span class="unit-cell-hp"><span style="width:${pct.toFixed(0)}%"></span></span></button>`;
  }).join('');
}
