// Match pointer lock. The browser hides the system cursor and reports movement
// as deltas, so a software cursor stays inside the viewport and existing
// handlers keep receiving clientX/clientY. Nothing here enters the simulation.

export const LOCK_MARGIN = 36;

const MOVE_TYPES = new Set(['pointermove', 'mousemove']);
const RETARGET_TYPES = new Set([
  'pointermove', 'mousemove',
  'pointerdown', 'mousedown',
  'pointerup', 'mouseup', 'pointercancel',
  'click', 'auxclick', 'contextmenu', 'wheel',
]);
const ACTIVATION_TYPES = new Set([
  'pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click', 'auxclick',
]);
const TEXT_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);
const CONTROL_TAGS = new Set(['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA']);

export function clampCursor(x, y, width, height) {
  const w = Math.max(1, Number(width) || 1);
  const h = Math.max(1, Number(height) || 1);
  const nx = Number.isFinite(x) ? x : 0;
  const ny = Number.isFinite(y) ? y : 0;
  return {
    x: Math.min(w - 1, Math.max(0, nx)),
    y: Math.min(h - 1, Math.max(0, ny)),
  };
}

export function moveCursor(cursor, dx, dy, width, height) {
  const origin = cursor || { x: 0, y: 0 };
  return clampCursor(origin.x + (Number(dx) || 0), origin.y + (Number(dy) || 0), width, height);
}

// Same edge falloff the camera uses. A cursor clamped to the viewport still
// reaches the band, so holding it on an edge keeps panning.
export function edgePanDelta(x, y, width, height, margin = LOCK_MARGIN) {
  let panX = 0;
  let panZ = 0;
  const edge = margin > 0 ? margin : LOCK_MARGIN;
  if (x < edge) panX -= (edge - x) / edge;
  else if (x > width - edge) panX += (x - (width - edge)) / edge;
  if (y < edge) panZ -= (edge - y) / edge;
  else if (y > height - edge) panZ += (y - (height - edge)) / edge;
  return { panX, panZ };
}

// Follow the pointer across the whole window, not just the canvas. The top bar
// and the command bar sit on top of the screen edges, so a move over them must
// still count for edge panning; only leaving the window stops it. The HUD keeps
// its own clicks — this only observes moves as they bubble past.
export function trackWindowPointer(win, onMove, onLeave) {
  const move = (event) => {
    const x = Number(event?.clientX);
    const y = Number(event?.clientY);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    onMove(x, y);
  };
  const leave = (event) => {
    if (!event || event.relatedTarget == null) onLeave();
  };
  const blur = () => onLeave();
  win.addEventListener('pointermove', move, { passive: true });
  win.addEventListener('pointerout', leave);
  win.addEventListener('blur', blur);
  return () => {
    win.removeEventListener('pointermove', move);
    win.removeEventListener('pointerout', leave);
    win.removeEventListener('blur', blur);
  };
}

export function absorbMovement(previous, event) {
  const dx = Number(event?.movementX) || 0;
  const dy = Number(event?.movementY) || 0;
  const timeStamp = event?.timeStamp ?? 0;
  if (previous && previous.timeStamp === timeStamp && previous.dx === dx && previous.dy === dy) {
    return { memory: previous, applied: false, dx: 0, dy: 0 };
  }
  return { memory: { timeStamp, dx, dy }, applied: true, dx, dy };
}

export function hoverChain(element) {
  const chain = [];
  for (let node = element; node; node = node.parentElement) chain.push(node);
  return chain;
}

export function hoverDelta(previous, next) {
  const prev = hoverChain(previous);
  const nxt = hoverChain(next);
  const nextSet = new Set(nxt);
  const prevSet = new Set(prev);
  return {
    leave: prev.filter((node) => !nextSet.has(node)),
    enter: nxt.filter((node) => !prevSet.has(node)),
  };
}

export function controlBlocksActivation(element) {
  for (let node = element; node; node = node.parentElement) {
    if (CONTROL_TAGS.has(node.tagName) && node.disabled) return true;
  }
  return false;
}

export function isTextEntry(element) {
  for (let node = element; node; node = node.parentElement) {
    if (node.isContentEditable) return true;
    if (TEXT_TAGS.has(node.tagName)) return true;
  }
  return false;
}

export function titleText(element) {
  for (let node = element; node; node = node.parentElement) {
    const title = node.getAttribute?.('title');
    if (title) return title;
  }
  return '';
}

export function tipPosition(x, y, width, height) {
  const left = x > width - 240 ? x - 200 : x + 16;
  const top = y > height - 72 ? y - 40 : y + 20;
  return { left: Math.max(8, left), top: Math.max(8, top) };
}

