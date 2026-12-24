import { motion, reelCut } from './film-motion.js';
import { leadIn } from './spoken.js';
import { filmAudio } from './film-audio.js';
import { screenplay } from './film-script.js';

const play='M7 4L21 12 7 20Z',pause='M7 5V19M17 5V19';
const sound='M4 9H7L12 5V19L7 15H4ZM16 9Q19 12 16 15M19 6Q25 12 19 18';
const mute='M4 9H7L12 5V19L7 15H4ZM16 9L22 15M16 15L22 9';
const icon=d=>`<svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="${d}"/></svg>`;

export function scenes(j,keys) {
  const films=keys.flatMap(k=>k==='dawn'?[screenplay(k,true,j)]:[screenplay(k,false,j),screenplay(k,true,j)]);
  // In play the player makes this signal on the results screen. Preserve
  // that beat when watching a completed run straight through on the map.
  if(keys.includes('warden')&&keys.includes('dawn')){
    const door=films.findLast(f=>f.key==='warden');
    const slide=door.shots.at(-1);
    door.shots.push({...slide,id:'knocks',duration:4.2,who:'At the door',
      line:'Fen knocks three times. Someone answers.',cue:'exchange'});
  }
  return films;
}

// A film owns one canvas for the duration of a playlist. It cannot start a
// simulation, advance a save or swallow input after the player has left.
export function watch(j,films,done=()=>{}) {
  const audio=filmAudio();
  const controls=new AbortController();
  let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const before=document.activeElement;
  const dialog=document.createElement('dialog');
  dialog.className='story-film';
  dialog.setAttribute('aria-label','Story cinematic');
  dialog.innerHTML=`<div class="reel"><header><span></span><b></b>
    <button class="cut">Skip scene ${icon('M6 5L16 12 6 19ZM20 5V19')}</button></header>
    <div class="aperture"><canvas aria-hidden="true"></canvas><div class="film-track"><div></div></div></div>
    <footer>
      <div class="switches"><button class="pause"></button><button class="volume"></button></div>
      <div class="dialogue" aria-live="polite" aria-atomic="true"><b></b><p></p></div>
      <div class="advance"><button class="next-line">Next ${icon('M8 5L16 12 8 19')}</button></div>
    </footer></div>`;
  if(films.length>1)dialog.querySelector('.cut').firstChild.textContent='End film ';
  document.body.append(dialog);
  const find=selector=>dialog.querySelector(selector);
  const pauseButton=find('.pause'),volumeButton=find('.volume');
  const canvas=find('canvas');
  let art=motion(canvas,j,reduced);
  let raf,closed=false,paused=false,previous=null,changed=true;
  let ready=false,queue=0,asset,take,duration;
  let which=0,index=0,elapsed=0,start=0,length=0;
  const current=()=>films[which];
  const shot=()=>current().shots[index];
  function finish(error) {
    if(closed)return;
    closed=true;
    cancelAnimationFrame(raf);
    controls.abort();
    audio.dispose();
    art.dispose();
    document.title=title;
    dialog.close();
    dialog.remove();
    if(before?.isConnected)before.focus({preventScroll:true});
    if(error)console.warn('Scene unavailable. Continuing the story.',error);
    done();
  }
  function label(button,text,path) {
    button.title=text;
    button.setAttribute('aria-label',text);
    button.innerHTML=icon(path);
  }
  function sync() {
    previous=null;
    label(pauseButton,paused?'Play':'Pause',paused?play:pause);
    label(volumeButton,audio.muted?'Unmute':'Mute',audio.muted?mute:sound);
    audio.pause(paused||document.hidden);
    if(ready)art.pause(paused||document.hidden);
  }
  function caption() {
    const film=current();
    if(!index) {
      length=film.shots.reduce((d,s)=>d+s.duration,0);
      find('header b').textContent=film.title;
      document.title=film.title+' · The Last Door';
    }
    if(!find('.animate'))find('header span').textContent=shot().place || film.place;
    find('.dialogue b').textContent=shot().who;
    find('p').textContent=shot().line;
    changed=true;
  }
  function draw() {
    const u=reduced?.56:elapsed/duration;
    art.render(current(),shot(),asset,start+elapsed,u,elapsed,take);
    changed=false;
  }
  async function load() {
    const token=++queue;
    ready=false;
    canvas.setAttribute('aria-busy','true');
    previous=null;
    audio.stop();
    const [mix,source]=await Promise.all([audio.read(current(),shot()),art.read(current(),shot())]);
    if(closed || queue!==token)return;
    asset=source;
    take=mix.take;
    duration=reelCut(current(),shot())?.duration ?? Math.max(shot().duration,take?take.duration+leadIn(shot())+.26:0);
    length+=duration-shot().duration;
    // Compile a new set's shaders before starting the dialogue clock.
    draw();
    ready=true;
    canvas.removeAttribute('aria-busy');
    audio.play(current(),index,mix);
    art.pause(paused||document.hidden);
    const film=current().shots[index+1]?current():films[which+1];
    const next=current().shots[index+1] || film?.shots[0];
    if(next) {
      audio.read(film,next);
      art.preload(film,next);
    }
  }
  function advance() {
    start+=ready?duration:shot().duration;
    index++;elapsed=0;previous=null;
    if(!shot()) {
      which++;index=0;start=0;
      if(!current())return finish();
    }
    caption();
    load().catch(finish);
  }
  function loop(now) {
    if(closed)return;
    try {
      if(ready&&!paused&&!document.hidden) {
        if(previous!==null)elapsed+=Math.min(.25,(now-previous)/1000);
        previous=now;
        if(elapsed>=duration)advance();
        if(closed)return;
      }
      if(ready&&!document.hidden) {
        if(changed||(!paused&&!reduced))draw();
        find('.film-track div').style.transform='scaleX('+((start+elapsed)/length)+')';
      }
      raf=requestAnimationFrame(loop);
    } catch(error) { finish(error); }
  }
  const title=document.title;
  const on=(node,event,fn)=>node.addEventListener(event,fn,{signal:controls.signal});

  if(reduced){
    const animate=document.createElement('button');
    animate.className='animate';
    animate.textContent='Play animation';
    find('header span').append(animate);
    on(animate,'click',()=>{
      animate.remove();
      reduced=false;
      art.dispose();
      art=motion(canvas,j,false);
      if(ready)length-=duration-shot().duration;
      elapsed=0;
      find('header span').textContent=shot().place||current().place;
      load().catch(finish);
      pauseButton.focus({preventScroll:true});
    });
  }
  on(dialog,'cancel',e=>{e.preventDefault();finish();});
  on(dialog,'keydown',e=>{
    e.stopPropagation();
    if(e.repeat)e.preventDefault();
  });
  on(find('.cut'),'click',()=>finish());
  on(find('.next-line'),'click',advance);
  on(pauseButton,'click',()=>{paused=!paused;sync();});
  on(volumeButton,'click',()=>{audio.toggle();sync();});
  on(document,'visibilitychange',sync);
  on(window,'resize',()=>{changed=true;});
  // The player can skip even while waiting for the first line.
  dialog.showModal();
  find('.next-line').focus({preventScroll:true});
  caption();sync();
  load().catch(finish);
  raf=requestAnimationFrame(loop);
}
