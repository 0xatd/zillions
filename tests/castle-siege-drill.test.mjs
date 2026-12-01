import assert from 'node:assert/strict';
import test from 'node:test';
import {runCastleSiegeTrial,SIEGE_TRIALS} from '../scripts/castle-siege-drill.mjs';

for(const site of Object.keys(SIEGE_TRIALS))test('paired siege uses equal forces, connected approaches and observed breach distances at '+site,()=>{
 const hold=runCastleSiegeTrial(site,'hold'),mobile=runCastleSiegeTrial(site,'mobile');
 for(const field of ['startingArmy','towerId','spend','launchFormation','launchPoints','assaultTimes','enemyComposition','injected','ambientOmitted'])
  assert.deepEqual(hold[field],mobile[field],field);
 for(const run of [hold,mobile]){
  assert.equal(run.spend,20);assert.equal(run.injected,48);assert.equal(run.startingArmy.length,6);
  assert.equal(run.enemyKills+run.living,48);assert.ok(run.firstKill>0);
  assert.ok(run.maxEnemyStep>0&&run.maxEnemyStep<1);
  assert.ok(Number.isFinite(run.closestKeepDistance));
  assert.ok(run.insideKeepRadius>=0&&run.insideKeepRadius<=run.injected);
  if(run.insideKeepRadius===0){
   assert.equal(run.firstBreach,null);
   assert.ok(run.closestKeepDistance>=run.keepRadius,'zero breach requires every enemy to stay outside');
  }else{
   assert.ok(run.closestKeepDistance<run.keepRadius);
   assert.ok(run.firstBreach>=run.assaultTimes[0]&&run.firstBreach<=run.elapsed);
  }
  if(run.clearTime!==null){assert.equal(run.living,0);assert.equal(run.enemyKills,run.injected);assert.equal(run.elapsed,run.clearTime);}
 }
 assert.ok(mobile.heroDistance>hold.heroDistance);
 assert.ok(mobile.at115.keepHp>hold.at115.keepHp,'rotating gives a measured defense benefit for this fixture');
 if(site==='P01'){
  assert.equal(mobile.insideKeepRadius,0);assert.equal(mobile.firstBreach,null);
  assert.equal(mobile.enemyKills,48);assert.ok(mobile.clearTime>mobile.assaultTimes.at(-1));
  assert.ok(hold.insideKeepRadius>0&&hold.living>0);
 }else if(site==='defended-river-fortress'){
  assert.ok(hold.defeat&&!mobile.defeat);assert.ok(hold.insideKeepRadius>mobile.insideKeepRadius);
 }
});
