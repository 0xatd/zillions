import { stance } from '../crown/command-field.js';
import { equipment, sigil } from '../crown/command-art.js';
import { bar, percent, write } from '../crown/command-banner.js';
import { HEROES } from './heroes.js';
import { face, icon } from './command-art.js';
import { skill, cooldown, label, keyForSlot } from './command-input.js';
import { gear, usage } from './command-panels.js';

export function deck() {
  return `<div class="rc-lower">
    <div class="rc-fallen" hidden><strong></strong><span></span></div>
    <div class="rc-lesson" role="status" hidden><strong></strong><span></span></div>
    <div class="rc-aim" hidden><strong></strong><button aria-label="Cancel aim">${sigil('cross')}</button></div>
    <button class="rc-return" hidden>${sigil('focus')}<span></span></button>
    <div class="rc-deck rc-panel">
      <button class="rc-hero" aria-label="Follow hero">
        <span class="rc-face"><b></b></span>
        <span class="rc-vitals">
          <span class="rc-name"><strong></strong><span></span></span>
          <span class="rc-track rc-health"><i></i><b></b></span>
          <span class="rc-track rc-mana"><i></i><b></b></span>
          <span class="rc-track rc-xp"><i></i></span>
        </span>
      </button>
      <div class="rc-powers">${[0,1,2,3,4].map(n=>`
        <button class="rc-power" data-skill="${n}"><i></i><kbd></kbd><b></b><small></small></button>`).join('')}</div>
      <div class="rc-pack"></div>
      <button class="rc-shop" aria-expanded="false" aria-controls="uk-shop">${equipment('coins')}<span>Shop <kbd></kbd></span><b></b></button>
    </div>
  </div>`;
}

export function carry(h) {
  return h.treasure ? 'Treasure' : h.keys===1 ? '1 key' : h.keys ? h.keys+' keys' : '';
}

export function labelButton(el,text) {
  if (el.getAttribute('aria-label')!==text) el.setAttribute('aria-label',text);
}

const readyText=cd=>cd<=0?'':cd<1?cd.toFixed(1):Math.ceil(cd);
export function binder(root) {
  const q=s=>root.querySelector(s);
  const follow=q('.rc-hero'), store=q('.rc-shop');
  const portrait=q('.rc-hero .rc-face'), heroName=q('.rc-name strong'), status=q('.rc-name span');
  const countdown=q('.rc-fallen'), aim=q('.rc-aim'), back=q('.rc-return');
  const gold=q('.rc-shop b'), inventory=q('.rc-pack'), layer=q('.rc-hud');
  const powers=[...root.querySelectorAll('.rc-power')].map(el=>({
    el, image:el.querySelector('i'), hotkey:el.querySelector('kbd'), badge:el.querySelector('b'), title:el.querySelector('small'),
  }));
  const meters=['health','mana','xp'].map(key=>({fill:q('.rc-'+key+' i'),text:q('.rc-'+key+' b')}));
  let key='',stamp='',slots=[];
  function setup(h) {
    key=h.key;
    portrait.innerHTML=face(key)+'<b></b>';
    write(heroName,h.name);
    write(q('.rc-shop kbd'),label('build'));
    powers.forEach(({image,hotkey,title},n)=>{
      const spell=skill(h,n);
      image.innerHTML=icon(key,n);
      write(hotkey,label(n===4?'dodge':'ability'+(n+1)));
      write(title,spell.name);
    });
  }
  return (h,arm,followIn,killer,shop)=>{
    if (h.key!==key) setup(h);
    const dead=h.hp<=0;
    write(portrait.lastElementChild,h.level);
    write(status,dead?'Fallen':h.stun>0?'Stunned':carry(h) || stance(h) || (h.hidden?'Hidden':h.shield>0?'+'+Math.ceil(h.shield)+' shield':
      h.kills+' / '+h.deaths+' / '+h.assists));
    layer.classList.toggle('rc-wounded',!dead && h.hp<h.maxHp*.25);
    layer.classList.toggle('rc-aiming',!!arm);
    bar(meters[0].fill,h.hp,h.maxHp);
    bar(meters[1].fill,h.mana,h.maxMana);
    bar(meters[2].fill,h.nextXp?h.xp:1,h.nextXp || 1);
    write(meters[0].text,Math.ceil(h.hp)+' / '+h.maxHp);
    write(meters[1].text,Math.floor(h.mana)+' / '+h.maxMana);
    labelButton(follow,'Follow '+h.name+' · Level '+h.level+' · Health '+meters[0].text.textContent+
      ' · Mana '+meters[1].text.textContent);
    powers.forEach(({el,badge,hotkey},i)=>{
      const spell=skill(h,i), cd=cooldown(h,i);
      const locked=h.level<spell.level;
      el.classList.toggle('rc-locked',locked || dead);
      el.classList.toggle('rc-dry',!locked && h.mana<spell.mana);
      el.classList.toggle('rc-armed',arm?.slot===i);
      const fill=percent(cd,spell.cooldown);
      if (el.style.getPropertyValue('--left')!==fill) el.style.setProperty('--left',fill);
      write(badge,locked?'Lv '+spell.level:readyText(cd));
      const state=locked?'Unlocks at level '+spell.level:dead?'Fallen':cd>0?Math.ceil(cd)+'s cooldown':
        h.mana<spell.mana?'Not enough mana':arm?.slot===i?'Aiming':'Ready';
      labelButton(el,spell.name+' · '+hotkey.textContent+' · '+state);
    });
    write(gold,h.gold);
    labelButton(store,'Field shop · '+h.gold+' gold · '+label('build'));
    if (stamp!==h.items.join(',') || !slots.length) {
      stamp=h.items.join(',');
      inventory.innerHTML=Array.from({length:6},(_,n)=>{
        const item=gear(h.items[n]);
        return item ? `<button class="${item.active?'rc-active':''}" data-slot="${n}" aria-label="${item.name}">
          ${equipment(item.key)}<kbd></kbd><b></b></button>` :
          '<button disabled aria-label="Empty pack slot"></button>';
      }).join('');
      slots=[...inventory.querySelectorAll('[data-slot]')].map((el,n)=>{
        if (gear(h.items[n]).active) write(el.querySelector('kbd'),keyForSlot(n));
        return el.querySelector('b');
      });
    }
    slots.forEach((b,n)=>write(b,readyText(h.itemCd[h.items[n]] || 0)));
    countdown.hidden=!dead || !!arm;
    if (dead) {
      write(countdown.firstElementChild,(killer || h.name+' fell')+' · Return in '+Math.ceil(h.respawn)+'s');
      write(countdown.lastElementChild,shop?'Choose your gear':'Shop while you wait · '+label('build'));
    }
    aim.hidden=!arm;
    if (arm) write(aim.firstElementChild,arm.type==='ping' ? 'Signal your partner · Click the field or map' :
      arm.type==='attack' ? 'Click a foe to focus or ground to attack-move' : arm.spell.name+' · Left-click to cast');
    back.hidden=!followIn || dead || !!arm;
    if (!back.hidden) write(back.lastElementChild,'Follow '+h.name+' · '+label('camera_center')+' · Auto in '+followIn+'s');
  };
}

