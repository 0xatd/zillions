// One owner per battle. Reuse the actual bow, blade and shield performances
// from the Hall. A note has an end time and all loops stop on dispose.
import { FIELD_RATE, synthFieldSound } from '../field-audio.js';
import { castVoices } from './spoken.js';

const tracks = { hold:'assault', escort:'rally', capture:'scouting', hunt:'warning', siege:'assault', boss:'warning', delve:'warning' };
const companionSpells = { turtle:'fortify', danny:'nightthorn', vesper:'moon_stitch' };
let sessionMute;
const chords = {
  cast:[392,587], gold:[1046,1568], buy:[587,784,1175], level:[392,494,587,784],
  wave:[147,196], breach:[174,123,87], down:[220,164,110,82], respawn:[293,440,587],
  capture:[330,494,659], saved:[523,659], streak:[440,659,880], boss:[110,147,110],
  win:[294,440,587,740,880], loss:[293,261,220,164,147], dodge:[290,188],
  use:[660,880], sell:[784,524], order:[360], notice:[159,139],
  chain:[147,185,220], toll:[294,293,440], slam:[87,65], shatter:[587,880,1175], nova:[440,659,1320], ricochet:[784,988],
  key:[880,1318,1760], open:[147,220,293,440], heart:[523,659,784],
};

export function battlePreferences() {
  try { return JSON.parse(localStorage.getItem('zillions_settings')) || {}; }
  catch { return {}; }
}
const volumeOf = settings => Math.min(1,Math.max(0,Number(settings.volume ?? 1)));
const rhythm=[0,.30,.65];
let wood, door, closeDoor;

// A soft knuckle transient, three modes of a wooden panel, and two short
// reflections from the stone beyond. The same instrument crosses scenes.
function woodBuffer(context) {
  if (!wood) {
    wood=new Float32Array(Math.floor(FIELD_RATE*.46));
    let seed=412,noise=0;
    const mode=(t,hz,life)=>Math.sin(2*Math.PI*hz*t)*Math.exp(-t/life);
    for (let i=0;i<wood.length;i++) {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      noise=.58*noise+.42*(seed/2147483648-1);
      const t=i/FIELD_RATE;
      const strike=.21*noise*Math.exp(-t/.008);
      const body=.12*mode(t,139,.069)+.16*mode(t,272,.042)+.10*mode(t,499,.015);
      wood[i]=(strike+body)*(1-Math.exp(-t/.0009))+.15*(wood[i-990]||0)+.065*(wood[i-1993]||0);
    }
  }
  const sample=context.createBuffer(1,wood.length,FIELD_RATE);
  sample.copyToChannel(wood,0);
  return sample;
}
function knock(context,bus,sample,volume,index,at) {
  const voice=context.createBufferSource(), mix=context.createGain();
  voice.buffer=sample;
  voice.playbackRate.value=[1,.962,1.025][index];
  mix.gain.value=volume*[1,.87,.94][index];
  voice.connect(mix).connect(bus);
  voice.start(at);
}

// The film and battle share a mute switch and the same three knocks.
export function storyMix(muted) {
  const settings=battlePreferences();
  if(typeof muted==='boolean')sessionMute=muted;
  return {muted:sessionMute ?? settings.sfx===false,volume:volumeOf(settings),
    music:Math.min(1,Math.max(0,Number(settings.music ?? .5)))};
}

export function signal(context,bus,at) {
  const sample=woodBuffer(context);
  rhythm.forEach((delay,i)=>knock(context,bus,sample,.96,i,at+delay));
}

