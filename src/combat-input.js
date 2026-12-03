// Pointer orders, ability slots, camera keys, and impact cues.
//
// None of this rolls the simulation. A rebound key still issues the same
// command: the slot or the order kind is chosen from the action, not the letter.
// Impact cues are presentation hints. They never write simulation state.

import { heroAbilitySlot } from './hero-abilities.js';

export function quantizeOrder(x, z) {
  const q = (n) => Math.round(Number(n) * 64) / 64;
  return { x: q(x), z: q(z) };
}

// Screen-pixel tolerance for picking a plot or building: about ten pixels
// wide, clamped to between 0.6 and 2.5 tiles so a close camera never grabs
// the neighbouring plot and a far one still takes the click.
export function pickPadForPixels(pxPerTile) {
  const px = Number(pxPerTile);
  if (!Number.isFinite(px) || px <= 0) return 2.5;
  return Math.min(2.5, Math.max(0.6, 10 / px));
}

// The kind a unit is selected by: its definition name, else its type token.
export function unitKind(unit) {
  return unit?.def?.name || unit?.type || 'unit';
}

// Double-click selects every unit of the clicked kind near it, as in Warcraft 3.
// `prev` is the last click record {t, kind, id}; two clicks within 350 ms on
// the same kind count, even on two different units of that kind.
export function isDoubleClick(prev, now, kind) {
  return !!prev && now - prev.t <= DOUBLE_CLICK_MS && prev.kind === kind;
}
const DOUBLE_CLICK_MS = 350;

export const SAME_KIND_RADIUS = 25;

// Own units of the same kind within the radius of the clicked one, alive and
// on the field. The clicked unit is always first.
export function sameKindNearby(units, unit, radius = SAME_KIND_RADIUS) {
  const kind = unitKind(unit);
  const r2 = radius * radius;
  const out = [];
  for (const u of units || []) {
    if (!u || u.dead || u.hp <= 0 || unitKind(u) !== kind) continue;
    if (u === unit) continue;
    if ((u.x - unit.x) ** 2 + (u.z - unit.z) ** 2 > r2) continue;
    out.push(u);
  }
  return [unit, ...out];
}

// Right-click is a smart order. An armed attack-move click is always an attack.
// A plain left click inspects and does not order.
export function pointerOrder({ button = -1, armed = false, enemy = false } = {}) {
  if (button !== 0 && button !== 2) return null;
  if (button === 0 && !armed) return null;
  return { t: 'horder', k: enemy || armed ? 'attack' : 'move' };
}

// What a right-click orders, given the selection: troops in it take one
// `uorder`; the hero takes his own `horder` when he is selected too, or when
// nothing else is (the classic hero-only flow). Pure: callers issue the list.
export function selectionOrders({ troops = [], hero = false, k = 'move', x, z, id = null } = {}) {
  const q = quantizeOrder(x, z);
  const out = [];
  if (troops.length) {
    const order = { t: 'uorder', k, x: q.x, z: q.z, ids: [...new Set(troops)].sort((a, b) => a - b) };
    if (k === 'attack' && id != null) order.id = id;
    out.push(order);
  }
  if (hero || !troops.length) {
    const order = { t: 'horder', k, x: q.x, z: q.z };
    if (k === 'attack' && id != null) order.id = id;
    out.push(order);
  }
  return out;
}

// Box selection: own living troops whose on-screen point falls inside the
// rectangle. The hero is never boxed in — his control stays direct — and a
// shift-click adds him by hand. `project(unit)` returns {x, y, behind}.
export function unitsInBox(units, rect, project) {
  const x0 = Math.min(rect.x0, rect.x1), x1 = Math.max(rect.x0, rect.x1);
  const y0 = Math.min(rect.y0, rect.y1), y1 = Math.max(rect.y0, rect.y1);
  const out = [];
  for (const u of units || []) {
    if (u.hero || u.dead || u.hp <= 0) continue;
    const p = project(u);
    if (!p || p.behind) continue;
    if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1) out.push(u.id);
  }
  return out.sort((a, b) => a - b);
}

// Built wall sections share a plot ID. A rectangle selects each structure once
// even when several visible sections fall inside it.
export function plotsInBox(buildings, rect, project, kind = null) {
  const left = Math.min(rect.x0, rect.x1), right = Math.max(rect.x0, rect.x1);
  const top = Math.min(rect.y0, rect.y1), bottom = Math.max(rect.y0, rect.y1);
  const ids = new Set();
  for (const building of buildings) {
    if (kind != null && building.kind !== kind) continue;
    const point = project(building);
    if (point && !point.behind && point.x >= left && point.x <= right && point.y >= top && point.y <= bottom) {
      ids.add(building.plotId);
    }
  }
  return [...ids].sort((a, b) => a - b);
}

