import { equipment, sigil } from '../crown/command-art.js';
import { write } from '../crown/command-banner.js';
import { HEROES, ITEMS, item, quote, sellPrice, canBuy } from './heroes.js';
import { face } from './command-art.js';

export const gear=item;
export const usage=item=>item.consumable ? 'Single use' : item.active ? 'Activate · '+item.cooldown+'s' : 'Passive';

export function suggest(h) {
  const available=ITEMS.filter(i=>!i.consumable && canBuy(h,i.key));
  const first=({turtle:'brooch',axe:'brooch',lina:'amber',vesper:'amber'})[h.key] || 'thorn';
  return available.find(i=>i.recipe?.some(k=>h.items.includes(k)))
    || available.find(i=>i.key===first) || available[0] || gear(first);
}

const closeButton=`<button data-close aria-label="Close panel">${sigil('cross')}</button>`;
export function panels() {
  return `<section id="uk-shop" class="uk-panel uk-shop rc-panel" aria-label="Field shop" hidden>
    <header><div><h2>Field shop</h2><span>Battle continues</span></div>
      <strong>${sigil('coin')}<b></b></strong>${closeButton}</header>
    <div class="uk-stock">${ITEMS.map(i=>`<button data-choose="${i.key}">${equipment(i.key)}
      <span>${i.name}<b></b></span></button>`).join('')}</div>
    <div class="uk-info" aria-live="polite"><strong></strong><p></p><span></span></div>
    <button class="rc-gold" data-trade></button>
    <small>Select an item in your pack to sell it.</small>
  </section>
  <section id="uk-scores" class="uk-panel uk-scores rc-panel" aria-label="Scoreboard" hidden>
    <header><h2>Scoreboard</h2>${closeButton}</header>
    <div class="uk-roster"></div>
    <p>Hero kills / deaths / assists · monsters slain · gold earned</p>
  </section>`;
}

// Both side panels leave the field playable. Never optimistically modify
// gold or inventory. An online order may not resolve on the current tick.
export function trading(root,send) {
  const q=s=>root.querySelector('.uk-shop '+s);
  const cards=[...root.querySelectorAll('[data-choose]')];
  const buy=q('[data-trade]'), wallet=q('header b');
  const name=q('.uk-info strong'), desc=q('.uk-info p'), ingredients=q('.uk-info span');
  let focus=null,sale=null,last='',blockedUntil=0;
  function select(i,slot=null) {
    focus=i;
    sale=slot;
    last='';
  }
  function update(h,time) {
    if (!focus) select(suggest(h));
    // A pending sale or a consumed item may have shifted every slot.
    if (sale!==null && h.items[sale]!==focus.key) select(focus);
    const pending=blockedUntil>time;
    const stamp=[h.gold,h.items.join(','),pending].join('-');
    if (last===stamp) return;
    last=stamp;
    write(wallet,h.gold);
    cards.forEach((el,n)=>{
      const item=ITEMS[n], own=!item.consumable && h.items.includes(item.key);
      const {price,reason}=quote(h,item.key);
      el.setAttribute('aria-pressed',sale===null && focus===item);
      el.classList.toggle('uk-affordable',!reason);
      write(el.querySelector('b'),own ? 'Owned' : price+' gold');
    });
    const {price:cost,consumes,reason}=quote(h,focus.key);
    const parts=focus.recipe?.map(key=>gear(key).name+(h.items.includes(key)?' ✓':''));
    const builds=ITEMS.filter(i=>i.recipe?.includes(focus.key)).map(i=>i.name);
    write(name,focus.name+' · '+usage(focus));
    write(desc,focus.detail);
    write(ingredients,consumes.length ? 'Uses '+consumes.map(n=>gear(h.items[n]).name).join(' + ')+' · '+(focus.cost-cost)+' credit' :
      parts ? 'Combines '+parts.join(' + ') :
      builds.length?'Upgrades to '+builds.join(' or '):'');
    buy.disabled=pending || (sale===null && !!reason);
    write(buy,pending ? 'Trading…' : sale!==null ? 'Sell for '+sellPrice(focus.key)+' gold' :
      reason || 'Buy · '+cost+' gold');
  }
  function trade(h,time) {
    if (time<blockedUntil || !focus) return;
    if (sale!==null && h.items[sale]!==focus.key) return;
    if (sale===null && !canBuy(h,focus.key)) return;
    if (send(sale===null ? {type:'buy',key:focus.key} : {type:'sell',slot:sale})!==false) {
      blockedUntil=time+.35;
      select(focus);
    }
  }
  return {select,update,trade};
}

export function scoreboard(node,seat) {
  const sides=['Dawn','Dusk'];
  let last='';
  return g=>{
    const h=g.heroes[seat];
    const stamp=g.heroes.map(u=>[u.key,u.level,u.kills,u.deaths,u.assists,u.monsters,u.banked,u.goldEarned]).join('|')+'|'+g.bots;
    if (last===stamp) return;
    last=stamp;
    node.innerHTML=[h.side,1-h.side].map(side=>`
      <section class="${side===h.side?'uk-us':'uk-them'}">
        <h3>${sides[side]} ${side===h.side?'· Your team':''}</h3>
        <div class="uk-score"><span>Hero</span><span>K / D / A</span><span>Mobs</span><span>Gold</span></div>
        ${g.heroes.filter(u=>u.side===side).map(u=>`
          <div class="uk-score">
            <span><i class="rc-face">${face(u.key)}</i>
              <span>${HEROES[u.key].name}${u===h?' · You':g.bots[u.seat]?' · Bot':''}
                <small>Lv ${u.level} · ${u.banked} banked</small>
              </span>
            </span><span>${u.kills} / ${u.deaths} / ${u.assists}</span><span>${u.monsters}</span><span>${u.goldEarned}</span>
          </div>`).join('')}
      </section>`).join('');
  };
}
