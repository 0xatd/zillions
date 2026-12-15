import { bannerName, paintCaptain } from '../briarford.js';
import { order, skills } from './sim.js';
import { emblem, equipment, sigil, spells } from './command-art.js';
import { battleAudio } from './command-audio.js';
import { battleInput, label, slotLabel } from './command-input.js';
import { gear, gearTip, market } from './command-shop.js';
import { drawMap } from './command-map.js';

export function clock(seconds) {
  const n = Math.max(0,Math.ceil(seconds));
  return Math.floor(n/60) + ':' + String(n%60).padStart(2,'0');
}
const percent = (amount,total) => Math.max(0,Math.min(100,Math.round(amount*100 / (total || 1)))) + '%';
function write(node,content) {
  const value = String(content ?? '');
  if (node.textContent !== value) node.textContent = value;
}
function bar(node,amount,max) {
  const value = percent(amount,max);
  if (node.style.width !== value) node.style.width = value;
}
const tally = (n,word) => n+' '+word+(n===1?'':'s');
function skillButton(i) {
  return `<button type="button" class="rc-power" data-ability="${i}">
    <i></i><kbd></kbd><b></b><small></small></button>`;
}
function markup() {
  return `<div class="rc-hud">
    <div class="rc-points" aria-hidden="true"></div>
    <div class="rc-head">
      <button type="button" class="rc-keep rc-panel" title="Look at the Keep">
        ${sigil('crown')}<span><span class="rc-keep-name"></span> <b></b><i><s></s></i></span>
        <span class="rc-guards">${sigil('shield')}<span>Defenders<b></b></span></span>
      </button>
      <button type="button" class="rc-goal rc-panel" title="Look at your objective">
        <span>${sigil('flag')}<strong aria-live="polite"></strong><b></b></span>
        <span class="rc-hint"></span>
      </button>
      <div class="rc-tools">
        <div class="rc-time rc-panel">${sigil('wave')}<span></span><b></b></div>
        <button type="button" class="rc-pause rc-panel" aria-label="Pause and controls">${sigil('pause')}</button>
      </div>
    </div>
    <div class="rc-news" role="status" hidden></div>
    <canvas class="rc-map" aria-label="Battlefield map. Select a position to look there." width="320" height="256"></canvas>
    <div class="rc-lower">
      <div class="rc-speech" role="status" aria-atomic="true" hidden><strong></strong> <span></span></div>
      <div class="rc-fallen" hidden><strong></strong><span></span></div>
      <div class="rc-intro">
        <span></span><button type="button" class="rc-gold">Take command</button>
      </div>
      <div class="rc-aim" hidden><strong></strong>
        <button type="button" aria-label="Cancel aim">${sigil('cross')}</button></div>
      <button type="button" class="rc-return" hidden>${sigil('focus')}<span></span></button>
      <div class="rc-deck rc-panel">
        <button type="button" class="rc-hero" aria-label="Follow hero">
          <span class="rc-face"><b></b></span>
          <span class="rc-vitals">
            <span class="rc-name"><strong></strong><span></span></span>
            <span class="rc-track rc-health"><i></i><b></b></span>
            <span class="rc-track rc-mana"><i></i><b></b></span>
            <span class="rc-track rc-xp"><i></i></span>
          </span>
        </button>
        <div class="rc-powers">${[0,1,2,3,4].map(skillButton).join('')}</div>
        <div class="rc-pack"></div>
        <button type="button" class="rc-shop">${sigil('shop')}<span>Shop <kbd></kbd></span><b></b></button>
      </div>
    </div>
    <div class="rc-tooltip" role="tooltip" hidden><strong></strong><span></span><small></small></div>
    <dialog class="rc-modal" aria-labelledby="rc-shop-title"></dialog>
  </div>`;
}

function preferences() {
  try { return JSON.parse(localStorage.getItem('zillions_settings')) || {}; }
  catch { return {}; }
}
const SUBTITLES = 'zillions_crown_subtitles';
function showSubtitles() {
  try { return localStorage.getItem(SUBTITLES)!=='off'; }
  catch { return true; }
}

