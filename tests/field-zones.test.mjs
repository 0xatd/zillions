import '../scripts/resolve-three.mjs';
import { setFogViewer } from '../src/fog-of-war.js';
import assert from 'node:assert/strict';
import test from 'node:test';

const { Scene } = await import('three');
const { clearFieldZones, syncFieldZones } = await import('../src/field-zones.js');
const hero = effect => ({
  hero:true, def:{ abilities:[{ delay:1, duration:8 }] }, spells:{ effects:[effect] },
});

test('zone teeth face the opposing team, wards show healing, unseen zones leave no mesh', () => {
  const field = { kind:'zone', slot:0, x:35, z:40, radius:4, t:8, delay:1 };
  const heal = { ...field, kind:'ward', x:38, heal:20 };
  const blast = { ...field, kind:'blast', x:40 };
  const game = { conquest:{}, heroes:[hero(field),hero(heal),hero(blast)], castleRelations:{sides:[0,0,1]} };
  const app = { game, scene:new Scene(), map:{ groundY:(x,z)=>.05*x+.02*z } };
  setFogViewer(game,0);
  const draw = () => syncFieldZones(app,()=>true);
  draw();
  const first = app._fieldZones.get(field), danger = app._fieldZones.get(blast);
  assert.equal(first.name,'field-zone-friendly');
  assert.equal(danger.name,'field-zone-hostile');
  assert.equal(app._fieldZones.get(heal).name,'field-zone-healing');
  const size = () => first.geometry.drawRange.count;
  const empty = size();
  field.delay=.5;
  draw();
  const half = size();
  assert.ok(half > empty);
  draw();
  assert.equal(size(),half,'pause preserves progress');
  field.delay=0;
  draw();
  assert.ok(size()>half);
  field.t=4;
  draw();
  assert.equal(size(),half);
  assert.equal(app._fieldZones.get(field),first,'reuse during a cast');
  let released = 0;
  for (const mesh of app.scene.children) for (const item of [mesh.geometry, mesh.material])
    item.addEventListener('dispose',()=>released++);
  syncFieldZones(app,x=>x<40);
  assert.equal(danger.parent,null);
  assert.equal(released,2);
  clearFieldZones(app);
  assert.equal(released,6);
  assert.equal(app.scene.children.length,0);
  setFogViewer(game,2);
  draw();
  assert.equal(app._fieldZones.get(field).name,'field-zone-hostile');
  assert.equal(app._fieldZones.get(blast).name,'field-zone-friendly');
  clearFieldZones(app);
});
