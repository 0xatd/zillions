import { choices, works, titles, night, season, eyeNames } from './settlement.js';
import { islandFilms } from './film-tide.js';
import { campaignPosition, campaignStops, chapterName } from './chapters.js';
import { scenes, watch } from './film.js';
import { screenplay } from './film-script.js';
import { loadPaint } from './paint.js';
import { doorKnock } from './command-audio.js';
import { script, companions, paths, frame } from './chronicle.js';
import { ITEMS, KEY_GIFTS, POWERS } from './sim-gear.js';
import { emblem, equipment, portrait } from './command-art.js';
import { library, newRun, activeRoom, stage, proceed, offers, difficulties, missionSetup, record, replayMission } from './journey.js';

const root=document.getElementById('chronicle');
const arena=document.getElementById('battle');
const travel=document.getElementById('travel');
const shelf=library(()=>window.localStorage);
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
let slot=shelf.active();
let journey=shelf.load(slot) || newRun(seed());
let fighting=false,job,replay;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');

const num=n=>String(n).padStart(2,'0');
const clock=s=>Math.floor(s/60)+':'+num(s%60);
const btn=(action,label,style='')=>`<button type="button" data-do="${action}" class="${style}">${label}</button>`;
const next=(action,label)=>btn(action,label,'primary');
const ally=()=>companions[journey.companion];
const depth=()=>journey.records.length;

function panel(key,i) {
  const {file,grid,x,y,size}=frame(key,i);
  return `<div class="painting" data-art="${key}" style="${grid===2?'aspect-ratio:16/9;':''}background-image:url(${file});background-size:${size};background-position:${1+.98*x}% ${1+.98*y}%"></div>`;
}
function quote(speaker,line) {
  return `<blockquote>“${line}”<cite>${speaker}</cite></blockquote>`;
}
function page(name,html,init) {
  const book=(journey.escapes || stage(journey)==='end' || journey.camp) && ['itinerary','end'].includes(name);
  const nav=name==='itinerary'?'':btn('map','Campaign map');
  function render() {
    root.className=name;
    root.classList.toggle('from-field',root.hidden);
    root.hidden=false;
    root.innerHTML=`${shelf.saved?'':'<div class="warning" role="alert">Browser storage unavailable. Progress lasts until you close or reload this page.</div>'}
      <section>${html}</section>
      <nav aria-label="Fen’s story">
        ${nav}
        ${name==='saves'?'':btn('saves','Saves')}
        ${book?'<a href="storyboard.html#cover">Storyboard</a>':''}
        <a href="./" class="back">Main menu</a>
      </nav>`;
    const h=root.querySelector('h1');
    document.title=h.textContent+' · Zillions';
    h.tabIndex=-1;
    h.focus({preventScroll:true});
    window.scrollTo(0,0);
    init?.();
  }
  if(!root.className || root.hidden || !document.startViewTransition || reducedMotion.matches) return render();
  // Keep the outgoing illustration in view while the next page comes in.
  root.inert=true;
  const transition=document.startViewTransition(()=>{root.inert=false;render();});
  // A second choice can arrive before the first crossfade starts. The
  // browser cancels that animation, but still applies both page updates.
  transition.ready.catch(error=>{if(error.name!=='AbortError') throw error;});
}
function levelPicker() {
  return `<label class="level">Difficulty <select id="challenge">${Object.keys(difficulties).map(level=>
    `<option${level===(replay || journey).level?' selected':''}>${level}</option>`).join('')}</select></label>`;
}

