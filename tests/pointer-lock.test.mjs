import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeFeel, setWasdCamera, defaultBinds, migrateFeel, FEEL_VERSION } from '../src/keybinds.js';
import {
  absorbMovement, battlefieldAllowsLock, clampCursor, clickTarget, controlBlocksActivation,
  createMatchPointerLock, edgePanDelta, hoverDelta, isTextEntry, moveCursor,
  pointerLockDecision, scrollByWheel, stepLockedPointer, tipPosition, titleText, trackWindowPointer,
} from '../src/pointer-lock.js';

const playing = { enabled: true, playing: true, api: true, coarse: false, locked: false, gesture: false, pointerType: 'mouse' };

test('the software cursor stays inside the viewport', () => {
  assert.deepEqual(clampCursor(-20, 40, 800, 600), { x: 0, y: 40 });
  assert.deepEqual(clampCursor(850, 900, 800, 600), { x: 799, y: 599 });
  assert.deepEqual(moveCursor({ x: 10, y: 10 }, 5.5, -3, 800, 600), { x: 15.5, y: 7 });
  assert.deepEqual(moveCursor({ x: 790, y: 590 }, 40, 40, 800, 600), { x: 799, y: 599 });
  assert.deepEqual(clampCursor(Number.NaN, Number.NaN, 0, 0), { x: 0, y: 0 });
});

test('edge pan uses the software cursor and reaches a full step on the rim', () => {
  assert.deepEqual(edgePanDelta(400, 300, 800, 600), { panX: 0, panZ: 0 });
  assert.deepEqual(edgePanDelta(0, 300, 800, 600), { panX: -1, panZ: 0 });
  assert.deepEqual(edgePanDelta(799, 599, 800, 600).panX, 35 / 36);
  assert.equal(edgePanDelta(18, 300, 800, 600).panX, -0.5);
  assert.equal(edgePanDelta(400, 0, 800, 600).panZ, -1);
  assert.ok(edgePanDelta(790, 300, 800, 600).panX > 0);
});

test('paired pointer and mouse moves count once', () => {
  const first = absorbMovement(null, { movementX: 12, movementY: -4, timeStamp: 8 });
  assert.equal(first.applied, true);
  const paired = absorbMovement(first.memory, { movementX: 12, movementY: -4, timeStamp: 8 });
  assert.equal(paired.applied, false);
  const next = absorbMovement(first.memory, { movementX: 1, movementY: 0, timeStamp: 9 });
  assert.equal(next.applied, true);
  assert.equal(next.dx, 1);
});

test('pointer lock is requested only for a mouse click during play', () => {
  assert.equal(pointerLockDecision(playing), 'idle');
  assert.equal(pointerLockDecision({ ...playing, gesture: true }), 'request');
  assert.equal(pointerLockDecision({ ...playing, locked: true }), 'hold');
  assert.equal(pointerLockDecision({ ...playing, locked: true, playing: false }), 'release');
  assert.equal(pointerLockDecision({ ...playing, gesture: true, enabled: false }), 'idle');
  assert.equal(pointerLockDecision({ ...playing, locked: true, enabled: false }), 'release');
  assert.equal(pointerLockDecision({ ...playing, gesture: true, coarse: true }), 'idle');
  assert.equal(pointerLockDecision({ ...playing, gesture: true, pointerType: 'touch' }), 'idle');
  assert.equal(pointerLockDecision({ ...playing, gesture: true, api: false }), 'idle');
  assert.equal(pointerLockDecision({ ...playing, locked: true, coarse: true }), 'release');
});

function fakeDoc({ hidden = [], active = null, dialog = null, pageHidden = false, focused = true } = {}) {
  const hiddenIds = new Set(hidden);
  return {
    hidden: pageHidden,
    hasFocus: () => focused,
    visibilityState: pageHidden ? 'hidden' : 'visible',
    activeElement: active,
    querySelector(sel) {
      if (sel === 'dialog[open]') return dialog;
      const id = sel.startsWith('#') ? sel.slice(1) : '';
      if (!id) return null;
      return { classList: { contains: (name) => name === 'hidden' && hiddenIds.has(id) } };
    },
  };
}

