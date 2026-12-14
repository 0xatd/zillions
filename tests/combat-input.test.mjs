import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Game } from '../src/game.js';
import { coachPlan } from '../src/first-run.js';
import { pickPadForPixels, isDoubleClick, sameKindNearby, unitKind } from '../src/combat-input.js';
import { HEROES, TILE } from '../src/config.js';
import { stateHash } from '../src/lockstep-hash.js';
import { guestCommand } from '../src/multiplayer-command.js';
import {
  pointerOrder, quantizeOrder, castSlot, cameraAxisHeld, impactCue,
  SHAKE, SHAKE_AMP_CAP, SHAKE_FULL_AMP_CAP, SHAKE_FULL_GAIN,
  bumpShake, presentShakeAmount, stepCameraShake,
  armHitStop, tickHitStop,
} from '../src/combat-input.js';
import {
  defaultBinds, actionFor, isHeld, allConflicts, normalizeBinds, setWasdCamera,
  loadBinds, loadFeel, saveBinds, saveFeel, setKeybindBackend, KEYBIND_VERSION, bindKey,
  normalizeFeel,
} from '../src/keybinds.js';

const map = () => {
  const size = 48;
  return {
    size, seed: 4242, sites: [], nestSpots: [], nodeSpots: [],
    tiles: new Uint8Array(size * size).fill(TILE.GRASS),
    idx: (x, z) => z * size + x,
    inBounds: (x, z) => x >= 0 && z >= 0 && x < size && z < size,
    isBuildable: (x, z) => x >= 0 && z >= 0 && x < size && z < size,
    isWalkable: (x, z) => x >= 0 && z >= 0 && x < size && z < size,
  };
};

test('default scheme puts four abilities on QWER and keeps the camera off those keys', () => {
  const binds = defaultBinds();
  assert.equal(allConflicts(binds).length, 0);
  assert.equal(binds.ability1, 'q');
  assert.equal(binds.ability2, 'w');
  assert.equal(binds.ability3, 'e');
  assert.equal(binds.ability4, 'r');
  assert.equal(binds.camera_center, ' ');
  assert.equal(binds.attack_move, 'a');
  assert.equal(actionFor(binds, 'w', 'battle'), 'ability2');
  assert.equal(actionFor(binds, ' ', 'battle'), 'camera_center');
  assert.deepEqual(
    ['ability1', 'ability2', 'ability3', 'ability4'].map((action) => castSlot(action, false)),
    [0, 1, 2, 3],
  );
  assert.equal(castSlot('ability1', true), 4);
  assert.equal(castSlot('ability2', true), 5);
  assert.equal(castSlot('ability4', true), 3);
});

test('rebinding a key does not change the command the action sends', () => {
  const binds = normalizeBinds({ ...defaultBinds(), ability4: 'y', ability2: 'f' });
  assert.equal(allConflicts(binds).length, 0);
  assert.equal(actionFor(binds, 'y', 'battle'), 'ability4');
  assert.equal(castSlot(actionFor(binds, 'y', 'battle'), false), 3);
  assert.equal(castSlot(actionFor(binds, 'f', 'battle'), false), 1);
  assert.equal(castSlot('ability1', false), castSlot(actionFor(binds, 'q', 'battle'), false));
});

test('right-click orders move or attack-move and a plain left click does not', () => {
  assert.deepEqual(pointerOrder({ button: 2, enemy: false }), { t: 'horder', k: 'move' });
  assert.deepEqual(pointerOrder({ button: 2, enemy: true }), { t: 'horder', k: 'attack' });
  assert.deepEqual(pointerOrder({ button: 0, armed: true, enemy: false }), { t: 'horder', k: 'attack' });
  assert.equal(pointerOrder({ button: 0, enemy: true }), null);
  assert.equal(pointerOrder({ button: 1 }), null);
  const q = quantizeOrder(10.006, 12.004);
  assert.equal(q.x, 10);
  assert.equal(q.z, 12);
});

test('touch coaching explains tap orders while mouse coaching keeps the keyboard shortcuts', () => {
  const game = { mode: 'campaign', firstSiege: {} };
  const desktop = coachPlan(game);
  const touch = coachPlan(game, { touch: true });
  assert.match(desktop.steps[0].body, /Right-click/);
  assert.match(touch.steps[0].body, /tap open ground to move/i);
  assert.match(touch.steps.find(step => step.id === 'attack').body, /choose Attack/);
  assert.deepEqual(touch.steps.map(step => step.id), desktop.steps.map(step => step.id));
  assert.equal(coachPlan({ mode: 'daily' }, { touch: true }), null);
});

