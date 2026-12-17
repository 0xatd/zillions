import { choices, works, titles, night, season, eyeNames } from './settlement.js';
import { tide, islandFilms } from './film-tide.js';
import { campaignPosition, campaignStops, chapterName } from './chapters.js';
import { scenes, watch } from './film.js';
import { screenplay } from './film-script.js';
import { loadPaint } from './paint.js';
import { doorKnock } from './command-audio.js';
import { script, companions, paths, frame } from './chronicle.js';
import { ITEMS, KEY_GIFTS, POWERS } from './sim-gear.js';
import { emblem, equipment, portrait } from './command-art.js';
import { library, newRun, activeRoom, stage, proceed, offers, difficulties, missionSetup, record } from './journey.js';

const root=document.getElementById('chronicle');
const arena=document.getElementById('battle');
const shelf=library(()=>window.localStorage);
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
let slot=shelf.active();
let journey=shelf.load(slot) || newRun(seed());
let fighting=false,job;

const num=n=>String(n).padStart(2,'0');
const clock=s=>Math.floor(s/60)+':'+num(s%60);
const btn=(action,label,style='')=>`<button type="button" data-do="${action}" class="${style}">${label}</button>`;
const next=(action,label)=>btn(action,label+' <i>›</i>','primary');
const ally=()=>companions[journey.companion];
const depth=()=>journey.records.length;

