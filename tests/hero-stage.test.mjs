import test from 'node:test';
import assert from 'node:assert/strict';
import '../scripts/resolve-three.mjs';
import { HEROES } from '../src/config.js';
import { bannerHero } from '../src/briarford.js';

const THREE = await import('three');
const { stageEffects } = await import('../src/hero-stage-effects.js');

test('Hall casts and attack previews use two bounded surfaces and release them on every switch', () => {
  const stage = new THREE.Scene();
  const pivot = new THREE.Group();
  for (const name of ['socket_muzzle', 'socket_ability']) {
    const socket = new THREE.Group();
    socket.name = name;
    socket.position.set(.43, 1.24, .71);
    pivot.add(socket);
  }
  for (const def of Object.values(HEROES)) {
    const hero = bannerHero(def);
    const preference = { matches:false };
    const effects = stageEffects(stage, pivot, hero, null, preference);
    assert.equal(effects.sound(true), false);
    effects.update('idle', 0, {});
    assert.equal(stage.children.length, 0);
    const check = () => {
      assert.equal(stage.children.length, 2);
      let drawn = 0;
      for (const m of stage.children) {
        const n = m.geometry.drawRange.count;
        assert.ok(n < m.geometry.attributes.position.count);
        drawn += n;
        for (const a of Object.values(m.geometry.attributes)) {
          assert.ok(a.array.subarray(0, n * a.itemSize).every(Number.isFinite), def.key);
        }
      }
      assert.ok(drawn > 0, def.key);
    };
    for (const a of hero.abilities) {
      if (a.passive) continue;
      effects.start('cast', a.key);
      for (const t of [.27,.49,.82]) {
        pivot.rotation.y = t * 5;
        effects.update('cast', t, { skill:a.key, cast:1-t });
        check();
      }
    }
    effects.start('attack');
    effects.update('attack', .12, { charge:.71 });
    check();
    preference.matches = true;
    effects.update('attack', .26, { recovery:.87 });
    check();
    effects.update('idle', 2, {});
    assert.ok(stage.children.every(m => !m.visible));
    effects.dispose();
    assert.equal(stage.children.length, 0);
  }
});

test('turntable framing retains the full sweep of every hero and off-center accessory', async () => {
  const { framingRadius } = await import('../src/hero-stage.js');
  const { captains } = await import('../src/captains/roster.js');
  for (const [key, make] of Object.entries(captains)) {
    const actor = make(false);
    const radius = framingRadius(actor.node);
    assert.ok(radius>.5 && radius<3,key);
    for(let i=0; i<12; i++) {
      actor.pose({time:i*.43});
      actor.node.rotation.y=i*Math.PI/6;
      const b=new THREE.Box3().setFromObject(actor.node,true);
      assert.ok(Math.max(-b.min.x,b.max.x)<radius*1.09,key+' at '+i*30);
    }
    actor.node.traverse(mesh => { mesh.geometry?.dispose(); mesh.material?.dispose(); });
  }
});

const { previewClip, previewMotion } = await import('../src/hero-preview.js');
const clip = (key,skill,action = 'cast') => previewClip(bannerHero(HEROES[key]),action,skill);

test('held shots release on time, Torren slams after the taunt and travel skills are short', () => {
  for (const [key, skill, delay] of [['sniper','assassinate',2],['alexander','meridian',1.35]]) {
    const c = clip(key,skill);
    assert.equal(previewMotion(c,.05).cast,0);
    assert.equal(previewMotion(c,delay-.001).channel,1);
    assert.equal(previewMotion(c,delay).recovery,1);
    assert.equal(previewMotion(c,delay+.34).recovery,0);
    assert.ok(c.end > delay+.34);
  }
  const toll = clip('torren','bell_quake');
  assert.equal(previewMotion(toll,1.49).skill,'bell_quake');
  const slam = previewMotion(toll,1.51);
  assert.equal(slam.skill,'bell_quake_impact');
  assert.ok(slam.cast > .96);
  assert.ok(toll.end > 1.89);
  assert.equal(previewMotion(clip('torren','horn_rush'),.31).cast,0);
  assert.equal(previewMotion(clip('corvin','raven_step'),.25).sharp,true);
});

test('the Hall demonstrates carried resources and the attack speed of a full Ember stack', () => {
  const attack = (key, passive) => clip(key,passive,'attack');
  const bank = attack('lina','fiery_soul');
  assert.equal(previewMotion(bank,.17).soul,7);
  assert.ok(bank.period < attack('lina').period);
  assert.equal(previewMotion(attack('vesper'),4).threads,3);
  assert.equal(previewMotion(clip('vesper','moon_stitch'),.21).threads,0);
  assert.equal(previewMotion(attack('kesh'),6).heat,4);
  assert.equal(previewMotion(clip('kesh','kiln_heart'),.19).heat,0);
  assert.equal(previewMotion(clip('alexander','glass_sight'),.32).sightUp,1);
  assert.equal(previewMotion(attack('nightshed','fracture_rounds'),.22).essence,6);
  assert.equal(previewMotion(clip('nightshed','soulbloom'),.26).essence,0);
  assert.equal(previewMotion(attack('john','second_wind'),1.33).brewHits,2);
  assert.equal(previewMotion(attack('john','second_wind'),2.33).heal,true);
});

test('all 80 ability clips have a visible windup and stay inside two transient surfaces', () => {
  const stage = new THREE.Scene(), pivot = new THREE.Group();
  for (const def of Object.values(HEROES)) {
    const hero = bannerHero(def);
    const effects = stageEffects(stage,pivot,hero,null,{matches:false});
    for (const a of hero.abilities) {
      const c = clip(def.key,a.key,a.passive ? 'attack' : 'cast');
      effects.start(c.action,c.skill);
      let brightest = 0;
      const stop = Math.min(c.end,c.period*1.5 + 2);
      for (let t=0; t<stop; t+=.047) {
        const sample = previewMotion(c,t);
        for (const value of Object.values(sample)) if (typeof value === 'number')
          assert.ok(Number.isFinite(value),a.key);
        effects.update(c.action,t,sample,c);
        for (const m of stage.children) {
          const n = m.geometry.drawRange.count;
          assert.ok(n < m.geometry.attributes.position.count,def.key+' '+a.key+' '+t);
          brightest = Math.max(brightest,n);
        }
      }
      assert.ok(brightest>0,a.key);
    }
    effects.dispose();
  }
  assert.equal(stage.children.length,0);
});