test('Rykus primary keys route to stable simulation slots in both camera profiles', () => {
  const def = HEROES.sniper;
  for (const wasd of [false, true]) {
    const { binds } = setWasdCamera(defaultBinds(), {}, wasd);
    const cast = (key, secondary = false) => castSlot(actionFor(binds, key, 'battle'), secondary, def);
    assert.equal(cast('q'), 0);
    assert.equal(cast('w'), wasd ? null : 3);
    assert.equal(def.abilities[3].passive, true);
    assert.equal(cast('e'), 1);
    assert.equal(cast('r'), 2);
    assert.equal(cast('q', true), null);
    assert.equal(cast('r', true), 2);
  }
  const custom = normalizeBinds({ ability4: 'y' });
  assert.equal(castSlot(actionFor(custom, 'y', 'battle'), false, def), 2);
  assert.equal(actionFor(custom, 'r', 'battle'), null);
});

test('upgrade shortcut leaves a previously customized U alone and stays clear of WASD', () => {
  assert.equal(actionFor(defaultBinds(),'u','battle'),'hero_upgrade');
  assert.equal(actionFor(defaultBinds(),'u','hub'),null);
  const binds = { ...defaultBinds(), ability4:'u' };
  delete binds.hero_upgrade;
  setKeybindBackend({ load:()=>({v:KEYBIND_VERSION,binds}) });
  try {
    const loaded = loadBinds({force:true});
    assert.equal(loaded.ability4,'u');
    assert.ok(loaded.hero_upgrade);
    assert.notEqual(loaded.hero_upgrade,'u');
    const wasd = setWasdCamera(loaded,{},true).binds;
    assert.equal(wasd.hero_upgrade,loaded.hero_upgrade);
    assert.deepEqual(allConflicts(wasd),[]);
  } finally { setKeybindBackend(null); }
});

test('new Conquest shortcuts yield when a saved WASD layout has used every spare key', () => {
  const saved = { ...defaultBinds(), ability2: 'f', attack_move: 'y', hero_stop: 'j',
    workers_maintain: 'l', workers_fortify: 'i', workers_expand: 'o' };
  delete saved.camera_ally;
  delete saved.outposts;
  let data = { v: KEYBIND_VERSION, binds: saved, feel: { wasdCamera: true } };
  setKeybindBackend({ load: () => data, save: value => { data = value; } });
  try {
    for (let pass = 0; pass < 2; pass++) {
      const binds = loadBinds({ force: true });
      assert.equal(actionFor(binds, 'j', 'battle'), 'hero_stop');
      assert.equal(actionFor(binds, 's', 'battle'), null);
      assert.equal(actionFor(binds, 'o', 'battle'), 'workers_expand');
      assert.deepEqual(allConflicts(binds), []);
      assert.notEqual(binds.build_alt, 'd');
      assert.equal(actionFor(binds, 'd', 'battle'), null);
      for (const [id, key] of Object.entries(saved)) {
        if (id !== 'build_alt') assert.equal(binds[id], key, id);
      }
      assert.equal(setWasdCamera(binds, loadFeel(), false).binds.build_alt, 'd');
      saveFeel(loadFeel());
      saveBinds(binds);
    }
  } finally { setKeybindBackend(null); }
});

