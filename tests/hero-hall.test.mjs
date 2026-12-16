import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HEROES } from '../src/config.js';
import { bannerHero, bannerName, battleRole, wilds } from '../src/briarford.js';
import { auraGuide, hallSpells } from '../src/hero-hall.js';
import { trialPractice } from '../src/solo-route.js';
import { films } from '../src/hero-films.js';
import { clashes } from '../src/solo-teams.js';
import { roles, stories } from '../src/hero-stories.js';
import { spellCounter } from '../src/spell-counters.js';
import { applyUnitBuff } from '../src/combat-buffs.js';
import { castBarrier } from '../src/field-casting.js';
import { placeHeroLabels } from '../src/hero-labels.js';
import { aimShape } from '../src/aim-shape.js';

test('the Hall, title portraits and battle kits describe the same 20 playable heroes', () => {
  const keys = Object.keys(HEROES);
  assert.equal(keys.length, 20);
  assert.deepEqual(Object.keys(stories).sort(), keys.sort());
  const faces = new Set(), lore = new Set(), classes = new Set();
  for (const key of keys) {
    const { role, atlas, position } = battleRole(key);
    classes.add(role);
    faces.add(atlas + position);
    const { group, story, play, counter, difficulty } = stories[key];
    assert.ok(roles.includes(group) && difficulty >= 1 && difficulty <= 3, key);
    assert.ok(story.length > 90 && play.length > 45 && counter.length > 40, key);
    lore.add(story);
    const def = bannerHero(HEROES[key]);
    const entries = hallSpells(def);
    assert.equal(entries.length, 4, key);
    for (const row of entries) {
      assert.equal(def.abilities[row.slot], row.ability);
      assert.ok(row.facts.includes('Level ' + (row.ability.rankLevels?.[0] || 1)));
      assert.ok(row.ability.desc && !row.facts.includes('undefined'), key);
      if (row.ability.passive) assert.match(row.facts, /Passive/);
    }
  }
  assert.equal(faces.size, 20);
  assert.equal(lore.size, 20);
  assert.equal(classes.size, 20);
});

test('a counter is read from live state after a restore, without locally advancing it', () => {
  function badge(key, spell, state, fields = {}) {
    const def = bannerHero(HEROES[key]);
    const hero = { id:6, key, def, level:5, spells:state, ...fields };
    const entry = hallSpells(def).find(e => e.ability.key === spell);
    const before = JSON.stringify(hero);
    const counter = spellCounter(hero, entry);
    assert.equal(JSON.stringify(hero), before);
    return counter;
  }
  assert.equal(badge('kesh', 'hot_blood', { heat:4 }).full, true);
  assert.equal(badge('vesper', 'silver_thread', { thread:2 }).badge, '2/3');
  assert.equal(badge('corvin', 'wing_recall', { effects:[{ kind:'feather', t:.4 }] }).badge, '1s');
  assert.equal(badge('corvin', 'sharp_quill', { quillT:0 }), null);
  assert.equal(badge('rowan', 'deep_roots', { effects:[{ kind:'seed', growth:3 }, { kind:'seed', growth:1 }] }).badge, '3/3');
  assert.equal(badge('torren', 'sure_foot', {}, { spellBuffs:{ 'sure_foot:6':{ mods:{ armor:.12 } } } }).badge, '2/3');
  assert.equal(badge('lina', 'fiery_soul', { soul:5 }).badge, '5/7');
  assert.ok(badge('axe', 'counter_helix', { helixHits:1 }).badge.startsWith('1/'));
  for (const key of wilds) {
    const hero = { key, def:bannerHero(HEROES[key]), level:4 };
    applyUnitBuff(hero, 'thorn_root', 8, 1, { root:1 });
    if (hero.def.ability.spell === 'stride') assert.match(castBarrier(hero, 0), /Rooted/);
    else assert.equal(castBarrier(hero, 0), '');
  }
});

test('the reticle uses the actual cone angle, capsule radius, dash landing and wave reach', () => {
  const origin = { x:25, z:29 };
  const ahead = { x:25, z:32 };
  const shape = key => aimShape(origin, ahead, HEROES[key].ability);
  const fan = shape('kesh');
  assert.equal(fan.outline.length, 34);
  assert.deepEqual(fan.outline[0], origin);
  assert.equal(fan.end.z, 29 + HEROES.kesh.ability.range);
  assert.ok(Math.abs(Math.atan2(25 - fan.outline[1].x, fan.outline[1].z - 29)
    - HEROES.kesh.ability.halfAngle * Math.PI / 180) < 1e-6);
  for (const key of ['iska','torren','corvin']) {
    const { outline, end } = shape(key);
    const { radius, range } = HEROES[key].ability;
    assert.equal(end.z, key === 'iska' ? 29 + range : 32);
    assert.equal(Math.max(...outline.map(p => p.x)), 25 + radius);
    assert.equal(Math.max(...outline.map(p => p.z)), end.z + radius);
  }
  assert.equal(aimShape(origin, origin, HEROES.iska.ability), null);
});

test('a crowded spawn preserves the player label and leaves the player silhouette clear', () => {
  const player = { x:720, y:348, foot:450, radius:37, half:34, height:24 };
  const partner = { ...player, x:741, y:442, foot:542 };
  placeHeroLabels([player, partner], 1440);
  assert.deepEqual([player.px, player.py], [720,348]);
  assert.ok(partner.px - partner.half > player.x + player.radius);
  const group = Array.from({ length:4 }, () => ({ ...player, x:4, y:20, height:40 }));
  placeHeroLabels(group, 320);
  for (const a of group) {
    assert.ok(a.px >= a.half && a.px <= 320 - a.half);
    assert.ok(a.py >= a.height);
    for (const b of group) if (a !== b)
      assert.ok(Math.abs(a.px - b.px) >= a.half + b.half || Math.abs(a.py - b.py) >= a.height);
  }
});

