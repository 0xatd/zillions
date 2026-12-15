// One owner per battle. Reuse the actual bow, blade and shield performances
// from the Hall. A note has an end time and all loops stop on dispose.
import { FIELD_RATE, synthFieldSound } from '../field-audio.js';

const tracks = { hold:'assault', escort:'rally', capture:'scouting', hunt:'warning', siege:'assault', boss:'warning', delve:'warning' };
const companionSpells = { turtle:'fortify', danny:'nightthorn', vesper:'moon_stitch' };
let sessionMute;
const chords = {
  cast:[392,587], gold:[1046,1568], buy:[587,784,1175], level:[392,494,587,784],
  wave:[147,196], breach:[174,123,87], down:[220,164,110,82], respawn:[293,440,587],
  capture:[330,494,659], saved:[523,659], streak:[440,659,880], boss:[110,147,110],
  win:[294,440,587,740,880], loss:[293,261,220,164,147], dodge:[290,188],
  use:[660,880], sell:[784,524], order:[360], notice:[159,139],
  key:[880,1318,1760], open:[147,220,293,440], heart:[523,659,784],
};

export function battleAudio(g, settings, spellKeys) {
  const sounds = new Map(), played = new Map();
  const delve = g.mission.kind==='delve';
  let audio, master, score, muted = sessionMute ?? (settings.sfx === false), paused = false, closed = false;
  const volume = Math.min(1,Math.max(0,Number(settings.volume ?? 1)));
  const music = volume * Math.min(1,Math.max(0,Number(settings.music ?? .5)));
  function sync() {
    if (closed) return;
    if (master) master.gain.setTargetAtTime(muted ? 0 : volume * .72, audio.currentTime, .015);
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
    if (audio?.state === 'suspended') audio.resume().catch(() => {});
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
    } else if (event.type==='pickup') cue(event.kind);
    else if (event.type==='breach' && delve) cue('open');
    else cue(event.type);
  }
  return {
    start, hear, cue,
    get muted(){ return muted; },
    toggle(){ sessionMute = muted = !muted; start(); sync(); },
    pause(value){ paused = value; sync(); },
    dispose(){
      closed = true;
      if (score) { score.pause(); score.removeAttribute('src'); score.load(); }
      audio?.close().catch(() => {});
      sounds.clear();
    },
  };
}
