import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { FIELD_RATE, FieldAudio, synthFieldSound } from '../src/field-audio.js';
import { FIELD_PAINT } from '../src/field-combat-art.js';
import { fieldScore } from '../src/field-score.js';

function stage() {
  const sounds = [], buffers = [], nodes = [];
  const node = settings => {
    const n = {
      ...settings,
      connect(dest) { this.dest=dest; return dest; },
      disconnect() { this.dest=null; },
    };
    nodes.push(n);
    return n;
  };
  const audio = {
    muted:false, master:{}, eventGain:0, ctx:{
      currentTime:0,
      createBuffer(channels,size,rate) {
        assert.equal(channels,1);
        assert.equal(rate,FIELD_RATE);
        const data = new Float32Array(size);
        buffers.push(data);
        return {getChannelData:()=>data};
      },
      createGain:()=>node({gain:{}}),
      createStereoPanner:()=>node({pan:{}}),
      createBufferSource:()=>node({
        playbackRate:{},
        start() { sounds.push(this); },
        stop() { this.stopped=true; },
      }),
    },
  };
  return {audio,sounds,buffers,nodes};
}

test('all twenty captains release and land with distinct bounded sound signatures', () => {
  assert.deepEqual(Object.keys(fieldScore).sort(),Object.keys(FIELD_PAINT).sort());
  const hashes = new Set();
  for (const key of Object.keys(fieldScore)) {
    for (const cue of ['release','contact']) {
      const data = synthFieldSound(key,cue);
      assert.ok(data.length < FIELD_RATE*.5 && data.length > FIELD_RATE*.07);
      assert.ok(data.every(v=>Math.abs(v)<.6));
      const rms = Math.sqrt(data.reduce((acc,v)=>acc+v*v,0)/data.length);
      assert.ok(rms > .012 && rms < .07,key+' '+cue+' rms '+rms);
      hashes.add(createHash('sha256').update(data).digest('hex'));
    }
  }
  assert.equal(hashes.size,40);
  assert.deepEqual(synthFieldSound('tynor','release'),synthFieldSound('tynor','release'));
});

test('spatial playback is local, centered on the event, respects mute and reuses the score', () => {
  const {audio,sounds,buffers,nodes}=stage();
  const performance=new FieldAudio();
  const listener={x:0,z:0};
  const play=(x,local=false)=>performance.play(audio,listener,{x,z:0},'lina','contact',{local});
  play(26);
  audio.muted=true;
  play(2);
  audio.muted=false;
  assert.equal(buffers.length,0);
  play(-14);
  play(-14);
  assert.equal(sounds.length,1,'no frame of repeated hits');
  play(0,true);
  assert.equal(sounds.length,2,'local hits have their own budget');
  const away=sounds[0].dest, own=sounds[1].dest;
  assert.ok(away.gain.value < own.gain.value);
  assert.ok(away.dest.pan.value<0);
  assert.equal(own.dest.pan.value,0);
  assert.equal(away.dest.dest,audio.master);
  assert.equal(audio.eventGain,0,'legacy event gain is untouched');
  assert.equal(buffers.length,1);
  sounds[0].onended();
  assert.equal(sounds[0].stopped,undefined,'natural completion only disconnects');
  assert.equal(performance.active.size,1);
  performance.dispose();
  assert.ok(nodes.every(n=>!n.dest),'all audio nodes disconnected');
  assert.equal(performance.active.size,0);
  assert.equal(performance.cache.size,0);
});

test('late group casts cannot monopolize the local strike budget', () => {
  const {audio,sounds}=stage();
  const bus=new FieldAudio(), p={x:3,z:5};
  for (const key of Object.keys(fieldScore)) bus.play(audio,p,p,key,'release');
  assert.equal(sounds.length,14);
  bus.play(audio,p,p,'torren','cast',{local:true,spell:'bell_quake'});
  assert.equal(sounds.length,15);
  bus.dispose();
  assert.ok(sounds.every(s=>s.stopped));
});