test('nameplates tuck close to a crowded top edge instead of covering the post controls', () => {
  const group = [[422,76],[467,64],[369,72],[505,91]].map(([x,y],i) =>
    ({ x,y,foot:y+58,half:34,height:i===1 ? 40 : 24,radius:17 }));
  const orders = {left:212,right:632,top:39,bottom:100};
  const menu = {left:173,right:627,top:0,bottom:35};
  placeHeroLabels(group,844,[orders,menu]);
  for (const a of group) {
    assert.ok(a.py-a.height >= orders.bottom);
    assert.ok(Math.abs(a.px-a.x)<68);
    for (const b of group) if (a !== b) {
      assert.ok(Math.abs(a.px-b.px)>=a.half+b.half || a.py-a.height>=b.py || b.py-b.height>=a.py);
    }
  }
});

test('the teammate call and minimap can meet above four heroes on a narrow screen', () => {
  const group = [[160,111],[196,99],[118,106],[225,124]].map(([x,y],i)=>
    ({ x,y,foot:y+30,height:i?24:28,half:34,radius:12 }));
  const hud = [[2,50,318,94],[75,98,245,119],[228,122,312,206],[35,0,285,35],[15,340,305,475]]
    .map(([left,top,right,bottom])=>({left,top,right,bottom}));
  placeHeroLabels(group,320,hud);
  for (const a of group) {
    assert.ok(Math.abs(a.px-a.x) < 65);
    for (const box of hud) {
      assert.ok(a.px+a.half <= box.left || a.px-a.half >= box.right ||
        a.py <= box.top || a.py-a.height >= box.bottom);
    }
    for (const b of group) if (b !== a) {
      assert.ok(Math.abs(a.px-b.px) >= a.half+b.half || a.py <= b.py-b.height || a.py-a.height >= b.py);
    }
  }
});

test('each returning key has a distinct Briarford identity and keeps its original Trial', () => {
  const legacy = Object.values(HEROES).filter(h => !wilds.includes(h.key));
  const oldNames = new Set(legacy.map(h => h.name.split(' ')[0]));
  const names = Object.values(HEROES).map(bannerName);
  assert.equal(legacy.length,14);
  assert.equal(new Set(names).size,20);
  for (const h of Object.values(HEROES)) {
    const name = bannerName(h), field = bannerHero(h);
    assert.ok(!oldNames.has(name), name);
    assert.equal(field.key,h.key);
    assert.equal(field.name,name);
    assert.ok(stories[h.key].story.includes(name),name);
    assert.ok(trialPractice(h.key).includes(h.name.split(' ')[0]), h.name);
    const tip = trialPractice(h.key);
    const trialKit = h.abilities || [h.ability];
    assert.ok(trialKit.some(spell => tip.includes(spell.name)), h.name);
    if (legacy.includes(h)) assert.ok(!tip.includes(name), name);
    assert.doesNotMatch(tip, /Briarford|Conquest/);
    if (films[h.key]) assert.ok(films[h.key].includes(name),name);
  }
  const fieldCopy = JSON.stringify([stories,films,clashes.map(row => row[2])]);
  for (const old of oldNames) assert.doesNotMatch(fieldCopy, new RegExp('\\b'+old+'\\b'));
});

test('the Hall exposes every attainable rank and only auras present in this game', () => {
  let ranks = 0, auras = 0;
  const get = key => hallSpells(bannerHero(HEROES[key]));
  for (const raw of Object.values(HEROES)) {
    const def = bannerHero(raw), aura = auraGuide(def);
    assert.equal(!!aura,!!def.aura);
    if (aura) {
      assert.ok(aura.includes(def.aura.name));
      assert.ok(aura.includes('Radius ' + def.aura.radius));
      auras++;
    }
    for (const entry of get(raw.key)) {
      ranks += entry.ranks.length;
      assert.equal(entry.facts,entry.ranks[0].facts);
      const effects = new Set();
      for (const [i,rank] of entry.ranks.entries()) {
        assert.ok(rank.level >= i+1);
        assert.doesNotMatch(rank.facts,/undefined|Infinity|NaN/);
        effects.add(rank.facts.replace(/Level \d+/,''));
      }
      assert.equal(effects.size,entry.ranks.length,entry.ability.name);
    }
  }
  assert.equal(ranks,244);
  assert.equal(auras,7);
  assert.match(get('tynor')[0].ranks[2].facts,/Level 4.*56 mana.*Damage 90.*Bonus 120.*Crossing 70/);
  assert.match(get('turtle')[2].ranks[3].facts,/Passive · Level 4/);
  assert.match(get('turtle')[3].ranks[3].facts,/Level 10.*Shield 108/);
  assert.equal(get('danny')[1].ranks.length,1);
  assert.match(get('danny')[3].facts,/0.12s windup/);
  assert.match(auraGuide(bannerHero(HEROES.scott)),/35%/);
  assert.match(get('iska')[3].facts,/per pulse.*4 pulses/);
  assert.match(get('sniper')[0].facts,/Damage 30 per second.*Radius 4.*Duration 10s.*Slow 25%/);
  assert.match(get('scott')[0].facts,/Against guards 350/);
  assert.match(get('alexander')[2].facts,/Range bonus \+2/);
});