// Apply a selection gesture: replace, or with shift add (a box) or toggle
// (a click). Returns the new selection, sorted, without duplicates.
export function applySelection(current, ids, { shift = false, toggle = false } = {}) {
  const next = new Set(shift ? current : []);
  for (const id of ids) {
    if (shift && toggle && next.has(id)) next.delete(id); else next.add(id);
  }
  return [...next].sort((a, b) => a - b);
}

// Slots 0–3 are the four ability keys. The secondary bar shifts the first two
// into slots 4 and 5. Rebinding the key does not change the slot.
export function castSlot(action, secondBar = false, heroDef) {
  const base = { ability1: 0, ability2: 1, ability3: 2, ability4: 3 }[action];
  if (base == null) return null;
  const slot = heroAbilitySlot(heroDef, secondBar && base < 2 ? base + 4 : base);
  return heroDef?.abilities && !heroDef.abilities[slot] ? null : slot;
}

const WASD = { w: 'up', a: 'left', s: 'down', d: 'right' };

// Arrow (or rebound) camera keys always pan. WASD pans only while that option
// is on and the letter is not already a battle action.
export function cameraAxisHeld(binds, keys, axis, { wasdCamera = false, actionFor, isHeld, cameraAction } = {}) {
  if (typeof isHeld === 'function' && cameraAction && isHeld(binds, keys, cameraAction)) return true;
  if (!wasdCamera || typeof actionFor !== 'function') return false;
  for (const [key, dir] of Object.entries(WASD)) {
    if (dir !== axis || !keys.has(key)) continue;
    const owner = actionFor(binds, key, 'battle');
    if (!owner || owner === cameraAction) return true;
  }
  return false;
}

const ULTIMATES = new Set(['meridian', 'unmake', 'choir', 'hammer']);

// Presentation-only camera trauma, in seconds. The simulation never reads it.
// Low (the default setting) plays these requests. Full doubles them. Off
// plays nothing.
//
// Previous requests, and the old camera cap of 0.25 world units decaying at
// 1 second of trauma per second:
//   big death 0.20, heavy shot 0.10, ultimate cast 0.18, cast 0.05,
//   assassinate 0.28, melee 0.12, shotgun 0.14, build 0.12, surge 0.70,
//   founded 0.30, nest down 0.40, breach gate 1.10, breach wall 0.90,
//   ladder 0.14, building down 0.30, final horde 1.20, horde 0.60,
//   hammer 0.50, fortify 0.35, cast hit 0.18, grenade 0.30,
//   boss spawn 1.20, boss down 1.40, roar 0.40, hero down 0.50, defeat 1.50.
// Small hits are about half. Hits that used to sit on the 0.25 cap are about
// 40 percent, so the default is shorter as well as lighter.
export const SHAKE = Object.freeze({
  deathBig: 0.10,
  shotHeavy: 0.05,
  castUlt: 0.08,
  cast: 0.02,
  assassinate: 0.12,
  melee: 0.06,
  shotgun: 0.07,
  build: 0.06,
  surge: 0.28,
  founded: 0.12,
  nestDown: 0.16,
  breachGate: 0.44,
  breachWall: 0.36,
  ladder: 0.06,
  buildingDown: 0.12,
  hordeFinal: 0.48,
  horde: 0.24,
  hammer: 0.20,
  fortify: 0.14,
  castHit: 0.08,
  grenade: 0.12,
  bossSpawn: 0.48,
  bossDown: 0.56,
  roar: 0.16,
  heroDown: 0.20,
  defeat: 0.55,
});

// Peak offset is half of the cap (the random term is ±0.5). The old cap was
// 0.25, so the old peak slide was ±0.125 world units.
export const SHAKE_AMP_CAP = 0.11;
export const SHAKE_FULL_AMP_CAP = 0.22;
// Trauma seconds removed per real second. The old decay was 1.
export const SHAKE_DECAY = 1.25;
export const SHAKE_FULL_DECAY = 1;
export const SHAKE_FULL_GAIN = 2;