test('lock stays off the title, menus, pause, results, chat, and a hidden tab', () => {
  const live = { inMatch: true, over: false, paused: false, preparing: false };
  const doc = fakeDoc({ hidden: ['overlay', 'mission-intro', 'deployment-screen', 'replay-gate', 'room-confirm'] });
  assert.equal(battlefieldAllowsLock(doc, live), true);
  assert.equal(battlefieldAllowsLock({ ...doc, hasFocus: () => false }, live), false);
  assert.equal(battlefieldAllowsLock(doc, { ...live, inMatch: false }), false);
  assert.equal(battlefieldAllowsLock(doc, { ...live, over: true }), false);
  assert.equal(battlefieldAllowsLock(doc, { ...live, paused: true }), false);
  assert.equal(battlefieldAllowsLock(doc, { ...live, preparing: true }), false);
  assert.equal(battlefieldAllowsLock(fakeDoc({ hidden: ['mission-intro', 'deployment-screen', 'replay-gate', 'room-confirm'] }), live), false);
  assert.equal(battlefieldAllowsLock(fakeDoc({ hidden: ['overlay', 'deployment-screen', 'replay-gate', 'room-confirm'] }), live), false);
  assert.equal(battlefieldAllowsLock(fakeDoc({ hidden: ['overlay', 'mission-intro', 'deployment-screen', 'replay-gate', 'room-confirm'], dialog: {} }), live), false);
  const field = { tagName: 'INPUT', isContentEditable: false, parentElement: null };
  assert.equal(battlefieldAllowsLock(fakeDoc({ hidden: ['overlay', 'mission-intro', 'deployment-screen', 'replay-gate', 'room-confirm'], active: field }), live), false);
  assert.equal(battlefieldAllowsLock(fakeDoc({ hidden: ['overlay', 'mission-intro', 'deployment-screen', 'replay-gate', 'room-confirm'], pageHidden: true }), live), false);
});

test('hover, titles, and disabled controls follow the software cursor', () => {
  const root = { parentElement: null, tagName: 'DIV', disabled: false };
  const button = { parentElement: root, tagName: 'BUTTON', disabled: false, getAttribute: () => 'Defend the Keep' };
  const child = { parentElement: button, tagName: 'SPAN', disabled: false };
  const delta = hoverDelta(null, child);
  assert.deepEqual(delta.enter, [child, button, root]);
  assert.deepEqual(hoverDelta(child, root).leave, [child, button]);
  assert.equal(titleText(child), 'Defend the Keep');
  assert.equal(controlBlocksActivation(child), false);
  button.disabled = true;
  assert.equal(controlBlocksActivation(child), true);
  assert.equal(isTextEntry({ tagName: 'TEXTAREA', isContentEditable: false, parentElement: root }), true);
  assert.equal(isTextEntry(child), false);
  const blocked = stepLockedPointer(
    { cursor: { x: 10, y: 10 }, hover: null, lastMove: null, width: 800, height: 600 },
    { type: 'click', button: 0, timeStamp: 1 },
    button,
  );
  assert.equal(blocked.stop, true);
  assert.deepEqual(blocked.dispatches, []);
  button.disabled = false;
  const click = stepLockedPointer(
    { cursor: { x: 10, y: 10 }, hover: null, lastMove: null, width: 800, height: 600 },
    { type: 'pointerdown', button: 0, timeStamp: 2 },
    button,
  );
  assert.equal(click.dispatches.at(-1).target, button);
  assert.equal(click.dispatches.at(-1).type, 'pointerdown');
  const moved = stepLockedPointer(
    { cursor: { x: 10, y: 10 }, hover: null, lastMove: null, width: 100, height: 80 },
    { type: 'pointermove', movementX: 200, movementY: 5, timeStamp: 3 },
    child,
  );
  const again = stepLockedPointer(
    { cursor: moved.cursor, hover: moved.hover, lastMove: moved.lastMove, width: 100, height: 80 },
    { type: 'mousemove', movementX: 200, movementY: 5, timeStamp: 3 },
    child,
  );
  assert.deepEqual(moved.cursor, { x: 99, y: 15 });
  assert.deepEqual(again.cursor, moved.cursor);
  assert.equal(again.cursorMoved, false);
  assert.ok(moved.dispatches.some((item) => item.type === 'mouseenter' && item.target === button));
  assert.equal(tipPosition(700, 500, 800, 600).left, 500);
  assert.equal(tipPosition(20, 20, 800, 600).left, 36);
});

