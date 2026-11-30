import assert from 'node:assert/strict';
import test from 'node:test';
import {runCastleSiegeTrial,SIEGE_TRIALS} from '../scripts/castle-siege-drill.mjs';
for(const site of Object.keys(SIEGE_TRIALS))test('local siege drill pairs equal resources and real combat at '+site,()=>{
 const hold=runCastleSiegeTrial(site,'hold'),mobile=runCastleSiegeTrial(site,'mobile');
 for(const field of ['startingArmy','towerId','spend','launchPoints','injected','ambientOmitted'])assert.deepEqual(hold[field],mobile[field],field);
 for(const run of [hold,mobile]){
  assert.equal(run.spend,20);assert.equal(run.injected,48);assert.equal(run.startingArmy.length,6);
  assert.equal(run.enemyKills+run.living,48);assert.ok(run.firstBreach>0&&run.firstKill>0);
  assert.ok(run.maxEnemyStep>0&&run.maxEnemyStep<1);
 }
 assert.ok(mobile.at115.keepHp>hold.at115.keepHp);
 assert.ok(mobile.heroDistance>hold.heroDistance);
});