test('WASD camera pan is optional and still leaves one owner per key', () => {
  const on = setWasdCamera(defaultBinds(), {}, true);
  assert.equal(on.feel.wasdCamera, true);
  assert.equal(allConflicts(on.binds).length, 0);
  assert.notEqual(on.binds.ability2, 'w');
  assert.notEqual(on.binds.attack_move, 'a');
  assert.notEqual(on.binds.hero_stop, 's');
  assert.ok(on.binds.build_alt);
  assert.notEqual(on.binds.build_alt, 'd');
  for (const [key, axis] of [['d', 'right'], ['s', 'down']]) {
    assert.equal(cameraAxisHeld(on.binds, new Set([key]), axis, {
      wasdCamera: true, actionFor, isHeld, cameraAction: 'camera_' + axis,
    }), true);
  }
  assert.equal(cameraAxisHeld(on.binds, new Set(['w']), 'up', {
    wasdCamera: true, actionFor, isHeld, cameraAction: 'camera_up',
  }), true);
  assert.equal(cameraAxisHeld(on.binds, new Set(['a']), 'left', {
    wasdCamera: true, actionFor, isHeld, cameraAction: 'camera_left',
  }), true);
  assert.equal(castSlot('ability2', false), 1);
  const off = setWasdCamera(on.binds, on.feel, false);
  assert.equal(off.feel.wasdCamera, false);
  assert.equal(off.binds.ability2, 'w');
  assert.equal(off.binds.ability4, 'r');
  assert.equal(off.binds.attack_move, 'a');
  assert.equal(off.binds.hero_stop, 's');
  assert.equal(off.binds.build_alt, 'd');
  assert.equal(cameraAxisHeld(off.binds, new Set(['w']), 'up', {
    wasdCamera: false, actionFor, isHeld, cameraAction: 'camera_up',
  }), false);
});

test('switching camera modes preserves a customized second build key', () => {
  const old = { ...defaultBinds(), build_alt: 'i' };
  const on = setWasdCamera(old, {}, true);
  assert.equal(on.binds.build_alt, 'i');
  assert.equal(setWasdCamera(on.binds, on.feel, false).binds.build_alt, 'i');
  const fresh = setWasdCamera(defaultBinds(), {}, true);
  const rebound = { ...fresh.binds, build_alt: ',' };
  assert.equal(setWasdCamera(rebound, fresh.feel, false).binds.build_alt, ',');
});

test('an old key scheme does not come back and steal W from ability II', () => {
  const store = { value: { v: 1, binds: { ability2: 'e', move_up: 'w', dodge: ' ' } } };
  setKeybindBackend({ load: () => store.value, save: (payload) => { store.value = payload; } });
  try {
    const binds = loadBinds({ force: true });
    const feel = loadFeel();
    assert.equal(binds.ability2, 'w');
    assert.equal(binds.ability4, 'r');
    assert.equal(feel.edgePan, true);
    assert.equal(feel.screenShake, 'low');
    assert.equal(feel.reduceShake, undefined);
    assert.equal(store.value.v, 1);
    saveBinds(binds);
    assert.equal(store.value.v, KEYBIND_VERSION);
    assert.equal(store.value.binds.ability2, 'w');
  } finally {
    setKeybindBackend(null);
  }
  assert.equal(KEYBIND_VERSION, 3);
});

test('guest orders are quantized and a forged seat cannot ride along', () => {
  assert.deepEqual(
    guestCommand({ t: 'horder', x: 12.006, z: 8.004, k: 'move' }, 1, 2),
    { t: 'horder', p: 1, x: 12, z: 8, k: 'move' },
  );
  assert.deepEqual(
    guestCommand({ t: 'horder', x: 4, z: 5, k: 'attack', id: 9 }, 1, 2),
    { t: 'horder', p: 1, x: 4, z: 5, k: 'attack', id: 9 },
  );
  assert.equal(guestCommand({ t: 'horder', x: 4, z: 5, k: 'attack', p: 0 }, 1, 2), null);
  assert.equal(guestCommand({ t: 'horder', x: -1, z: 2, k: 'move' }, 1, 2), null);
  assert.equal(guestCommand({ t: 'horder', x: 1, z: 2, k: 'fly' }, 1, 2), null);
});

test('a click order moves the hero, restores, and changes the lockstep hash', () => {
  const game = new Game(map(), 'normal', 'alexander', null, 1);
  const hero = game.heroes[0];
  hero.x = 20; hero.z = 20; hero.mx = 0; hero.mz = 0;
  const before = stateHash(game);
  game.exec({ t: 'horder', p: 0, x: 28.2, z: 20.2, k: 'move' });
  assert.notEqual(stateHash(game), before);
  for (let i = 0; i < 20; i++) game.update(1 / 30);
  assert.ok(hero.x > 20.4, 'the hero should walk toward the order');
  const restored = new Game(map(), 'normal', 'alexander', game.snapshot(), 1);
  assert.equal(stateHash(restored), stateHash(game));
  restored.exec({ t: 'hdir', p: 0, x: 0, z: 1, s: false });
  assert.equal(restored.heroes[0].orderX, null);
  assert.equal(restored.heroes[0].mz, 1);
});