test('a click follows the press, not whichever control the cursor is released over', () => {
  const body = { parentElement: null, tagName: 'BODY' };
  const canvas = { parentElement: body, tagName: 'CANVAS' };
  const button = { parentElement: body, tagName: 'BUTTON' };
  assert.equal(clickTarget(button, button), button);
  assert.equal(clickTarget(canvas, button), body);
  assert.equal(clickTarget(button, canvas), body);
  assert.equal(clickTarget(null, button), null);
  const pressed = stepLockedPointer(
    { cursor: { x: 4, y: 4 }, hover: null, lastMove: null, press: null, width: 200, height: 100 },
    { type: 'pointerdown', button: 0, timeStamp: 1 },
    canvas,
  );
  const clicked = stepLockedPointer(
    { ...pressed, cursor: { x: 40, y: 8 } },
    { type: 'click', button: 0, timeStamp: 2 },
    button,
  );
  assert.equal(clicked.dispatches.at(-1).target, body);
  assert.equal(clicked.dispatches.some((item) => item.target === button && item.type === 'click'), false);
  const same = stepLockedPointer(
    { cursor: { x: 4, y: 4 }, hover: null, lastMove: null, press: { button: 0, target: button }, width: 200, height: 100 },
    { type: 'click', button: 0, timeStamp: 3 },
    button,
  );
  assert.equal(same.dispatches.at(-1).target, button);
  const secondary = stepLockedPointer(
    { ...same, press:{ button:2, target:button } }, {type:'click',button:2}, button);
  assert.equal(secondary.dispatches.at(-1).type,'auxclick');
  assert.equal(secondary.press,null);
});

test('a locked wheel scrolls an overflow panel and leaves a handled wheel alone', () => {
  const panel = {
    parentElement: null, overflowY: 'auto', scrollHeight: 400, clientHeight: 100,
    scrollTop: 10, scrollWidth: 80, clientWidth: 80, scrollLeft: 0,
  };
  const row = { parentElement: panel };
  const scrolled = scrollByWheel(row, 0, 36, 0);
  assert.equal(scrolled, panel);
  assert.equal(panel.scrollTop, 46);
  const lines = scrollByWheel(row, 0, -1, 1);
  assert.equal(lines.scrollTop, 30);
  panel.scrollTop = 0;
  const capped = scrollByWheel(row, 0, -20, 0);
  assert.equal(capped.scrollTop, 0);
  assert.equal(scrollByWheel({ parentElement: null, overflowY: 'visible', scrollHeight: 400, clientHeight: 100 }, 0, 10, 0), null);
});

test('the mouse stays free by default and locking is an opt-in comfort option', () => {
  assert.equal(normalizeFeel(null).lockMouse, true);
  assert.equal(normalizeFeel({}).lockMouse, true);
  assert.equal(normalizeFeel({ lockMouse: true }).lockMouse, true);
  assert.equal(normalizeFeel({ edgePan: false }).lockMouse, true);
  assert.equal(normalizeFeel({ lockMouse: false }).lockMouse, false);
  const parked = setWasdCamera(defaultBinds(), { lockMouse: true, edgePan: true }, true);
  assert.equal(parked.feel.lockMouse, true, 'an explicit lock survives the WASD swap');
  assert.equal(parked.feel.edgePan, true);
  assert.equal(parked.feel.wasdCamera, true);
  assert.equal(parked.feel.screenShake, 'low');
  assert.equal(setWasdCamera(defaultBinds(), { screenShake: 'full' }, false).feel.screenShake, 'full');
});

