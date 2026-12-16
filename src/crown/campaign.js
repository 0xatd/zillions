import { loadPaint } from './paint.js';
import { doorKnock } from './command-audio.js';
import { script, companions, paths, frame } from './chronicle.js';
import { POWERS } from './sim-gear.js';
import { emblem } from './command-art.js';
import { library, newRun, activeRoom, stage, proceed, offers, difficulties, missionSetup, record } from './journey.js';

const root=document.getElementById('chronicle');
const arena=document.getElementById('battle');
const shelf=library(()=>window.localStorage);
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
let slot=shelf.active();
let journey=shelf.load(slot) || newRun(seed());
let fighting=false;

const num=n=>String(n).padStart(2,'0');
const clock=s=>Math.floor(s/60)+':'+num(s%60);
const btn=(action,label,style='')=>`<button type="button" data-do="${action}" class="${style}">${label}</button>`;
const next=(action,label)=>btn(action,label+' <i>›</i>','primary');
const ally=()=>companions[journey.companion];
const depth=()=>journey.records.length;

function panel(key,i) {
  const {file,x,y}=frame(key,i);
  return `<div class="painting" style="background-image:url(${file});background-position:${1+.98*x}% ${1+.98*y}%"></div>`;
}
function quote(speaker,line) {
  return `<blockquote>“${line}”<cite>${speaker}</cite></blockquote>`;
}
function page(name,html) {
  root.hidden=false;
  root.className=name;
  root.innerHTML=`<nav aria-label="Fen’s story">
    <a href="./" class="back"><i>‹</i> Zillions</a>
    ${btn('home','Story','home-link')}
    ${btn('saves','Save '+slot)}
    <a href="storyboard.html#cover" title="Illustrated scenes and ending">Storyboard <span>↗</span></a>
    </nav>
    ${shelf.saved?'':'<div class="warning" role="alert">Browser storage unavailable. Progress lasts until you close or reload this page.</div>'}
    <section>${html}</section>`;
  const h=root.querySelector('h1');
  document.title=h.textContent+' · Zillions';
  h.tabIndex=-1;
  h.focus({preventScroll:true});
  window.scrollTo(0,0);
}
function levelPicker() {
  return `<label class="level">Difficulty <select id="challenge">${Object.keys(difficulties).map(level=>
    `<option${level===journey.level?' selected':''}>${level}</option>`).join('')}</select></label>`;
}
function cover() {
  page('cover',`<div>
    <small>Fen’s story &nbsp; / &nbsp; Solo adventure</small>
    <h1>The Last Door</h1>
    <p class="lead">Highmere is burning. You have orders to close the gate. From the wall, you can still see children in the street.</p>
    <div class="task"><strong>Hold the River Gate &nbsp; · &nbsp; 4:30</strong>
      <p>Keep the horde back until nine wagons get out. Your guard replenishes up to 18 defenders.</p></div>
    <div class="actions">${next('start','Begin the siege')}${levelPicker()}</div>
    <p class="aside">You play as Fen, a ranger. Wins save in this browser.</p>
  </div>`);
}
function brief() {
  const key=activeRoom(journey),m=script[key],c=ally(),first=key==='cells';
  const extra=key==='sluice'?(journey.route[2]==='kiln'?
    'The woman points to a boat token in his pocket. “Where did you find my fare?”':
    'The woman sees the paper boat. “Do you live over the pear tree? I used to see your light.”'):
    key==='warden'?(journey.route[4]==='choir'?
      'His green cloak is still wound around the bell. For the first time in his life Fen approaches a gate without the colors of the watch.':
      'Around his wrist Fen wears a piece of the rope the two sisters held for him.'):'';
  page('brief',`<div class="art">${panel(key,0)}
    <div class="caption"><small>${m.place}</small>
      <p>${m.shots[0]}</p>${first?quote(c.name,c.first):extra?`<p>${extra}</p>`:''}</div>
    </div><div class="text">
      <small>Escape Highmere &nbsp; / &nbsp; Room ${depth()} of 5</small>
      <h1>${m.title}</h1>
      <p class="lead">${m.goal}</p>
      <p class="tip">${m.tip}</p>
      <div class="company">${panel('friends',c.panel)}
      <div><strong>${c.name} <span>· ${c.role}</span></strong><p>${c.ability}</p></div></div>
      ${first?`<p>${c.bond}</p><p class="aside">Your gear was lost in the fall. What you find below stays with you until you escape.</p>`:kit()}
      <div class="actions">${next('start',first?'Break out':'Enter room')}${levelPicker()}</div>
    </div>`);
}
function kit() {
  const {level,gold}=journey.carry;
  const names=journey.powers.map(key=>POWERS.find(p=>p.key===key).name);
  return `<small>Fen &nbsp; / &nbsp; Level ${level} &nbsp; / &nbsp; ${gold} gold</small><p class="aside">${names.join(' · ')}</p>`;
}