// Only reached rooms have a preview. Keep the previous painting in place
// while the selected one loads, even if the player moves on immediately.
function browseMissions(restore) {
  const list=root.querySelector('ol');
  let painting=root.querySelector('.painting');
  const original=painting.outerHTML;
  let selected,request=0;
  async function show(row) {
    const room=row?.dataset.preview;
    if(selected===room) return;
    selected=room;
    const id=++request;
    if(room) {
      const image=new Image();
      image.src=frame(room,0).file;
      try {await image.decode();} catch {if(id===request) selected=null;return;}
    }
    if(!list.isConnected || id!==request) return;
    const previous=painting;
    previous.insertAdjacentHTML('afterend',room?panel(room,0):original);
    painting=previous.nextElementSibling;
    if(reducedMotion.matches) previous.remove();
    else {
      painting.animate({opacity:[0,1]},240);
      previous.animate({opacity:0},240).onfinish=()=>previous.remove();
    }
  }
  list.addEventListener('pointerover',e=>{
    if(e.pointerType==='mouse') show(e.target.closest('li'));
  });
  list.addEventListener('pointerleave',()=>show(list.querySelector('li:focus-within')));
  list.addEventListener('focusin',e=>show(e.target.closest('li')));
  list.addEventListener('focusout',e=>{if(!list.contains(e.relatedTarget)) show(null);});
  if(restore!=null) list.querySelector(`[data-do="replay-${restore}"]`)?.focus();
}

function campaignMap() {
  const restore=replay?.records.length;
  replay=null;
  const {index,cleared,title,phase}=campaignPosition(journey);
  const stops=campaignStops(journey);
  const room=journey.camp?'coast':phase==='end'?'dawn':stops[index].room || journey.route[index-1];
  const labels={power:'Choose a gift',result:'Continue the story',end:'Make landfall'};
  const steps=stops.map((stop,i)=>{
    const name=`<span>${num(i+1)}</span>${stop.name}`;
    if(stop.locked) return `<li class="ahead"><button disabled>${name}</button></li>`;
    if(stop.cleared) return `<li class="past" data-preview="${stop.room}">
      ${btn('replay-'+i,name+'<em>Replay</em>')}
      <button type="button" data-do="film-${stop.room}" class="film-link" aria-label="Scenes from ${stop.name}">Scenes</button></li>`;
    return `<li class="current" aria-current="step">
      ${btn('home',name+'<em>'+(phase==='cover'?'Start':'Continue')+'</em>','primary')}
      ${stop.room?btn('opening','Opening','film-link'):''}</li>`;
  }).join('');
  const coast=journey.camp?`<li class="current" aria-current="step">
    ${btn('home','Orosythos <em>Night '+(night(journey)+1)+'</em>','primary')}
    ${btn('coast','Scenes','film-link')}</li>`:'';
  page('itinerary',`${panel(room,journey.camp?season(journey):phase==='result'?2:0)}
    <div class="menu">
      <small>${cleared} of ${paths.length} cleared</small><h1>Highmere</h1>
      <ol aria-label="Campaign missions">${steps}${coast}</ol>
      ${labels[phase]?next('home',labels[phase]):''}
      <div class="extras">
        ${cleared?btn('story','Story so far','film-link'):''}
        ${journey.camp||phase==='end'?btn('film-dawn','The Magpie','film-link'):''}
        ${journey.camp?`<span>${title}</span>`:''}
      </div>
    </div>`,()=>browseMissions(restore));
}

function cover() {
  page('cover',`${panel('gate',0)}
    <div class="menu">
      <h1>The River Gate</h1>
      <div class="exchange">
        <b>Fen</b><span>You can take one more, Bess.</span>
        <b>Bess</b><span>That’s my sister’s seat.</span>
      </div>
      <div class="actions">
        <button type="button" class="primary" data-do="start" title="${script.gate.goal}">Defend the gate</button>
        ${btn('opening','Watch opening','film-link')}
        ${levelPicker()}
      </div>
    </div>`);
}