// The closing scene runs after the battle context has been disposed. Keep
// this one alive across the player's taps and the short delayed answer.
export function doorKnock(reply=false) {
  const settings=battlePreferences(), volume=volumeOf(settings);
  if (!volume || (sessionMute ?? (settings.sfx===false))) return;
  const AC=window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    if (!door || door.state==='closed') door=new AC();
    if (door.state==='suspended') door.resume().catch(()=>{});
    const sample=woodBuffer(door), now=door.currentTime;
    const taps=reply?rhythm:[0];
    taps.forEach((delay,i)=>knock(door,door.destination,sample,volume*(reply ? .56 : .83),i,now+delay));
    clearTimeout(closeDoor);
    closeDoor=setTimeout(()=>{
      door.close().catch(()=>{});
      door=null;
    },4500);
  } catch { /* A blocked audio device must never block the ending. */ }
}

export function battleAudio(g, settings, spellKeys) {
  const sounds = new Map(), played = new Map();
  const delve = g.mission.kind==='delve';
  let audio, master, score, muted = sessionMute ?? (settings.sfx === false), paused = false, closed = false;
  const volume = volumeOf(settings);
  const music = volume * Math.min(1,Math.max(0,Number(settings.music ?? .5)));
  const signalAt = g.mission.id===1 && g.mission.kind==='hold' ? 212 : g.room==='cells' ? 15 : Infinity;
  let signalIndex=0, panelSample, quiet=false;
  const beats=g.mission.beats || [];
  let cast, index=0, pending, take, spokenUntil=0;
  // Decode a little ahead, then start on the same clock as the caption.
  // Never play a backlog after a pause, a mute or a slow connection.
  function dialogue() {
    if (!cast) return;
    while (index<beats.length && g.time>beats[index].at+1) index++;
    const line=beats[index];
    if (!line || g.time<line.at-3) return;
    if (pending!==line) {
      pending=line;
      take=null;
      cast.read(line).then(buffer=>{ if (pending===line) take=buffer; });
    }
    if (!take || g.time<line.at) return;
    cast.play(take,master,audio.currentTime);
    spokenUntil=g.time+take.duration;
    index++;
  }
  // Use the simulation clock. A pause between knocks also pauses the signal.
  function update() {
    if (paused || muted || closed || !master) return;
    dialogue();
    const t=g.time-signalAt;
    const speaking=g.time<spokenUntil;
    const knocking=t>=-.25 && t<1.55;
    if (score && (speaking || knocking || quiet)) {
      quiet=speaking || knocking;
      const dip=Math.max(speaking ? .83 : 0,Math.min(1,(t+.25)/.25,(1.55-t)/.45));
      score.volume=music*.34*(1-.72*dip);
    }
    if (signalIndex<rhythm.length && t>=rhythm[signalIndex]) {
      if (t-rhythm[signalIndex]<.24) {
        panelSample ??= woodBuffer(audio);
        knock(audio,master,panelSample,delve ? .48 : .82,signalIndex,audio.currentTime);
      }
      signalIndex++;
    }
  }
  function sync() {
    if (closed) return;
    if (master) master.gain.setTargetAtTime(muted ? 0 : volume * .72, audio.currentTime, .015);
    if (audio && paused) audio.suspend?.().catch(()=>{});
    else if (audio?.state==='suspended') audio.resume().catch(()=>{});
    if (!score) return;
    score.volume = music * .34;
    if (muted || paused || !music) score.pause();
    else if (score.paused) score.play().catch(() => {});
  }
  function start() {
    if (closed || muted || !volume) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!audio && AC) {
      try {
        audio = new AC();
        master = audio.createGain();
        master.connect(audio.destination);
        if (beats.length) cast=castVoices(audio);
        if (delve) {
          // Two quiet, finite reflections give the vaulted rooms depth.
          for (const [seconds,gain] of [[.073,.11],[.17,.056]]) {
            const reflection=audio.createDelay(.2), level=audio.createGain();
            reflection.delayTime.value=seconds;
            level.gain.value=gain;
            master.connect(reflection).connect(level).connect(audio.destination);
          }
        }
        sync();
      } catch { return; }
    }
    if (!paused && audio?.state === 'suspended') audio.resume().catch(() => {});
    if (!score && music && window.Audio && tracks[g.mission.kind]) {
      const track=delve && g.room==='warden' ? 'assault' : tracks[g.mission.kind];
      score = new Audio('assets/audio/castle-score/' + track + '.ogg');
      score.loop = true;
      sync();
    }
  }
  // Gate repeats across crowded waves without suppressing the player's attack.
  function gate(key, gap) {
    const time = audio.currentTime;
    if (time - (played.get(key) ?? -1) < gap) return false;
    played.set(key,time);
    return true;
  }
  function sample(key, cue, spell, gain) {
    const id = key + cue + (spell || '');
    let buf = sounds.get(id);
    if (!buf) {
      const data = synthFieldSound(key,cue,spell);
      if (data.length < 4) return;
      buf = audio.createBuffer(1,data.length,FIELD_RATE);
      buf.copyToChannel(data,0);
      sounds.set(id,buf);
    }
    const voice = audio.createBufferSource(), mix = audio.createGain();
    voice.buffer = buf;
    mix.gain.value = gain;
    voice.connect(mix).connect(master);
    voice.start();
  }
  function cue(type) {
    if (!master || muted || closed || !chords[type] || !gate(type,.12)) return;
    const quick = ['gold','order','notice','dodge'].includes(type);
    const duration = quick ? .115 : .39;
    chords[type].forEach((hz,i) => {
      const at = audio.currentTime + i * (quick ? .048 : .112);
      const tone = audio.createOscillator(), env = audio.createGain();
      tone.type = hz < 300 ? 'triangle' : 'sine';
      tone.frequency.setValueAtTime(hz,at);
      tone.frequency.exponentialRampToValueAtTime(hz * (quick ? .98 : .995),at + duration);
      env.gain.setValueAtTime(.0001,at);
      env.gain.linearRampToValueAtTime(quick ? .065 : .121,at + .009);
      env.gain.exponentialRampToValueAtTime(.0001,at + duration);
      tone.connect(env).connect(master);
      tone.start(at);
      tone.stop(at + duration + .01);
    });
  }
  function hear(event) {
    if (!master || muted || closed || event.concealed) return;
    if (event.type === 'attack') {
      if (event.source === g.hero.id) sample(g.hero.key,'release',null,1);
      else if (delve && event.source===g.companion.id && gate('allyAttack',.28)) sample(g.companion.key,'release',null,.38);
      else if (Math.hypot(event.x-g.hero.x,event.z-g.hero.z) < 13 && gate('battle',.22))
        sample(event.ranged ? 'sniper' : 'turtle','release',null,.23);
    } else if (event.type === 'hit') {
      if (event.target === g.hero.id && gate('ouch',.22)) sample('turtle','contact',null,.66);
      else if (event.source === g.hero.id && gate('hit',.1)) sample(g.hero.key,'contact',null,.54);
    } else if (event.type === 'cast') {
      const [hero,spell,beat] = spellKeys[event.slot] || [];
      if (hero) sample(hero,beat || 'cast',spell,1.15);
      else cue('cast');
    } else if (event.type==='ally' && delve) {
      if (event.target) sample(g.companion.key,'cast',companionSpells[g.companion.key],.82);
      else cue(g.companion.hp<=0?'notice':'respawn');
    } else if (event.type==='windup') cue(event.kind);
    else if (event.type==='block' && gate('block',.25)) sample('turtle','contact',null,.54);
    else if (event.type==='slam') {
      sample('turtle','contact',null,.95);
      cue(event.dodged?'open':'slam');
    } else if (event.type==='pickup') cue(event.kind);
    else if (event.type==='breach' && delve) cue('open');
    else cue(event.type);
  }
  return {
    start, hear, cue, update,
    get muted(){ return muted; },
    toggle(){ sessionMute = muted = !muted; start(); sync(); },
    pause(value){ paused = value; sync(); },
    dispose(){
      closed = true;
      pending=null;
      cast?.dispose();
      if (score) { score.pause(); score.removeAttribute('src'); score.load(); }
      audio?.close().catch(() => {});
      sounds.clear();
    },
  };
}
