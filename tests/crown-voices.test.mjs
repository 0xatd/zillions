import assert from 'node:assert/strict';
import test from 'node:test';
import { readdir,readFile } from 'node:fs/promises';
import { scenes } from '../src/crown/film.js';
import { islandFilms } from '../src/crown/film-tide.js';
import { plate } from '../src/crown/film-plates.js';
import { companions,paths } from '../src/crown/chronicle.js';
import { voices } from '../src/crown/voices.js';
import { takeId,takeURL,castVoices } from '../src/crown/spoken.js';
import { islandMission,choices } from '../src/crown/settlement.js';

test('all campaign branches and camp nights have the right spoken lines and artwork',async()=>{
  const takes=new Map(),files=new Set();
  function dialogue(beat) {
    if(['listen','knocks','free','forest','break'].includes(beat.id)){
      assert.equal(takeId(beat),null);
      assert.ok(['knock','exchange','crash'].includes(beat.cue));
      return;
    }
    const id=takeId(beat), words=[beat.who||beat.speaker,beat.line];
    assert.ok(id,beat.line);
    if(takes.has(id))assert.deepEqual(takes.get(id),words,'Two different lines request the same file');
    takes.set(id,words);
  }
  for(const companion of Object.keys(companions)){
    for(const first of paths[2])for(const second of paths[4]){
      const route=['gate','cells',first,'sluice',second,'warden','dawn'];
      const j={route,companion,camp:{houses:['well','beacon','stairs'],nights:3}};
      for(const film of [...scenes(j,route),...islandFilms(j)])for(const shot of film.shots){
        dialogue(shot);
        const {file,index,grid}=plate(film,shot,j);
        assert.ok(index>=0 && index<grid*grid,shot.id);
        files.add(file);
        if(shot.id==='rescue')assert.equal(index,companions[companion].panel);
        if(shot.id==='eyes')assert.equal(index,film.eyes);
      }
    }
    for(const key of paths.flat())voices(key,companions[companion]).forEach(dialogue);
  }
  choices.forEach((jobs,nights)=>jobs.forEach(job=>islandMission({camp:{nights,houses:[]}},job).beats.forEach(dialogue)));
  const root=new URL('../',import.meta.url);
  for(const file of files){
    const image=await readFile(new URL(file,root));
    assert.equal(image.toString('ascii',8,12),'WEBP',file);
  }
  for(const [id,words] of takes) {
    const data=await readFile(new URL(takeURL(id),root));
    assert.equal(data.toString('ascii',0,3),'ID3',words.join(' '));
    assert.ok(data.length>2000);
  }
  const assets=await readdir(new URL('assets/audio/last-door/',root));
  assert.deepEqual(assets.filter(f=>f.endsWith('.mp3')).sort(),[...takes.keys()].map(id=>id+'.mp3').sort());
});

test('cutting a line or leaving a scene stops playback and cancels outstanding requests',async t=>{
  const events=[],buffer={duration:2};
  let signal;
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    signal=options.signal;
    return new Response('audio');
  });
  const cast=castVoices({
    decodeAudioData:async()=>buffer,
    createBufferSource:()=>({connect(){},start(at){events.push(at);},stop(){events.push('stop');},disconnect(){}}),
  });
  const line={who:'Fen',line:'I hear you.'};
  const take=await cast.read(line);
  assert.equal(take,buffer);
  assert.equal(await cast.read(line),buffer);
  assert.equal(fetch.mock.callCount(),1);
  cast.play(take,{},1);
  cast.play(take,{},4);
  cast.dispose();
  assert.ok(signal.aborted);
  cast.play(take,{},7);
  assert.equal(await cast.read(line),null);
  assert.deepEqual(events,[1,'stop',4,'stop']);
});