function upgrade() {
  const key=journey.route[depth()-1],m=script[key];
  const caption='<small>'+m.title+'</small><p>Health and mana restored. Gold, gear and experience stay with you.</p>';
  page('choice',`<div class="art">${panel(key,1)}<div class="caption">${caption}</div></div>
    <div class="text"><small>Room ${depth()-1} cleared &nbsp; / &nbsp; Fen</small>
      <h1>Choose a gift</h1>
      <p>Upgrade a spell for the rest of this escape.</p>
      ${offers(journey).map(p=>`<button type="button" data-do="take-${p.key}" class="decision">
        <span class="glyph">${emblem('sniper',p.slot)}</span>
        <span><strong>${p.name}</strong>${p.slot>=journey.carry.level?` <b>From level ${p.slot+1}</b>`:''}<span>${p.detail}</span></span>
      </button>`).join('')}
    </div>`);
}
function fork() {
  const options=paths[depth()];
  page('fork',`<div><small>The escape &nbsp; / &nbsp; Room ${depth()} of 5</small><h1>Choose a passage</h1>
    <div class="routes">${options.map(k=>`<button data-do="take-${k}">
      ${panel(k,0)}<small>${script[k].place}</small>
      <strong>${script[k].title} &nbsp; ›</strong><p>${script[k].goal}</p>
    </button>`).join('')}</div></div>`);
}

function aftermath() {
  const key=activeRoom(journey),m=script[key],r=journey.records.at(-1);
  const line=key==='sluice'?quote(ally().name,ally().answer):quote(m.speaker,m.line);
  const action=key==='gate'?'Wake below the city':key==='warden'?'Knock · 0 of 3':'Choose a gift';
  page('results',`<div class="art">${key==='warden'?panel('dawn',0):panel(key,2)}
      <div class="caption">${line}</div></div>
    <div class="text">
      <small>${key==='gate'?'63 saved &nbsp; / &nbsp; Highmere falls':'Room '+(depth()-1)+' of 5 &nbsp; / &nbsp; Cleared'}</small>
      <h1>${key==='gate'?'Three knocks':m.title}</h1>
      <p class="lead">${m.shots[1]}</p><p>${m.shots[2]}</p>
      <div class="score">
        <strong>${clock(r.time)} &nbsp; · &nbsp; ${r.kills} kills &nbsp; · &nbsp; ${r.deaths} deaths</strong>
        <p>${r.gold} gold earned &nbsp; · &nbsp; ${shelf.saved?'Progress saved':'Room complete'}</p>
      </div>
      <div class="actions">${next(key==='warden'?'knock':'take',action)}</div>
    </div>`);
}
function defeat(g) {
  const key=activeRoom(journey),m=script[key];
  page('results',`<div class="art">${panel(key,1)}</div>
    <div class="text"><small>${m.title} &nbsp; / &nbsp; Defeat</small>
      <h1>${g.reason}</h1><p class="lead">${m.tip}</p>
      <p>Try again from the start of this ${key==='gate'?'siege.':'room with your companion and the gear you had when you entered.'}</p>
      <div class="actions">${next('start','Try again')}${levelPicker()}</div>
      <p class="aside">${btn('home','Back to briefing')}</p></div>`);
}

// Make the signal from the siege the player's last order. The book is
// separate. Reopening an unfinished ending returns to the final checkpoint.
function knock(button) {
  const count=Number(button.dataset.hits || 0)+1;
  button.dataset.hits=count;
  button.textContent=count<3?'Knock · '+count+' of 3':'Listen…';
  doorKnock();
  if(count<3) return;
  button.disabled=true;
  const place=root.querySelector('.caption');
  place.innerHTML='<p role="status">The sound of the ferry gets smaller.</p>';
  setTimeout(()=>{
    if(!button.isConnected) return;
    doorKnock(true);
    place.innerHTML='<p role="status">Three knocks come back.</p>';
    button.textContent='Open the door ›';
    button.dataset.do='take';
    button.disabled=false;
    button.focus({preventScroll:true});
  },1600);
}

function end() {
  const c=ally(),m=script.dawn;
  const sum=journey.records.slice(1).reduce((a,r)=>a+r.time,0);
  page('end',`<div class="art">${panel('dawn',1)}
      <div class="caption">${quote(m.speaker,m.line)}</div></div>
    <div class="text">
      <small>${m.place} &nbsp; / &nbsp; Escaped in ${clock(sum)}</small>
      <h1>${m.title}</h1>
      <p class="lead">${m.shots[0]}</p><p>${m.shots[1]}</p><p>${m.shots[2]}</p>
      <p>${c.last}</p>
      <div class="actions">${next('again','New escape')}${btn('retell','Replay from the siege','minor')}</div>
      <p class="aside">New escape starts in the cells with a different companion. Either choice starts a fresh run in this save.</p>
    </div>`);
}

