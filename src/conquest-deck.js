import { updateOrderMenu } from './field-order-menu.js';
import { formatTime } from './utils.js';

// Keep commands anchored. A new wave, point or coin should never replace
// a button under a player's finger.
export function updateConquestDeck(ui, game, seat, enabled) {
  const hero = game.heroes[seat], team = seat >> 1;
  if (!hero) return;
  if (!ui.conquestDeck) {
    const stats = document.createElement('section');
    stats.className = 'field-score';
    stats.innerHTML = '<time></time><small title="Kills / Deaths / Assists">K / D / A</small><strong></strong><button type="button"></button>';
    const pack = stats.querySelector('button');
    pack.onclick = () => { ui._battlePanel = {mode:'items'}; };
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
    ui.conquestDeck = { stats, time: stats.querySelector('time'), tally: stats.querySelector('strong'), pack,
      orders, camp: orders.querySelector('button'), forces: orders.querySelector('span') };
  }
  const { time, tally, pack, camp, forces } = ui.conquestDeck;
  const set = (el,text) => { if (el.textContent !== text) el.textContent = text; };
  set(time, formatTime(Math.floor(game.time)));
  set(tally, [hero.heroKills, hero.heroDeaths, hero.heroAssists].join(' / '));
  tally.setAttribute('aria-label', hero.heroKills+' kills, '+hero.heroDeaths+' deaths, '+hero.heroAssists+' assists');
  set(pack, 'Gear ' + ((hero.pack?.length || 0) + (hero.items?.length || 0)));
  const posts = game.conquest.sites.filter(site => site.owner === team).length;
  const troops = game.conquest.reinforcements[team];
  set(forces, posts + '/3 posts · +' + troops + ' troops');
  const plot = game.plots.find(p => p.ownerSeat === seat && p.kind === 'camp_militia');
  if (!plot) return;
  const offer = game.plotOffers(plot)[0];
  if (updateOrderMenu(ui, game, seat, enabled, plot, offer)) return;
  const action = offer?.mode === 'upgrade' ? 'Train +1 per wave' : offer?.mode === 'repair' ? 'Repair camp' : 'Rebuild camp';
  const price = offer ? ' · ' + offer.cost + ' gold' : '';
  const working = plot.work ? 'Camp · ' + Math.ceil(plot.work.left) + 's' : 'Camp · 2 troops per wave';
  set(camp, offer ? action + price : working);
  const hint = 'Home camp sends ' + plot.tier + ' every 21s. Each post sends its own troops.';
  if (camp.title !== hint) camp.title = hint;
  camp.disabled = !enabled || !!hero.dead || !offer || game.goldFor(seat) < offer.cost;
  if (offer && (camp.dataset.action !== offer.key || camp.dataset.plot !== String(plot.id))) {
    camp.dataset.action = offer.key;
    camp.dataset.plot = String(plot.id);
    camp.onclick = () => ui.cb.onBranch(plot.id, offer.key);
  }
}