function replayPage(g) {
  const key=activeRoom(replay),m=script[key],won=g?.outcome==='won';
  const index=replay.records.length;
  const summary=g?scoreLine(g.stats,Math.ceil(g.time)):m.goal;
  page('replay',`${panel(key,g?won?2:1:0)}
    <div class="menu"><small>Replay · Mission ${index+1} of ${paths.length}</small>
      <h1>${m.title}</h1>
      ${g?`<strong>${won?'Mission cleared':g.reason}</strong>`:''}
      <p class="lead">${summary}</p>
      <p class="aside">${g?won?'Your campaign save is unchanged.':m.tip:'Replaying leaves your progress and gear untouched.'}</p>
      <div class="actions">
        ${won?next('map','Back to missions'):next('start',g?'Try again':'Start replay')}
        ${won?btn('start','Play again','minor'):levelPicker()}
      </div>
    </div>`);
}

function scoreLine({kills,deaths},time) {
  return `${clock(time)} · ${kills} ${kills===1?'kill':'kills'} · ${deaths} ${deaths===1?'death':'deaths'}`;
}

function brief() {
  const key=activeRoom(journey),m=script[key],c=ally(),first=key==='cells';
  const orders={cells:'Break out',kiln:'Cross the vault',crypt:'Enter the crypt',sluice:'Free the prisoners',
    choir:'Silence the bells',bridge:'Cross the bridge',warden:'Face the Gaoler'};
  const extra=key==='sluice'?(journey.route[2]==='kiln'?
    'Rill sees the brass token in his pocket. “Where did you find my fare?”':
    'Rill sees the paper boat in his hand. “Did my sister get my letter?”'):
    key==='warden'?(journey.route[4]==='choir'?
      'Someone behind him calls, “All clear?” Fen feels the torn hem of his cloak. “Give me a minute.” He turns to check.':
      'A length of Rill’s rope is still knotted around Fen’s wrist.'):'';
  page('brief',`<div class="art">${panel(key,0)}
    <div class="caption"><small>${m.place}</small>
      <p>${m.shots[0]}</p>${first?quote(c.name,c.first):extra?`<p>${extra}</p>`:''}
      ${btn('opening','Watch opening','film-link')}</div>
    </div><div class="text">
      <small>${chapterName(campaignPosition(journey).chapter)}</small>
      <h1>${m.title}</h1>
      <p class="lead">${m.goal}</p>
      <p class="tip">${m.tip}</p>
      <div class="company">${panel('friends',c.panel)}
      <div><strong>${c.name} <span>· ${c.role}</span></strong><p>${c.ability}</p></div></div>
      ${first?`<details><summary>How Fen knows ${c.name}</summary><p>${c.bond}</p></details>
        <p class="aside"><strong>First key</strong> · West makes arrows bounce off slowed foes. East heals you when you dodge.</p>`:kit()}
      ${pack()}
      <div class="actions">${next('start',orders[key])}${levelPicker()}</div>
    </div>`);
}
function pack() {
  const items=journey.carry?.items;
  if (!items?.length) return '<p class="aside">Gear and unused supplies stay with you through landfall.</p>';
  return `<div class="satchel"><small>Fen’s pack</small>${items.map(key=>{
    const item=ITEMS.find(i=>i.key===key);
    return `<span role="img" aria-label="${item.name}" title="${item.name} · ${item.detail}">${equipment(key)}</span>`;
  }).join('')}</div>`;
}
function kit() {
  const {level,gold}=journey.carry;
  const names=journey.powers.map(key=>POWERS.find(p=>p.key===key).name);
  if (journey.gift) names.unshift(KEY_GIFTS[journey.gift].name);
  return `<small>Fen &nbsp; / &nbsp; Level ${level} &nbsp; / &nbsp; ${gold} gold</small><p class="aside">${names.join(' · ')}</p>`;
}

