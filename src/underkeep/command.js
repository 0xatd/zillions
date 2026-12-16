import { sigil } from '../crown/command-art.js';
import { bar, clock, percent, write } from '../crown/command-banner.js';
import { battlePreferences } from '../crown/command-audio.js';
import { LIMIT, objective } from './sim.js';
import { face, keyIcon } from './command-art.js';
import { controls, label } from './command-input.js';
import { corner, minimap, nextCamp } from './command-map.js';
import { binder, carry, deck, describe, labelButton } from './command-deck.js';
import { gear, panels, scoreboard, trading } from './command-panels.js';
import { guidance } from './command-guidance.js';

export { helpKeys } from './command-input.js';

function markup() {
  return `<div class="uk-hud rc-hud">
    <div class="rc-head">
      <div class="uk-team">
        <button class="rc-ally rc-panel">
          <span class="rc-face rc-ally-face"></span>
          <span class="rc-ally-info">
            <span><strong></strong><b></b></span>
            <span class="rc-track"><i></i></span>
            <span class="rc-autocast"></span>
          </span>
        </button>
        <button class="uk-call rc-panel" aria-label="Signal partner">${sigil('flag')}<span>Signal</span></button>
      </div>
      <button class="rc-goal rc-panel">
        <span>${sigil('flag')}<strong aria-live="polite"></strong></span><span class="rc-hint"></span>
      </button>
      <div class="rc-tools">
        <button class="uk-bank rc-panel" aria-expanded="false" aria-controls="uk-scores" aria-label="Scoreboard">
          <span><i>${keyIcon}</i><span class="uk-race"></span><span class="uk-rival"></span></span>
          <span class="uk-clock"></span>
        </button>
        <button class="rc-pause rc-panel" aria-label="Menu and controls">${sigil('pause')}</button>
      </div>
    </div>
    <div class="uk-feed">
      <button class="uk-ping" hidden>${sigil('flag')}<span></span></button>
      <div class="rc-news" role="status" hidden></div>
    </div>
    <div class="rc-atlas rc-panel">
      <button class="uk-watch" hidden>${keyIcon}<span></span><b></b></button>
      <canvas class="rc-map" width="400" height="320" aria-label="Dungeon map. Click to look, right-click to move and Shift-click to signal."></canvas>
    </div>
    ${deck()}${panels()}
    <div id="uk-tip" class="rc-tooltip" role="tooltip" hidden><strong></strong><span></span><small></small></div>
  </div>`;
}

function header(q,seat) {
  const target=q('.rc-goal strong'), hint=q('.rc-hint'), ally=q('.rc-ally');
  const name=q('.rc-ally strong'), hp=q('.rc-ally b'), meter=q('.rc-ally i'), state=q('.rc-autocast');
  const race=q('.uk-race'), rival=q('.uk-rival'), timer=q('.uk-clock'), icon=q('.uk-bank i');
  const watch=q('.uk-watch'), when=q('.uk-watch b'), where=q('.uk-watch span');
  const bank=q('.uk-bank'), teams=['Dawn','Dusk'];
  let last='',opened=false;
  return (g,goal,camera)=>{
    const h=g.heroes[seat], friend=g.heroes[seat^1];
    if (last!==friend.key) {
      last=friend.key;
      q('.rc-ally-face').innerHTML=face(last);
      write(name,friend.name);
    }
    write(hp,friend.hp>0 ? percent(friend.hp,friend.maxHp) : Math.ceil(friend.respawn)+'s');
    bar(meter,friend.hp,friend.maxHp);
    ally.classList.toggle('rc-out',!friend.hp);
    ally.classList.toggle('rc-tracking',camera==='ally');
    const badge=carry(friend) || (friend.hp<=0?'Returning':camera==='ally'?'Following':g.bots[seat^1]?'Bot partner':'Partner');
    write(state,badge+' · '+label('camera_ally'));
    const active=goal.title==='Clear the key camp' && g.camps.find(c=>c.kind==='key' && c.alive && c.x===goal.x && c.z===goal.z);
    write(target,active ? 'Clear the '+corner(active)+' key camp' : goal.title);
    write(hint,goal.detail);
    const next=nextCamp(g);
    watch.hidden=!next;
    if (next) {
      write(where,'Next · '+corner(next));
      write(when,clock(next.respawn));
      watch.classList.toggle('uk-soon',next.respawn<=15);
    }
    const boss=g.vault.open && g.units.find(u=>u.kind==='boss');
    const carrier=g.heroes.find(u=>u.treasure);
    const enemy=carrier && carrier.side!==h.side;
    target.classList.toggle('rc-breach',!!enemy);
    if (opened!==g.vault.open) {
      opened=g.vault.open;
      icon.innerHTML=opened?sigil('crown'):keyIcon;
    }
    race.classList.toggle('uk-enemy',!!enemy || !!boss?.warded);
    race.classList.toggle('uk-own',!opened);
    write(race,carrier ? carrier===h?'You carry it':carrier.name+(enemy?' · Rival':' · Ally') :
      boss ? (boss.warded?'Warded · ':'Warden ')+percent(boss.hp,boss.maxHp) : g.vault.defeated ? 'Treasure loose' :
      teams[h.side]+' '+g.bank[h.side]+'/3');
    write(rival,opened?'':teams[1-h.side]+' '+g.bank[1-h.side]+'/3');
    timer.classList.toggle('uk-last-minute',LIMIT-g.time<=60);
    write(timer,clock(LIMIT-g.time));
    labelButton(bank,['Scoreboard',race.textContent,rival.textContent,timer.textContent+' remaining'].filter(Boolean).join(' · '));
  };
}