test('upgrading comfort settings preserves saved cursor and camera choices', () => {
  const old = { v: 2, binds: {}, feel: { wasdCamera: true, edgePan: false, reduceShake: true, lockMouse: true, parked: null } };
  const moved = migrateFeel(old);
  assert.equal(moved.lockMouse, true);
  assert.equal(moved.wasdCamera, true);
  assert.equal(moved.edgePan, false);
  assert.equal(moved.reduceShake, true);
  assert.equal(normalizeFeel(moved).screenShake, 'low');
  assert.equal(Object.hasOwn(normalizeFeel(moved), 'reduceShake'), false);
  assert.equal(normalizeFeel(moved).lockMouse, true);
  const optOut = { ...old, feel: { ...old.feel, lockMouse: false } };
  assert.equal(normalizeFeel(migrateFeel({ ...optOut, feelV: 2 })).lockMouse, false);
  assert.equal(normalizeFeel(migrateFeel({ ...optOut, feelV: FEEL_VERSION })).lockMouse, false);
  const fresh = { ...old, feelV: FEEL_VERSION };
  assert.equal(migrateFeel(fresh).lockMouse, true, 'a lock chosen on the new build is kept');
  assert.equal(migrateFeel(null), null);
  assert.equal(migrateFeel({ v: 2, binds: {} }), null);
});

function element(id, tag = 'DIV') {
  const classes = new Set();
  const listeners = new Map();
  const node = {
    id,
    tagName: tag,
    disabled: false,
    isContentEditable: false,
    parentElement: null,
    style: {},
    attrs: {},
    events: [],
    innerHTML: '',
    textContent: '',
    focused: false,
    classList: {
      contains: (name) => classes.has(name),
      add: (name) => classes.add(name),
      remove: (name) => classes.delete(name),
      toggle(name, on) {
        const next = on === undefined ? !classes.has(name) : !!on;
        if (next) classes.add(name);
        else classes.delete(name);
        return next;
      },
    },
    getAttribute: (name) => node.attrs[name] || '',
    setAttribute(name, value) { node.attrs[name] = String(value); },
    addEventListener(type, fn) {
      const list = listeners.get(type) || [];
      list.push(fn);
      listeners.set(type, list);
    },
    dispatchEvent(event) {
      event.target = node;
      node.events.push({ type: event.type, clientX: event.clientX, clientY: event.clientY, button: event.button });
      for (let current = node; current; current = event.bubbles === false ? null : current.parentElement) {
        for (const fn of current.listeners?.get(event.type) || []) fn(event);
        if (event.bubbles === false) break;
      }
      return true;
    },
    focus() { node.focused = true; },
    listeners,
    append(...kids) {
      for (const kid of kids) kid.parentElement = node;
    },
  };
  return node;
}