// 'request' needs a fresh click. 'release' drops a lock the match no longer wants.
export function pointerLockDecision(state) {
  const allowed = !!(state.enabled && state.playing && state.api && !state.coarse);
  if (!allowed) return state.locked ? 'release' : 'idle';
  if (state.locked) return 'hold';
  if (state.gesture && state.pointerType !== 'touch') return 'request';
  return 'idle';
}

export function battlefieldAllowsLock(doc, flags) {
  if (!flags?.inMatch || flags.over || flags.paused || flags.preparing) return false;
  if (!doc || doc.hidden || doc.visibilityState === 'hidden' || doc.hasFocus?.() === false) return false;
  const blocking = ['#overlay', '#mission-intro', '#deployment-screen', '#replay-gate', '#room-confirm'];
  for (const id of blocking) {
    const el = doc.querySelector(id);
    if (el && !el.classList.contains('hidden')) return false;
  }
  if (doc.querySelector('dialog[open]')) return false;
  if (isTextEntry(doc.activeElement)) return false;
  return true;
}

// A click belongs to the element that was pressed and released, or to their
// nearest common ancestor when those differ. Releasing over a button the
// press did not start on must not activate it.
export function clickTarget(press, release) {
  if (!press || !release) return null;
  if (press === release) return press;
  const releaseSet = new Set(hoverChain(release));
  return hoverChain(press).find((node) => releaseSet.has(node)) || null;
}

export function wheelPixels(delta, mode, page, line = 16) {
  if (mode === 1) return delta * line;
  if (mode === 2) return delta * (page || 0);
  return delta;
}

function overflowOn(node, axis, getStyle) {
  const style = getStyle?.(node);
  const named = axis === 'y' ? style?.overflowY : style?.overflowX;
  const own = axis === 'y' ? (node?.overflowY || node?.overflow) : (node?.overflowX || node?.overflow);
  return named || own || '';
}

// The nearest ancestor that can actually move. Untrusted wheel events do not
// scroll on their own, so the lock applies this after listeners run.
export function findScrollable(element, deltaX, deltaY, getStyle) {
  if (!deltaX && !deltaY) return null;
  for (let node = element; node; node = node.parentElement) {
    const canY = (deltaY && (node.scrollHeight || 0) > (node.clientHeight || 0) + 1
      && /^(auto|scroll|overlay)$/.test(overflowOn(node, 'y', getStyle)));
    const canX = (deltaX && (node.scrollWidth || 0) > (node.clientWidth || 0) + 1
      && /^(auto|scroll|overlay)$/.test(overflowOn(node, 'x', getStyle)));
    if (canY || canX) return node;
  }
  return null;
}

export function scrollByWheel(element, deltaX, deltaY, deltaMode, getStyle) {
  const target = findScrollable(element, deltaX, deltaY, getStyle);
  if (!target) return null;
  const dy = wheelPixels(Number(deltaY) || 0, deltaMode, target.clientHeight);
  const dx = wheelPixels(Number(deltaX) || 0, deltaMode, target.clientWidth);
  const maxY = Math.max(0, (target.scrollHeight || 0) - (target.clientHeight || 0));
  const maxX = Math.max(0, (target.scrollWidth || 0) - (target.clientWidth || 0));
  target.scrollTop = Math.min(maxY, Math.max(0, (target.scrollTop || 0) + dy));
  target.scrollLeft = Math.min(maxX, Math.max(0, (target.scrollLeft || 0) + dx));
  return target;
}

