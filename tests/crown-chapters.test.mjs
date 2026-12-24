import assert from 'node:assert/strict';
import test from 'node:test';
import { paths, script } from '../src/crown/chronicle.js';
import { newRun, proceed, record, missionSetup, stage, readJourney, offers } from '../src/crown/journey.js';
import { campaignSynopsis, campaignStops, campaignPosition, campaignLabel } from '../src/crown/chapters.js';

function masked(j,first) {
  for (const stop of campaignStops(j).slice(first)) assert.deepEqual(stop,{name:'????',locked:true});
}

test('the title, chapter map and actual mission agree before and after every door and fork',()=>{
  assert.deepEqual(campaignLabel(null),['Begin campaign','Solo · 6 missions']);
  assert.deepEqual(campaignLabel(newRun(82)),['Continue campaign','Mission 1 · The River Gate']);
  for(const left of paths[2]) for(const right of paths[4]) {
    const plan=['gate','cells',left,'sluice',right,'warden'];
    let j=newRun(82);
    for(const [i,key] of plan.entries()) {
      const m=missionSetup(j)[0];
      const saved=readJourney(JSON.parse(JSON.stringify(j)));
      const steps=campaignStops(saved);
      if (i>0) assert.ok(campaignSynopsis(saved).includes(script[key].goal));
      assert.equal(steps.length,plan.length);
      assert.equal(steps.filter(s=>s.current).length,1);
      assert.equal(steps.filter(s=>s.cleared).length,i);
      masked(saved,i+1);
      assert.equal(steps.find(s=>s.current).name,m.title);
      assert.equal(steps[i].room,m.room);
      assert.equal(m.id,i+1);
      assert.equal(campaignPosition(saved).index,i);
      if(i) assert.ok(campaignLabel(saved)[1].endsWith(m.title));
      for (const fork of [2,4]) if(i<fork) {
        assert.equal(steps[fork].room,undefined);
        assert.doesNotMatch(steps[fork].name,/Crypt|Vault|Bell|Walk/);
      }
      j=record(j,{mission:m,stats:{kills:8,gold:21,deaths:0},time:100,outcome:'won',
        hero:{items:[],xp:85,level:2,gold:24}});
      assert.ok(campaignSynopsis(j).length>35);
      assert.equal(campaignPosition(j).title,script[key].title);
      assert.equal(campaignPosition(j).index,i);
      assert.equal(campaignStops(j)[i].cleared,true);
      masked(j,i+1);
      j=proceed(j);
      if (stage(j)==='power') {
        masked(j,i+1);
        assert.ok(campaignLabel(j)[1].endsWith('Choose a gift'));
        assert.equal(campaignPosition(j).index,i);
        j=proceed(j,offers(j)[0].key);
      }
      if(stage(j)==='path') {
        masked(j,i+2);
        assert.equal(campaignStops(j)[i+1].name,'Choose a passage');
        assert.ok(campaignLabel(j)[1].endsWith('Choose a passage'));
        assert.equal(campaignPosition(j).index,i+1);
        j=proceed(j,plan[i+1]);
      }
    }
    assert.equal(campaignLabel(j)[1],'Escape complete');
    assert.equal(campaignPosition(j).title,script.dawn.title);
    assert.ok(campaignStops(j).every(s=>s.cleared));
    assert.equal(campaignPosition(newRun(12,j)).index,1);
  }
});