function upgrade() {
  const key=journey.route[depth()-1],m=script[key];
  const caption='<small>'+m.title+'</small><p>Health and mana restored. Gold, gear and experience stay with you.</p>';
  page('choice',`<div class="art">${panel(key,1)}<div class="caption">${caption}</div></div>
    <div class="text"><small>Mission ${depth()} cleared &nbsp; / &nbsp; Fen</small>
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
  page('fork',`<div><small>${chapterName(campaignPosition(journey).chapter)}</small><h1>Choose a passage</h1>
    <div class="routes">${options.map(k=>`<button data-do="take-${k}">
      ${panel(k,0)}<small>${script[k].place}</small>
      <strong>${script[k].title} &nbsp; ›</strong><p>${script[k].goal}</p>
    </button>`).join('')}</div></div>`);
}

function aftermath() {
  const key=activeRoom(journey),m=script[key],r=journey.records.at(-1);
  const line=key==='sluice'?quote(ally().name,ally().answer):quote(m.speaker,m.line);
  const action=key==='gate'?'Wake below the city':key==='warden'?'Knock · 0 of 3':'Choose a gift';
  page('results',`<div class="art">${panel(key,2)}
      <div class="caption">${line}</div></div>
    <div class="text">
      <small>${key==='gate'?m.title:'Mission '+depth()} · Cleared</small>
      <h1>${key==='gate'?'Three knocks':m.title}</h1>
      ${key==='gate'?`<p class="lead">All 63 people are across. Then Fen hears three knocks under the grate.</p>
        <p>He drops the gate. The wall gives way beneath him.</p>`:`<p class="lead">${m.shots[1]}</p><p>${m.shots[2]}</p>`}
      <div class="score">
        <strong>${scoreLine(r,r.time)}</strong>
        <p>${r.gold} gold earned &nbsp; · &nbsp; ${shelf.saved?'Progress saved':'Room complete'}</p>
      </div>
      ${key==='cells' && journey.gift?`<p><strong>${KEY_GIFTS[journey.gift].name}</strong> · ${KEY_GIFTS[journey.gift].detail}</p>`:''}
      ${key==='gate' && journey.carry?.items.length?pack():''}
      <div class="actions">${next(key==='warden'?'knock':'take',action)}
        ${key==='warden'?'':btn('closing','Watch scene','film-link')}</div>
    </div>`);
}
function defeat(g) {
  if(g.coast)return campLoss(g);
  const key=activeRoom(journey),m=script[key];
  page('results',`<div class="art">${panel(key,1)}</div>
    <div class="text"><small>${m.title} &nbsp; / &nbsp; Defeat</small>
      <h1>${g.reason}</h1><p class="lead">${m.tip}</p>
      <p>Try again from the start of this ${key==='gate'?'siege.':'room with your companion and the gear you had when you entered.'}</p>
      <div class="actions">${next('retry','Try again')}${levelPicker()}</div>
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
  place.innerHTML='<p role="status">The mooring rope goes slack.</p>';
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
  page('end',`<div class="art">${panel('dawn',2)}
      <div class="caption">${quote(m.speaker,m.line)}</div></div>
    <div class="text">
      <small>Highmere &nbsp; / &nbsp; Escaped in ${clock(sum)}</small>
      <h1>${m.title}</h1>
      <p class="lead">${m.shots[0]}</p><p>${m.shots[1]}</p><p>${m.shots[2]}</p>
      <p>${c.last}</p>
      <div class="actions">${next('land','Settle the coast')}</div>
      <div class="actions">${btn('again','New escape','minor')}${btn('retell','Start over','minor')}</div>
    </div>`);
}

function confirmRestart(skipGate) {
  const title=skipGate?'New escape':'Start over';
  const start=skipGate?'Begin in the cells with a different companion.':'Begin at the River Gate.';
  page('restart',`${panel(skipGate?'cells':'gate',0)}
    <div class="menu"><small>Save ${slot} · ${depth()} missions cleared</small>
      <h1>${title}?</h1>
      <p class="lead">${start} This replaces your completed run in slot ${slot}.</p>
      <p class="aside">To play a single mission and keep this run, choose it on the campaign map.</p>
      <div class="actions">${next('home','Keep this save')}
        ${btn('replace-'+(skipGate?'cells':'gate'),'Replace save '+slot)}</div></div>`);
}

function camp() {
  const day=season(journey),completed=night(journey);
  const {houses}=journey.camp;
  const towns=houses.map(key=>works[key][0]).join(' · ');
  const report=[
    'The Magpie is in pieces. Turn her timbers into a home for the survivors before the rains come.',
    'A thread of green circles Fen’s pupils. A woman came to the fire and asked for her house back.',
    'Fen can see through the walls of Eyne. Tonight a wyvern follows the lights down to the coast.',
    'The eighth hearth still burns. Fen’s eyes light the path home. His voice calls to Bess from behind the door.',
  ][day];
  const jobs=choices[day].map(key=>{
    const [name,detail]=works[key];
    return `<button class="decision" type="button" data-do="build-${key}">
      <span><strong>${name}</strong><span>${detail}</span></span><i>›</i></button>`;
  }).join('');
  page('camp',`<div class="art">${panel('coast',day)}
    <div class="caption"><div class="camp-identity">${portrait('sniper',day)}<small>Fen &nbsp; / &nbsp; ${eyeNames[day]}</small></div>
      <p>${report}</p></div>
    </div><div class="text">
    <small>Orosythos &nbsp; / &nbsp; Night ${completed+1}${day<3?' of 3':' · Survival'}</small>
    <h1>${titles[day]}</h1>
    <p class="lead">Gather ${day?3:2} bundles of timber. Build at the fire and hold off three waves.</p>
    <p class="tip">${houses.includes('well')?'The cistern keeps your water clean.':'The blue spring refills water.'} The black frog repairs camp but calls the Brineborn.</p>
    <div class="plan"><small>${day===3?'Choose tonight’s work':'Choose a building'} &nbsp; / &nbsp; Start night</small>${jobs}</div>
    <div class="camp-foot">${levelPicker()}${btn('map','Camp record','film-link')}</div>
    <p class="aside">${towns?'Built · '+towns:'Your buildings and gear carry forward at dawn.'}</p>
    ${pack()}</div>`);
}

function campLoss(g) {
  const reason=g.fallen?'Dodge the red circles and use the spring east of camp to recover.':
    !g.coast.built?'Collect the marked timber and stand by the fire to finish building. The rain damages an unfinished camp.':
    g.coast.water<=0?'Dry camp takes extra damage. Get clean water from the blue spring east of the fire.':
    'Keep enemies outside the camp ring. Stand before the black frog in the north for two seconds to repair the camp.';
  page('results',`<div class="art">${panel('coast',season(journey))}</div>
    <div class="text"><small>Orosythos &nbsp; / &nbsp; Night ${g.mission.night}</small>
      <h1>${g.reason}</h1><p class="lead">${reason}</p>
      <p>Your last dawn is safe. Try the same plan or choose another.</p>
      <div class="actions">${next('retry','Retry night')}${levelPicker()}</div>
      <p class="aside">${btn('home','Change plans')}</p></div>`);
}


function saves() {
  replay=null;
  const rows=[1,2,3].map(n=>{
    const j=n===slot?journey:shelf.load(n);
    const label=j?.revision || j?.records.length ? campaignPosition(j).title : 'New story';
    const known=j?.records.length && !(j.after && j.records.length===1);
    const partner=known ? companions[j.companion].name+' · ' : '';
    return `<button type="button" class="${n===slot?'here':''}" data-do="slot-${n}"><em>${num(n)}</em>
      <span>${label}<small>${j?.records.length?partner+(j.camp?night(j)+' nights survived':j.records.length+'/'+paths.length+' missions cleared'):'Start at the siege'}</small></span>
      <b>${n===slot?'Active':'Open ›'}</b></button>`;
  });
  page('saves',`<div class="text"><small>The Last Door</small><h1>Story saves</h1>
    <p>Cleared rooms and choices save here in this browser. You can switch stories without losing a checkpoint.</p>
    <div class="rows">${rows.join('')}</div>${btn('home','Back to story','minor')}</div>`);
}
function home() {
  replay=null;
  const render={camp,cover,brief,power:upgrade,path:fork,result:aftermath,end};
  render[stage(journey)]();
}

async function battle() {
  if (fighting) return;
  if(!replay && !journey.revision) {
    const fresh=shelf.save(slot,journey);
    const changed=fresh.records!==journey.records;
    journey=fresh;
    if(changed) return home();
  }
  const setup=missionSetup(replay || journey,job);
  if (!setup) return home();
  fighting=true;
  // Keep the briefing painted through asset fetch, shader compilation
  // and the first WebGL frame, including retries from the pause menu.
  root.inert=true;
  root.setAttribute('aria-busy','true');
  travel.textContent=setup[0].objective;
  travel.hidden=false;
  let scene,hud,raf,hideBriefing;
  function clear() {
    clearTimeout(hideBriefing);
    root.hidden=true;
    travel.hidden=true;
    root.removeAttribute('aria-busy');
    root.inert=false;
    fighting=false;
    cancelAnimationFrame(raf);
    hud?.dispose();
    scene?.dispose();
    arena.replaceChildren();
    arena.hidden=true;
    arena.className='';
  }
  function failed(error) {
    if (!fighting) return;
    console.error(error);
    clear();
    page('saves',`<div class="text"><h1>Battle interrupted</h1>
      <p>Check your connection and WebGL support. Completed missions are safe.</p>
      <div class="actions">${btn('start','Try again','primary')}${btn(replay?'map':'home','Return','minor')}</div></div>`);
  }
  try {
    const [sim,world,commands,paint]=await Promise.all([
      import('./sim.js'),import('./scene.js'),import('./command.js'),loadPaint(setup[0].kind,setup[0].room),
    ]);
    const g=sim.createBattle(...setup);
    arena.className='arriving';
    arena.innerHTML='<canvas id="battle-field" aria-label="Battlefield"></canvas><div id="battle-ui"></div>';
    arena.hidden=false;
    const canvas=arena.firstElementChild;
    scene=world.createScene(canvas,g,paint);
    canvas.addEventListener('webglcontextlost',()=>{if(canvas.isConnected) failed(Error('Lost WebGL context.'));},{once:true});
    hud=commands.mountBattle(arena.lastElementChild,g,scene,{
      onExit(){clear();if(replay) campaignMap();else home();},
      onRetry(){clear();root.hidden=false;battle();},
    });
    let prev=0,finish=null;
    function loop(now) {
      try {
        const dt=prev?Math.min(.1,Math.max(0,(now-prev)/1000)):0;
        prev=now;
        if (!document.hidden) {
          if (!hud.paused && !g.outcome) sim.advance(g,dt);
          if (g.outcome && finish===null) {
            if (!replay && g.outcome==='won') journey=shelf.save(slot,record(journey,g));
            finish=now+1300;
            arena.classList.add('departing');
          }
          if (finish!==null && now>=finish) {
            clear();
            if (replay) replayPage(g);
            else if (g.outcome==='won')home();
            else defeat(g);
            return;
          }
          scene.render(g,dt);
          hud.update(g,dt);
          if(!travel.hidden) {
            travel.hidden=true;
            arena.classList.remove('arriving');
            // Remove the illustration once the field has faded over it.
            hideBriefing=setTimeout(()=>{root.hidden=true;},reducedMotion.matches?0:350);
          }
        }
        raf=requestAnimationFrame(loop);
      } catch (error) {failed(error);}
    }
    raf=requestAnimationFrame(loop);
  } catch (error) {failed(error);}
}

root.addEventListener('change',e=>{
  if(fighting || root.inert || e.target.id!=='challenge') return;
  const level=e.target.value;
  if(replay) {replay.level=level;return;}
  const previous=journey;
  journey=shelf.save(slot,{...previous,level});
  // Another tab may have saved a later stage at the same difficulty.
  if (!shelf.saved || previous.records!==journey.records || level!==journey.level) home();
});
root.addEventListener('click',e=>{
  const button=e.target.closest('[data-do]');
  if(!button || root.inert || fighting || document.querySelector('.story-film')) return;
  const [key,arg]=button.dataset.do.split('-');
  switch(key) {
    case 'home':home();break;
    case 'saves':saves();break;
    case 'map':campaignMap();break;
    case 'replay':
      replay=replayMission(journey,Number(arg));
      if(replay) replayPage();
      break;
    case 'slot':
      if(slot!==+arg) {
        slot=+arg;
        shelf.select(slot);
        journey=shelf.load(slot) || newRun(seed());
      }
      home();break;
    case 'land':
      journey=shelf.save(slot,proceed(journey,'land'));
      home();
      break;
    case 'build':job=arg;battle();break;
    case 'start':
    case 'retry':battle();break;
    case 'opening':
      if(['cover','brief'].includes(stage(journey))) watch(journey,[screenplay(activeRoom(journey),false,journey)]);
      break;
    case 'closing':
      if(stage(journey)==='result') watch(journey,[screenplay(activeRoom(journey),true,journey)]);
      break;
    case 'coast':if(journey.camp) watch(journey,islandFilms(journey));break;
    case 'story':{
      const keys=journey.route.slice(0,depth());
      if(stage(journey)==='end'||journey.camp)keys.push('dawn');
      const playlist=scenes(journey,keys);
      if(journey.camp)playlist.push(...islandFilms(journey));
      watch(journey,playlist);break;
    }
    case 'film':
      if(journey.route.slice(0,depth()).includes(arg) || (arg==='dawn' && ['end','camp'].includes(stage(journey)))) {
        watch(journey,scenes(journey,[arg]));
      }
      break;
    case 'take':
      journey=shelf.save(slot,proceed(journey,arg));
      home();
      break;
    case 'knock':knock(button);break;
    case 'retell':
    case 'again':
      if(stage(journey)==='end') confirmRestart(key==='again');
      break;
    case 'replace':
      if(!root.matches('.restart') || stage(journey)!=='end') break;
      journey=shelf.save(slot,newRun(seed(),arg==='cells'?journey:{...journey,records:[]}));
      home();
      break;
  }
});

window.addEventListener('keydown',event=>{
  if(fighting || root.inert || document.querySelector('.story-film') || event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
  if(event.target.closest('select,input,textarea')) return;
  if(root.matches('.itinerary') && ['ArrowDown','ArrowUp','Home','End'].includes(event.key)) {
    event.preventDefault();
    const choices=[...root.querySelectorAll('li button:first-child:enabled,.menu>.primary')];
    const current=event.target.closest('li')?.querySelector('button') || root.querySelector('.primary');
    const index=choices.indexOf(current);
    const direction=event.key==='ArrowDown'?1:-1;
    const next=event.key==='Home'?0:event.key==='End'?choices.length-1:(index+direction+choices.length)%choices.length;
    choices[next]?.focus();
  } else if(event.key==='Escape' && replay) {
    event.preventDefault();
    campaignMap();
  } else if(event.key==='Escape' && root.matches('.saves,.itinerary,.restart')) {
    event.preventDefault();
    home();
  } else if (event.key==='Enter' && !event.target.closest('button,a,summary') && !root.matches('.end')) {
    // Choose a passage, gift or fresh save explicitly. Never let a
    // default Enter commit a choice on the player's behalf.
    const action=root.querySelector('.primary:enabled');
    if (action) {event.preventDefault();action.click();}
  }
});
if(location.hash==='#missions') {
  history.replaceState(null,'',location.pathname+location.search);
  campaignMap();
} else home();