// Pure description of one locked event, so the DOM adapter and the tests share it.
export function stepLockedPointer(state, event, hit) {
  const current = state || {};
  if (!event || event.syntheticCursor || !RETARGET_TYPES.has(event.type)) {
    return {
      cursor: current.cursor, hover: current.hover || null, lastMove: current.lastMove || null,
      press: current.press || null,
      stop: false, dispatches: [], title: '', releaseForText: false, cursorMoved: false,
    };
  }
  let cursor = current.cursor || { x: 0, y: 0 };
  let lastMove = current.lastMove || null;
  let cursorMoved = false;
  if (MOVE_TYPES.has(event.type)) {
    const absorbed = absorbMovement(lastMove, event);
    lastMove = absorbed.memory;
    if (absorbed.applied) {
      cursor = moveCursor(cursor, absorbed.dx, absorbed.dy, current.width, current.height);
      cursorMoved = true;
    }
  }
  const dispatches = [];
  let hover = current.hover || null;
  if (MOVE_TYPES.has(event.type) && hit !== hover) {
    if (hover) {
      dispatches.push({ target: hover, type: 'pointerout', kind: 'pointer' });
      dispatches.push({ target: hover, type: 'mouseout', kind: 'mouse' });
    }
    const delta = hoverDelta(hover, hit);
    for (const target of delta.leave) {
      dispatches.push({ target, type: 'pointerleave', kind: 'pointer' });
      dispatches.push({ target, type: 'mouseleave', kind: 'mouse' });
    }
    if (hit) {
      dispatches.push({ target: hit, type: 'pointerover', kind: 'pointer' });
      dispatches.push({ target: hit, type: 'mouseover', kind: 'mouse' });
    }
    for (const target of delta.enter) {
      dispatches.push({ target, type: 'pointerenter', kind: 'pointer' });
      dispatches.push({ target, type: 'mouseenter', kind: 'mouse' });
    }
    hover = hit || null;
  }
  let press = current.press || null;
  // Canvas and minimap keep the pointer stream until release, even when
  // the virtual cursor crosses the HUD. Hover and click still use hit testing.
  const button = event.button ?? 0;
  const captured = press?.captured && (event.pointerId == null || press.pointerId === event.pointerId);
  const released = captured && button === press.button && (event.type === 'pointerup' || event.type === 'mouseup');
  const receiver = captured && (released || event.type === 'pointermove' || event.type === 'pointercancel')
    ? press.target : hit;
  const blocked = ACTIVATION_TYPES.has(event.type) && controlBlocksActivation(receiver);
  if ((event.type === 'pointerdown' || event.type === 'mousedown') && !blocked && !press?.captured) {
    if (event.type === 'pointerdown' || !press || press.button !== button) {
      press = { button, target: hit, pointerId: event.pointerId,
        captured: event.type === 'pointerdown' && !!current.captureOnPress?.(hit) };
    }
  }
  if (event.type === 'click' || event.type === 'auxclick') {
    const pressed = press && press.button === button ? press.target : null;
    if (press && press.button === button) press = null;
    const target = clickTarget(pressed, blocked ? null : hit);
    // Some browsers deliver a secondary click during pointer lock. Routing
    // it as a primary click would also cast the spell or activate the menu.
    const type = button === 0 ? event.type : 'auxclick';
    if (target && !controlBlocksActivation(target)) dispatches.push({ target, type, kind: 'mouse' });
  } else if (!blocked) {
    // Pointer Events only release once all mouse buttons are up. Supply the
    // original drag's pointerup when its own button releases first.
    if (released && event.type === 'mouseup') {
      dispatches.push({ target: receiver, type: 'pointerup', kind: 'pointer', pointerId: press.pointerId });
    }
    const kind = event.type.startsWith('pointer') ? 'pointer' : event.type === 'wheel' ? 'wheel' : 'mouse';
    dispatches.push({ target: receiver, type: event.type, kind });
  }
  if (event.type === 'pointercancel' && (captured || !press?.captured)) press = null;
  else if (released) press = { ...press, captured: false };
  const releaseForText = !blocked && isTextEntry(hit) && (event.type === 'pointerdown' || event.type === 'mousedown');
  return {
    cursor, hover, lastMove, press, stop: true, dispatches, cursorMoved, releaseForText,
    title: MOVE_TYPES.has(event.type) ? titleText(hit) : (current.title || ''),
  };
}

const CURSOR_SVG = `<svg viewBox="0 0 18 22" width="18" height="22" aria-hidden="true"><path d="M1 1 L1 18 L5.2 14.2 L8.4 21 L11.2 19.6 L8 12.8 L14.5 12.6 Z" fill="#f4efe2" stroke="#1a140c" stroke-width="1.2" stroke-linejoin="round"/></svg>`;

function eventInit(source, x, y) {
  return {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    screenX: x,
    screenY: y,
    button: source.button ?? 0,
    buttons: source.buttons ?? 0,
    ctrlKey: !!source.ctrlKey,
    shiftKey: !!source.shiftKey,
    altKey: !!source.altKey,
    metaKey: !!source.metaKey,
    detail: source.detail || 0,
  };
}

