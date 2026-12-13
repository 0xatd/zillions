import { createLaneFieldReader, extractPath } from './lanes.js';
import { approachColumn } from './lane-conquest.js';

// Public post coordinates and the viewer's team request are sufficient.
// Neither a remote cursor nor a hero hidden in fog is a target for this order.
export function postAt(game, ground) {
  if (!ground || !game?.conquest) return null;
  return game.conquest.sites.find(site =>
    (site.x - ground.x) ** 2 + (site.z - ground.z) ** 2 <= site.radius ** 2) ?? null;
}

export function calledPost(game, seat) {
  if (!game?.conquest || game.over || !Number.isInteger(seat)) return null;
  const call = game.conquest.pings?.[seat >> 1];
  if (!call || call.until <= game.time) return null;
  if (call.site >= 0) return game.conquest.sites[call.site];
  const team = seat >> 1;
  const keep = game.map.sites[call.site === -1 ? team : 1 - team];
  return { id: call.site, name: keep.name, x: keep.x, z: keep.z, radius: 4 };
}

// Draw the selected march, never an automatic order on behalf of an ally.
// The guide uses only terrain and the local hero's order. Cache at most
// two small fields per post, without touching simulation path caches.
const fields = new WeakMap();
export function orderedPostRoute(game, seat) {
  const hero = game.heroes[seat];
  if (!hero || hero.dead || hero.orderId != null || hero.raidSeat != null
      || hero.orderX == null || hero.orderZ == null) return null;
  const site = postAt(game, { x: hero.orderX, z: hero.orderZ });
  if (!site || Math.hypot(hero.x - site.x, hero.z - site.z) <= site.radius) return null;
  const map = game.map;
  if (!fields.has(map)) fields.set(map, createLaneFieldReader(map));
  const field = fields.get(map)(approachColumn(hero.x, site.x), Math.floor(site.z));
  const path = extractPath(map, field, Math.floor(hero.x), Math.floor(hero.z));
  if (path) path[0] = [site.x, site.z];
  return path;
}

// The world gesture commits only on release. A drag remains a selection,
// a normal tap can still inspect a unit, and Shift can still select allies.
export const HOLD_TO_CALL_MS = 500;
export function callGesture(drag, now) {
  if (drag.moved || !drag.post) return false;
  return !!(drag.calling || (drag.shift && (!drag.unit || drag.enemy))
    || (drag.touch && now - drag.downAt >= HOLD_TO_CALL_MS));
}

// D-pad only. Leave both sticks and all triggers to hero/camera control.
// Edges are sampled even when input is blocked so holding confirm while
// closing a menu cannot accidentally issue another order.
export function readBannerPad(pad) {
  return {
    previous: !!(pad.buttons[14]?.pressed || pad.buttons[12]?.pressed),
    next: !!(pad.buttons[15]?.pressed || pad.buttons[13]?.pressed),
    accept: !!pad.buttons[0]?.pressed,
    cancel: !!pad.buttons[1]?.pressed,
    upgrade: !!pad.buttons[2]?.pressed,
    call: !!pad.buttons[3]?.pressed,
  };
}