test('numpad events resolve to the direct-move bindings with or without NumLock', () => {
  const binds = defaultBinds();
  assert.equal(bindKey({ code: 'Numpad8', key: '8' }), 'numpad8');
  assert.equal(bindKey({ code: 'Numpad8', key: 'ArrowUp' }), 'numpad8');
  assert.equal(bindKey({ code: 'Numpad4', key: 'ArrowLeft' }), 'numpad4');
  assert.equal(bindKey({ code: 'Numpad2', key: 'ArrowDown' }), 'numpad2');
  assert.equal(bindKey({ code: 'Numpad6', key: 'ArrowRight' }), 'numpad6');
  assert.equal(bindKey({ code: 'Digit8', key: '8' }), '8');
  assert.equal(actionFor(binds, bindKey({ code: 'Numpad8', key: 'ArrowUp' }), 'battle'), 'move_up');
  assert.equal(actionFor(binds, bindKey({ code: 'Numpad8', key: 'ArrowUp' }), 'battle') === 'camera_up', false);
  assert.equal(actionFor(binds, 'arrowup', 'battle'), 'camera_up');
});

test('a stream of deaths cannot hold the picture frozen', () => {
  let state = { hold: 0, gap: 0 };
  let frozen = 0;
  const dt = 1 / 60;
  for (let frame = 0; frame < 600; frame++) {
    const stepped = tickHitStop(state, dt);
    state = { hold: stepped.hold, gap: stepped.gap };
    if (frame % 2 === 0) state = armHitStop(state, 0.045);
    if (stepped.present || state.hold > stepped.hold) frozen += 1;
  }
  assert.ok(frozen < 250, `hit-stop held ${frozen} of 600 frames`);
  const once = armHitStop({ hold: 0, gap: 0 }, 0.07);
  assert.ok(once.hold > 0 && once.hold <= 0.08);
  assert.equal(armHitStop(once, 0.07).hold, once.hold);
});

test('a click order walks around a barrier instead of grinding into it', () => {
  const size = 48;
  const blocked = (x, z) => (x | 0) === 24 && (z | 0) >= 18 && (z | 0) <= 22;
  const game = new Game({
    size, seed: 7, sites: [], nestSpots: [], nodeSpots: [],
    tiles: new Uint8Array(size * size).fill(TILE.GRASS),
    idx: (x, z) => z * size + x,
    inBounds: (x, z) => x >= 0 && z >= 0 && x < size && z < size,
    isBuildable: (x, z) => !blocked(x, z),
    isWalkable: (x, z) => x >= 0 && z >= 0 && x < size && z < size && !blocked(x, z),
  }, 'normal', 'alexander', null, 1);
  const hero = game.heroes[0];
  hero.x = 20.5; hero.z = 20.5; hero.mx = 0; hero.mz = 0;
  game.exec({ t: 'horder', p: 0, x: 28.5, z: 20.5, k: 'move' });
  for (let i = 0; i < 240; i++) game.update(1 / 30);
  assert.ok(hero.x > 26, `hero stuck at ${hero.x.toFixed(2)}, ${hero.z.toFixed(2)}`);
  const peer = new Game({
    size, seed: 7, sites: [], nestSpots: [], nodeSpots: [],
    tiles: new Uint8Array(size * size).fill(TILE.GRASS),
    idx: (x, z) => z * size + x,
    inBounds: (x, z) => x >= 0 && z >= 0 && x < size && z < size,
    isBuildable: (x, z) => !blocked(x, z),
    isWalkable: (x, z) => x >= 0 && z >= 0 && x < size && z < size && !blocked(x, z),
  }, 'normal', 'alexander', game.snapshot(), 1);
  assert.equal(stateHash(peer), stateHash(game));
});

