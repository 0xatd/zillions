import { fieldOrderBlock, FIELD_COST, ORDER_RECOVERY, RESERVE_TIME, BANNER_TIME, ESCORT_DISTANCE, PENDING_TIME } from './field-orders.js';

const set = (node, text) => { if (node.textContent !== text) node.textContent = text; };

function mountOrderMenu(ui, sites) {
  const menu = document.createElement('dialog');
  menu.id = 'war-orders';
  menu.setAttribute('aria-labelledby','orders-title');
  menu.innerHTML = `<header><h2 id="orders-title">War orders</h2>
    <button type="button" aria-label="Close orders" autofocus>×</button></header>
    <p class="cost"></p>
    <section><b>Escort a wave</b>
      <p>Your next wave gains a standard-bearer. Keep either hero within ${ESCORT_DISTANCE} tiles to give nearby troops 25% armor for up to ${BANNER_TIME}s.</p>
      <div class="posts"></div>
      <small>Full refund if you lose the post or wait ${PENDING_TIME}s without a wave.</small>
    </section>
    <button type="button" class="defend"><b>Defend the Keep</b><span></span>
      <small>Call three guards to your Keep for ${RESERVE_TIME}s.</small></button>
    <button type="button" class="repair" hidden></button>`;
  const close = () => menu.close();
  menu.querySelector('header button').onclick = close;
  menu.onclick = event => {
    if (event.target !== menu) return;
    const rect = menu.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right
      || event.clientY < rect.top || event.clientY > rect.bottom) close();
  };
  const repair = menu.querySelector('.repair'), cost = menu.querySelector('.cost');
  const choices = [null,...sites].map(site => {
    const id = site?.id ?? -1;
    const btn = site ? document.createElement('button') : menu.querySelector('.defend');
    if (site) {
      btn.type = 'button';
      btn.innerHTML = '<b></b><span></span>';
      set(btn.firstChild,site.name);
      menu.querySelector('.posts').append(btn);
    }
    btn.dataset.site = String(id);
    btn.onclick = () => {
      if (!menu.open || btn.disabled) return;
      close();
      ui.cb.onFieldOrder(id);
    };
    return { id, btn, line: btn.querySelector('span') };
  });
  ui.root.append(menu);
  const refresh = (game, seat, plot, offer) => {
    set(cost, FIELD_COST + ' gold per order · ' + ORDER_RECOVERY + 's cooldown · You have ' + Math.floor(game.goldFor(seat)));
    for (const { id, btn, line } of choices) {
      const reason = fieldOrderBlock(game, seat, id);
      btn.disabled = !!reason;
      const site = game.conquest.sites[id];
      set(line, reason || (site ? 'Wave in ' + Math.ceil(site.waveT) + 's' : 'Send now'));
    }
    repair.hidden = offer?.mode !== 'repair';
    if (!repair.hidden) {
      set(repair, 'Repair camp · ' + offer.cost + ' gold');
      repair.disabled = game.goldFor(seat) < offer.cost;
      repair.onclick = () => { close(); ui.cb.onBranch(plot.id,offer.key); };
    }
  };
  return { menu, refresh };
}

// One fixed slot after training. A damaged camp adds a repair option inside
// this menu so a finger coming down on Orders never spends gold on repairs.
export function updateOrderMenu(ui, game, seat, enabled, plot, offer) {
  const deck = ui.conquestDeck, { camp } = deck;
  const available = plot.tier >= 2 && !plot.work && !plot.ruined;
  if (!available) {
    if (deck.field?.menu.open) deck.field.menu.close();
    camp.removeAttribute('aria-haspopup');
    return false;
  }
  const { menu, refresh } = deck.field ??= mountOrderMenu(ui,game.conquest.sites);
  const orders = game.conquest.orders;
  const wait = Math.ceil((orders?.ready[seat] || 0) - game.time);
  const queued = orders?.pending.findIndex(p => p?.seat === seat);
  const post = game.conquest.sites[queued];
  const held = post && (post.contested || post.claimant != null);
  const title = held ? 'Wave held · refund in ' + Math.ceil(orders.pending[queued].until - game.time) + 's'
    : post ? 'Escort ' + post.name + ' · ' + Math.ceil(post.waveT) + 's'
    : wait > 0 ? 'War orders · ' + wait + 's' : 'War orders · ' + FIELD_COST + ' gold';
  set(camp, title);
  if (camp.dataset.action !== 'orders' || deck.field.plot !== plot) {
    deck.field.plot = plot;
    camp.dataset.action = 'orders';
    camp.setAttribute('aria-haspopup','dialog');
    camp.title = 'Escort a post wave or defend your Keep.';
    camp.onclick = () => {
      if (camp.disabled || menu.open) return;
      refresh(game,seat,plot,game.plotOffers(plot)[0]);
      menu.showModal();
    };
  }
  camp.disabled = !enabled || !!game.heroes[seat].dead;
  if (camp.disabled && menu.open) menu.close();
  if (menu.open) refresh(game,seat,plot,offer);
  return true;
}