export function mountBattle(root,g,scene,{onExit,onRetry,onPause}={}) {
  const abort = new AbortController(), {signal} = abort;
  const on = (el,type,fn) => el.addEventListener(type,fn,{signal});
  const q = sel => root.querySelector(sel);
  const canvas = document.querySelector('#battle-field');
  const h = g.hero, captain = bannerName(h), books = skills(h.key);
  const hold = g.mission.kind === 'hold', touch = matchMedia('(pointer:coarse)').matches;
  const settings = preferences();
  const beats = g.mission.beats || [];
  let subtitles = showSubtitles(), currentLine = null;
  const audio = battleAudio(g,settings,spells[h.key]);
  const reduced = settings.reduceEffects || matchMedia('(prefers-reduced-motion:reduce)').matches;
  let panel = '', marketTap, previous = '', confirm = '';
  let waiting = g.mission.id === 1 && g.time === 0;
  let tipped = null, holdTimer, ignorePress = null;
  let mapDelay=0, bagStamp='', priority=0, until=0, seen=-1, killer='', offerShown=false;
  const points=[];
  root.innerHTML=markup();
  const layer=q('.rc-hud'), map=q('.rc-map'), modal=q('.rc-modal'), tip=q('.rc-tooltip');
  const intro=q('.rc-intro'), aim=q('.rc-aim'), back=q('.rc-return'), fallen=q('.rc-fallen'), news=q('.rc-news');
  const purse=q('.rc-shop b'), pack=q('.rc-pack'), flashes=q('.rc-points'), face=q('.rc-face');
  const speech=q('.rc-speech');
  const powers=[...root.querySelectorAll('.rc-power')].map((el,i)=>{
    const icon = el.querySelector('i');
    const spell=books[i];
    icon.innerHTML = spell ? emblem(h.key,i) : sigil('dodge');
    write(el.querySelector('kbd'),label(spell?'ability'+(i+1):'dodge'));
    const name=spell?.name || 'Dodge';
    el.setAttribute('aria-label',name);
    return {el,name,spell,badge:el.querySelector('b'),title:el.querySelector('small')};
  });
  const vitals=['health','mana','xp'].map(key=>({bar:q('.rc-'+key+' i'),label:q('.rc-'+key+' b')}));
  const ui = { keep:q('.rc-keep b'),keepBar:q('.rc-keep s'),guards:q('.rc-guards b'),clock:q('.rc-time b'),
    wave:q('.rc-time span'),goal:q('.rc-goal strong'),progress:q('.rc-goal b'),hint:q('.rc-hint'),
    hero:q('.rc-name strong'),level:q('.rc-face b'),mode:q('.rc-name span') };
  paintCaptain(face,h.key);
  write(q('.rc-keep-name'),g.mission.keepName || 'Keep');
  if (g.mission.keepName) q('.rc-keep').title='Look at ' + g.mission.keepName;
  write(ui.hero,captain);
  write(q('.rc-shop kbd'),label('build'));
  ui.clock.title=hold ? 'Hold until this timer ends' : 'Time elapsed';
  write(q('.rc-return span'),'Follow ' + captain + (touch ? '' : ' · ' + label('camera_center')));
  write(q('.rc-intro span'), touch ?
    'Tap to move. Tap ' + books[0].name + ', then tap the horde.' :
    'Right-click to move or attack. Press ' + label('ability1') + ', then click the horde.');
  layer.classList.toggle('rc-reduced',!!reduced);
  layer.classList.toggle('rc-contrast',!!settings.highContrast || matchMedia('(prefers-contrast:more)').matches);
  layer.classList.toggle('rc-large',!!settings.largeText);
  function tell(message,rank=2,seconds=2.4) {
    const now = performance.now();
    if (!message || panel || (now < until && priority > rank)) return;
    write(news,message);
    news.hidden=false;
    priority=rank;
    until=now+seconds*1000;
    return true;
  }
  function hideTip() {
    tip.hidden=true;
    tipped=null;
    clearTimeout(holdTimer);
  }
  function begin() {
    if (!waiting) return;
    waiting=false;
    intro.hidden=true;
    audio.pause(false);
    onPause?.(false);
  }
  function send(cmd) {
    if (g.outcome) return false;
    const ok=order(g,cmd);
    if (ok && !['sell','buy','use'].includes(cmd.type)) begin();
    if (!ok && !panel) tell(g.notice);
    return ok;
  }
  function use(slot) {
    const item=gear(h.items[slot]);
    if (!item) return tell('Empty slot · Open the shop to buy gear.');
    if (!item.active) { shop(slot); return; }
    if (h.hp<=0) return tell('Use this item after you return.');
    send({type:'use',slot});
  }
  function mute() {
    audio.toggle();
    if (panel==='pause') write(q('[data-option="mute"]'),audio.muted ? 'Turn sound on' : 'Mute sound');
    else tell(audio.muted ? 'Sound off' : 'Sound on');
  }
  function toggleLines(button) {
    subtitles=!subtitles;
    button.setAttribute('aria-checked',subtitles);
    write(button,subtitles ? 'Subtitles on' : 'Subtitles off');
    try { localStorage.setItem(SUBTITLES,subtitles?'on':'off'); }
    catch { /* Keep the choice for this battle if storage is blocked. */ }
  }
  const input=battleInput({ canvas,map,g,scene,send,books,tell,audio,signal,
    readPanel:()=>panel,menu,shop,use,mute,announce:()=>{ if (!waiting) menu(); } });

  function dismiss() {
    modal.close();
    panel=previous=confirm='';
    marketTap=null;
    audio.pause(waiting);
    onPause?.(waiting);
  }
  function open(name) {
    input.reset(); hideTip();
    news.hidden=true; priority=0;
    panel=name;
    modal.classList.toggle('rc-trading',panel==='shop');
    audio.pause(true);onPause?.(true);
  }
  function menu() {
    if (panel==='shop') { if (previous==='pause') pausePage(); else dismiss(); }
    else if (panel==='pause') { if (confirm) pausePage(); else dismiss(); }
    else pausePage();
  }
  function shop(initial) {
    if (panel==='shop') return menu();
    if (confirm) return;
    previous=panel;
    open('shop');
    marketTap=market(modal,g,send,initial);
    if (h.gold>=gear('thorn').cost) offerShown=true;
    if (!modal.open) modal.showModal();
    q('[data-close]').focus({preventScroll:true});
  }
  function pausePage(action='') {
    open('pause');
    confirm=action;
    const stats=tally(h.kills,'kill')+' · '+tally(h.assists,'assist')+' · '+tally(h.deaths,'death');
    if (action) {
      modal.innerHTML=`<small>Battle paused</small><h2 id="rc-shop-title">${action==='retry'?'Restart mission?':'Leave the battle?'}</h2>
        <p>This attempt will end. Your completed missions stay saved.</p>
        <div class="rc-options"><button type="button" data-close>Go back</button>
        <button type="button" class="rc-gold" data-option="confirm">${action==='retry'?'Restart':'Leave battle'}</button></div>`;
    } else {
      modal.innerHTML=`<small>Battle paused</small><h2 id="rc-shop-title"></h2>
        <p class="rc-status"></p><p class="rc-tally">${stats} · ${h.earned} gold earned</p>
        <div class="rc-help">
          <p>${touch?'Tap':'Right-click'} to move or focus a foe. You attack nearby enemies automatically.</p>
          <p>Pick a spell, then aim on the field. ${touch?'Hold a spell or portrait for details.':'Right-click or press Esc to cancel.'}</p>
          <p>Hide in brush to break sight. Attacking reveals you. <span class="rc-passive"></span></p>
          <p>Defenders return automatically up to your cap of ${g.cap}. Spend gold at the shop between fights.</p>
          <p>Drag to look around. Select your portrait to follow your hero. ${touch?'Pinch':'Scroll'} to zoom.</p>
          <p class="rc-keys"></p>
        </div>
        <div class="rc-options${beats.length?' rc-voiced':''}"><button type="button" data-close class="rc-gold">Resume</button>
          ${beats.length ? '<button type="button" role="switch" data-option="lines" aria-checked="'+subtitles+'">'+(subtitles?'Subtitles on':'Subtitles off')+'</button>' : ''}
          <button type="button" data-option="shop">Field shop</button>
          <button type="button" data-option="mute">${audio.muted?'Turn sound on':'Mute sound'}</button>
          <button type="button" data-option="retry">Restart</button>
          <button type="button" data-option="exit">Leave battle</button></div>`;
      write(q('#rc-shop-title'),g.mission.title);
      write(q('.rc-status'),g.mission.objective);
      write(q('.rc-passive'),h.passive);
      write(q('.rc-keys'),label('dodge')+' dodge · '+label('attack_move')+' attack move · '+label('hero_stop')+' stop · '+label('camera_center')+' follow · '+label('camera_keep')+' Keep · '+label('build')+' shop');
    }
    if (!modal.open) modal.showModal();
    q('[data-close]').focus({preventScroll:true});
  }
  function select(button) {
    if (panel) {
      if (button.hasAttribute('data-close')) return menu();
      if (panel==='shop') return marketTap(button);
      const action=button.dataset.option;
      if (action==='lines') toggleLines(button);
      if (action==='mute') mute();
      if (action==='shop') shop();
      if (action==='exit' || action==='retry') pausePage(action);
      if (action==='confirm') {
        const cb = confirm==='retry' ? onRetry : onExit;
        cb?.();
      }
      return;
    }
    if (button.dataset.ability!=null) {
      const slot=Number(button.dataset.ability);
      input.select(slot===4?'dodge':'cast',slot===4?undefined:slot);
    } else if (button.dataset.slot!=null) use(Number(button.dataset.slot));
    else if (button.matches('.rc-shop')) shop();
    else if (button.matches('.rc-pause')) menu();
    else if (button.matches('.rc-hero,.rc-return')) input.camera();
    else if (button.matches('.rc-goal')) input.camera(g.focus.x,g.focus.z);
    else if (button.matches('.rc-keep')) input.camera(g.keep.x,g.keep.z);
    else if (button.matches('.rc-aim button')) input.cancel();
    else if (button.matches('.rc-intro button')) begin();
  }
  function showTip(button) {
    if (panel) return;
    let title,copy,note;
    if (button.dataset.ability!=null) {
      const i=Number(button.dataset.ability);
      const spell=books[i];
      title=spell?.name || 'Dodge';
      copy=spell?.detail || 'Roll toward a point to evade a hit.';
      note=spell ? `${spell.aim==='self'?'Instant':'Aim on field'} · ${spell.mana} mana · ${spell.cooldown}s cooldown` : 'Aim on field · 6s cooldown';
      if (spell && h.level<spell.level) note='Level '+spell.level+' · '+note;
    } else if (button.dataset.slot!=null) {
      const item=gear(h.items[Number(button.dataset.slot)]);
      if (!item) return;
      title=item.name;copy=item.detail;
      note=gearTip(item) + (touch ? ' · Tap' : ' · Click') + (item.active?' to use':' to inspect');
    } else if (button.matches('.rc-hero')) {
      title=captain + ' · Level ' + h.level;
      copy=(h.passive?h.passive+'\n':'')+h.damage+' damage · '+h.range+' range · '+h.speed.toFixed(1)+' speed';
      note=(h.nextXp ? h.xp+'/'+h.nextXp+' XP · ' : '') + tally(h.kills,'kill') + ' · ' + tally(h.deaths,'death');
    } else return;
    write(tip.firstElementChild,title);write(tip.children[1],copy);write(tip.lastElementChild,note);
    tipped=button;
    tip.hidden=false;
    const rect=button.getBoundingClientRect();
    tip.style.left=Math.max(6,Math.min(innerWidth-tip.offsetWidth-6,rect.x+(rect.width-tip.offsetWidth)/2))+'px';
    tip.style.bottom=innerHeight-rect.top+12+'px';
  }
  on(root,'click',event=>{
    const button=event.target.closest('button');
    if (!button || g.outcome) return;
    audio.start();
    if (button===ignorePress) { ignorePress=null;return; }
    if (event.detail) button.blur();
    hideTip();
    select(button);
  });
  on(modal,'cancel',event=>{event.preventDefault();menu();});
  on(root,'pointerover',event=>{
    const button=event.target.closest('button');
    if (button && event.pointerType==='mouse' && button!==tipped) showTip(button);
  });
  on(root,'focusin',event=>{ if(event.target.matches('button:focus-visible')) showTip(event.target); });
  on(root,'pointerout',event=>{ if (tipped && !tipped.contains(event.relatedTarget)) hideTip(); });
  on(root,'focusout',hideTip);
  on(root,'pointerdown',event=>{
    ignorePress=null;
    if (event.pointerType==='mouse') return;
    const button=event.target.closest('[data-ability],[data-slot],.rc-hero');
    hideTip();
    if (button) holdTimer=setTimeout(()=>{ignorePress=button;showTip(button);},360);
  });
  on(root,'pointerup',()=>clearTimeout(holdTimer));
  on(root,'pointercancel',hideTip);
  on(root,'contextmenu',e=>e.preventDefault());
  on(window,'resize',hideTip);


  function place(point) {
    const {x,y}=scene.project(point.x,point.z,point.height);
    if (x<0 || y<0 || x>innerWidth || y>innerHeight) return false;
    const left=Math.round(x)+'px', top=Math.round(y)+'px';
    if (point.el.style.left!==left) point.el.style.left=left;
    if (point.el.style.top!==top) point.el.style.top=top;
    return true;
  }
  function pop(ev,type,text) {
    if (ev.concealed || points.length>=18 || (reduced && type==='damage')) return;
    const u = g.units.find(unit => unit.id===ev.target);
    if (u?.hidden && u.side===1) return;
    const el=document.createElement('span');
    const point={el,u,x:ev.x,z:ev.z,height:type==='gold'?3.3:2,end:performance.now()+980};
    if (!place(point)) return;
    el.className='rc-pop rc-'+type;
    el.textContent=text;
    if (type==='gold') el.insertAdjacentHTML('beforeend',sigil('coin'));
    flashes.append(el);
    points.push(point);
  }
  function feedback(){
    const now=performance.now();
    for (let i=points.length-1;i>=0;i--) {
      const p=points[i];
      if (now>=p.end || (p.u?.hidden && p.u.side===1) || !place(p)) {
        p.el.remove();
        points.splice(i,1);
      }
    }
    if (now>=until) news.hidden=true;
    for (const ev of g.events) {
      if (ev.seq<=seen) continue;
      seen=ev.seq;
      if (g.time-ev.t>1.5) continue;
      audio.hear(ev);
      if (ev.type==='gold') {
        pop(ev,'gold',ev.text);
      } else if (ev.type==='hit' && ev.source===h.id && ev.amount) {
        pop(ev,ev.critical?'critical':'damage',Math.round(ev.amount)+(ev.critical?'!':''));
      } else if (ev.type==='down') {
        killer=ev.text;
        input.cancel();
      } else if (ev.type==='respawn') {
        input.camera();
        tell(ev.text);
      } else if (ev.type==='level') {
        const spell=books[h.level-1];
        tell('Level '+h.level+(spell?' · '+(touch ? '' : label('ability'+h.level)+'  ')+spell.name:''),3);
      } else if (['streak','breach','boss','capture','saved','notice','use'].includes(ev.type)) tell(ev.text);
      else if (ev.type==='wave' && !waiting) tell(ev.text,1,2);
    }
  }
  function inventory() {
    const stamp=h.items.join('|');
    if (bagStamp!==stamp) {
      bagStamp=stamp;
      pack.innerHTML=h.items.map((key,slot)=>{
        const item=gear(key);
        const hotkey=item.active ? slotLabel(slot) : '';
        return `<button type="button" data-slot="${slot}" class="${item.active?'rc-active':''}"
          aria-label="${item.active?'Use':'Inspect'} ${item.name}">${equipment(key)}<b></b><kbd>${hotkey}</kbd></button>`;
      }).join('');
    }
    pack.hidden=h.items.length===0;
    for (let i=0;i<pack.childElementCount;i++) {
      const cd=h.itemCd[h.items[i]];
      write(pack.children[i].querySelector('b'),cd>0?Math.ceil(cd):'');
    }
    write(purse,Math.floor(h.gold)+' gold');
    const ready=h.gold>=gear('thorn').cost && !h.items.length;
    layer.classList.toggle('rc-afford',ready);
    if (ready && !offerShown && !waiting && !g.outcome && !input.arm && h.hp>0 && g.time>2) {
      if (tell('Open the shop to buy your first upgrade.',1,4)) offerShown=true;
    }
  }
  // Story timing follows mission time, so pausing or restoring the battle
  // keeps the line with its scene. Targeting and survival always take priority.
  function dialogue() {
    const busy=panel || waiting || input.arm || input.free || h.hp<=0 || tipped || g.outcome;
    const line=subtitles && !busy && beats.find(b=>g.time>=b.at && g.time<b.at+4);
    if (!line) { speech.hidden=true;return; }
    if (line!==currentLine) {
      write(speech.firstElementChild,line.speaker);
      write(speech.lastElementChild,line.line);
      currentLine=line;
    }
    speech.hidden=false;
    const age=g.time-line.at;
    speech.style.opacity = reduced ? 1 : Math.min(1,age/.16,(4-age)/.45);
  }
  function deck() {
    const dead=h.hp<=0;
    fallen.hidden=!dead;
    if (dead) {
      write(fallen.firstElementChild,(killer || captain+' fell')+' · Return in '+Math.ceil(h.respawn)+'s');
      write(fallen.lastElementChild,'You can still buy gear.');
    }
    write(ui.level,h.level);
    write(ui.mode,dead?'Fallen':h.hidden?'Hidden':h.shield>0?'+'+Math.ceil(h.shield)+' shield':tally(h.kills,'kill'));
    layer.classList.toggle('rc-wounded',!dead && h.hp<h.maxHp*.25);
    layer.classList.toggle('rc-danger',g.keep.hp<g.keep.maxHp*.35);
    bar(vitals[0].bar,h.hp,h.maxHp);
    bar(vitals[1].bar,h.mana,h.maxMana);
    bar(vitals[2].bar,h.nextXp?h.xp:1,h.nextXp || 1);
    write(vitals[0].label,Math.ceil(h.hp)+' / '+h.maxHp);
    write(vitals[1].label,Math.floor(h.mana)+' / '+h.maxMana);
    for (const [i,{el,name,spell,badge,title}] of powers.entries()) {
      const locked=spell && h.level<spell.level;
      const cd=spell ? h.cd[i] : h.dodgeCd;
      const busy=cd>0;
      const active=input.arm && (i===4 ? input.arm.type==='dodge' : input.arm.slot===i);
      el.classList.toggle('rc-locked',!!locked || dead);
      el.classList.toggle('rc-dry',!!spell && !locked && h.mana<spell.mana);
      el.classList.toggle('rc-armed',!!active);
      const fill=percent(cd,spell?.cooldown||6);
      if (el.style.getPropertyValue('--left')!==fill) el.style.setProperty('--left',fill);
      write(badge,locked?'Lv '+spell.level:busy?Math.ceil(cd):'');
      write(title,name);
    }
    const showAim=!panel && input.arm;
    intro.hidden=!waiting || panel!=='' || !!showAim;
    back.hidden=!input.free || !!showAim || !intro.hidden || dead || panel!=='';
    aim.hidden=!showAim;
    if (showAim) write(aim.firstElementChild,input.arm.name+' · Pick a point');
    inventory();
  }
  function update(game,dt) {
    if (signal.aborted) return;
    input.update(dt);
    feedback();
    deck();
    if (beats.length) dialogue();
    write(ui.keep,percent(g.keep.hp,g.keep.maxHp));
    bar(ui.keepBar,g.keep.hp,g.keep.maxHp);
    write(ui.guards,g.defenders+'/'+g.cap);
    write(ui.goal,g.focus?.label || g.mission.title);
    write(ui.progress,g.progress);
    write(ui.hint,g.hint);
    write(ui.wave,'Wave '+g.wave+(hold ? '/'+g.waves : ''));
    write(ui.clock,clock(hold ? g.mission.duration-g.time : Math.floor(g.time)));
    mapDelay-=dt;
    if (mapDelay<=0) {
      if (map.offsetWidth) drawMap(map,g,scene);
      mapDelay=.10;
    }
    if (g.outcome) {
      input.cancel();
      hideTip();
      news.hidden=true;
      fallen.hidden=true;
    }
  }
  audio.pause(waiting);
  if (!waiting && navigator.userActivation?.hasBeenActive) audio.start();
  if (waiting) onPause?.(true);
  update(g,0);
  return {
    get paused() { return waiting || !!panel; },
    update,
    dispose() {
      abort.abort();
      input.reset();
      hideTip();
      if (modal.open) modal.close();
      audio.dispose();
      layer.remove();
    },
  };
}
