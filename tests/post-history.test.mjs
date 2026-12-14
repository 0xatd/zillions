import assert from 'node:assert/strict';
import test from 'node:test';
import { noteConquestMoments,finishConquest } from '../src/conquest-career.js';
import { completeHistory, controlAt, historyPanel } from '../src/post-history.js';
import { POSTS } from '../src/lane-conquest.js';

const events = [
  { time:12.5,site:2,side:1,count:3,capture:true },
  { time:14,site:1,side:0,count:3,capture:true },
  { time:31.5,site:2,side:1,count:3,capture:false },
  { time:38.2,site:2,side:0,count:3,capture:true },
];

function finished() {
  return { over:true, time:49.4, castleRelations:{sides:[0,0,1,1],alive:3},
    conquest:{sites:POSTS,captures:[2,1],reinforcements:[6,6]},
    heroes:['sniper','tynor','scott','turtle'].map(key=>({key})), inputLog:[], computerSeats:{}, diffKey:'normal' };
}

test('post history keeps the simulation time of each wave across batched frames on East',()=>{
  const g = finished();
  g.events = events.map(e=>({...e,type:e.capture?'conquestCapture':'conquestWave'}));
  noteConquestMoments(g,2);
  const {history} = finishConquest(g,2,true);
  assert.deepEqual(history, {side:1, seconds:50, events});
  const at = t => controlAt(history.events,t);
  assert.deepEqual(at(0).map(post=>post.owner),[null,null,null]);
  assert.deepEqual(at(12.5)[2],{owner:1,troops:[0,3]});
  assert.deepEqual(at(32)[2],{owner:1,troops:[0,6]});
  assert.deepEqual(at(50)[2],{owner:0,troops:[3,6]});
  assert.deepEqual(at(50)[1],{owner:0,troops:[3,0]});
  assert.match(historyPanel(history),/East · You/);
  assert.doesNotMatch(historyPanel(history),/NaN|undefined/);
});

test('no timeline during play, for partial observations, or for a rejoin missing just a single wave',()=>{
  const g = finished();
  assert.equal(completeHistory({...g,over:false},events,0),undefined);
  assert.equal(completeHistory(g,events.slice(1),0),undefined);
  assert.equal(completeHistory(g,events.filter(e=>e.capture),1),undefined);
  assert.equal(completeHistory(g,[],0),undefined);
});
