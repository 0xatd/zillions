import { updateCombat } from './mastery-hud.js';
import { allyCard } from './ally-card.js';
import { createRecap } from './recap-hud.js';
import { outpostMenu } from './outpost-menu.js';
import { outpostName, atSpring, ownOutpost, securePost } from './outposts.js';
import { heroAbility } from './hero-abilities.js';
import { ESCORT_DISTANCE } from './field-orders.js';
import { bannerName, SIDE_NAMES } from './briarford.js';
import { CAPTURE_SECONDS, WAVE_SECONDS, atHomeKeep, keepHealWait, keepHealRate } from './conquest.js';
import { calledPost, orderedPostRoute, readBannerPad } from './conquest-calls.js';
import { playerPad } from './player-pad.js';

// Ownership, flag timers and the two fixed Keeps are public objectives.
// Unit positions, damage, enemy casts and orders remain subject to fog.
export function bannerInk(owner, team) {
  return owner == null ? 0xffd680 : owner === team ? 0x50ebcc : 0xff687d;
}
const pct = keep => keep ? Math.ceil(100 * keep.hp / keep.maxHp) : 0;
const ink = (owner, team) => '#' + bannerInk(owner, team).toString(16);

export function drawBanners(ctx, game, seat) {
  const team = seat >> 1;
  ctx.save();
  const path = orderedPostRoute(game, seat);
  if (path?.length) {
    ctx.beginPath();
    ctx.moveTo(...path[0]);
    for (let i = 1; i < path.length; i++) ctx.lineTo(...path[i]);
    ctx.lineWidth = 1.15;
    ctx.strokeStyle = '#ffe9a6';
    ctx.setLineDash([2, 1.5]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#07121f';
  for (const [side, site] of game.map.sites.entries()) {
    ctx.fillStyle = ink(side, team);
    ctx.fillRect(site.x - 2, site.z - 2, 4, 4);
    ctx.strokeRect(site.x - 2, site.z - 2, 4, 4);
  }
  for (const post of game.conquest.sites) {
    ctx.beginPath();
    ctx.moveTo(post.x, post.z - 3);
    ctx.lineTo(post.x + 2.7, post.z);
    ctx.lineTo(post.x, post.z + 3);
    ctx.lineTo(post.x - 2.7, post.z);
    ctx.closePath();
    ctx.fillStyle = ink(post.owner, team);
    ctx.fill();
    ctx.stroke();
  }
  const call = calledPost(game, seat);
  if (call) {
    ctx.beginPath();
    ctx.arc(call.x, call.z, call.radius + 1.4, 0, Math.PI * 2);
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.lineWidth = 1.45;
    ctx.strokeStyle = '#8ae1ff';
    ctx.stroke();
  }
  ctx.restore();
}

// Players can pick up a controller while reading scores or buying a
// banner. Keep the press inside that dialog, including when a choice
// has disappeared or become unaffordable since the last frame.
function pollFieldDialog(dialog, pressed) {
  if (pressed('cancel')) return dialog.close();
  const current = document.activeElement;
  if (pressed('accept')) {
    if (dialog.contains(current) && current.matches('button:enabled:not([hidden])')) current.click();
    return;
  }
  const direction = pressed('previous') ? -1 : pressed('next') ? 1 : 0;
  if (!direction) return;
  const choices = [...dialog.querySelectorAll('button:enabled:not([hidden])')];
  const index = choices.indexOf(current);
  const next = index < 0 ? 0 : (index + direction + choices.length) % choices.length;
  choices[next]?.focus();
}

function mount(ui, posts) {
  const root = document.createElement('section');
  root.id = 'banners';
  root.setAttribute('aria-label', 'Conquest orders');
  const button = (name, id) => '<button type="button" data-post="' + id + '"><b>' + name + '</b><span></span></button>';
  root.innerHTML = '<div>' + button('Defend', -1) + [1, 0, 2].map(i => button(posts[i].name, i)).join('')
    + button('Siege', -2) + '<button type="button" id="ask-ally" aria-pressed="false" title="Ask your ally for help at a post">Call ally</button>'
    + '<button type="button" id="outposts" aria-haspopup="dialog"><b>Outposts</b><span></span></button></div>'
    + '<section class="march-step" role="status" hidden><strong></strong><span><kbd hidden></kbd> <span></span></span></section>'
    + '<small role="status"></small><button type="button" id="join-march" hidden></button>';
  let calling = false;
  const call = root.querySelector('#ask-ally');
  const advise = root.querySelector('small');
  const objective = root.querySelector('.march-step');
  const join = root.querySelector('#join-march');
  const buttons = [...root.querySelectorAll('[data-post]')];
  const available = enabled => {
    if (call.disabled === !enabled) return;
    call.disabled = !enabled;
    for (const button of buttons) button.disabled = !enabled;
  };
  const toggle = value => {
    if (calling === value) return;
    calling = value;
    call.setAttribute('aria-pressed', String(value));
    call.textContent = value ? 'Cancel' : 'Call ally';
    root.classList.toggle('requesting', calling);
    if (calling) {
      join.hidden = true;
      objective.hidden = true;
      advise.hidden = false;
      ui.cb.onStartCall?.();
      advise.textContent = 'Choose Defend, Siege or a post. Repeat an ally’s call to agree.';
    }
  };
  const cancel = () => {
    if (!calling) return false;
    toggle(false);
    return true;
  };
  const signal = id => {
    if (call.hidden || call.disabled || (id !== -1 && id !== -2 && !posts[id])) return;
    ui.cb.onPost(id, true);
    toggle(false);
  };
  // A signal uses the existing ping path. Never move either player or
  // replace the march that prompted the suggestion.
  join.onclick = () => {
    if (join.hidden) return;
    signal(Number(join.dataset.site));
    join.hidden = true;
    advise.hidden = false;
  };
  call.title = 'Call your ally. Shift-click a post or hold it on the field. Controller Y opens calls.';
  call.setAttribute('aria-description', call.title);
  call.onclick = event => {
    toggle(!calling);
    if (event.detail) call.blur();
  };
  for (const b of buttons) b.onclick = event => {
    const id = Number(b.dataset.post);
    if (calling || event.shiftKey) signal(id);
    else ui.cb.onPost(id, false);
    if (event.detail) b.blur();
  };
  const center = buttons.find(b => b.dataset.post === '0');
  const focused = () => root.contains(document.activeElement) && document.activeElement;
  const upgradeHead = () => ui.root.querySelector('#upgradepanel:not(.hidden) .uphead');
  const upgradeFocus = () => document.activeElement?.closest('#upgradepanel:not(.hidden) button');
  const closeUpgrade = () => {
    const head = upgradeHead();
    if (head?.getAttribute('aria-expanded') !== 'true') return false;
    head.click();
    return true;
  };
  const toggleUpgrade = () => {
    if (call.hidden || call.disabled) return;
    const head = upgradeHead();
    if (!head) return;
    cancel();
    head.click();
  };
  const build = root.querySelector('#outposts');
  const outposts = outpostMenu(ui,build,() => {
    cancel();
    closeUpgrade();
    ui.cb.onStartCall?.();
  });
  const navigate = direction => {
    if (upgradeFocus() && upgradeHead()?.getAttribute('aria-expanded') === 'true') {
      const choices = [...ui.root.querySelectorAll('#upgradepanel .upbtn:enabled')];
      const i = choices.indexOf(document.activeElement);
      if (choices.length) choices[i < 0 ? 0 : (i + direction + choices.length) % choices.length].focus();
      return;
    }
    const enabled = [...buttons, call, build, join].filter(b => !b.hidden && !b.disabled);
    if (!enabled.length) return;
    const i = enabled.indexOf(focused());
    const next = i < 0 ? (center.disabled ? enabled[0] : center)
      : enabled[(i + direction + enabled.length) % enabled.length];
    next.focus({ preventScroll: true });
  };
  const panKey = action => {
    if (!focused() && !upgradeFocus()) return false;
    if (action === 'camera_left' || action === 'camera_up') navigate(-1);
    else if (action === 'camera_right' || action === 'camera_down') navigate(1);
    else return false;
    return true;
  };
  let previous;
  const pollPad = enabled => {
    const pad = playerPad();
    const prior = previous;
    previous = pad && readBannerPad(pad);
    if (!prior || !previous || !enabled || call.disabled || call.hidden
      || document.activeElement?.matches('input, textarea, select, [contenteditable=true]')) return;
    const pressed = key => previous[key] && !prior[key];
    if (outposts.menu.open) {
      if (pressed('cancel')) outposts.dismiss();
      else if (pressed('previous')) outposts.navigate(-1);
      else if (pressed('next')) outposts.navigate(1);
      else if (pressed('accept') && outposts.menu.contains(document.activeElement)) document.activeElement.click();
      return;
    }
    const dialog = document.querySelector('dialog[open]');
    if (dialog) {
      if (dialog === ui.conquestDeck?.score.dialog || dialog === ui.conquestDeck?.field?.menu) {
        pollFieldDialog(dialog, pressed);
      }
      return;
    }
    if (ui.guide?.waiting && !calling && !focused() && !upgradeFocus()) {
      if (pressed('cancel')) return ui.guide.dismiss();
      if (pressed('accept')) return ui.guide.accept();
    }
    if (pressed('cancel')) {
      if (closeUpgrade()) return;
      cancel();
      if (focused()) document.activeElement.blur();
    } else if (pressed('call')) {
      closeUpgrade();
      toggle(!calling);
      if (calling) center.focus({ preventScroll: true });
    } else if (pressed('upgrade')) toggleUpgrade();
    else if (pressed('next')) navigate(1);
    else if (pressed('previous')) navigate(-1);
    else if (pressed('accept')) {
      if (focused() || upgradeFocus()) document.activeElement.click();
      else navigate(1);
    }
  };
  ui.root.append(root);
  return { root, buttons, call, advise, objective, join, calling: () => calling, cancel, signal, panKey, pollPad, available,
    closeUpgrade, toggleUpgrade, outposts, recap:createRecap(root), allyCard:allyCard(ui,root) };
}

function markSpell(ui, row, key) {
  if (!key && !row.spellTile) return;
  const tile = key ? ui.root.querySelector('.spell-tile[data-spell="' + CSS.escape(key) + '"][data-state="ready"]:enabled') : null;
  if (row.spellTile !== tile) {
    row.spellTile?.classList.remove('march-spell');
    tile?.classList.add('march-spell');
    row.spellTile = tile;
  }
  const hint = row.objective.lastElementChild.firstElementChild;
  const label = tile?.querySelector('kbd:not([hidden])')?.textContent;
  const binding = label && label !== '—' ? label : '';
  if (hint.textContent !== binding) hint.textContent = binding;
  if (hint.hidden === !!binding) hint.hidden = !binding;
}

// Aiming borrows the hint line. Alarm and call instructions take priority.
// Keep the underlying note current so a click or Escape restores it at once.
export function setBannerAim(ui, text = '') {
  const row = ui.banners;
  if (!row) return;
  row.aim = text;
  const line = row.canAim && text || row.note || '';
  const invite = row.invite != null && row.canAim && !text;
  if (row.join && row.join.hidden === invite) row.join.hidden = !invite;
  if (row.objective) {
    const show = !!row.step && !line;
    if (row.objective.hidden === show) row.objective.hidden = !show;
    markSpell(ui, row, show && !invite && row.step.spell);
    const target = show ? row.step.target : null;
    if (row.highlight !== target) {
      row.highlight = target;
      for (const button of row.buttons) button.classList.toggle('suggested', Number(button.dataset.post) === target);
    }
  }
  const hide = invite || !line;
  if (row.advise.hidden !== hide) row.advise.hidden = hide;
  if (row.advise.textContent !== line) row.advise.textContent = line;
}

// Use only friendly banners for guidance. A purchase is public, but the
// rival bearer and its survival remain private outside line of sight.
function escortAdvice(game, seat, team) {
  const waves = game.conquest.orders?.waves;
  if (!waves?.length) return '';
  let current;
  for (const wave of waves) {
    if (wave.side !== team || wave.until <= game.time || (current && wave.seat !== seat)) continue;
    if (game.units.some(u => !u.dead && u.id === wave.ids[0])) current = wave;
  }
  if (!current) return '';
  const effect = current.escorted ? 'Troops gain 25% armor' : 'Stay within ' + ESCORT_DISTANCE + ' tiles for armor';
  return game.conquest.sites[current.site].name + ' · ' + effect + ' · ' + Math.ceil(current.until-game.time) + 's';
}

export function updateBanners(ui, game, seat, controlling, active = true, controls = {}) {
  const { rallyArmed:rally, attackMoveArmed:attack } = controls;
  const { sites, pings } = game.conquest;
  const { root, buttons, calling, call, cancel, available } = ui.banners ||= mount(ui, sites);
  const team = seat >> 1, hero = game.heroes[seat], ping = pings?.[team];
  const marked = calledPost(game, seat);
  const canOrder = controlling && active && !game.over;
  const guide = ui.guide?.game === game && seat === 0 && controlling ? ui.guide : null;
  const alarm = controlling && ui.conquestAlarm?.game === game && ui.conquestAlarm.until > game.time;
  // A routine tower hit should not send a new player running home from a capture.
  // Keep the warning inline. Only an actual Keep hit redirects the guided march.
  const danger = alarm && (!guide || game.time - game.hqFor(seat)?.hitT < 4);
  const combat = updateCombat(ui, game, seat, controlling, canOrder);
  if (!canOrder) cancel();
  call.hidden = !controlling;
  available(canOrder);
  const plan = controlling && hero.dead && ui.banners.returnPlan?.hero === hero ? ui.banners.returnPlan : null;
  const destination = plan && (plan.id === -2 ? 'Siege' : plan.id === -1 ? 'Defend' : sites[plan.id].name);
  ui.banners.outposts?.update(game, seat, controlling, canOrder);
  ui.banners.recap?.(hero, canOrder && !calling());
  ui.banners.allyCard?.(game, seat, controlling, canOrder);
  root.classList.toggle('watching', !controlling);
  const group = controlling ? 'Conquest orders' : 'Conquest objectives';
  if (root.getAttribute('aria-label') !== group) root.setAttribute('aria-label', group);
  let nearest = null, near = Infinity;
  for (const b of buttons) {
    const id = Number(b.dataset.post);
    const site = sites[id];
    const side = site ? site.owner : id === -1 ? team : 1 - team;
    const ours = side === team;
    let status, frac, action;
    if (site) {
      const d = Math.hypot(site.x - hero.x, site.z - hero.z);
      if (d < near) { nearest = site; near = d; }
      if (site.contested) status = 'Contested';
      else if (site.guards) status = site.guards + (site.guards === 1 ? ' guard' : ' guards');
      else if (site.claimant != null) {
        const taking = !controlling ? SIDE_NAMES[site.claimant] : site.claimant === team ? 'Taking' : side == null ? 'Rival' : 'Losing';
        status = taking + ' ' + Math.ceil(CAPTURE_SECONDS - site.progress) + 's';
      } else if (side == null) status = controlling ? 'Hold 5s' : 'Neutral';
      else {
        const owner = !controlling ? SIDE_NAMES[side] : ours ? 'Ours' : 'Foe';
        const banner = game.conquest.orders?.pending[site.id];
        status = (banner ? 'Flag' : owner) + ' ' + Math.ceil(site.waveT) + 's';
      }
      frac = site.claimant != null ? site.progress / CAPTURE_SECONDS : side == null ? 0 : 1 - site.waveT / WAVE_SECONDS;
      action = controlling ? (calling() ? 'Call ally to ' : 'Attack-move to ') + site.name
        : site.name + (site.claimant != null ? ' · Capturing' : side != null ? ' · Next wave' : '');
      const queued = game.conquest.orders?.pending[site.id];
      if (site.outpost) action += ' · ' + outpostName(site.outpost.kind);
      const kind = site.outpost?.kind || '';
      if (b.dataset.outpost !== kind) b.dataset.outpost = kind;
      b.classList.toggle('standard', !!queued);
      if (queued) action += ours ? ' · Escort your standard' : ' · Rival standard incoming';
      b.classList.toggle('ordered', controlling && hero.orderX === site.x && hero.orderZ === site.z);
    } else {
      const hp = pct(game.hqFor(2 * side));
      const underFire = alarm && ours && !danger;
      status = underFire ? 'Under fire' : hp + '%';
      frac = hp / 100;
      const label = controlling ? (ours ? (danger ? 'Defend!' : 'Defend') : 'Siege') : SIDE_NAMES[side];
      b.classList.toggle('alarm', !!alarm && ours);
      const title = b.querySelector('b');
      if (title.textContent !== label) title.textContent = label;
      action = underFire ? ui.conquestAlarm.text : !controlling ? label + ' Keep' : ours ? 'Return to your Keep' : 'Attack their Keep. Go with your waves to survive the towers.';
    }
    const planned = plan?.id === id;
    b.classList.toggle('planned', planned);
    if (hero.dead && canOrder && !calling()) {
      action = id === -1 ? 'Stay at your Keep on return' : (planned ? 'Cancel march to ' : 'On return march to ')
        + (site?.name || 'the enemy Keep');
    }
    if (rally && canOrder && !calling()) {
      action = 'Rally camp troops at ' + (site?.name || (ours ? 'your Keep' : 'the enemy Keep'));
    }
    if (calling() && id < 0) action = id === -1 ? 'Call ally to defend' : 'Call ally to siege';
    b.classList.toggle('help', controlling && id === marked?.id);
    const caption = action + ' · ' + status;
    if (b.getAttribute('aria-label') !== caption) {
      b.setAttribute('aria-label', caption);
      b.querySelector('span').textContent = status;
    }
    b.style.setProperty('--ink', ink(side, team));
    b.style.setProperty('--pct', Math.min(100, Math.ceil(frac * 100)) + '%');
  }
  const request = marked && (marked.id === -2 ? 'Siege ' : marked.id === -1 ? 'Defend ' : 'Help at ') + marked.name;
  const escort = controlling && !hero.dead && escortAdvice(game,seat,team);
  const resting = hero.spells?.mana < hero.def?.mana && atHomeKeep(game, hero, seat);
  const hurt = hero.hp > 0 && hero.hp < hero.maxHp;
  const healing = hurt && keepHealRate(game, hero, seat);
  const wait = hurt && keepHealWait(game, hero, seat);
  const banners = sites.filter(s => s.owner === team).length;
  // After a failed opening, point out the lighter South guard. Only the
  // public flag state is known here. Never imply the way is undefended.
  const south = sites[2];
  const detour = hero.heroDeaths > 0 && !marked && !ui.practiceHint
    && game.conquest.captures[team] === 0 && south.owner == null
    && !south.contested && south.claimant == null;
  const spring = near < 6 && atSpring(game, hero, seat, nearest);
  const buildHere = near < 6 && nearest.owner === team && securePost(nearest)
    && !nearest.outpost && !ownOutpost(game,seat);
  const step = guide && canOrder && !guide.waiting ? guide.next(plan, danger && ui.conquestAlarm.text) : null;
  if (guide) guide.target = guide.waiting ? 2 : step?.target ?? null;
  ui.banners.step = step;
  const ownCall = step && marked && ping.player === seat && (marked.id === step.response
    || (marked.id === step.target && (marked.id === -2 || marked.guards && hero.orderKind === 'attack')));
  if (step) {
    const { firstElementChild:title, lastElementChild:line } = ui.banners.objective;
    const detail = line.lastElementChild;
    if (title.textContent !== step.title) title.textContent = step.title;
    if (detail.textContent !== step.detail) detail.textContent = step.detail;
  }
  const note = calling() ? 'Choose Defend, Siege or a post. Repeat an ally’s call to agree.'
    : !controlling ? 'A post sends troops every ' + WAVE_SECONDS + 's. The last Keep standing wins.'
    : !canOrder ? 'Destroy the enemy Keep to win.'
    : danger && guide ? ''
    : danger ? ui.conquestAlarm.text + (hero.dead ? ' Return in ' + Math.ceil(hero.reviveT) + 's.' : '')
    : combat ? combat
    : rally ? 'Rally camp troops · Choose ground, a post or a Keep. Press Rally again to cancel.'
    : attack && !hero.dead ? 'Attack-move · Choose ground, a foe or the minimap. Esc cancels.'
    : hero.spells?.approach && !hero.dead ? 'Moving to cast ' + heroAbility(hero.def,hero.spells.approach.slot).name + ' · Esc cancels.'
    : plan && !guide ? 'Return in ' + Math.ceil(hero.reviveT) + 's · ' + destination + ' selected. Choose again to cancel.'
    : marked && ping.ack && !ownCall && ping.until - game.time > 8 ? 'Agreed · ' + request
    : marked && !ping.ack && ping.player !== seat ? 'Ally call · ' + request
    : marked && !ownCall && ping.until - game.time > 9 ? 'Called ally · ' + request
    : guide ? ''
    : hero.dead ? 'Return in ' + Math.ceil(hero.reviveT) + 's · '
      + (detour ? 'Call your ally to South Ford or choose a post to march there.' : 'Choose a post to march there on return.')
    : ui.practiceHint ? ui.practiceHint
    : ui.conquestNews?.game === game && ui.conquestNews.until > game.time ? ui.conquestNews.text
    : healing ? 'At the Keep · Recovering ' + Math.round(healing) + ' HP each second.'
    : wait > 0 ? 'At the Keep · Avoid damage for ' + Math.ceil(wait) + 's to start healing.'
    : resting && hero.spells.mana < hero.def.mana * .9 ? 'At the Keep · Recover 4% extra mana each second.'
    : escort ? escort
    : spring && (hurt || hero.spells?.mana < hero.def.mana * .98) ? ((hero.spells?.keepHealAt || 0) > game.steps
      ? 'Spring · Avoid damage for 3s to recover.' : 'Spring · Restoring health and mana inside the circle.')
    : hero.raidSeat != null ? 'Stay with your wave. The towers cover the Keep.'
    : hero.hp <= hero.maxHp * .25 ? 'Low health · Choose Defend to recover at the Keep.'
    : near < 6 && nearest.contested ? 'Clear rival heroes from the circle to capture.'
    : near < 6 && nearest.guards ? 'Defeat the guards to unlock the banner.'
    : near < 6 && nearest.claimant != null && nearest.claimant !== team ? 'Enter the ring to stop the enemy capture.'
    : near < 6 && nearest.claimant === team ? 'Hold ' + nearest.name + ' for ' + Math.ceil(CAPTURE_SECONDS - nearest.progress) + 's to earn troops.'
    : near < 6 && nearest.owner !== team ? 'Enter the ring and hold it for ' + CAPTURE_SECONDS + 's to earn troops.'
    : buildHere ? 'Open Outposts to build a Ranger camp or Spring here.'
    : banners === 3 ? 'Lead your waves to the enemy Keep. Siege sends you in.'
    : banners === 2 ? 'Choose Siege to push with your waves, or take the last post.'
    : !resting && hero.spells?.mana < hero.def?.mana * .1 ? 'Low mana · Return to your Keep to recharge faster.'
    : detour && !hero.orderKind && atHomeKeep(game,hero,seat) ? 'Try South Ford for your first wave.'
    : hero.orderKind && !banners ? 'Clear the guards. Hold the ring for 5 seconds to earn troops.'
    : !banners && south.owner == null && south.claimant == null && !south.contested
      ? 'Select South Ford above. Your hero moves and attacks on the way.'
    : !banners ? 'Select a post. Hold its ring for 5 seconds to earn troops.'
    : 'Take a second post for more troops. Destroy the enemy Keep to win.';
  // Offer help on the first march to a guarded post. Read only public
  // objectives and the player's own order. Aim, rally, drills, existing
  // pings, and calls from a teammate always take precedence.
  const ally = game.heroes[seat ^ 1];
  const march = game.time < 12 && (!guide || near > 12) && canOrder && !combat && !marked && !rally && !attack && !ui.practiceHint
    && !ally?.dead && ally?.def && hero.orderKind === 'attack' && hero.orderId == null
    && hero.hp > hero.maxHp * .25 && sites.find(s => s.guards && s.owner == null
      && s.x === hero.orderX && s.z === hero.orderZ);
  const invite = march ? march.id : !note ? step?.invite ?? null : null;
  ui.banners.invite = invite;
  if (invite != null) {
    const join = ui.banners.join;
    const text = 'Call ' + bannerName(ally.def).split(' ')[0] + ' to ' + (invite === -2 ? 'Siege' : march.name);
    if (join.textContent !== text) join.textContent = text;
    if (join.dataset.site !== String(invite)) join.dataset.site = String(invite);
  }
  ui.banners.note = note;
  ui.banners.canAim = canOrder && !hero.dead && !danger && !calling();
  setBannerAim(ui, ui.banners.aim);
}
