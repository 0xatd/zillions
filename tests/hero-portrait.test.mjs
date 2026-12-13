import test from 'node:test';
import assert from 'node:assert/strict';
import '../scripts/resolve-three.mjs';
import { HEROES } from '../src/config.js';
import { bannerHero } from '../src/briarford.js';

const { captains } = await import('../src/captains/roster.js');
const { LiveHeroPortrait } = await import('../src/live-hero-portrait.js');
const { Vector3 } = await import('three');

test('close-ups keep the eyes near center and release the model on a new pick or fallback',() => {
  let live = false, rendered = 0, lost = false, disposed = 0;
  const canvas = {
    getContext:() => ({ drawImage() {}, clearRect() {} }),
    getClientRects:() => [1], clientWidth:86,clientHeight:108,
    classList:{ add() { live=true; }, remove() { live=false; } },
  };
  const renderer = {
    getContext:() => ({ isContextLost:()=>lost }), domElement:{},
    setDrawingBufferSize() {}, getPixelRatio:()=>1,
    render(scene,camera) {
      scene.updateMatrixWorld();
      camera.updateMatrixWorld();
      rendered++;
    },
  };
  const panel = new LiveHeroPortrait(canvas,{
    makeModel: hero => captains[hero.key](false),
    disposeModel: model => {
      model.traverse(m => { m.geometry?.dispose(); m.material?.dispose(); });
      disposed++;
    },
    renderer:()=>renderer,
  });
  const at = new Vector3();
  for (const key of Object.keys(captains)) {
    const hero = {key,def:bannerHero(HEROES[key]),hp:200,maxHp:200,spells:{effects:[]}};
    const draw = now => panel.render(hero,{now,revision:1});
    draw(1000);
    assert.ok(live && panel.bust,key);
    assert.equal(panel.pivot.children.length,1);
    const start=rendered;
    draw(1002);
    assert.equal(rendered,start);
    for (const [i,spell] of hero.def.abilities.entries()) {
      panel.noteCast(hero,spell.key,2000+i*500);
      draw(2200+i*500);
      const head = panel.model.node.getObjectByName('head');
      head.getWorldPosition(at).project(panel.camera);
      assert.ok(Math.abs(at.x)<.43 && Math.abs(at.y)<.55,key+' '+spell.key);
    }
    lost=true;
    draw(5000);
    assert.equal(live,false);
    lost=false;
  }
  panel.clear();
  assert.equal(panel.pivot.children.length,0);
  assert.equal(disposed,Object.keys(captains).length);
});