function saves() {
  const rows=[1,2,3].map(n=>{
    const j=n===slot?journey:shelf.load(n);
    const labels={cover:'New story',end:'Escaped Highmere',power:'Choose a gift',path:'Choose a passage'};
    const label=j ? labels[stage(j)] || script[activeRoom(j)].title : labels.cover;
    return `<button type="button" class="${n===slot?'here':''}" data-do="slot-${n}"><em>${num(n)}</em>
      <span>${label}<small>${j?.records.length?companions[j.companion].name+' · '+(j.records.length-1)+'/5 rooms':'Start at the siege'}</small></span>
      <b>${n===slot?'Active':'Open ›'}</b></button>`;
  });
  page('saves',`<div class="text"><small>The Last Door</small><h1>Story saves</h1>
    <p>Cleared rooms and choices save here in this browser. You can switch stories without losing a checkpoint.</p>
    <div class="rows">${rows.join('')}</div>${btn('home','Back to story','minor')}</div>`);
}
function home() {
  const render={cover,brief,power:upgrade,path:fork,result:aftermath,end};
  render[stage(journey)]();
}

async function battle() {
  const setup=missionSetup(journey);
  if (fighting) return;
  if (!setup) return home();
  fighting=true;
  root.className='travel';
  root.innerHTML=`<div class="load" role="status">${panel(setup[0].room,0)}
    <div><small>Gathering your company</small>${setup[0].title}</div></div>`;
  let scene,hud,raf;
  function clear() {
    fighting=false;
    cancelAnimationFrame(raf);
    hud?.dispose();
    scene?.dispose();
    arena.replaceChildren();
    arena.hidden=true;
    root.hidden=false;
  }
  function failed(error) {
    if (!fighting) return;
    console.error(error);
    clear();
    page('saves',`<div class="text"><h1>Battle interrupted</h1>
      <p>Check your connection and WebGL support. Completed missions are safe.</p>
      <div class="actions">${btn('start','Try again','primary')}${btn('home','Return','minor')}</div></div>`);
  }
  try {
    const [sim,world,commands,paint]=await Promise.all([
      import('./sim.js'),import('./scene.js'),import('./command.js'),loadPaint(setup[0].kind),
    ]);
    const g=sim.createBattle(...setup);
    root.hidden=true;
    arena.innerHTML='<canvas id="battle-field" aria-label="Battlefield"></canvas><div id="battle-ui"></div>';
    arena.hidden=false;
    const canvas=arena.firstElementChild;
    scene=world.createScene(canvas,g,paint);
    canvas.addEventListener('webglcontextlost',()=>{if(canvas.isConnected) failed(Error('Lost WebGL context.'));},{once:true});
    hud=commands.mountBattle(arena.lastElementChild,g,scene,{
      onExit(){clear();home();},
      onRetry(){clear();battle();},
    });
    let prev=0,finish=null;
    function loop(now) {
      try {
        const dt=prev?Math.min(.1,Math.max(0,(now-prev)/1000)):0;
        prev=now;
        if (!document.hidden) {
          if (!hud.paused && !g.outcome) sim.advance(g,dt);
          if (g.outcome && finish===null) {
            if (g.outcome==='won') journey=shelf.save(slot,record(journey,g));
            finish=now+1300;
          }
          if (finish!==null && now>=finish) {
            clear();
            if (g.outcome==='won') home();
            else defeat(g);
            return;
          }
          scene.render(g,dt);
          hud.update(g,dt);
        }
        raf=requestAnimationFrame(loop);
      } catch (error) {failed(error);}
    }
    raf=requestAnimationFrame(loop);
  } catch (error) {failed(error);}
}

root.addEventListener('change',e=>{
  if(e.target.id!=='challenge') return;
  const level=e.target.value;
  const previous=journey;
  journey=shelf.save(slot,{...previous,level});
  // Another tab may have saved a later stage at the same difficulty.
  if (!shelf.saved || previous.records!==journey.records || level!==journey.level) home();
});
root.addEventListener('click',e=>{
  const button=e.target.closest('[data-do]');
  if(!button || fighting) return;
  const [key,arg]=button.dataset.do.split('-');
  switch(key) {
    case 'home':home();break;
    case 'saves':saves();break;
    case 'slot':
      if(slot!==+arg) {
        slot=+arg;
        shelf.select(slot);
        journey=shelf.load(slot) || newRun(seed());
      }
      home();break;
    case 'start':battle();break;
    case 'take':journey=shelf.save(slot,proceed(journey,arg));home();break;
    case 'knock':knock(button);break;
    case 'retell':journey=shelf.save(slot,newRun(seed(),{...journey,records:[]}));home();break;
    case 'again':journey=shelf.save(slot,newRun(seed(),journey));home();break;
  }
});
home();
