import {HEROES} from './heroes.js';
import {session,hostSave} from './session.js';
import {button,hall,guide,showSkills,inviteText,report,journal,publicRows} from './panels.js';
import {records,result} from './records.js';
import {directory,linkFor,inviteCode,validCode,randomCode} from './transport.js';
import {battlePreferences} from '../crown/command-audio.js';
import {helpKeys} from './command.js';
import {play} from './play.js';

const q=sel=>document.querySelector(sel);
const keep=q('#keep'),lobby=q('#hall'),popup=q('#popup'),feedback=q('#feedback');
const career=records();
let selected=career.load().last;
let current,active,view,unwatch,lastResult,timer;
let muted=battlePreferences().sfx===false;
const host=()=>current?.role==='host';
const playing=()=>current?.phase==='playing';
const online=()=>current && current.role!=='solo';
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');

function notice(text) {
  feedback.hidden=false;feedback.textContent=text;
  clearTimeout(timer);
  timer=setTimeout(()=>feedback.hidden=true,3300);
}
function dismiss() {
  unwatch?.();unwatch=null;
  if(popup.open) popup.close();
  popup.replaceChildren();
  view?.pause(false);
}
function show(title,body,wide=false) {
  unwatch?.();unwatch=null;
  popup.classList.toggle('wide',wide);
  popup.innerHTML=`<div class="line top"><h2 id="modal-title">${esc(title)}</h2>
    ${button('dismiss','×','text','aria-label="Close"')}</div>${body}`;
  if(!popup.open) popup.showModal();
  popup.querySelector('input, [autofocus]')?.focus();
}

function updateMute() {
  for(const b of document.querySelectorAll('[data-act="mute"]')) b.textContent=muted?'Sound off':'Sound on';
}
function rememberFocus() {
  const item=document.activeElement;
  if(!lobby.contains(item) || !item?.dataset.act) return ()=>{};
  const {act,key,seat}=item.dataset;
  return ()=>[...lobby.querySelectorAll('button')].find(b=>b.dataset.act===act &&
    b.dataset.key===key && b.dataset.seat===seat)?.focus({preventScroll:true});
}
function draw() {
  const focus=rememberFocus();
  if (current?.seat>=0 && selected!==current.slots[current.seat].key) {
    selected=current.slots[current.seat].key;
    career.select(selected);
  }
  if(playing()) {
    if(current.round===active) return;
    dismiss();
    view?.dispose();
    active=current.round;
    keep.hidden=true;
    view=play(current,{pause,muted,fail});
    return;
  }
  if(view) {
    dismiss();view.dispose();view=null;
  }
  keep.hidden=false;
  if(current?.phase==='result') {
    const id=current.id+'-'+current.seat;
    if(active!==current.round || lastResult?.id!==id) {
      active=current.round;
      lastResult=result(active.game,current.seat,id,active.initial.bots.filter(b=>!b).length);
      career.finish(lastResult);
    }
    const data=career.load();
    lobby.innerHTML=report(current,lastResult,data,career.saved);
  } else {
    active=null;lastResult=null;
    lobby.innerHTML=hall(current,selected,career.load().heroes[selected]);
  }
  focus();
}