// Keep tactical descriptions out of the command strip until requested.
export function describe(button,g,seat,shop) {
  const h=g.heroes[seat], friend=g.heroes[seat^1];
  if (button.hasAttribute('data-skill')) {
    const n=Number(button.dataset.skill), s=skill(h,n);
    const action=h.level<s.level?'Unlocks at level '+s.level:s.aim==='self'?'Instant':'Aim, then left-click';
    const stats=n===4 ? (h.treasure?'Shorter roll while carrying treasure.':'') :
      h.power>1 ? 'Base values shown · Spell power '+Math.round(h.power*100)+'%' : '';
    return [s.name,s.detail,action+' · '+s.cooldown+'s cooldown'+(s.mana?' · '+s.mana+' mana':'')+(stats?'\n'+stats:'')];
  }
  if (button.hasAttribute('data-slot')) {
    const slot=Number(button.dataset.slot), i=gear(h.items[slot]);
    if (!i) return;
    const hint=shop || !i.active ? 'Click to inspect or sell' : 'Click to use';
    return [i.name,i.detail,usage(i)+' · '+hint];
  }
  if (button.matches('.rc-hero')) {
    const xp=h.nextXp ? h.xp+' / '+h.nextXp+' XP' : 'Max level';
    return [h.name+' · '+HEROES[h.key].role,HEROES[h.key].passive,
      h.damage+' attack · '+h.range+' range · '+xp+'\nFollow hero · '+label('camera_center')];
  }
  if (button.matches('.rc-ally')) return [friend.name+' · '+HEROES[friend.key].role,
    HEROES[friend.key].passive,'Follow your partner · '+label('camera_ally')];
  if (button.matches('.rc-shop')) return ['Field shop','Buy equipment anywhere. Use active items from your pack.',
    'The battle continues while you shop.'];
  if (button.matches('.uk-call')) return ['Signal your partner','Call for help at a location. Your ally can see the signal on the map.',
    'Shift+click on the map or field'];
  if (button.matches('.rc-goal,.uk-watch,.uk-ping')) {
    const what=button.matches('.uk-watch') ? 'Next key · Dotted ring' : button.matches('.uk-ping') ? 'Team signal' : 'Current objective';
    return [what,'Click to look, right-click to move, or Shift-click to signal your partner.',
      label('camera_center')+' to follow '+h.name];
  }
  if (button.matches('.uk-bank')) return ['Scoreboard · '+(h.side?'Dusk':'Dawn'),'Bank three keys for +25% damage to the Warden. Either side can seize the treasure.',
    label('character_sheet')+' to inspect both teams'];
}
