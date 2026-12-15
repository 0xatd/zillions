import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { companions, script, paths, frame } from '../src/crown/chronicle.js';
import { activeRoom, library, newRun, missionSetup, offers, proceed, readJourney, record, stage } from '../src/crown/journey.js';
import { createBattle } from '../src/crown/sim.js';

const roundTrip = j=>readJourney(JSON.parse(JSON.stringify(j)));
function win(j) {
  const g=createBattle(...missionSetup(j));
  assert.equal(g.hero.key,'sniper');
  assert.equal(g.mission.room,activeRoom(j));
  if(j.records.length) assert.equal(g.companion.key,j.companion);
  g.outcome='lost';
  assert.equal(record(j,g),j);
  g.outcome='won';
  Object.assign(g.hero,{level:5,gold:81,xp:23,items:['thorn','tonic']});
  return record(j,g);
}
test('every companion and both forks survive a reload at each transition',()=>{
  for(const seed of [30,31,32]) for(const a of paths[2]) for(const b of paths[4]) {
    let j=newRun(seed);
    assert.equal(j.companion,Object.keys(companions)[seed%3]);
    const plan=['gate','cells',a,'sluice',b,'warden'];
    for(const [i,key] of plan.entries()) {
      assert.equal(stage(j),i?'brief':'cover');
      assert.equal(activeRoom(j),key);
      const fight=createBattle(...missionSetup(j));
      if(key==='warden') {
        const beats=fight.mission.beats;
        assert.ok(beats.at(-1).at<=25 && beats.at(-1).line.includes('I lied'));
      }
      if(i<2) assert.equal(fight.hero.items.length,0);
      else {
        assert.deepEqual(fight.hero.items,['thorn','tonic']);
        assert.equal(fight.hero.gold,81);
        assert.equal(fight.hero.hp,fight.hero.maxHp);
        assert.deepEqual(fight.powers,j.powers);
      }
      j=win(j);
      assert.deepEqual(roundTrip(j),j);
      assert.equal(stage(j),'result');
      assert.equal(missionSetup(j),null);
      j=proceed(j);
      if(i>=1 && i<5) {
        assert.equal(stage(j),'power');
        assert.deepEqual(roundTrip(j),j);
        assert.deepEqual(offers(j),offers(roundTrip(j)));
        assert.equal(offers(j).length,3);
        assert.equal(proceed(j,'bogus'),j);
        j=proceed(j,offers(j)[seed%3].key);
      }
      if(stage(j)==='path') {
        assert.deepEqual(roundTrip(j),j);
        assert.equal(proceed(j,'warden'),j);
        j=proceed(j,plan[i+1]);
      }
      assert.deepEqual(roundTrip(j),j);
    }
    assert.equal(stage(j),'end');
    assert.equal(j.escapes,1);
    assert.equal(new Set(j.powers).size,4);
    const next=newRun(99,j);
    assert.notEqual(next.companion,j.companion);
    assert.equal(activeRoom(next),'cells');
    assert.equal(next.carry,null);
    assert.deepEqual(next.powers,[]);
    assert.deepEqual(roundTrip(next),next);
  }
});

test('a stale draft cannot replace another tab’s room, settings or chosen gift',()=>{
  const map=new Map();
  const storage=()=>({getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)});
  const shelf=library(storage), tab=library(storage);
  shelf.select(2);
  assert.equal(tab.active(),2);
  const first=shelf.save(2,newRun(555));
  assert.equal(tab.load(1),null);
  const follow=tab.save(2,proceed(win(first)));
  assert.deepEqual(shelf.save(2,{...first,level:'Standard'}),follow);
  const draft=shelf.save(2,proceed(win(follow)));
  const choices=offers(draft);
  const chosen=tab.save(2,proceed(draft,choices[0].key));
  assert.deepEqual(shelf.save(2,proceed(draft,choices[2].key)),chosen);
  assert.deepEqual(shelf.load(2),chosen);
});

test('blocked or malformed storage cannot inject content, skip rooms or prevent play',()=>{
  const shelf=library(()=>{throw Error('blocked');});
  const j=shelf.save(1,win(newRun(21)));
  assert.equal(shelf.saved,false);
  assert.deepEqual(shelf.load(1),j);
  assert.equal(readJourney({...j,route:['gate','warden']}),null);
  assert.equal(readJourney({...j,powers:['bloom']}),null);
  const safe=readJourney({...j,companion:'<img>',level:'__proto__'});
  assert.equal(safe.level,'Story');
  assert.ok(Object.hasOwn(companions,safe.companion));
});

test('every route has illustrated shots, timed subtitles and an objective in the book',async()=>{
  assert.deepEqual(Object.keys(script),[...paths.flat(),'dawn']);
  const panels=new Set();
  for(const [key,entry] of Object.entries(script)) {
    assert.equal(entry.shots.length,3);
    assert.ok(entry.turn && entry.goal && entry.line);
    for(let i=0;i<3;i++) {
      const panel=frame(key,i);
      panels.add(JSON.stringify(panel));
      const data=await readFile(new URL('../'+panel.file,import.meta.url));
      assert.equal(data.toString('ascii',8,12),'WEBP');
    }
  }
  assert.equal(panels.size,27);
  const [m]=missionSetup(newRun(3));
  assert.ok(m.beats.some(b=>b.line.includes('Three taps')));
  assert.equal(m.duration,270);
});
