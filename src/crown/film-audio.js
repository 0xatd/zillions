import { reelCut, reelURL } from './film-motion.js';
import { castVoices, leadIn } from './spoken.js';
import { signal, storyMix } from './command-audio.js';

// Schedule one shot at a time. A disconnected bus silences every tail on
// skip, including a knock which has been scheduled but hasn't sounded yet.
const notes=[146.83,220,261.63,329.63,293.66,220,174.61,164.81];
const palettes={
  gate:1,cells:.75,kiln:.89,crypt:1.33,sluice:1,choir:1.5,bridge:.89,warden:.667,dawn:1.12,coast:.84,
};

export function scoreShot(ctx,bus,key,shot,index,at,music) {
  const {cue,duration:d,id}=shot;
  function tone(start,hz,volume,length,attack=.05,decay=1) {
    const o=ctx.createOscillator(),g=ctx.createGain(),t=at+start;
    o.frequency.setValueAtTime(hz,t);
    o.frequency.exponentialRampToValueAtTime(hz*decay,t+length);
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(volume,t+attack);
    g.gain.exponentialRampToValueAtTime(.00001,t+length);
    o.connect(g).connect(bus);o.start(t);o.stop(t+length);
  }
  function gust(start,length,gain,pitch) {
    const src=ctx.createBufferSource(),low=ctx.createBiquadFilter(),g=ctx.createGain();
    const t=at+start;
    const buf=ctx.createBuffer(1,Math.ceil(length*16000),16000),data=buf.getChannelData(0);
    let bits=437+index;
    for(let i=0;i<data.length;i++){
      bits=(Math.imul(bits,1664525)+1013904223)>>>0;
      data[i]=bits/2147483648-1;
    }
    src.buffer=buf;
    low.frequency.setValueAtTime(pitch,t);
    low.frequency.exponentialRampToValueAtTime(pitch*.21,t+length);
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(gain,t+Math.min(length*.26,cue==='crash'?.045:.9));
    g.gain.exponentialRampToValueAtTime(.0001,t+length);
    src.connect(low).connect(g).connect(bus);
    src.start(t);
  }
  const root=palettes[key],hush=cue==='knock'||id==='lie'||id==='confess';
  if(music&&!hush) {
    const phrase=id==='sail'||id==='beach'?[0,1,4,3]:[index,1+index,4+index];
    const base=notes[0]*root*(index%3===1?.375:.5);
    for(const ratio of [1,1.007,1.5,2.002,3])tone(0,base*ratio,.089*music/ratio,d+.85,.64);
    phrase.forEach((step,k)=>{
      const hz=notes[step%notes.length]*root*2;
      const offset=.12+k*(d-.43)/phrase.length;
      for(const part of [1,2,3.006])tone(offset,hz*part,.079*music/part,2.87,.032);
    });
  }
  if(cue==='bell'||cue==='chain'||cue==='chime') {
    const freq=cue==='bell'?146.83:cue==='chain'?222:587.32;
    for(const [i,n] of [1,2,2.402,3.01,4.07].entries())tone(.18,freq*n,.111/(1+.52*i),d,.006);
    if(cue==='chain')for(let i=0;i<7;i++)gust(.14+.22*i,.32,.13,2950);
  }
  if(['signal','knock','answer'].includes(cue))signal(ctx,bus,at+(id==='forest'?1.27:.64));
  if(cue==='exchange'){
    signal(ctx,bus,at+.2);
    signal(ctx,bus,at+2.41);
  }
  if(cue==='crash') {
    const t=d*.306;
    tone(t,140,.46,1.72,.03,.17);
    gust(t,2.18,.88,1522);
    for(let i=0;i<12;i++)tone(t+i*.064,80+41*Math.sin(i*11),.092,.58,.013,.48);
  }
  if(['fire','wash','sail','storm'].includes(cue))gust(0,d,cue==='storm'?.52:.293,cue==='fire'?1290:787);
  if(cue==='storm')tone(.99,63,.29,3,.436,.47);
}

export function filmAudio() {
  let ctx,master,track;
  let {muted,volume,music}=storyMix();
  function open() {
    const AC=window.AudioContext||window.webkitAudioContext;
    if(ctx||!AC||!volume)return;
    try {
      ctx=new AC();
      master=ctx.createGain();
      master.gain.value=muted?0:volume*.83;
      master.connect(ctx.destination);
      ctx.resume().catch(()=>{});
    }catch{ctx?.close().catch(()=>{});ctx=null;}
  }
  open();
  const cast=castVoices(ctx);
  const controller=new AbortController();
  let stems;
  async function load(name) {
    const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(6000)]);
    try{
      const file=await fetch(reelURL(name+'.mp3'),{signal});
      if(!file.ok)throw Error(name);
      return await ctx.decodeAudioData(await file.arrayBuffer());
    }catch{
      if(!controller.signal.aborted)console.warn('Storm soundtrack unavailable',name);
      return null;
    }
  }
  async function read(film,shot) {
    const take=cast.read(shot);
    if(!ctx||!reelCut(film,shot))return {take:await take};
    stems??=Promise.all([load('weather'),music?load('strings'):null]);
    const [effects,score]=await stems;
    return {take:await take,effects,score};
  }
  function excerpt(buffer,cut,at,level) {
    if(!buffer)return;
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=buffer;
    gain.gain.value=0;
    gain.gain.linearRampToValueAtTime(level,at+.012);
    gain.gain.setValueAtTime(level,at+cut.duration-.013);
    gain.gain.linearRampToValueAtTime(0,at+cut.duration);
    source.connect(gain).connect(track);
    source.start(at,cut.offset,cut.duration);
  }
  function stop() {
    cast.stop();
    track?.disconnect();
    track=null;
  }
  return {
    stop,read,
    get muted(){return muted;},
    toggle() {
      muted=!muted;
      storyMix(muted);
      open();
      if(ctx)master.gain.setTargetAtTime(muted?0:volume*.83,ctx.currentTime,.018);
    },
    play(film,index,{take,effects,score}) {
      if(!ctx)return;
      stop();
      track=ctx.createGain();
      const shot=film.shots[index],at=ctx.currentTime+.02;
      track.connect(master);
      const cut=reelCut(film,shot);
      if(cut && effects) {
        excerpt(effects,cut,at,1);
        excerpt(score,cut,at,Math.min(music*2,1.32));
      }else{
        track.gain.value=take?.32:.74;
        scoreShot(ctx,track,film.key,shot,index,at,music);
      }
      cast.play(take,master,at+leadIn(shot));
    },
    pause(value) {
      if(ctx)(value?ctx.suspend():ctx.resume()).catch(()=>{});
    },
    dispose(){controller.abort();stop();cast.dispose();ctx?.close().catch(()=>{});}
  };
}
