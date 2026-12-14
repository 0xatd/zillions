import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './field-fx-fixture.mjs';
import { synthFieldSound, FIELD_RATE } from '../src/field-audio.js';

const combos = [
  ['sniper','assassinate',1,['strike','impact']],
  ['turtle','iron_circle',35,['cast','strike']],
  ['vesper','silk_stream',2,['cast','strike','mend']],
];

function notes(world) {
  const heard=[];
  world.draw();
  world.app._fieldMagic.audio.play=(a,l,p,k,c,o)=>heard.push([k,c,o.spell,o.local]);
  return heard;
}

test('only the owner and visible allies get a single mastery crest on a confirmed gain', () => {
  for (const [key,abilityKey,gained] of combos) {
    const event={type:'mastery',abilityKey,x:21,z:18,gained};
    for (const seat of [0,1]) {
      const w=fixture(key,seat);
      const heard=notes(w);
      if (seat) {
        assert.equal(w.send(event),true);
        w.draw();
        assert.deepEqual(w.shape(),[],'a rival cannot learn about the reward');
        w.game.castleRelations.sides[seat]=0;
      }
      w.send({...event,gained:0});
      w.send({...event,abilityKey:'other'});
      w.hero.dead=true;
      w.send(event);
      w.hero.dead=false;
      w.vision[0].radius=0;
      w.send(event);
      w.vision[0].radius=16;
      w.draw();
      assert.deepEqual(w.shape(),[]);
      assert.deepEqual(heard,[]);
      assert.equal(w.send(event),true);
      w.draw();
      assert.deepEqual(heard,[[key,'mastery',abilityKey,!seat]]);
      assert.equal(w.app._fieldMagic.queue.length,1);
      assert.ok(w.shape().length);
      assert.deepEqual(w.labels,[]);
      assert.deepEqual(w.sounds,[]);
      w.hero.x++;
      w.game.time+=.17;
      w.draw();
      assert.equal(w.app._fieldMagic.queue[0].p.x,w.hero.x);
      if (seat) w.vision.length=0;
      else w.game.time+=.5;
      w.draw();
      assert.deepEqual(w.shape(),[]);
      assert.equal(heard.length,1);
    }
  }
});

test('all three mastery silhouettes remain distinct and stationary on Low with reduced motion', () => {
  const shapes=new Set();
  for (const [key,abilityKey,gained] of combos) {
    const {app,send,draw,game,shape}=fixture(key,0,true);
    app.tacticalVisuals={quality:'low'};
    send({type:'mastery',abilityKey,gained,x:21,z:18});
    draw();
    const ink=app._fieldMagic.strokes.ink;
    const vertices=()=>ink.position.array.slice(0,ink.count*3);
    const held=vertices(), first=shape();
    assert.ok(ink.count>0 && ink.count<=420,'at most 140 ink triangles per crest');
    shapes.add(held.join(','));
    game.time+=.24;
    draw();
    assert.deepEqual(vertices(),held);
    assert.notDeepEqual(shape(),first,'the crest still fades');
  }
  assert.equal(shapes.size,3);
});

test('the musical answer leaves space for impact and headroom for the whole spell', () => {
  for (const [key,spell,,cues] of combos) {
    const note=synthFieldSound(key,'mastery',spell);
    assert.ok(note.length<FIELD_RATE*.75);
    assert.ok(note.subarray(0,FIELD_RATE*.05).every(x=>!x));
    assert.ok(note.some(x=>Math.abs(x)>.05));
    const mix=new Float32Array(FIELD_RATE);
    for (const cue of [...cues,'mastery']) {
      synthFieldSound(key,cue,spell).forEach((x,i)=>mix[i]+=x);
    }
    assert.ok(mix.every(x=>Math.abs(x)<.6));
  }
});
