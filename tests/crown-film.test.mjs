import test from 'node:test';
import assert from 'node:assert/strict';
import { companions, paths } from '../src/crown/chronicle.js';
import { scenes } from '../src/crown/film.js';
import { newRun } from '../src/crown/journey.js';

test('each route has an opening, a consequence for every victory and a single epilogue',()=>{
  for(const companion of Object.keys(companions))for(const fork of paths[2])for(const exit of paths[4]) {
    const route=['gate','cells',fork,'sluice',exit,'warden'];
    const j={...newRun(77),companion,route};
    const copy=structuredClone(j);
    const films=scenes(j,[...route,'dawn']);
    assert.equal(films.length,13);
    for(const [i,f] of films.entries()){
      assert.equal(f.key,route[Math.floor(i/2)]||'dawn');
      assert.ok(f.title && f.place && f.shots.length>=2);
      for(const shot of f.shots){
        assert.ok(shot.duration>=2 && shot.line && shot.who,shot.id);
        assert.ok(shot.line.length/shot.duration<21,shot.line);
        for(const camera of shot.camera){
          assert.ok(camera.length>=6 && camera.every(Number.isFinite));
          assert.equal(camera.length,shot.camera[0].length);
        }
      }
    }
    assert.equal(films[2].shots[1].line,companions[companion].first);
    assert.equal(films[7].shots.at(-1).line,companions[companion].answer);
    assert.match(films[6].shots[0].line,fork==='kiln'?/token/:/letter/);
    assert.match(films[10].shots.at(-1).line,exit==='choir'?/bells/:/rope/);
    assert.equal(films.at(-2).shots.at(-1).cue,'exchange');
    assert.equal(films.at(-1).shots.at(-2).cue,'knock');
    assert.equal(films.at(-1).shots.at(-1).line,'I hear you.');
    assert.deepEqual(j,copy);
  }
});

test('replaying just the siege reveals no companion or future route',()=>{
  const j=newRun(52);
  const [before,after]=scenes(j,['gate']);
  assert.match(after.shots.at(-1).who,/Highmere falls/);
  assert.ok(before.shots.some(s=>s.who.startsWith('Bess')));
  assert.doesNotMatch(JSON.stringify([before,after]),/Pell|Nix|Vesper|Orosythos/);
});