test('impact cues stay presentation-only and screen shake can be silenced', () => {
  const kill = impactCue({ type: 'zdeath', big: true });
  assert.ok(kill.hitStop > 0 && kill.sample === 'heavy');
  assert.equal(kill.shake, SHAKE.deathBig);
  const shot = impactCue({ type: 'shot', damage: 40, heroKey: 'alexander' });
  assert.equal(shot.number, true);
  assert.equal(shot.hitStop, 0);
  assert.equal(shot.shake, 0);
  const ult = impactCue({ type: 'cast', key: 'unmake' });
  assert.equal(ult.sample, 'ultimate');
  assert.equal(ult.shake, SHAKE.castUlt);
  assert.equal(impactCue({ type: 'shot' }), null);
  // Default requests are half or less of the previous trauma seconds, and the
  // amplitude cap is half or less of the old 0.25.
  assert.ok(SHAKE.deathBig <= 0.20 / 2);
  assert.ok(SHAKE.defeat <= 1.50 / 2);
  assert.ok(SHAKE.breachGate <= 1.10 / 2);
  assert.ok(SHAKE.breachWall <= 0.90 / 2);
  assert.ok(SHAKE.bossDown <= 1.40 / 2);
  assert.ok(SHAKE_AMP_CAP <= 0.25 / 2);
  assert.equal(presentShakeAmount(SHAKE.defeat, 'low'), SHAKE.defeat);
  assert.equal(presentShakeAmount(SHAKE.defeat, 'full'), SHAKE.defeat * SHAKE_FULL_GAIN);
  assert.ok(presentShakeAmount(SHAKE.defeat, 'full') < 1.50);
  assert.equal(bumpShake(1.2, SHAKE.defeat, 'off'), 0);
  for (const amount of Object.values(SHAKE)) {
    assert.equal(bumpShake(amount, amount, 'off'), 0);
    const silenced = stepCameraShake(amount, 0, { screenShake: 'off', rng: () => 1 });
    assert.equal(silenced.x, 0);
    assert.equal(silenced.z, 0);
    assert.equal(silenced.trauma, 0);
  }
  const low = { ...stepCameraShake(SHAKE.breachWall, 0, { screenShake: 'low', rng: () => 1 }) };
  const full = { ...stepCameraShake(bumpShake(0, SHAKE.breachWall, 'full'), 0, { screenShake: 'full', rng: () => 1 }) };
  assert.ok(Math.abs(low.x) > 0 && Math.abs(low.x) <= SHAKE_AMP_CAP / 2 + 1e-9);
  assert.ok(Math.abs(full.x) > Math.abs(low.x));
  assert.ok(Math.abs(full.x) <= SHAKE_FULL_AMP_CAP / 2 + 1e-9);
  assert.ok(Math.abs(full.x) < 0.125);
  assert.equal(stepCameraShake(1.2, 1 / 60, { screenShake: 'full', reduceMotion: true }).trauma, 0);
  const sim = readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  assert.doesNotMatch(sim, /this\.shake|bumpShake|stepCameraShake|screenShake/);
  const hash = readFileSync(new URL('../src/lockstep-hash.js', import.meta.url), 'utf8');
  assert.doesNotMatch(hash, /shake/i);
  let trauma = SHAKE.breachWall;
  let elapsed = 0;
  while (trauma > 0 && elapsed < 2) {
    trauma = stepCameraShake(trauma, 1 / 60, { screenShake: 'low', rng: () => 0.5 }).trauma;
    elapsed += 1 / 60;
  }
  assert.ok(elapsed < 0.45, `low breach lasted ${elapsed.toFixed(3)}s`);
  assert.equal(normalizeFeel(null).screenShake, 'low');
  assert.equal(normalizeFeel({ reduceShake: false }).screenShake, 'low');
  assert.equal(normalizeFeel({ reduceShake: true }).screenShake, 'low');
  assert.equal(normalizeFeel({ screenShake: 'full', reduceShake: true }).screenShake, 'full');
  assert.equal(normalizeFeel({ screenShake: 'off' }).screenShake, 'off');
  const kept = setWasdCamera(defaultBinds(), { screenShake: 'off', edgePan: false }, true);
  assert.equal(kept.feel.screenShake, 'off');
  assert.equal(kept.feel.edgePan, false);
  const store = { value: null };
  setKeybindBackend({ load: () => store.value, save: (payload) => { store.value = payload; } });
  try {
    const saved = saveFeel({ screenShake: 'off', edgePan: true, lockMouse: false });
    assert.equal(saved.screenShake, 'off');
    assert.equal(store.value.feel.screenShake, 'off');
    assert.equal(store.value.feel.reduceShake, undefined);
    assert.equal(loadFeel({ force: true }).screenShake, 'off');
    assert.equal(loadFeel().lockMouse, false);
  } finally {
    setKeybindBackend(null);
  }
});