function fakeBrowser() {
  const capture = new Map();
  const docListeners = new Map();
  const body = element('body', 'BODY');
  const canvas = element('game', 'CANVAS');
  const tooltip = element('tooltip');
  tooltip.classList.add('hidden');
  canvas.requestPointerLock = () => {
    canvas.requested = (canvas.requested || 0) + 1;
    return Promise.resolve();
  };
  const doc = {
    body,
    pointerLockElement: null,
    hidden: false,
    visibilityState: 'visible',
    activeElement: body,
    hit: canvas,
    exitPointerLock() {
      this.pointerLockElement = null;
      for (const fn of docListeners.get('pointerlockchange') || []) fn();
    },
    elementFromPoint() { return this.hit; },
    createElement: () => element('created'),
    querySelector: (sel) => (sel === '#tooltip' ? tooltip : null),
    addEventListener(type, fn) {
      const list = docListeners.get(type) || [];
      list.push(fn);
      docListeners.set(type, list);
    },
  };
  class FakeEvent {
    constructor(type, init = {}) {
      Object.assign(this, init);
      this.type = type;
      this.defaultPrevented = false;
    }
    preventDefault() { this.defaultPrevented = true; }
  }
  const win = {
    innerWidth: 800,
    innerHeight: 600,
    PointerEvent: FakeEvent,
    MouseEvent: FakeEvent,
    WheelEvent: FakeEvent,
    addEventListener(type, fn) {
      const list = capture.get(type) || [];
      list.push(fn);
      capture.set(type, list);
    },
  };
  function fire(type, init) {
    const event = { type, target: canvas, button: 0, buttons: 0, pointerType: 'mouse', pointerId: 1, cancelable: true, isTrusted: true, detail: 1, ...init };
    event.preventDefault = () => { event.defaultPrevented = true; };
    event.stopImmediatePropagation = () => { event.stopped = true; };
    for (const fn of capture.get(type) || []) fn(event);
    return event;
  }
  function lockChange() {
    for (const fn of docListeners.get('pointerlockchange') || []) fn();
  }
  return { doc, win, canvas, fire, lockChange };
}

test('a match click locks, later movement hits the control under the software cursor, and a menu releases', () => {
  const { doc, win, canvas, fire, lockChange } = fakeBrowser();
  const button = element('b-pause', 'BUTTON');
  button.attrs.title = 'Pause';
  let playing = true;
  const positions = [];
  const lock = createMatchPointerLock({
    canvas,
    document: doc,
    window: win,
    onCursor: (x, y, active) => positions.push({ x, y, active }),
    view: () => ({ enabled: true, playing, coarse: false }),
  });
  fire('pointerdown', { clientX: 120, clientY: 64, pointerType: 'touch' });
  fire('click', { clientX: 120, clientY: 64, pointerType: '' });
  fire('click', { clientX: 120, clientY: 64, detail: 0 });
  fire('click', { clientX: 120, clientY: 64, isTrusted: false });
  assert.equal(canvas.requested || 0, 0);
  fire('pointerdown', { target: button, clientX: 120, clientY: 64 });
  fire('click', { target: button, clientX: 120, clientY: 64 });
  assert.equal(canvas.requested || 0, 0, 'a HUD click leaves the native cursor alone');
  fire('pointerdown', { clientX: 120, clientY: 64 });
  assert.equal(canvas.requested || 0, 0, 'the first press reaches the native target');
  const first = fire('click', { clientX: 120, clientY: 64 });
  assert.equal(first.stopped, undefined, 'the first click reaches the native target');
  assert.equal(canvas.requested, 1);
  doc.pointerLockElement = canvas;
  lockChange();
  assert.equal(positions.at(-1).active, true);
  assert.equal(positions.at(-1).x, 120);
  assert.equal(positions.at(-1).y, 64);

  const keyboard = fire('click', { target: button, detail: 0, pointerType: '' });
  const pad = fire('click', { target: button, detail: 0, isTrusted: false });
  assert.equal(keyboard.stopped, undefined, 'Enter stays with the focused HUD control');
  assert.equal(pad.stopped, undefined, 'controller activation stays with its chosen post');
  assert.deepEqual(lock.cursor(), { x: 120, y: 64 });

  doc.hit = button;
  const move = fire('pointermove', { movementX: 30, movementY: 8, timeStamp: 4 });
  fire('mousemove', { movementX: 30, movementY: 8, timeStamp: 4 });
  assert.equal(move.stopped, true);
  assert.deepEqual(lock.cursor(), { x: 150, y: 72 });
  assert.ok(button.events.some((event) => event.type === 'pointermove' && event.clientX === 150 && event.clientY === 72));
  assert.ok(button.events.some((event) => event.type === 'mouseenter'));
  assert.equal(button.events.filter((event) => event.type === 'pointermove').length, 1);

  fire('pointerdown', { button: 0, timeStamp: 5 });
  assert.ok(button.events.some((event) => event.type === 'pointerdown' && event.clientX === 150));
  button.disabled = true;
  const before = button.events.length;
  const click = fire('click', { button: 0, timeStamp: 6 });
  assert.equal(click.stopped, true);
  assert.equal(button.events.length, before);

  playing = false;
  assert.equal(lock.sync(), 'release');
  assert.equal(doc.pointerLockElement, null);
  assert.equal(positions.at(-1).active, false);
});

