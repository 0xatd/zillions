import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { scenes } from '../src/crown/film.js';
import { articulation, reelCut, clipURL, reelURL } from '../src/crown/film-motion.js';
import { takeId } from '../src/crown/spoken.js';

test('Magpie picture, score and facial animation agree at every edit',async()=>{
  const root=new URL('../',import.meta.url);
  const rig=JSON.parse(await readFile(new URL('tools/art/magpie/timeline.json',root)));
  const [film]=scenes({route:[],companion:'turtle'},['dawn']);
  const takes=film.shots.filter(s=>reelCut(film,s));
  assert.deepEqual(takes.map(s=>s.id),['sail',...Object.keys(rig)]);
  let frame=0;
  for(const shot of takes){
    const cut=reelCut(film,shot);
    assert.equal(cut.offset,frame/24);
    assert.equal(reelCut({key:'gate'},shot),undefined);
    if(shot.id!=='sail'){
      const motion=rig[shot.id];
      assert.equal(motion.frames,Math.round(cut.duration*24));
      assert.equal(motion.voice??null,takeId(shot),'Retake the shot if the dialogue changes');
      if(motion.voice)assert.equal(motion.speech.length,motion.frames);
    }
    const bytes=await readFile(new URL(clipURL(shot),root));
    assert.equal(bytes.toString('ascii',4,8),'ftyp');
    const header=bytes.indexOf('mdhd');
    assert.ok(header>0 && header<bytes.indexOf('mdat'),'progressive playback');
    assert.equal(bytes[header+4],0);
    assert.equal(bytes.readUInt32BE(header+20),Math.round(bytes.readUInt32BE(header+16)*cut.duration));
    frame+=Math.round(cut.duration*24);
  }
  assert.equal(frame,900);
  const files=await readdir(new URL(reelURL(''),root));
  assert.deepEqual(files.filter(s=>s.endsWith('.mp4')).sort(),takes.map(s=>s.id+'.mp4').sort());
  for(const name of ['weather','strings'])assert.ok(files.includes(name+'.mp3'));
});

test('dialogue animates on voiced samples, rests in silence and survives seeking',()=>{
  const data=new Float32Array(48000);
  for(let i=14000;i<34000;i++)data[i]=.18*Math.sin(i/57);
  const take={sampleRate:48000,duration:1,getChannelData:()=>data};
  for(const t of [-1,.15,.87,1,2])assert.deepEqual(articulation(take,t),{open:0,wide:0});
  const vowel=articulation(take,.4);
  assert.ok(vowel.open>.1&&vowel.open<=1);
  assert.deepEqual(articulation(null,.4),{open:0,wide:0});
  assert.deepEqual(articulation(take,.4),vowel);
});
