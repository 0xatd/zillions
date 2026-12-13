// Solo shortcuts use only authored locations, never enemy positions or
// targets from fog. Entering a room still makes the actual fork decision.
export function scenarioTargets(game) {
  if (!game || game.over || game.phase !== 'live' || game.hero?.dead) return [];
  if (game.level.laneTest && !game.level.laneDuel && !game.conquest) {
    const outpost = game.nests[0];
    return outpost?.alive ? [{ key: 'outpost', label: 'East Outpost', x: outpost.x, z: outpost.z }] : [];
  }
  const layout = game.map.labyrinthLayout;
  if (game.mode !== 'labyrinth' || !layout || game.blessingOffers?.[0]) return [];
  if (game.finalStand) return [{ key: 'throne', label: layout.boss.label, x: layout.boss.x, z: layout.boss.z }];
  const pending = layout.encounters.filter(def => {
    const state = game.labyrinthEncounters.find(e => e.key === def.key);
    return ['active','waiting'].includes(state?.status) && game.nests[def.nest]?.alive;
  });
  const first = pending.find(def => game.labyrinthEncounters.some(e => e.key === def.key && e.status === 'active')) || pending[0];
  if (!first) return [];
  const fork = first.choice ? pending.filter(def => def.choice === first.choice) : [first];
  return fork.map(def => {
    const room = layout.rooms[def.room];
    const { x, z, hp, maxHp } = game.nests[def.nest];
    const state = game.labyrinthEncounters.find(e => e.key === def.key);
    const near = state.status === 'active' && Math.hypot(game.hero.x - x, game.hero.z - z) < 9;
    const status = !near ? '' : def.kind === 'holdout' && state.wave < def.waves
      ? 'Wave ' + state.wave + '/' + def.waves : 'Heart ' + Math.ceil(100 * hp / maxHp) + '%';
    return { key: def.key, label: room.label.replace(/^The /, ''), x, z, status };
  });
}

export function updateScenarioOrders(ui, game) {
  const bar = ui.root.querySelector('#topbar');
  let orders = bar.querySelector('#scenario-orders');
  const targets = ui.cb.canSaveSolo?.() && ui.overlayHidden() ? scenarioTargets(game) : [];
  if (!targets.length) { orders?.remove(); return; }
  if (!orders) {
    orders = document.createElement('nav');
    orders.id = 'scenario-orders';
    orders.setAttribute('aria-label', 'Send your hero to fight along the route');
    bar.appendChild(orders);
  }
  const key = targets.map(target => target.key).join('/');
  if (orders.dataset.route === key) {
    // Updating the heart counter must not replace a button under a finger.
    const label = orders.firstElementChild.firstChild;
    const status = targets[0].status || 'Fight toward';
    if (label.textContent !== status) label.textContent = status;
    return;
  }
  orders.dataset.route = key;
  orders.replaceChildren();
  for (const target of targets) {
    const button = document.createElement('button');
    button.type = 'button';
    button.title = 'Attack-move your hero toward ' + target.label;
    const name = document.createElement('strong');
    name.textContent = target.label;
    const hint = document.createElement('span');
    hint.textContent = target.status || 'Fight toward';
    button.append(hint, name);
    button.onclick = () => ui.cb.onScenarioOrder(target.key);
    orders.appendChild(button);
  }
}
