import { guestPlayer } from './briarford.js';

// Only the host chooses a new live window's order. Guests, reconnects,
// spectators and replays consume that already ordered stream verbatim.
// Alternate sides in Conquest, then alternate teammates on each turn.
// Empty queues retain their slot so sending extra inputs cannot buy priority.
export function hostWindowCommands(windowIndex, host, guests, field = null) {
  if (!field) return host.concat(...guests);
  const sides = [[host], []];
  for (const [index, queue] of guests.entries()) {
    const seat = guestPlayer(index, field);
    if (seat >= 0) sides[field[seat].team].push(queue);
  }
  const turn = sides[1].length ? Math.floor(windowIndex / 2) : windowIndex;
  if (turn % 2) for (const side of sides) side.reverse();
  if (windowIndex % 2) sides.reverse();
  return sides.flat(2);
}

// A guest can receive lockstep windows before or while the asynchronous game
// startup loads assets. Preserve that same inbox across startup; replacing it
// loses window zero and leaves the guest waiting forever.
export function inboxForMatchStart(role, currentInbox) {
  return role === 'guest' && currentInbox instanceof Map ? currentInbox : new Map();
}

// A host must not emit lockstep window zero until every connected guest has
// finished the asynchronous map/asset build. Buffering early windows softens
// the race but cannot remove it; an explicit ready barrier does.
export function matchStartReady(expectedGuests, readyGuests) {
  return Math.max(0, Number(readyGuests) || 0) >= Math.max(0, Number(expectedGuests) || 0);
}
