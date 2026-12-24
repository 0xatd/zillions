import { ITEMS, getPrice } from './sim.js';
import { equipment, sigil } from './command-art.js';

const entry = new Map(ITEMS.map(i => [i.key,i]));
export const gear = key => entry.get(key);
const typeOf = item => item.consumable ? 'Single use' : item.active ? 'Activate' : 'Passive';
export const gearTip = item => typeOf(item) + (item.cooldown ? ' · ' + item.cooldown + 's cooldown' : '');

// Item strings and keys are shipped static content. No save, input or player
// text becomes markup. Only the simulation decrements the purse or trades gear.
export function market(dialog,game,send,initial) {
  const hero = game.hero;
  const footnote = game.coast ? 'Gold and gear carry over at dawn.' : game.mission.room==='gate' ? 'Items carry over. Spend your gold before the siege ends.' :
    game.mission.kind==='delve' ? 'Keep your gold and gear between dungeon rooms.' : 'Gold and gear last for this battle.';
  const categories = [
    ['Supplies',ITEMS.filter(i => i.consumable)],
    ['Equipment',ITEMS.filter(i => !i.consumable && !i.recipe)],
    ['Upgrades',ITEMS.filter(i => i.recipe)],
  ];
  dialog.innerHTML = `
    <div class="rc-shop-head">
      <div><small>Battle paused</small><h2 id="rc-shop-title">Field shop</h2></div>
      <div class="rc-cash">${equipment('coins')}<b></b> gold</div>
      <button type="button" aria-label="Back to battle" data-close>${sigil('cross')}</button>
    </div>
    <div class="rc-shop-body">
      <div class="rc-goods">
        ${categories.map(([label,items])=>`<section>
          <h3>${label}</h3>
          <div>${items.map(i=>`<button type="button" data-choose="${i.key}">
            ${equipment(i.key)}<span>${i.name}<small></small></span></button>`).join('')}
          </div></section>`).join('')}
        <section><h3>Your pack</h3><div class="rc-shop-pack"></div></section>
      </div>
      <div class="rc-feature">
        <div class="rc-inspect"></div>
        <div class="rc-need"></div>
        <div role="status" class="rc-receipt"></div>
        <button type="button" class="rc-gold" data-trade></button>
        <p class="rc-footnote">${footnote}</p>
      </div>
    </div>`;
  const q = s => dialog.querySelector(s);
  const pack = q('.rc-shop-pack'), pane = q('.rc-inspect'), trade = q('[data-trade]');
  const receipt = q('.rc-receipt');
  const cards = [...dialog.querySelectorAll('[data-choose]')];
  function defaultItem() {
    if (hero.hp>0 && hero.hp < hero.maxHp*.5 && !hero.items.includes('tonic')) return gear('tonic');
    // Lead with an affordable recipe when the player already has parts.
    // Otherwise offer a component instead of suggesting an owned item.
    const recipes=ITEMS.filter(i=>i.recipe && !hero.items.includes(i.key))
      .map(i=>({item:i,...getPrice(game,i.key)}))
      .filter(r=>r.consumes.length)
      .sort((a,b)=>a.price-b.price);
    const combine=recipes.find(r=>!r.reason);
    if (combine) return combine.item;
    if (recipes.length) {
      const next=recipes[0].item;
      const part=next.recipe.find(key=>!hero.items.includes(key));
      return part ? gear(part) : next;
    }
    const starter=gear(hero.key==='turtle' ? 'brooch' : 'thorn');
    return hero.items.includes(starter.key) ? gear('tonic') : starter;
  }
  let selected = initial, item = gear(hero.items[selected]) || defaultItem();
  function inspect() {
    pane.scrollTop = 0;
    const here = selected != null;
    for (const button of cards) button.setAttribute('aria-pressed', !here && button.dataset.choose === item.key);
    for (const button of pack.querySelectorAll('[data-owned]')) button.setAttribute('aria-pressed', Number(button.dataset.owned) === selected);
    const { price,reason,consumes } = getPrice(game,item.key);
    const credit = item.cost - price;
    const sale = Math.floor(item.cost * .6);
    const parts = item.recipe?.map(key => `<button type="button" data-part="${key}">${equipment(key)}${gear(key).name}
      <b>${hero.items.includes(key) ? 'Owned' : gear(key).cost + ' gold'}</b></button>`).join('');
    const builds = ITEMS.filter(i => i.recipe?.includes(item.key)).map(i =>
      `<button type="button" data-part="${i.key}">${equipment(i.key)}${i.name}</button>`).join('');
    pane.innerHTML = `<div class="rc-product">${equipment(item.key)}<div><small>${gearTip(item)}</small><h3>${item.name}</h3></div></div>
      <p>${item.detail}</p>
      ${here ? '<p>In slot ' + (selected+1) + ' · Sell for ' + sale + ' gold</p>' :
        (parts ? '<h4>Recipe · ' + item.cost + ' gold</h4>' + parts +
        '<p class="rc-credit">' + (consumes.length ? 'Uses owned parts. You save ' + credit + ' gold.' : 'Buy directly or collect the parts first.') + '</p>' : '')}
      ${builds ? '<h4>Builds into</h4>' + builds : ''}`;
    q('.rc-need').textContent = here || receipt.textContent ? '' : reason;
    trade.disabled = !here && !!reason;
    trade.textContent = here ? 'Sell · +' + sale + ' gold' : (credit ? 'Combine' : 'Buy') + ' · ' + price + ' gold';
  }
  function refresh() {
    q('.rc-cash b').textContent = Math.floor(hero.gold);
    for (const card of cards) {
      const i = gear(card.dataset.choose), state = getPrice(game,i.key);
      const owned = !i.consumable && hero.items.includes(i.key);
      card.classList.toggle('rc-poor',!!state.reason && !owned);
      card.querySelector('small').textContent = owned ? 'Equipped' : state.price + ' gold';
    }
    pack.innerHTML = Array.from({length:6},(_,ix) => {
      const i = gear(hero.items[ix]);
      return i ? `<button type="button" data-owned="${ix}" aria-label="Inspect slot ${ix+1}, ${i.name}">${equipment(i.key)}</button>`
        : '<span aria-hidden="true">' + (ix+1) + '</span>';
    }).join('');
    inspect();
  }
  refresh();
  return button => {
    const key = button.dataset.choose || button.dataset.part;
    receipt.textContent = '';
    if (key || button.dataset.owned != null) {
      selected = key ? null : Number(button.dataset.owned);
      item = gear(key || hero.items[selected]);
      inspect();
      if (button.dataset.part) cards.find(b=>b.dataset.choose===key)?.focus({preventScroll:true});
    } else if (button === trade) {
      const selling = selected != null;
      const ok = send(selling ? { type:'sell',slot:selected } : { type:'buy',key:item.key });
      if (!ok) { receipt.textContent = game.notice || 'Could not trade.'; return; }
      receipt.textContent = item.name + (selling ? ' sold' : item.active ? ' ready in slot ' + hero.items.length : ' equipped');
      selected = null;
      refresh();
    }
  };
}
