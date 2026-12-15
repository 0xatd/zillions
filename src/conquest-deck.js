import { conquestReport, scoreTable } from './conquest-results.js';
import { updateOrderMenu } from './field-order-menu.js';
import { formatTime } from './utils.js';

// The top bar survives a rematch. Keep its button stable, but start each
// guided match with just the hero controls. Neither view changes orders.
function learningBar(ui) {
  if (!ui.learningBar) {
    const bar = ui.root.querySelector('#topbar');
    const posts = document.createElement('span');
    posts.id = 'hud-posts';
    posts.title = 'Each post your team holds sends more troops to attack the enemy Keep.';
    bar.prepend(posts);
    const toggle = document.createElement('button');
    toggle.id = 'hud-detail-toggle';
    toggle.className = 'tbtn';
    toggle.type = 'button';
    toggle.setAttribute('aria-controls','command-deck');
    bar.querySelector('#b-menu').before(toggle);
    const expand = open => {
      toggle.setAttribute('aria-expanded',String(open));
      toggle.textContent = open ? 'Hero view' : 'Full controls';
      toggle.title = open ? 'Focus on your hero and spells' : 'Show army orders, scores, hero stats and settings';
    };
    toggle.onclick = () => expand(toggle.getAttribute('aria-expanded') !== 'true');
    ui.learningBar = { posts, expand };
  }
  ui.learningBar.expand(false);
  return ui.learningBar;
}

// The picker head still opens the complete list from keyboard or pad.
// A direct button is offered only when the picker has exactly one legal
// choice. Delegate to that same button so a shortcut never buys a rank.
export function guideUpgrade(head, available, legacy, points) {
  const keys = head.querySelector('.upkeys');
  if (available.length > 1) {
    const title = legacy ? 'Upgrade your hero' : 'Upgrade a spell';
    head.replaceChildren(title + (points > 1 ? ' · ' + points + ' points' : ''), keys);
    return;
  }
  const { choice, button } = available[0];
  const direct = document.createElement('button');
  direct.type = 'button';
  direct.className = 'direct-upgrade';
  direct.textContent = 'Upgrade ' + choice.name;
  direct.title = button.title;
  if (choice.gains[0]) {
    const gain = document.createElement('small');
    gain.textContent = choice.gains[0];
    direct.append(gain);
  }
  direct.onclick = () => button.click();
  head.before(direct);
  head.replaceChildren('All upgrades', keys);
}

function liveScore(ui, escape) {
  const dialog = document.createElement('dialog');
  dialog.id = 'field-scoreboard';
  dialog.setAttribute('aria-label','Battle scores');
  dialog.innerHTML = '<header><h2>Briarford</h2><time></time><button type="button" aria-label="Close scores">×</button></header><section></section>';
  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
  ui.root.append(dialog);
  let previous;
  function refresh(game, seat, clock) {
    const {teams, watching} = conquestReport(game,seat);
    const html = scoreTable(teams,watching,escape,true);
    if (previous !== html) dialog.querySelector('section').innerHTML = previous = html;
    dialog.querySelector('time').textContent = clock;
  }
  return { dialog, refresh };
}

// Keep commands anchored. A new wave, point or coin should never replace
// a button under a player's finger.
export function updateConquestDeck(ui, game, seat, enabled, escape, active = true) {
  const hero = game.heroes[seat], team = seat >> 1;
  if (!hero) return;
  if (!ui.conquestDeck) {
    const stats = document.createElement('section');
    stats.className = 'field-score';
    stats.innerHTML = '<time></time><small title="Kills / Deaths / Assists">K / D / A</small><strong></strong><button type="button"></button>';
    const pack = stats.querySelector('button');
    const score = liveScore(ui, escape);
    pack.onclick = () => {
      const deck = ui.conquestDeck;
      if (deck.hasGear) { ui._battlePanel = {mode:'items'}; return; }
      if (!deck.game || deck.game.over) return;
      score.refresh(deck.game, deck.viewer, deck.time.textContent);
      score.dialog.showModal();
    };
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'army-small';
    more.textContent = 'Army';
    more.setAttribute('aria-controls','command-orders');
    more.setAttribute('aria-expanded','false');
    more.onclick = () => {
      const open = more.getAttribute('aria-expanded') !== 'true';
      more.setAttribute('aria-expanded',String(open));
      more.textContent = open ? 'Close' : 'Army';
    };
    stats.append(more);
    const orders = document.createElement('div');
    orders.className = 'camp-order';
    orders.innerHTML = '<span></span><button type="button"></button>';
    ui.root.querySelector('#command-orders').append(orders);
    ui.root.querySelector('.hud-inventory').after(stats);
    ui.conquestDeck = { score, stats, time: stats.querySelector('time'), tally: stats.querySelector('strong'), pack,
      orders, camp: orders.querySelector('button'), forces: orders.querySelector('span') };
  }
  const { time, tally, pack, camp, forces } = ui.conquestDeck;
  const set = (el,text) => { if (el.textContent !== text) el.textContent = text; };
  const deck = ui.conquestDeck, clock = formatTime(Math.floor(game.time));
  if ((!deck.learning || deck.game !== game) && ui.root.classList.contains('learning-conquest')) {
    deck.learning = learningBar(ui);
  }
  deck.game = game;
  deck.viewer = enabled === false ? -1 : seat;
  if (deck.score.dialog.open && clock !== time.textContent) deck.score.refresh(game, deck.viewer, clock);
  set(time, clock);
  set(tally, [hero.heroKills, hero.heroDeaths, hero.heroAssists].join(' / '));
  const summary = hero.heroKills+' kills, '+hero.heroDeaths+' deaths, '+hero.heroAssists+' assists';
  if (tally.getAttribute('aria-label') !== summary) tally.setAttribute('aria-label', summary);
  const gear = (hero.pack?.length || 0) + (hero.items?.length || 0);
  deck.hasGear = !!gear;
  set(pack, gear ? 'Gear ' + gear : 'Scores');
  const posts = game.conquest.sites.filter(site => site.owner === team).length;
  if (deck.learning) set(deck.learning.posts, 'Posts held ' + posts + '/' + game.conquest.sites.length);
  const troops = game.conquest.reinforcements[team];
  set(forces, posts + '/3 posts · +' + troops + ' troops');
  const plot = game.plots.find(p => p.ownerSeat === seat && p.kind === 'camp_militia');
  if (!plot) return;
  const offer = game.plotOffers(plot)[0];
  if (updateOrderMenu(ui, game, seat, enabled && active && ui.overlayHidden(), plot, offer)) return;
  const action = offer?.mode === 'upgrade' ? 'Train +1 per wave' : offer?.mode === 'repair' ? 'Repair camp' : 'Rebuild camp';
  const price = offer ? ' · ' + offer.cost + ' gold' : '';
  const working = plot.work ? 'Camp · ' + Math.ceil(plot.work.left) + 's' : 'Camp · 2 troops per wave';
  set(camp, offer ? action + price : working);
  const hint = 'Home camp sends ' + plot.tier + ' every 21s. Each post sends its own troops.';
  if (camp.title !== hint) camp.title = hint;
  const disabled = !enabled || !active || !!hero.dead || !offer || game.goldFor(seat) < offer.cost;
  if (camp.disabled !== disabled) camp.disabled = disabled;
  if (offer && (camp.dataset.action !== offer.key || camp.dataset.plot !== String(plot.id))) {
    camp.dataset.action = offer.key;
    camp.dataset.plot = String(plot.id);
    camp.onclick = () => ui.cb.onBranch(plot.id, offer.key);
  }
}