function closeRoom(reloading=false) {
  current?.close(reloading);
  current=null;
  if(!reloading) history.replaceState(null,'',linkFor(null));
  dismiss();
  draw();
}
function fail(reason) {
  closeRoom();
  show('Unable to play','<p>'+esc(reason)+'</p>'+button('dismiss','Back to heroes','gold'));
}
function enter(role,room=null,listed=false,saved=null) {
  dismiss();
  current?.close();
  if(room) history.replaceState(null,'',linkFor(room));
  try {
    current=session({role,room,key:selected,listed,saved,change:draw,notice,fail});
    if(role==='solo') current.send({type:'start'});
    else draw();
  } catch(error) {
    console.error(error);
    fail('This room could not be opened. Try a new room.');
  }
}
function pause() {
  if(!playing() || popup.open) return;
  view?.pause(true);
  const keys=helpKeys().map(([key,desc])=>`<div><kbd>${esc(key)}</kbd> ${esc(desc)}</div>`).join('');
  show(online()?'Match in progress':'Practice paused',
    `<p>${online()?'The match continues while the menu is open. ':''}Bring the treasure to your base to win.</p>
    <div class="keys">${keys}</div>
    <div class="actions">${button('leave','Leave match')+button('mute','Sound on')+button('dismiss','Resume','gold','autofocus')}</div>`,true);
  updateMute();
}
function leave(home=false) {
  if(!current || current.phase==='joining' || current.role==='solo' && current.phase==='result') {
    closeRoom();
    if(home) location.assign('./');
    return;
  }
  view?.pause(true);
  const title=host()?'Close this room?':'Leave the '+(playing()?'match':'room')+'?';
  const hint=host()?'This ends the room for everyone.':playing()?online()?'A bot takes your place.':'Your current practice run will end.':'Your seat will be released.';
  show(title,'<p>'+hint+'</p><div class="actions">'+button('dismiss','Cancel')+
    button(home?'confirm-home':'confirm',host()?'Close room':'Leave','gold')+'</div>');
}
async function copyLink() {
  const room=current?.room;
  if(!room) return;
  try {
    await navigator.clipboard.writeText(linkFor(room));
    if(popup.open) dismiss();
    notice('Invite link copied');
  } catch {
    if(current?.room!==room) return;
    show('Invite friends',inviteText(room));
    popup.querySelector('input').select();
  }
}
function browse() {
  show('Public rooms',
    `<p id="availability">Checking for open rooms…</p><div id="open-rooms"></div>
    <div class="actions">${button('join','Join by link')+button('public','Host public match','gold')}</div>`);
  let shown='';
  const update=rooms=>{
    const html=publicRows(rooms);
    if(shown===html) return;
    q('#open-rooms').innerHTML=html;
    shown=html;
  };
  update([]);
  unwatch=directory(update,s=>{
    if(q('#availability')) q('#availability').textContent=s==='subscribed'?
      'Choose a room to play a 2v2 match. Bots can fill open seats.':
      s==='local'?'Offline · Rooms in other tabs only.':'Reconnecting…';
  });
}
function joinDialog() {
  show('Join a room',`<form id="join"><label for="invite">Underkeep invite link or code</label>
    <input id="invite" required spellcheck="false" autocomplete="off" maxlength="2048">
    <p role="alert" id="message"></p><button class="gold">Join room</button></form>`);
}
popup.addEventListener('submit',e=>{
  e.preventDefault();
  const room=inviteCode(q('#invite').value);
  if(room) enter('guest',room);
  else q('#message').textContent='Enter an Underkeep invite link or a 24-character room code.';
});
popup.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
q('#home').addEventListener('click',e=>{
  if(current) {e.preventDefault();leave(true);}
});


document.addEventListener('click',e=>{
  const el=e.target.closest('button[data-act]');
  if(!el || el.disabled) return;
  const {act,key,room,seat}=el.dataset;
  switch(act) {
    case 'dismiss': return dismiss();
    case 'guide': return show('How to play',guide(),true);
    case 'history': return show('Match history',journal(career.load()),true);
    case 'skills': return show(HEROES[selected].name,showSkills(selected));
    case 'mute':
      muted=!muted;view?.mute();updateMute();return;
    case 'pick':
      if (!Object.hasOwn(HEROES,key)) return;
      if(current) return current.send({type:'pick',key});
      selected=key;career.select(key);draw();return;
    case 'solo': return enter('solo');
    case 'invite': return enter('host',randomCode());
    case 'browse': return browse();
    case 'join': return joinDialog();
    case 'public': return enter('host',randomCode(),true);
    case 'enter': if(validCode(room)) enter('guest',room);return;
    case 'leave': return leave();
    case 'confirm-home': closeRoom();location.assign('./');return;
    case 'confirm': return closeRoom();
    case 'copy': return copyLink();
    case 'moveSeat': return current.send({type:act,target:Number(seat)});
    case 'remove': return show('Release this seat?',
      '<p>The player will leave the room. A bot can fill the seat.</p><div class="actions">'+
      button('dismiss','Cancel')+button('release','Release seat','gold','data-seat="'+Number(seat)+'"')+'</div>');
    case 'release': dismiss();return current.send({type:act,seat:Number(seat)});
    case 'start': case 'again': case 'lobby': case 'ready': case 'list':
      return current.send({type:act});
  }
});
window.addEventListener('keydown',e=>{
  if(e.defaultPrevented || e.repeat || popup.open || playing()) return;
  if(e.key==='Escape') {
    if(current) leave();
    else location.assign('./');
  } else if(e.key==='Enter' && document.activeElement===document.body && !current) enter('solo');
});
window.addEventListener('pagehide',()=>{
  unwatch?.();
  current?.close(true);
  view?.dispose();
});
window.addEventListener('pageshow',e=>{if(e.persisted) location.reload();});
updateMute();
const room=new URLSearchParams(location.search).get('room');
if(!room) draw();
else if(!validCode(room)) fail('The invite link is incomplete.');
else {
  const saved=performance.getEntriesByType('navigation')[0]?.type==='reload' && hostSave(room);
  enter(saved?'host':'guest',room,false,saved);
}
