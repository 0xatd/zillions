import { write } from '../crown/command-banner.js';
import { canBuy, HEROES } from './heroes.js';
import { visible } from './sim.js';
import { label } from './command-input.js';
import { suggest } from './command-panels.js';

// One brief cue at a time in the gap above the action bar. An action
// taken independently retires the corresponding cue for this match.
export function guidance(q,seat) {
  const row=q('.rc-lesson'), seen=new Set();
  let current='', expires=0, next=0, lit=null;
  function used(type) {
    if (type==='attack' || type==='move') seen.add('move');
    else seen.add(type);
  }
  function clear(time) {
    if (!current) return;
    seen.add(current);
    lit?.classList.remove('rc-teaching');
    current='';
    next=time+2;
    row.hidden=true;
  }
  function update(g,busy) {
    const h=g.heroes[seat];
    const danger=h.stun>0 || h.hp<h.maxHp*.32 || g.zones.some(z=>z.kind==='danger' &&
      Math.hypot(z.x-h.x,z.z-h.z)<z.r+1);
    if (busy || danger || g.vault.open || h.treasure) return clear(g.time);
    if (current && (g.time>=expires || seen.has(current) || (h.keys>0 && current!=='carry') || (!h.keys && current==='carry'))) {
      clear(g.time);
    }
    if (current || g.time<next) return;
    const show=(id,key,text,selector)=>{
      current=id;
      expires=g.time+5;
      write(row.firstElementChild,key);
      write(row.lastElementChild,text);
      row.hidden=false;
      lit=selector?q(selector):null;
      lit?.classList.add('rc-teaching');
    };
    if (g.time<9 && !seen.has('move')) {
      show('move','Right-click','Move to the gold ring on your map. Click a foe to attack.','.rc-atlas');
    } else if (h.keys && !seen.has('carry')) {
      show('carry','Key in hand','Right-click the objective above to run home.');
    } else if (!h.keys && !seen.has('cast') && h.cd[0]===0 && g.units.some(u=>u.side!==h.side &&
        Math.hypot(u.x-h.x,u.z-h.z)<=12 && visible(g,seat,u))) {
      const s=HEROES[h.key].skills[0];
      show('cast',label('ability1'),s.aim==='self'?'Use '+s.name+' near enemies.':'Aim '+s.name+', then left-click.',
        '.rc-power');
    } else if (!seen.has('shop') && !h.keys && !h.items.length) {
      const item=suggest(h);
      if (canBuy(h,item.key)) show('shop',label('build')+' · Shop','Buy '+item.name+' for '+item.cost+' gold. '+item.detail,'.rc-shop');
    }
  }
  return {used,update};
}