test('spell gestures have distinct bounded samples and leave room for other captains', () => {
  const effects = new Map();
  for (const [key,voice] of Object.entries(fieldScore)) {
    for (const [spell,cues] of Object.entries(voice.spells || {})) {
      for (const cue of Object.keys(cues)) {
        const label = [key,spell,cue].join('/');
        const data = synthFieldSound(key,cue,spell);
        const rms = Math.sqrt(data.reduce((n,x)=>n+x*x,0)/data.length);
        assert.ok(data.length>FIELD_RATE*.09 && data.length<FIELD_RATE,label+' length');
        assert.ok(data.every(v=>Math.abs(v)<.62),label+' peak');
        assert.ok(rms>.012 && rms<.071,label+' rms '+rms);
        assert.ok(Math.abs(data.at(-1))<.005,label+' releases cleanly');
        const id = createHash('sha256').update(data).digest('hex');
        assert.ok(!effects.has(id),label+' is identical to '+effects.get(id));
        effects.set(id,label);
      }
    }
  }
  assert.ok(effects.size>=200);
});

test('idle preparation shares instruments without playing, survives practice swaps and cancels on teardown', () => {
  const {audio,sounds,buffers}=stage();
  const bus=new FieldAudio();
  const idle={
    count:0, pending:new Map(),
    requestIdleCallback(fn) { this.pending.set(++this.count,fn); return this.count; },
    cancelIdleCallback(token) { this.pending.delete(token); },
    run(ms) {
      const [token,fn]=this.pending.entries().next().value;
      this.pending.delete(token);
      fn({timeRemaining:()=>ms});
    },
  };
  bus.prepare(audio,'draco',idle);
  bus.prepare(audio,'draco',idle);
  assert.equal(idle.pending.size,1);
  idle.run(.4);
  assert.equal(buffers.length,0,'busy frame');
  idle.run(27);
  assert.equal(buffers.length,1,'only one synthesis per slice');
  assert.equal(sounds.length,0);
  const p={x:4,z:1};
  bus.play(audio,p,p,'draco','release',{local:true});
  assert.equal(sounds.length,1);
  assert.equal(buffers.length,1,'uses precomputed buffer');
  bus.prepare(audio,'lina',idle);
  assert.equal(idle.pending.size,1);
  idle.run(16);
  assert.ok(bus.cache.has('lina:release:'));
  assert.ok(!bus.cache.has('draco:contact:'));
  bus.dispose();
  assert.equal(idle.pending.size,0);
  assert.equal(bus.cache.size,0);
});

test('Vesper keeps her Moonwake harmony when a basic attack or critical strike changes the serial', () => {
  const {audio,sounds}=stage();
  const bus=new FieldAudio();
  const p={x:0,z:0};
  for (const serial of [1,2,3,4]) {
    bus.play(audio,p,p,'vesper','beat'+serial,{spell:'moonwake',serial});
    bus.play(audio,p,p,'vesper','contact',{strong:serial===3,serial});
    audio.ctx.currentTime+=1;
  }
  assert.equal(sounds.length,8);
  assert.ok(sounds.every(voice=>voice.playbackRate.value===1));
  assert.ok(sounds[5].dest.gain.value>sounds[3].dest.gain.value,'crit retains its accent');
  bus.play(audio,p,p,'torren','contact',{serial:3});
  assert.notEqual(sounds.at(-1).playbackRate.value,1,'other instruments keep natural variation');
  bus.dispose();
});

test('a seek cuts the previous voices immediately and lets the same note play at the new time', () => {
  const { audio,sounds,buffers,nodes }=stage();
  const bus=new FieldAudio(), p={x:0,z:0};
  for (let i=0;i<8;i++) {
    bus.play(audio,p,p,'axe','strike',{spell:'culling_blade'});
    assert.equal(sounds.length,i+1);
    assert.equal(buffers.length,1);
    bus.silence();
    assert.equal(bus.active.size,0);
    assert.ok(sounds.every(v=>v.stopped));
    assert.ok(nodes.every(n=>!n.dest));
  }
  assert.ok(bus.cache.size);
  bus.dispose();
  assert.equal(bus.cache.size,0);
});

test('the Hall arrival of Moonwake plays the first true field pulse', () => {
  assert.deepEqual(synthFieldSound('vesper','strike','moonwake'),synthFieldSound('vesper','beat1','moonwake'));
});