test('routine horde deaths do not stall hero presentation during sustained combat', () => {
  let state = {}, held = 0;
  for (let frame = 0; frame < 600; frame++) {
    if (frame % 2 === 0) state = armHitStop(state, impactCue({ type: 'zdeath', big: false }).hitStop);
    state = tickHitStop(state, 1 / 60);
    held += Number(state.present);
  }
  assert.equal(held, 0, 'routine kills froze the battlefield');
  assert.ok(impactCue({ type: 'zdeath', big: true }).hitStop > 0, 'heavy impacts retain their accent');
});

test('adding Stop/Hold preserves legacy explicit S/H combat bindings',()=>{
 for(const [key,added] of [['s','hero_stop'],['h','hero_hold']]){
  const binds=defaultBinds();delete binds.hero_stop;delete binds.hero_hold;binds.ability1=key;
  setKeybindBackend({load:()=>({v:KEYBIND_VERSION,binds,feel:{}}),save:()=>{}});
  const migrated=loadBinds({force:true});assert.equal(migrated.ability1,key,'existing custom action must keep its key');
  assert.notEqual(migrated[added],key);assert.ok(migrated[added]);assert.equal(allConflicts(migrated).length,0);
 }
 setKeybindBackend(null);
});

test('pickPadForPixels: about ten screen pixels, clamped between 0.6 and 2.5 tiles', () => {
  assert.equal(pickPadForPixels(100), 0.6, 'close camera: a tight pad so the neighbour is not taken');
  assert.equal(pickPadForPixels(10), 1);
  assert.equal(pickPadForPixels(2), 2.5, 'far camera: a generous pad');
  assert.equal(pickPadForPixels(0), 2.5);
  assert.equal(pickPadForPixels(NaN), 2.5);
});

test('isDoubleClick: two clicks on the same kind within 350 ms', () => {
  assert.equal(isDoubleClick(null, 1000, 'Archer'), false);
  assert.equal(isDoubleClick({ t: 800, kind: 'Archer' }, 1000, 'Archer'), true);
  assert.equal(isDoubleClick({ t: 600, kind: 'Archer' }, 1000, 'Archer'), false, 'too slow');
  assert.equal(isDoubleClick({ t: 900, kind: 'Knight' }, 1000, 'Archer'), false, 'different kind');
});

test('sameKindNearby: every living unit of the kind within the radius, the clicked one first', () => {
  const unit = (id, name, x, z, extra = {}) => ({ id, def: { name }, x, z, hp: 10, ...extra });
  const clicked = unit(1, 'Archer', 10, 10);
  const units = [
    clicked,
    unit(2, 'Archer', 12, 10),
    unit(3, 'Archer', 10 + 30, 10),      // beyond 25 tiles
    unit(4, 'Knight', 11, 10),           // another kind
    unit(5, 'Archer', 11, 11, { dead: true }),
    unit(6, 'Archer', 11, 12, { hp: 0 }),
  ];
  assert.deepEqual(sameKindNearby(units, clicked).map((u) => u.id), [1, 2]);
  assert.equal(unitKind({ type: 'militia' }), 'militia');
  assert.equal(unitKind(null), 'unit');
});

test('number-row builder migration retires old defaults and preserves custom digit bindings', () => {
  setKeybindBackend({
    load: () => ({ v: 2, binds: { workers_develop: 'f5', workers_maintain: 'f6', workers_expand: 'j',
      consumable1: '1', consumable2: '2', lattice_panel: '6' }, feel: { lockMouse: false } }),
  });
  try {
    const binds = loadBinds({ force: true });
    assert.equal(binds.workers_develop, '0');
    assert.equal(binds.workers_maintain, '');
    assert.equal(binds.workers_expand, 'j');
    assert.equal(binds.workers_economy, '1');
    assert.equal(binds.workers_defense, '2');
    assert.equal(binds.workers_approve, '5');
    assert.equal(binds.lattice_panel, '6');
    assert.equal(binds.move_up, 'numpad8');
    assert.equal(loadFeel().lockMouse, false);
  } finally {
    setKeybindBackend(null);
  }
});
