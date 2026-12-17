// Key the take by the full line and speaker. Reordering shots or changing
// companions must never silently put another character's words in their mouth.
export function takeId({who,speaker,line}) {
  if(!line || ['The mast snaps.','Three knocks.','Three taps travel up the pipes.','Fen knocks three times. Someone answers.'].includes(line))return null;
  let hash=2166136261;
  for(const c of (who||speaker)+'|'+line)hash=Math.imul(hash^c.charCodeAt(0),16777619);
  return (hash>>>0).toString(36);
}

// Separate sound per line so a short visit to a save only loads that cast.
// Each player owns its decodes. No buffer, voice or request survives disposal.
export const takeURL=id=>'assets/audio/last-door/'+id+'.mp3';
export const leadIn=line=>line.who==='From inside the stone'?1.92:.16;

export function castVoices(ctx) {
  const cache=new Map(), controller=new AbortController();
  let playback=null;
  async function read(line) {
    const id=takeId(line);
    if(!id || !ctx || controller.signal.aborted)return null;
    if(!cache.has(id)){
      const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(6000)]);
      const take=fetch(takeURL(id),{signal}).then(response=>{
        if(!response.ok)throw Error('Missing dialogue '+id);
        return response.arrayBuffer();
      }).then(data=>ctx.decodeAudioData(data)).catch(error=>{
        if(!controller.signal.aborted)console.warn('Dialogue unavailable. Subtitles remain on.',error);
        return null;
      });
      cache.set(id,take);
    }
    return cache.get(id);
  }
  function stop() {
    if(!playback)return;
    playback.stop();
    playback.disconnect();
    playback=null;
  }
  function play(buffer,bus,when) {
    stop();
    if(!buffer || controller.signal.aborted)return;
    playback=ctx.createBufferSource();
    playback.buffer=buffer;
    playback.connect(bus);
    playback.start(when);
  }
  return {read,play,stop,dispose(){stop();controller.abort();cache.clear();}};
}