test('clicking a text field while locked focuses it and drops the lock', () => {
  const { doc, win, canvas, fire, lockChange } = fakeBrowser();
  const field = element('gamechat-input', 'INPUT');
  let playing = true;
  createMatchPointerLock({
    canvas,
    document: doc,
    window: win,
    view: () => ({ enabled: true, playing, coarse: false }),
  });
  fire('pointerdown', { clientX: 40, clientY: 40 });
  doc.pointerLockElement = canvas;
  lockChange();
  doc.hit = field;
  fire('pointerdown', { button: 0, timeStamp: 2 });
  assert.equal(field.focused, true);
  assert.equal(doc.pointerLockElement, null);
});

test('releasing a battlefield press over a HUD button does not activate that button', () => {
  const { doc, win, canvas, fire, lockChange } = fakeBrowser();
  const button = element('b-pause', 'BUTTON');
  button.parentElement = doc.body;
  canvas.parentElement = doc.body;
  let clicks = 0;
  button.addEventListener('click', () => { clicks += 1; });
  createMatchPointerLock({
    canvas, document: doc, window: win,
    view: () => ({ enabled: true, playing: true, coarse: false }),
  });
  fire('pointerdown', { clientX: 20, clientY: 20 });
  doc.pointerLockElement = canvas;
  lockChange();
  doc.hit = canvas;
  fire('pointerdown', { button: 0, timeStamp: 1 });
  doc.hit = button;
  fire('pointermove', { movementX: 150, buttons: 1, timeStamp: 2 });
  fire('pointerup', { button: 0, timeStamp: 3 });
  fire('click', { button: 0, timeStamp: 4 });
  assert.ok(canvas.events.some(event => event.type === 'pointermove'));
  assert.ok(canvas.events.some(event => event.type === 'pointerup'));
  assert.ok(button.events.some(event => event.type === 'pointerenter'));
  assert.ok(!button.events.some(event => event.type === 'pointerup'));
  assert.equal(clicks, 0);
  assert.equal(button.events.some((event) => event.type === 'click'), false);
  doc.hit = button;
  fire('pointerdown', { button: 0, timeStamp: 4 });
  fire('click', { button: 0, timeStamp: 5 });
  assert.equal(clicks, 1);
});

test('secondary mouse presses keep the original capture until its own button releases', () => {
  const { doc, win, canvas, fire, lockChange } = fakeBrowser();
  const hud = element('hud');
  createMatchPointerLock({ canvas, document: doc, window: win,
    view: () => ({ enabled: true, playing: true, coarse: false }),
  });
  doc.pointerLockElement = canvas;
  lockChange();
  doc.hit = canvas;
  fire('pointerdown', { button: 0, buttons: 1 });
  doc.hit = hud;
  fire('mousedown', { button: 2, buttons: 3 });
  fire('mouseup', { button: 2, buttons: 1 });
  assert.equal(canvas.events.some(event => event.type === 'pointerup'), false);
  fire('pointermove', { movementX: 10, buttons: 1 });
  assert.ok(canvas.events.some(event => event.type === 'pointermove'));
  fire('mousedown', { button: 2, buttons: 3 });
  fire('mouseup', { button: 0, buttons: 2 });
  fire('pointerup', { button: 2, buttons: 0 });
  assert.deepEqual(canvas.events.filter(event => event.type === 'pointerup').map(event => event.button), [0]);
});