function dispatchSynthetic(win, step, source, x, y) {
  const target = step.target;
  if (!target || typeof target.dispatchEvent !== 'function') return;
  const init = eventInit(source, x, y);
  let ev;
  if (step.kind === 'pointer' && typeof win.PointerEvent === 'function') {
    ev = new win.PointerEvent(step.type, {
      ...init,
      pointerId: step.pointerId ?? source.pointerId ?? 1,
      pointerType: 'mouse',
      movementX: Number(source.movementX) || 0,
      movementY: Number(source.movementY) || 0,
    });
  } else if (step.kind === 'wheel' && typeof win.WheelEvent === 'function') {
    ev = new win.WheelEvent(step.type, {
      ...init,
      deltaX: source.deltaX ?? 0,
      deltaY: source.deltaY ?? 0,
      deltaZ: source.deltaZ ?? 0,
      deltaMode: source.deltaMode ?? 0,
    });
  } else {
    ev = new win.MouseEvent(step.type, init);
  }
  ev.syntheticCursor = true;
  target.dispatchEvent(ev);
  return ev;
}

function hitAt(doc, x, y) {
  let el = doc.elementFromPoint?.(x, y) || null;
  while (el && (el.id === 'lock-cursor' || el.id === 'lock-cursor-tip')) el = el.parentElement;
  return el;
}

function clearHover(win, state) {
  const previous = state.hover;
  if (!previous) return;
  const source = { button: 0, buttons: 0, movementX: 0, movementY: 0 };
  dispatchSynthetic(win, { target: previous, type: 'pointerout', kind: 'pointer' }, source, state.cursor.x, state.cursor.y);
  dispatchSynthetic(win, { target: previous, type: 'mouseout', kind: 'mouse' }, source, state.cursor.x, state.cursor.y);
  for (const target of hoverDelta(previous, null).leave) {
    dispatchSynthetic(win, { target, type: 'pointerleave', kind: 'pointer' }, source, state.cursor.x, state.cursor.y);
    dispatchSynthetic(win, { target, type: 'mouseleave', kind: 'mouse' }, source, state.cursor.x, state.cursor.y);
  }
  state.hover = null;
  state.title = '';
}