export function mountCommand(root,canvas,scene,seat,{send,pause}) {
  root.innerHTML=markup();
  const abort=new AbortController();
  const on=(target,type,fn,opts={})=>target.addEventListener(type,fn,{...opts,signal:abort.signal});
  const q=s=>root.querySelector(s);
  const layer=q('.rc-hud'), map=q('.rc-map'), tip=q('.rc-tooltip'), news=q('.rc-news');
  const pingButton=q('.uk-ping'), shop=q('.uk-shop'), scores=q('.uk-scores');
  const shopButton=q('.rc-shop'), bankButton=q('.uk-bank');
  const settings=battlePreferences();
  layer.classList.toggle('rc-contrast',!!settings.highContrast || matchMedia('(prefers-contrast:more)').matches);
  layer.classList.toggle('rc-large',!!settings.largeText);
  const banner=header(q,seat), deckUpdate=binder(root), draw=minimap(map,seat,scene);
  const shopUpdate=trading(root,submit), showScores=scoreboard(q('.uk-roster'),seat);
  const guide=guidance(q,seat);
  // Only the current snapshot is read by input handlers. The network can
  // replace every actor, item and event object between any two frames.
  let g=null, paused=false, panel='', tooltip=null, mapTimer=0;
  let ping=null, priority=0, until=0, notice='', seen=0, killer='';
  const read=()=>!paused && !abort.signal.aborted ? g : null;
  const hero=()=>g.heroes[seat];
  const input=controls({canvas,map,scene,seat,on,read,send:submit,panel:()=>panel,toggle,use,tell,pause});

  function tell(message,weight=2,seconds=2.2) {
    if (!message || (g.time<until && priority>weight)) return;
    write(news,message);
    priority=weight;
    until=g.time+seconds;
    news.hidden=false;
  }
  function submit(cmd) {
    if (!read() || g.outcome) return false;
    const result=send(cmd);
    if (result===false) tell(hero().notice || 'Order unavailable');
    else guide.used(cmd.type);
    return result;
  }
  function toggle(next,keyboard=false) {
    const previous=panel;
    closeTip();
    if (next) input.cancel();
    panel=next===panel ? '' : next;
    shop.hidden=panel!=='shop';
    scores.hidden=panel!=='scores';
    shopButton.setAttribute('aria-expanded',!shop.hidden);
    bankButton.setAttribute('aria-expanded',!scores.hidden);
    if (!shop.hidden) {
      guide.used('shop');
      shopUpdate.select(null);
      shopUpdate.update(hero(),g.time);
    }
    if (!scores.hidden) showScores(g);
    if (keyboard) {
      if (!shop.hidden) q('.uk-stock [aria-pressed="true"]').focus();
      else if (!scores.hidden) q('.uk-scores [data-close]').focus();
      else {
        (previous==='scores'?bankButton:shopButton).focus();
        closeTip();
      }
    }
  }
  function use(slot) {
    const h=hero(), item=gear(h.items[slot]);
    if (!item) return tell('Empty slot · Open the shop to buy gear');
    if (!item.active || panel==='shop') {
      if (shop.hidden) toggle('shop');
      return shopUpdate.select(item,slot);
    }
    if (h.hp<=0) return tell('Use items after you return');
    if (h.itemCd[item.key]>0) return tell(item.name+' in '+Math.ceil(h.itemCd[item.key])+'s');
    submit({type:'use',slot});
  }
  function pointAt(button) {
    if (button===pingButton) return ping;
    if (button.matches('.uk-watch')) return nextCamp(g);
    if (button.matches('.rc-goal')) return objective(g,seat);
  }
  function click(e) {
    const button=e.target.closest('button');
    if (!button || !read() || g.outcome) return;
    closeTip();
    const data=button.dataset;
    if (button.matches('.rc-pause')) pause();
    else if (button===shopButton) toggle('shop',!e.detail);
    else if (button===bankButton) toggle('scores',!e.detail);
    else if ('close' in data) toggle('',!e.detail);
    else if ('choose' in data) shopUpdate.select(gear(data.choose));
    else if ('trade' in data) shopUpdate.trade(hero(),g.time);
    else if ('slot' in data) use(Number(data.slot));
    else if ('skill' in data) input.aim(data.skill==='4'?'dodge':'cast',Number(data.skill));
    else if (button.matches('.rc-hero,.rc-return')) input.look();
    else if (button.matches('.rc-goal,.uk-watch,.uk-ping')) input.destination(pointAt(button),e.shiftKey,false);
    else if (button.matches('.rc-ally')) input.partner();
    else if (button.matches('.uk-call')) input.aim('ping');
    else if (button.closest('.rc-aim')) input.cancel();
    if (e.detail) button.blur();
  }
  function closeTip() {
    tooltip?.removeAttribute('aria-describedby');
    tip.hidden=true;
    tooltip=null;
  }
  function showTip(e) {
    const b=e.target.closest('button');
    if (!b || !read() || tooltip===b || input.arm || e.pointerType==='touch') return;
    const text=describe(b,g,seat,!shop.hidden);
    if (!text) return;
    closeTip();
    tooltip=b;
    b.setAttribute('aria-describedby',tip.id);
    write(tip.firstElementChild,text[0]);
    write(tip.children[1],text[1]);
    write(tip.lastElementChild,text[2]);
    tip.hidden=false;
    const r=b.getBoundingClientRect();
    tip.style.left=Math.min(innerWidth-10-tip.offsetWidth,Math.max(10,r.x+(r.width-tip.offsetWidth)/2))+'px';
    tip.style.top=(r.y>innerHeight/2 ? r.y-tip.offsetHeight-16 : r.bottom+16)+'px';
  }
  on(root,'click',click);
  on(root,'pointerover',showTip);
  on(root,'pointerout',e=>{if (tooltip && !tooltip.contains(e.relatedTarget)) closeTip();});
  on(root,'focusin',showTip);
  on(root,'focusout',closeTip);
  on(root,'contextmenu',e=>{
    e.preventDefault();
    const button=e.target.closest('.rc-goal,.uk-watch,.uk-ping');
    if (button && read()) {
      closeTip();
      input.destination(pointAt(button),e.shiftKey,true);
    }
  });
  on(window,'resize',closeTip);

  function feedback() {
    const h=hero();
    if (g.time>=until) news.hidden=true;
    if (notice!==h.notice) {
      notice=h.notice;
      if (notice) tell(notice);
    }
    for (const e of g.events) {
      if (e.id<=seen) continue;
      seen=e.id;
      if (g.time-e.time>1) continue;
      const mine=e.source===h.id;
      if (e.type==='ping' && e.side===h.side) {
        ping={x:e.x,z:e.z,time:e.time,mine};
        write(pingButton.lastElementChild,mine?'Your signal · View':g.heroes[seat^1].name+' calls · View');
      } else if (e.type==='death' && g.heroes.some(u=>u.id===e.source)) {
        if (mine) killer=e.text;
        else tell(e.text,3,3);
      } else if (mine && e.type==='buy') tell(gear(e.key).name+' equipped');
      else if (mine && e.type==='sell') tell(gear(e.key).name+' sold · +'+e.amount+' gold');
      else if (mine && e.type==='use') tell(gear(e.key).name+' used');
      else if (mine && e.type==='level') tell(e.text,1);
      else if (['bank','unlock','slain','summon','break'].includes(e.type)) tell(e.text,4,3);
      else if (e.kind==='treasure' && e.type==='pickup') tell(e.text,5,3);
      else if (['capture','camp','warning'].includes(e.type)) tell(e.text,2,3);
      else if ((e.type==='drop' || e.type==='pickup') && (mine || e.kind==='treasure')) tell(e.text,3,3);
      else if (mine && e.type==='respawn') {killer='';input.look();}
    }
    if (ping && g.time-ping.time>5) ping=null;
    pingButton.hidden=!ping;
  }
  function update(snapshot,dt) {
    if (abort.signal.aborted) return;
    g=snapshot;
    if (paused || g.outcome) return;
    input.update(dt);
    feedback();
    if (tooltip && (!tooltip.isConnected || !!input.arm)) closeTip();
    const goal=objective(g,seat);
    banner(g,goal,input.camera);
    deckUpdate(hero(),input.arm,input.camera!=='self',killer,!shop.hidden);
    if (!shop.hidden) shopUpdate.update(hero(),g.time);
    if (!scores.hidden) showScores(g);
    guide.update(g,panel || input.arm || input.camera!=='self' || tooltip || !news.hidden);
    mapTimer-=dt;
    if (mapTimer<=0) {draw(g,goal,ping);mapTimer=.08;}
  }
  function suspend(value) {
    paused=value;
    input.reset();
    closeTip();
    toggle('');
  }
  return {update,suspend,dispose(){
    abort.abort();
    input.reset();
    root.replaceChildren();
    g=null;
  }};
}
