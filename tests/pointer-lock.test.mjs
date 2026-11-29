import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeFeel, setWasdCamera, defaultBinds } from '../src/keybinds.js';
import {
  absorbMovement, battlefieldAllowsLock, clampCursor, controlBlocksActivation,
  createMatchPointerLock, edgePanDelta, hoverDelta, isTextEntry, moveCursor,
  pointerLockDecision, stepLockedPointer, tipPosition, titleText,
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

function fakeDoc({ hidden = [], active = null, dialog = null, pageHidden = false } = {}) {
  const hiddenIds = new Set(hidden);
  return {
    hidden: pageHidden,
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

test('mouse lock defaults on and survives the other comfort options', () => {
  assert.equal(normalizeFeel(null).lockMouse, true);
  assert.equal(normalizeFeel({}).lockMouse, true);
  assert.equal(normalizeFeel({ lockMouse: false }).lockMouse, false);
  assert.equal(normalizeFeel({ edgePan: false }).lockMouse, true);
  const parked = setWasdCamera(defaultBinds(), { lockMouse: false, edgePan: true }, true);
  assert.equal(parked.feel.lockMouse, false);
  assert.equal(parked.feel.edgePan, true);
  assert.equal(parked.feel.wasdCamera, true);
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
      for (const fn of listeners.get(event.type) || []) fn(event);
      return true;
    },
    focus() { node.focused = true; },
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
    }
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
    const event = { type, button: 0, buttons: 0, pointerType: 'mouse', pointerId: 1, cancelable: true, ...init };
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
  assert.equal(canvas.requested || 0, 0);
  fire('pointerdown', { clientX: 120, clientY: 64 });
  assert.equal(canvas.requested, 1);
  doc.pointerLockElement = canvas;
  lockChange();
  assert.equal(positions.at(-1).active, true);
  assert.equal(positions.at(-1).x, 120);
  assert.equal(positions.at(-1).y, 64);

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