function synthesisWorker() {
  const workers=[];
  class Worker {
    constructor(url,options) {
      assert.equal(options.type,'module');
      assert.ok(url.pathname.endsWith('/field-audio-worker.js'));
      workers.push(this);
    }
    postMessage(jobs) { this.jobs=jobs; }
    terminate() { this.stopped=true; }
    deliver(index,pcm=synthFieldSound(...this.jobs[index])) {
      this.onmessage({data:{index,pcm}});
    }
  }
  return { Worker,workers };
}

test('a single finite task prepares the public draft and never replaces a first strike', () => {
  const {audio,sounds,buffers}=stage();
  const bus=new FieldAudio(), platform=synthesisWorker();
  const heroes=['tiger','rowan','vesper','rowan'].map(key=>({key}));
  bus.prepare(audio,'vesper',platform,heroes);
  bus.prepare(audio,'vesper',platform,heroes);
  assert.equal(platform.workers.length,1);
  const worker=platform.workers[0];
  assert.deepEqual(worker.jobs.slice(0,6),[
    ['vesper','release'],['vesper','contact'],['tiger','release'],['tiger','contact'],['rowan','release'],['rowan','contact'],
  ]);
  assert.equal(new Set(worker.jobs.map(job=>job.join('/'))).size,worker.jobs.length);
  const p={x:4,z:0};
  bus.play(audio,p,p,'vesper','release');
  const original=sounds[0].buffer;
  for (let i=0;i<worker.jobs.length;i++) worker.deliver(i);
  assert.equal(bus.cache.get('vesper:release:'),original);
  assert.equal(buffers.length,worker.jobs.length);
  assert.equal(sounds.length,1);
  assert.ok(worker.stopped);
  assert.equal(bus.cancelPreparation,null);
  assert.deepEqual(bus.cache.get('rowan:cast:heartwood').getChannelData(0),synthFieldSound('rowan','cast','heartwood'));
  bus.silence();
  bus.prepare(audio,'vesper',platform,heroes);
  assert.equal(platform.workers.length,1,'a warm seek needs no further task');
  bus.dispose();
});

test('an old batch cannot cross a seek, mute or teardown even for the same captain', () => {
  const {audio,buffers}=stage();
  const bus=new FieldAudio(), platform=synthesisWorker();
  const prepare=()=>{
    bus.prepare(audio,'scott',platform);
    return platform.workers.at(-1);
  };
  const first=prepare();
  first.deliver(0);
  bus.silence();
  assert.ok(first.stopped);
  const next=prepare();
  assert.deepEqual(next.jobs[0],['scott','contact'],'retain the release');
  first.deliver(1);
  assert.equal(buffers.length,1);
  audio.muted=true;
  next.deliver(0);
  assert.ok(next.stopped);
  assert.equal(buffers.length,1);
  audio.muted=false;
  const last=prepare();
  bus.dispose();
  last.deliver(0);
  assert.equal(bus.cache.size,0);
  assert.equal(buffers.length,1);
  assert.equal(platform.workers.length,3);
});

test('an unavailable module worker preserves idle preparation and live playback', () => {
  for (const blocked of [false,true]) {
    const {audio,buffers,sounds}=stage();
    const bus=new FieldAudio(), platform=synthesisWorker();
    const pending=new Set();
    platform.requestIdleCallback=fn=>{pending.add(fn);return fn;};
    platform.cancelIdleCallback=fn=>pending.delete(fn);
    if (blocked) platform.Worker=class {constructor(){throw new Error('worker unavailable');}};
    bus.prepare(audio,'john',platform);
    if (!blocked) {
      const worker=platform.workers[0];
      worker.onerror({preventDefault(){}});
      assert.ok(worker.stopped);
    }
    assert.equal(pending.size,1);
    const [fill]=pending;
    pending.delete(fill);
    fill({timeRemaining:()=>18});
    assert.equal(buffers.length,1);
    const p={x:0,z:0};
    bus.play(audio,p,p,'john','release');
    assert.equal(sounds.length,1);
    assert.equal(buffers.length,1);
    bus.dispose();
    assert.equal(pending.size,0);
  }
});
