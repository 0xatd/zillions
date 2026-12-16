import {battleAudio,battlePreferences} from '../crown/command-audio.js';
import {spells} from '../crown/command-art.js';
import {createScene} from './scene.js';
import {mountCommand} from './command.js';
import {visible,STEP} from './sim.js';

const accents={
  lina:['dragon_slave','light_strike_array','fiery_soul','laguna_blade'],
  axe:['berserkers_call','battle_hunger','counter_helix','culling_blade'],
  vesper:['moon_stitch','silk_stream','silver_thread','moonwake'],
};

function soundscape(g,seat,muted) {
  const hero=g.heroes[seat], companion=g.heroes[seat^1];
  const keys=spells[hero.key] || accents[hero.key].map(key=>[hero.key,key]);
  const state={hero,companion,mission:{kind:'delve'},get time(){return g.time;}};
  const audio=battleAudio(state,{...battlePreferences(),sfx:!muted},keys);
  if(audio.muted!==muted) audio.toggle();
  let last=g.seq;
  function hear() {
    for(const e of g.events) {
      if(e.id<=last) continue;
      last=e.id;
      if(g.time-e.time>.5) continue;
      const mine=e.source===hero.id, ally=e.side===hero.side;
      if(e.type==='strike') {
        const u=g.heroes.find(u=>u.id===e.source)||g.units.find(u=>u.id===e.source);
        if(visible(g,seat,u)) audio.hear({...e,type:'attack',ranged:u.range>=4});
      } else if(e.type==='hit') audio.hear({type:'hit',source:e.by,target:e.source});
      else if(e.type==='ping' && ally) audio.cue('saved');
      else if(e.type==='capture') audio.cue(ally?'capture':'notice');
      else if(e.type==='unlock') audio.cue('open');
      else if(e.type==='slain') audio.cue('boss');
      else if(e.type==='bank') audio.cue(ally?'key':'breach');
      else if(e.type==='pickup' && (ally || e.kind==='treasure')) audio.cue('key');
      else if(e.type==='drop' && (ally || e.kind==='treasure')) audio.cue('breach');
      else if(e.type==='death' && mine) audio.cue('down');
      else if(e.type==='death' && e.killer===hero.id && e.source<=4) audio.cue('streak');
      else if(mine) audio.hear(e);
    }
  }
  return {audio,hear};
}

// The host clock runs separately from the renderer. A room keeps advancing
// while its host is shopping or has the menu open. Solo can pause completely.
export function play(session,{pause,muted,fail}) {
  const field=document.querySelector('#field'),canvas=document.querySelector('#arena');
  const ui=document.querySelector('#hud'),waiting=document.querySelector('#countdown');
  const {game:g}=session.round,seat=session.seat;
  const {audio,hear}=soundscape(g,seat,muted);
  let scene,command,raf,timer,closed=false,paused=false;
  let elapsed=0,then=0,drawn=0;
  const solo=session.role==='solo';
  function clock() {
    const now=performance.now(),delta=now-then;
    then=now;
    if (closed || session.waiting || (paused && solo)) return;
    elapsed+=Math.min(1250,delta);
    while(!closed && elapsed>=STEP*1000) {
      elapsed-=STEP*1000;
      session.tick();
    }
  }
  function paint(now) {
    if (closed) return;
    const dt=Math.min(.1,(now-drawn)/1000);
    drawn=now;
    if (!paused || !solo) {
      command.update(g,dt);
      scene.render(g,dt);
      hear();
    }
    waiting.hidden=!session.waiting;
    raf=requestAnimationFrame(paint);
  }
  async function mount() {
    try {
      const model=await createScene(canvas,g,seat);
      if(closed) return model.dispose();
      scene=model;
      command=mountCommand(ui,canvas,scene,seat,{
        send:cmd=>session.send({type:'input',cmd}),pause,
      });
      command.update(g,0);
      scene.render(g,0);
      then=drawn=performance.now();
      waiting.textContent='Waiting for the other heroes…';
      session.send({type:'loaded'});
      if(session.role!=='guest') timer=setInterval(clock,20);
      raf=requestAnimationFrame(paint);
    } catch(error) {
      if(!closed) {
        console.error(error);
        fail('The arena could not open. Check WebGL and try again.');
      }
    }
  }
  function startSound() { if(!paused && !closed) audio.start(); }
  field.hidden=false;
  waiting.hidden=false;
  waiting.textContent='Opening the vault hall…';
  window.addEventListener('pointerdown',startSound);
  window.addEventListener('keydown',startSound);
  audio.start();
  mount();
  return {
    pause(value) {
      paused=value;
      command?.suspend(value);
      audio.pause(value && solo);
      if(!value) startSound();
    },
    mute() { audio.toggle(); },
    dispose() {
      if(closed) return;
      closed=true;
      cancelAnimationFrame(raf);clearInterval(timer);
      command?.dispose();scene?.dispose();
      window.removeEventListener('pointerdown',startSound);
      window.removeEventListener('keydown',startSound);
      if (g.outcome && !audio.muted) {
        audio.cue(g.outcome.winner===g.heroes[seat].side?'win':g.outcome.winner<0?'notice':'loss');
        setTimeout(()=>audio.dispose(),900);
      } else audio.dispose();
      field.hidden=true;
    },
  };
}