test('lock loss cancels a gesture captured to the minimap', () => {
  const { doc, win, canvas, fire, lockChange } = fakeBrowser();
  const minimap = element('minimap-top', 'CANVAS');
  createMatchPointerLock({ canvas, minimap, document: doc, window: win,
    view: () => ({ enabled: true, playing: true, coarse: false }),
  });
  doc.pointerLockElement = canvas;
  lockChange();
  doc.hit = minimap;
  fire('pointerdown', { button: 0, timeStamp: 1 });
  doc.hit = canvas;
  fire('pointermove', { movementX: 10, buttons: 1, timeStamp: 2 });
  assert.ok(minimap.events.some(event => event.type === 'pointermove'));
  doc.pointerLockElement = null;
  lockChange();
  assert.equal(minimap.events.filter(event => event.type === 'pointercancel').length, 1);
  fire('click');
  assert.equal(canvas.requested || 0, 0, 'an old gesture cannot acquire a new lock');
});

test('a locked wheel scrolls an overflowing panel unless a listener handles it', () => {
  const { doc, win, canvas, fire, lockChange } = fakeBrowser();
  const panel = element('battle-details');
  panel.overflowY = 'auto';
  panel.scrollHeight = 500;
  panel.clientHeight = 120;
  panel.scrollTop = 0;
  const row = element('row');
  row.parentElement = panel;
  createMatchPointerLock({
    canvas, document: doc, window: win,
    view: () => ({ enabled: true, playing: true, coarse: false }),
  });
  fire('pointerdown', { clientX: 8, clientY: 8 });
  doc.pointerLockElement = canvas;
  lockChange();
  doc.hit = row;
  fire('wheel', { deltaY: 40, deltaMode: 0, timeStamp: 1 });
  assert.equal(panel.scrollTop, 40);
  panel.addEventListener('wheel', (event) => event.preventDefault());
  fire('wheel', { deltaY: 25, deltaMode: 0, timeStamp: 2 });
  assert.equal(panel.scrollTop, 40);
});

// A fake window: an EventTarget whose listeners can be fired by hand.
class FakeWindow extends EventTarget {
  fire(type, init = {}) { this.dispatchEvent(Object.assign(new Event(type), init)); }
}

test('trackWindowPointer: a move over the HUD still reports the pointer (the bars cover the pan edges)', () => {
  const win = new FakeWindow();
  const moves = [];
  trackWindowPointer(win, (x, y) => moves.push([x, y, true]), () => moves.push('leave'));
  // The top bar sits on the top edge; its buttons are HUD, not canvas.
  win.fire('pointermove', { clientX: 400, clientY: 4 });
  win.fire('pointermove', { clientX: 400, clientY: 896 });
  assert.deepEqual(moves, [[400, 4, true], [400, 896, true]]);
  const pan = edgePanDelta(400, 4, 1440, 900);
  assert.ok(pan.panZ < 0, 'a pointer on the top bar pans up');
});

test('trackWindowPointer: moving between HUD elements is not a leave; leaving the window is', () => {
  const win = new FakeWindow();
  const leaves = [];
  trackWindowPointer(win, () => {}, () => leaves.push(1));
  win.fire('pointerout', { relatedTarget: {} }); // canvas -> top bar button
  assert.equal(leaves.length, 0);
  win.fire('pointerout', { relatedTarget: null }); // window -> outside
  assert.equal(leaves.length, 1);
  win.fire('blur');
  assert.equal(leaves.length, 2);
});

test('trackWindowPointer: dispose removes every listener', () => {
  const win = new FakeWindow();
  let n = 0;
  const dispose = trackWindowPointer(win, () => n++, () => n++);
  dispose();
  win.fire('pointermove', { clientX: 1, clientY: 1 });
  win.fire('pointerout', { relatedTarget: null });
  win.fire('blur');
  assert.equal(n, 0);
});