export function createMatchPointerLock({ canvas, minimap, document: doc, window: win, onCursor, view }) {
  const state = {
    cursor: { x: 0, y: 0 },
    hover: null,
    lastMove: null,
    title: '',
    captureOnPress: target => target === canvas || (!!minimap && target === minimap),
  };
  let lastClient = null;
  let pressedPointer = null;
  let cursorEl = null;
  let tipEl = null;
  let customTip = null;

  function size() {
    return {
      width: Math.max(1, win.innerWidth || 1),
      height: Math.max(1, win.innerHeight || 1),
    };
  }

  function isLocked() {
    return !!(canvas && doc.pointerLockElement === canvas);
  }

  function ensureChrome() {
    if (cursorEl) return;
    cursorEl = doc.createElement('div');
    cursorEl.id = 'lock-cursor';
    cursorEl.setAttribute('aria-hidden', 'true');
    cursorEl.innerHTML = CURSOR_SVG;
    tipEl = doc.createElement('div');
    tipEl.id = 'lock-cursor-tip';
    tipEl.setAttribute('aria-hidden', 'true');
    doc.body.append(cursorEl, tipEl);
    customTip = doc.querySelector('#tooltip');
  }

  function paint(active) {
    ensureChrome();
    const box = size();
    cursorEl.classList.toggle('on', !!active);
    if (active) {
      cursorEl.style.transform = `translate(${state.cursor.x}px, ${state.cursor.y}px)`;
    }
    const customOpen = customTip && !customTip.classList.contains('hidden');
    const text = active && !customOpen ? state.title : '';
    tipEl.classList.toggle('on', !!text);
    if (text) {
      tipEl.textContent = text;
      const pos = tipPosition(state.cursor.x, state.cursor.y, box.width, box.height);
      tipEl.style.left = `${pos.left}px`;
      tipEl.style.top = `${pos.top}px`;
    }
    doc.body.classList.toggle('pointer-locked', !!active);
  }

  function publish(active) {
    paint(active);
    onCursor?.(state.cursor.x, state.cursor.y, !!active && isLocked());
  }

  function clearGesture() {
    const press = state.press;
    state.press = null;
    state.lastMove = null;
    pressedPointer = null;
    if (press?.captured) {
      dispatchSynthetic(win, { target: press.target, type: 'pointercancel', kind: 'pointer' },
        press, state.cursor.x, state.cursor.y);
    }
  }

  function release() {
    clearGesture();
    clearHover(win, state);
    if (isLocked()) {
      try { doc.exitPointerLock(); } catch { /* already unlocked */ }
    }
    publish(false);
  }

  function request() {
    if (!canvas || typeof canvas.requestPointerLock !== 'function') return false;
    try {
      const result = canvas.requestPointerLock();
      if (result && typeof result.catch === 'function') result.catch(() => {});
      return true;
    } catch {
      return false;
    }
  }

  function snapshot(extra = {}) {
    const seen = view?.() || {};
    return {
      enabled: seen.enabled !== false,
      playing: !!seen.playing,
      api: typeof canvas?.requestPointerLock === 'function',
      coarse: !!seen.coarse,
      locked: isLocked(),
      gesture: !!extra.gesture,
      pointerType: extra.pointerType || 'mouse',
    };
  }

  function sync(extra = {}) {
    const decision = pointerLockDecision(snapshot(extra));
    if (decision === 'release') release();
    else if (decision === 'request') request();
    return decision;
  }

  function remember(event) {
    if (Number.isFinite(event.clientX) && Number.isFinite(event.clientY)) {
      lastClient = { x: event.clientX, y: event.clientY };
    }
  }

  function onLockChange() {
    clearGesture();
    if (isLocked()) {
      const box = size();
      const seed = lastClient || { x: box.width / 2, y: box.height / 2 };
      state.cursor = clampCursor(seed.x, seed.y, box.width, box.height);
      state.hover = null;
      if (pointerLockDecision(snapshot()) === 'release') {
        release();
        return;
      }
      publish(true);
      return;
    }
    clearHover(win, state);
    publish(false);
  }

  function onNative(event) {
    if (event.syntheticCursor) return;
    // Keyboard, controller and accessibility activations already have the
    // intended control as their target and no mouse press to pair with.
    if (event.type === 'click' && event.detail === 0 && event.target !== canvas) return;
    if (!isLocked()) {
      remember(event);
      if (event.type === 'pointerdown') {
        pressedPointer = event.isTrusted && event.target === canvas ? event.pointerType || 'mouse' : null;
      } else if (event.type === 'pointercancel') {
        pressedPointer = null;
      } else if ((event.type === 'click' || event.type === 'auxclick') && event.isTrusted && event.detail > 0) {
        // Send the native click to its original target before the next press
        // becomes virtual. Locking on pointerdown can swallow the first click.
        const pointerType = pressedPointer;
        pressedPointer = null;
        if (pointerType && event.target === canvas) sync({ gesture: true, pointerType });
      }
      return;
    }
    const box = size();
    const predicted = MOVE_TYPES.has(event.type)
      ? moveCursor(state.cursor, event.movementX, event.movementY, box.width, box.height)
      : state.cursor;
    const probe = absorbMovement(state.lastMove, event);
    const hitPoint = MOVE_TYPES.has(event.type) && probe.applied ? predicted : state.cursor;
    const hit = hitAt(doc, hitPoint.x, hitPoint.y);
    const step = stepLockedPointer({ ...state, width: box.width, height: box.height }, event, hit);
    if (!step.stop) return;
    if ((event.type === 'wheel' || event.type === 'contextmenu') && event.cancelable) event.preventDefault();
    event.stopImmediatePropagation();
    state.cursor = step.cursor;
    state.hover = step.hover;
    state.lastMove = step.lastMove;
    state.press = step.press;
    state.title = step.title;
    let wheelHandled = false;
    for (const item of step.dispatches) {
      const sent = dispatchSynthetic(win, item, event, state.cursor.x, state.cursor.y);
      if (item.type === 'wheel' && sent?.defaultPrevented) wheelHandled = true;
    }
    if (event.type === 'wheel' && !wheelHandled) {
      scrollByWheel(hit, event.deltaX ?? 0, event.deltaY ?? 0, event.deltaMode ?? 0, (node) => win.getComputedStyle?.(node));
    }
    if (step.releaseForText) {
      try { hit?.focus?.(); } catch { /* the control can refuse focus */ }
      release();
      return;
    }
    publish(true);
    if (pointerLockDecision(snapshot()) === 'release') release();
  }

  const listened = ['pointermove', 'mousemove', 'pointerdown', 'mousedown', 'pointerup', 'mouseup', 'pointercancel', 'click', 'auxclick', 'contextmenu', 'wheel'];
  for (const type of listened) {
    win.addEventListener(type, onNative, { capture: true, passive: false });
  }
  doc.addEventListener('pointerlockchange', onLockChange);
  doc.addEventListener('pointerlockerror', () => { publish(false); });
  doc.addEventListener('visibilitychange', () => sync());
  win.addEventListener('blur', () => release());
  doc.addEventListener('focusin', () => sync());

  return {
    sync,
    release,
    isLocked,
    cursor: () => ({ ...state.cursor }),
  };
}