function panel(key,i) {
  const {file,grid,x,y,size}=frame(key,i);
  return `<div class="painting" style="${grid===2?'aspect-ratio:16/9;':''}background-image:url(${file});background-size:${size};background-position:${1+.98*x}% ${1+.98*y}%"></div>`;
}
function quote(speaker,line) {
  return `<blockquote>“${line}”<cite>${speaker}</cite></blockquote>`;
}
function page(name,html) {
  root.hidden=false;
  root.className=name;
  root.innerHTML=`<nav aria-label="Fen’s story">
    <a href="./" class="back"><i>‹</i> Main menu</a>
    <div class="nav-path">${name==='itinerary'||name==='saves'?btn('home','Back to story'):routeButton()}</div>
    ${btn('saves','Saves · '+slot)}
    ${['itinerary','end'].includes(name)?'<a href="storyboard.html#cover" title="Includes the ending">Storyboard <span>· spoilers ↗</span></a>':''}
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
function routeButton() {
  if(journey.camp)return btn('map','Campaign map · Night '+(night(journey)+1),'route-button');
  const {index,cleared}=campaignPosition(journey);
  const dots=paths.map((_,i)=>`<i class="${i<cleared?'done':i===index?'now':''}"></i>`).join('');
  return `<button type="button" class="route-button" data-do="map">Campaign map
    <span class="markers" aria-hidden="true">${dots}</span>
    <span>Mission ${index+1} of ${paths.length}</span></button>`;
}

function campaignMap() {
  const {index,cleared,title,phase}=campaignPosition(journey);
  const stops=campaignStops(journey);
  const room=journey.camp?'coast':phase==='end'?'dawn':stops[index].room || journey.route[index-1];
  const labels={path:'Choose your passage',power:'Choose your gift',result:'Read the aftermath',end:'Make landfall',camp:'Return to camp'};
  const steps=stops.map((stop,i)=>{
    const state=stop.current&&!journey.camp?'current':stop.cleared?'past':'ahead';
    return `<li class="${state}"${stop.current&&!journey.camp?' aria-current="step"':''}>
      ${stop.chapter<0?'':`<small>${chapterName(stop.chapter)}</small>`}
      <div><span>${stop.cleared?'✓':num(i+1)}</span>
      <div><strong>${stop.name}</strong>
        <p>${stop.cleared?`Cleared · ${clock(journey.records[i].time)}`:stop.goal}</p>
      </div>${stop.cleared?btn('film-'+stop.room,'▶ Scenes','film-link'):''}</div></li>`;
  }).join('');
  const coast=journey.camp?`<li class="current" aria-current="step"><small>Orosythos · ${night(journey)} nights survived</small>
    <div><span>IV</span><div><strong>${title}</strong>
    <p>${journey.camp.houses.map(k=>works[k][0]).join(' · ')||'Build the first shelter.'}</p></div>
    ${btn('coast','▶ Scenes','film-link')}</div></li>`:'';
  page('itinerary',`<div class="art">
    <small>The Last Door &nbsp; / &nbsp; ${cleared} of ${paths.length} missions complete</small>
    <h1>${title}</h1>
    ${panel(room,journey.camp?season(journey):phase==='result'?2:0)}
    <div class="actions">${next('home',labels[phase] || 'Back to briefing')}
      ${cleared?btn('story','▶ Story so far','minor'):''}
      ${journey.camp?btn('wreck','▶ Watch the wreck','film-link'):''}</div>
  </div><ol aria-label="Campaign missions">${steps}${coast}</ol>`);
}

function cover() {
  page('cover',`<div class="art">${panel('gate',0)}
    <div class="caption"><small>Highmere &nbsp; / &nbsp; Dusk</small>
      <p>Highmere is falling. Bess still has one wagon and a sister locked in the cells below Fen’s feet.</p>
      ${quote('Captain of the watch','Drop the gate! That’s an order!')}
    </div></div>
    <div class="text">
    <small>${chapterName(0)}</small>
    <h1>The River Gate</h1>
    <p class="lead">Nine wagons are still inside the city. Keep the gate standing until all 63 people cross the river.</p>
    <div class="task"><strong>Hold for 4:30 &nbsp; · &nbsp; 11 waves</strong>
      <p>You control Fen. Move between the three lanes and aim Thorn Rain at groups. Your guards return automatically, up to 18 at a time.</p></div>
    <div class="actions">${next('start','Begin the siege')}${levelPicker()}</div>
    <p class="aside">Each victory saves your gear and progress in this browser.</p>
  </div>`);
}


function brief() {
  const key=activeRoom(journey),m=script[key],c=ally(),first=key==='cells';
  const extra=key==='sluice'?(journey.route[2]==='kiln'?
    'Rill sees the brass token in his pocket. “Where did you find my fare?”':
    'Rill sees the paper boat in his hand. “Did my sister get my letter?”'):
    key==='warden'?(journey.route[4]==='choir'?
      'Someone behind him calls, “All clear?” Fen feels the torn hem of his cloak. “Give me a minute.” He turns to check.':
      'A length of Rill’s rope is still knotted around Fen’s wrist.'):'';
  page('brief',`<div class="art">${panel(key,0)}
    <div class="caption"><small>${m.place}</small>
      <p>${m.shots[0]}</p>${first?quote(c.name,c.first):extra?`<p>${extra}</p>`:''}</div>
    </div><div class="text">
      <small>${chapterName(campaignPosition(journey).chapter)}</small>
      <h1>${m.title}</h1>
      <p class="lead">${m.goal}</p>
      <p class="tip">${m.tip}</p>
      <div class="company">${panel('friends',c.panel)}
      <div><strong>${c.name} <span>· ${c.role}</span></strong><p>${c.ability}</p></div></div>
      ${first?`<p>${c.bond}</p><p class="aside"><strong>First key</strong> · West makes arrows bounce off slowed foes. East gives Dodge a blast that heals you.</p>`:kit()}
      ${pack()}
      <div class="actions">${next('start',first?'Break out':'Enter room')}${levelPicker()}</div>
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
      <small>${key==='gate'?'63 saved &nbsp; / &nbsp; Highmere falls':'Mission '+depth()+' &nbsp; / &nbsp; Cleared'}</small>
      <h1>${key==='gate'?'Three knocks':m.title}</h1>
      <p class="lead">${m.shots[1]}</p><p>${m.shots[2]}</p>
      <div class="score">
        <strong>${clock(r.time)} &nbsp; · &nbsp; ${r.kills} kills &nbsp; · &nbsp; ${r.deaths} deaths</strong>
        <p>${r.gold} gold earned &nbsp; · &nbsp; ${shelf.saved?'Progress saved':'Room complete'}</p>
      </div>
      ${key==='cells' && journey.gift?`<p><strong>${KEY_GIFTS[journey.gift].name}</strong> · ${KEY_GIFTS[journey.gift].detail}</p>`:''}
      ${key==='gate' && journey.carry?.items.length?pack():''}
      <div class="actions">${next(key==='warden'?'knock':'take',action)}${btn('replay','▶ Replay scene','film-link')}</div>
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
      <div class="actions">${next('land','Settle the coast')}${btn('replay','▶ Replay the wreck','film-link')}</div>
      <div class="actions">${btn('again','New escape','minor')}${btn('retell','Replay from the siege','minor')}</div>
      <p class="aside">New escape starts in the cells with a different companion. Either choice starts a fresh run in this save.</p>
    </div>`);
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
      <p>${report}</p>${btn('tide','▶ '+tide(journey,day).title,'film-link')}</div>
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
  const rows=[1,2,3].map(n=>{
    const j=n===slot?journey:shelf.load(n);
    const label=j?.records.length ? campaignPosition(j).title : 'New story';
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
  const render={camp,cover,brief,power:upgrade,path:fork,result:aftermath,end};
  render[stage(journey)]();
}

async function battle() {
  const setup=missionSetup(journey,job);
  if (fighting) return;
  if (!setup) return home();
  fighting=true;
  root.className='travel';
  root.innerHTML=`<div class="load" role="status">${panel(setup[0].room,season(journey))}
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
      import('./sim.js'),import('./scene.js'),import('./command.js'),loadPaint(setup[0].kind,setup[0].room),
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
            if (g.outcome!=='won')defeat(g);
            else if(g.coast && night(journey)===g.mission.night && g.mission.night<=3)
              watch(journey,[tide(journey,g.mission.night)],home);
            else if (journey.after && activeRoom(journey)===g.mission.room)
              watch(journey,[screenplay(g.mission.room,true,journey)],home);
            else home();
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
  if(!button || fighting || document.querySelector('.story-film')) return;
  const [key,arg]=button.dataset.do.split('-');
  switch(key) {
    case 'home':home();break;
    case 'saves':saves();break;
    case 'map':campaignMap();break;
    case 'slot':
      if(slot!==+arg) {
        slot=+arg;
        shelf.select(slot);
        journey=shelf.load(slot) || newRun(seed());
      }
      home();break;
    case 'land':
      journey=shelf.save(slot,proceed(journey,'land'));
      if(journey.camp && !night(journey))watch(journey,[tide(journey,0)],home);
      else home();
      break;
    case 'build':job=arg;battle();break;
    case 'tide':watch(journey,[tide(journey,season(journey))]);break;
    case 'wreck':{
      const film=screenplay('dawn',true,journey);
      film.shots=film.shots.slice(film.shots.findIndex(s=>s.id==='sail'));
      watch(journey,[film]);break;
    }
    case 'coast':watch(journey,islandFilms(journey));break;
    case 'start':if(journey.camp){battle();break;}watch(journey,[screenplay(activeRoom(journey),false,journey)],battle);break;
    case 'retry':battle();break;
    case 'story':{
      const keys=journey.route.slice(0,depth());
      if(stage(journey)==='end'||journey.camp)keys.push('dawn');
      const playlist=scenes(journey,keys);
      if(journey.camp)playlist.push(...islandFilms(journey));
      watch(journey,playlist);break;
    }
    case 'film':watch(journey,scenes(journey,[arg]));break;
    case 'replay':watch(journey,[screenplay(stage(journey)==='end'?'dawn':activeRoom(journey),true,journey)]);break;
    case 'take':
      journey=shelf.save(slot,proceed(journey,arg));
      if(stage(journey)==='end')watch(journey,scenes(journey,['dawn']),home);
      else home();
      break;
    case 'knock':knock(button);break;
    case 'retell':journey=shelf.save(slot,newRun(seed(),{...journey,records:[]}));home();break;
    case 'again':journey=shelf.save(slot,newRun(seed(),journey));home();break;
  }
});

window.addEventListener('keydown',event=>{
  if(fighting || document.querySelector('.story-film') || event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
  if(event.target.closest('select,input,textarea')) return;
  if(event.key==='Escape' && root.matches('.saves,.itinerary')) {
    event.preventDefault();
    home();
  } else if (event.key==='Enter' && !event.target.closest('button,a') && !root.matches('.end')) {
    // Choose a passage, gift or fresh save explicitly. Never let a
    // default Enter commit a choice on the player's behalf.
    const action=root.querySelector('.actions .primary:enabled');
    if (action) {event.preventDefault();action.click();}
  }
});
home();