// Render-side only. Callers apply shake, hit-stop, and samples. The sim
// never reads this.
export function impactCue(event) {
  if (!event || typeof event !== 'object') return null;
  if (event.type === 'zdeath') {
    return {
      shake: event.big ? SHAKE.deathBig : 0,
      hitStop: event.big ? 0.07 : 0,
      sample: event.big ? 'heavy' : 'hit',
    };
  }
  if (event.type === 'shot' && event.damage > 0) {
    const heavy = !!event.crit || event.damage >= 90;
    return {
      shake: heavy ? SHAKE.shotHeavy : 0,
      hitStop: heavy ? 0.04 : 0,
      sample: heavy ? 'heavy' : 'hit',
      number: true,
    };
  }
  if (event.type === 'cast') {
    const ult = ULTIMATES.has(event.key);
    return {
      shake: ult ? SHAKE.castUlt : SHAKE.cast,
      hitStop: ult ? 0.05 : 0,
      sample: ult ? 'ultimate' : 'cast',
    };
  }
  return null;
}

// `level` is the comfort setting. Full lengthens the already-reduced request.
// Off contributes nothing. Anything else, including the default, stays Low.
export function presentShakeAmount(request, level = 'low') {
  const n = Number(request);
  if (!Number.isFinite(n) || n <= 0 || level === 'off') return 0;
  if (level === 'full') return n * SHAKE_FULL_GAIN;
  return n;
}

// Keep the stronger of the current trauma and this request. Off clears it,
// so a later hit in the same frame cannot bring the camera back.
export function bumpShake(current, request, level = 'low') {
  if (level === 'off') return 0;
  const add = presentShakeAmount(request, level);
  const prev = Math.max(0, Number(current) || 0);
  return add > 0 ? Math.max(prev, add) : prev;
}

// One reused result. Callers that need to keep it must copy the fields.
const _shakeStep = { trauma: 0, x: 0, z: 0 };

// Decay trauma, then a cosmetic offset. Reduced motion and Off both clear
// trauma so nothing is waiting if the player turns shake back on.
export function stepCameraShake(trauma, dt, {
  screenShake = 'low', reduceMotion = false, rng = Math.random,
} = {}, out = _shakeStep) {
  const level = screenShake === 'off' || screenShake === 'full' ? screenShake : 'low';
  if (reduceMotion || level === 'off') {
    out.trauma = 0; out.x = 0; out.z = 0;
    return out;
  }
  const decay = level === 'full' ? SHAKE_FULL_DECAY : SHAKE_DECAY;
  let t = Math.max(0, Number(trauma) || 0) - Math.max(0, Number(dt) || 0) * decay;
  if (t <= 0) {
    out.trauma = 0; out.x = 0; out.z = 0;
    return out;
  }
  const amp = Math.min(t, level === 'full' ? SHAKE_FULL_AMP_CAP : SHAKE_AMP_CAP);
  out.trauma = t;
  out.x = (rng() - 0.5) * amp;
  out.z = (rng() - 0.5) * amp;
  return out;
}

// One freeze, then a gap. A fresh impact during either does not renew the hold,
// so a stream of deaths cannot pin actor rendering in place.
export const HIT_STOP_CAP = 0.08;
export const HIT_STOP_GAP = 0.14;

export function armHitStop(state = {}, seconds = 0) {
  const hold = Math.max(0, Number(state.hold) || 0);
  const gap = Math.max(0, Number(state.gap) || 0);
  if (hold > 0 || gap > 0) return { hold, gap };
  const next = Math.min(HIT_STOP_CAP, Math.max(0, Number(seconds) || 0));
  return { hold: next, gap: 0 };
}

export function tickHitStop(state = {}, dt = 0) {
  let hold = Math.max(0, Number(state.hold) || 0);
  let gap = Math.max(0, Number(state.gap) || 0);
  const present = hold > 0;
  const step = Math.max(0, Number(dt) || 0);
  if (hold > 0) {
    hold = Math.max(0, hold - step);
    if (hold === 0) gap = HIT_STOP_GAP;
  } else if (gap > 0) {
    gap = Math.max(0, gap - step);
  }
  return { hold, gap, present };
}

// Distinguish a single deliberate battlefield tap from native scrolling,
// pinch, press-and-hold or a cancelled gesture. Never prevent the native
// gesture. A second contact anywhere disqualifies both fingers until lift.
export function battlefieldTaps() {
  const contacts=new Set();let candidate=null;
  return {
    down(e,allowed){contacts.add(e.pointerId);candidate=allowed && contacts.size===1 ?
      {id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp}:null;},
    move(e){if(candidate?.id===e.pointerId && Math.hypot(e.clientX-candidate.x,e.clientY-candidate.y)>9)candidate=null;},
    end(e,allowed){this.move(e);const tap=!!(allowed && candidate?.id===e.pointerId && e.timeStamp-candidate.t<=550);
      contacts.delete(e.pointerId);if(candidate?.id===e.pointerId)candidate=null;return tap;},
    reset(){contacts.clear();candidate=null;}
  };
}
