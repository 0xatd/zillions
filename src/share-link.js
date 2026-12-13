import { lobbySeatLimit, normalizeHostSlots } from './lobby-computers.js';
// Drop-in co-op invite links.
//
// A host copies one URL. A friend opening it takes the next hero seat and
// rides the existing WebRTC lockstep session. No account is required.
//
// Late join rule: a link admits players only while the lobby is open, before
// the host starts the siege. The hero list is fixed when lockstep window 0
// begins, so a new hero mid-fight would fork the hash. After start, the same
// link reports `started`. A player who already holds a seat can stay; a
// stranger cannot take a new one. Dropped heroes are not replaced mid-siege.
//
// The link expires two hours after the host creates it, or as soon as the
// host closes it. Four seats is the cap (one host and three friends), matching
// the room limit. A guest decides the host left from its own receipt clock,
// or from server presence, never by subtracting the host's wall clock.

import { HEROES,CASTLE_FLAGSHIP_ID,CONQUEST_ID,isLocalCastleTrial } from './config.js';
import { CLIENT_VERSION, LOBBY_PROTOCOL_VERSION } from './online.js';

export const SHARE_MAX_PLAYERS = 4;
export const SHARE_TTL_MS = 2 * 60 * 60 * 1000;
export const SHARE_STALE_MS = 20000;
export const SHARE_CONNECT_GRACE_MS = 20000;
export const SHARE_ABSENT_MS = 8000;
export const SHARE_DISCOVER_MS = 8000;
export const SHARE_HEARTBEAT_MS = 2000;
export const SHARE_LINK_FALLBACK_MS = 4000;
export const SHARE_CODE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
export const SHARE_CODE_LENGTH = 10;

const CODE_RE = new RegExp(`^[${SHARE_CODE_ALPHABET}]{${SHARE_CODE_LENGTH}}$`);
const ID_RE = /^[0-9a-f-]{8,40}$/i;

export function createShareCode(bytes) {
  if (!bytes || bytes.length < SHARE_CODE_LENGTH) throw new Error('share_code_bytes');
  let code = '';
  for (let i = 0; i < SHARE_CODE_LENGTH; i++) code += SHARE_CODE_ALPHABET[bytes[i] % SHARE_CODE_ALPHABET.length];
  return code;
}

export function randomShareCode(cryptoObj = globalThis.crypto) {
  const bytes = new Uint8Array(SHARE_CODE_LENGTH);
  cryptoObj.getRandomValues(bytes);
  return createShareCode(bytes);
}

export function shareUrl(origin, code, custom = false) {
  const base = String(origin || '').replace(/\/$/, '');
  return `${base}/?coop=${code}${custom ? '&custom=1' : ''}`;
}

// null when the page is not an invite. { ok:false } when the parameter is
// present but not a code we issued.
export function parseShareLocation(search) {
  const params = new URLSearchParams(String(search || '').replace(/^\?/, ''));
  if (!params.has('coop')) return null;
  const code = String(params.get('coop') || '').trim().toLowerCase();
  if (!CODE_RE.test(code)) return { ok: false, reason: 'invalid' };
  return { ok: true, code };
}

// Clear only this history entry on an explicit exit. Reloading while still
// in a room, or opening an earlier invite in browser history, can rejoin.
export function clearShareLocation(location, history) {
  if (!new URLSearchParams(location.search).has('coop')) return;
  try {
    const url = new URL(location.href);
    url.searchParams.delete('coop');
    url.searchParams.delete('custom');
    history.replaceState(history.state, '', url);
  } catch { /* Restricted history access must not block leaving the room. */ }
}

export function shareName(value) {
  const clean = String(value || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 24);
  return clean || 'Commander';
}

export function shareHero(key) {
  return Object.prototype.hasOwnProperty.call(HEROES, key) ? key : 'scott';
}

export function shareId(value) {
  const id = String(value || '');
  return ID_RE.test(id) ? id : '';
}

let shareSeq = 0;
export function shareMessageId(now = Date.now()) {
  shareSeq = (shareSeq + 1) % 1000000000;
  return `${now.toString(36)}-${shareSeq}`;
}

export function createLobby({ code, hostId, hostName, hero, now, mode = 'campaign', level = 1, difficulty = 'normal', unlockedLevel = 1, custom = false }) {
  if (!CODE_RE.test(code)) throw new Error('invalid_share_code');
  const id = shareId(hostId);
  if (!id) throw new Error('invalid_share_host');
  const at = Number(now) || 0;
  return {
    v: 1,
    code,
    hostId: id,
    hostName: shareName(hostName),
    createdAt: at,
    expiresAt: at + SHARE_TTL_MS,
    seenAt: at,
    started: false,
    closed: false,
    custom: custom === true,
    mode: mode === 'battle-or-ally' && Number(level)===CASTLE_FLAGSHIP_ID && isLocalCastleTrial(level) ? mode : mode === 'survival' || mode === 'labyrinth' ? mode : 'campaign',
    level: Math.max(1, Number(level) || 1),
    difficulty: typeof difficulty === 'string' ? difficulty : 'normal',
    maxPlayers: lobbySeatLimit(level, mode),
    protocolVersion: LOBBY_PROTOCOL_VERSION,
    clientVersion: CLIENT_VERSION,
    seats: [{
      id, name: shareName(hostName), hero: shareHero(hero), host: true, ready: true,
      unlockedLevel: shareUnlocked(unlockedLevel), joinedAt: at,
    }],
  };
}

// The invite still has a compact list of humans. In an opposing pair
// the second human fights on East with their own computer partner.
export function shareOpponents(room) {
  return room?.custom === true && room.level === CONQUEST_ID && room.opponents === true;
}

export function setShareOpponents(room, opponents, now) {
  if (typeof opponents !== 'boolean' || room?.custom !== true || room.level !== CONQUEST_ID || room.started || room.closed
    || room.seats.length > 2 || opponents === shareOpponents(room)) return room;
  // Switching back to the previous arrangement must not resurrect an old
  // Ready vote still in flight from that arrangement.
  return clearGuestReady({
    ...room, opponents, maxPlayers: opponents ? 2 : lobbySeatLimit(room.level, room.mode),
  }, now);
}

export function publicShareLobby(lobby) {
  return {
    v: 1,
    code: lobby.code,
    hostId: lobby.hostId,
    hostName: lobby.hostName,
    createdAt: lobby.createdAt,
    expiresAt: lobby.expiresAt,
    seenAt: lobby.seenAt,
    started: !!lobby.started,
    closed: !!lobby.closed,
    custom: lobby.custom === true,
    cancelledStart: lobby.cancelledStart || null,
    mode: lobby.mode,
    level: lobby.level,
    difficulty: lobby.difficulty,
    maxPlayers: shareOpponents(lobby) ? 2 : lobbySeatLimit(lobby.level, lobby.mode),
    ...(shareOpponents(lobby) ? { opponents: true } : {}),
    ...(lobby.hostSlots ? { hostSlots: normalizeHostSlots(lobby.hostSlots, lobbySeatLimit(lobby.level, lobby.mode), shareLobbyPositions(lobby)) } : {}),
    protocolVersion: Number(lobby.protocolVersion) || 0,
    clientVersion: String(lobby.clientVersion || ''),
    seats: (lobby.seats || []).map((seat) => ({
      id: seat.id,
      ...(seat.position ? { position: seat.position } : {}),
      ...(seat.readyEpoch ? { readyEpoch: seat.readyEpoch } : {}),
      name: shareName(seat.name),
      hero: shareHero(seat.hero),
      host: !!seat.host,
      ready: !!seat.host || !!seat.ready,
      linked: !!seat.linked,
      session: String(seat.session || ''),
      transport: seat.transport === 'relay' || seat.transport === 'webrtc' ? seat.transport : '',
      unlockedLevel: shareUnlocked(seat.unlockedLevel),
      joinedAt: Number(seat.joinedAt) || lobby.createdAt || 0,
    })),
  };
}

export function shareUnlocked(value) {
  const level = Math.floor(Number(value));
  return Number.isFinite(level) && level >= 1 && level < 1000000 ? level : 1;
}

// The lobby and the joining client must be this build. A missing claim is a
// heartbeat, not a new seat. A claim without both versions is an old tab.
export function shareClientMatch(lobby, guest = {}) {
  const lobbyOk = Number(lobby?.protocolVersion) === LOBBY_PROTOCOL_VERSION
    && String(lobby?.clientVersion || '') === CLIENT_VERSION;
  if (!lobbyOk) return { ok: false, reason: 'incompatible' };
  if (!guest.claim) return { ok: true };
  const guestOk = Number(guest.protocolVersion) === LOBBY_PROTOCOL_VERSION
    && String(guest.clientVersion || '') === CLIENT_VERSION;
  return guestOk ? { ok: true } : { ok: false, reason: 'incompatible' };
}

export function shareBlockers(lobby) {
  // Match public custom rooms. An invite still needs every player connected
  // and Ready, but custom scenario IDs are not campaign unlock requirements.
  if (lobby?.custom === true || isLocalCastleTrial(lobby?.level) || (lobby?.mode || 'campaign') !== 'campaign') return [];
  const level = Math.max(1, Math.floor(Number(lobby?.level) || 1));
  return (lobby?.seats || [])
    .filter((seat) => shareUnlocked(seat.unlockedLevel) < level)
    .map((seat) => ({ id: seat.id, name: seat.name, unlockedLevel: shareUnlocked(seat.unlockedLevel) }));
}

export function shareLaunchReady(lobby, openIds = new Set()) {
  const guests = (lobby?.seats || []).filter((seat) => !seat.host);
  const connectingSeats = guests.filter((seat) => !openIds.has(seat.id));
  const notReady = guests.filter((seat) => openIds.has(seat.id) && !seat.ready);
  const waiting = guests.filter((seat) => !seat.ready || !openIds.has(seat.id));
  const blockers = shareBlockers(lobby);
  return {
    ready: waiting.length === 0 && blockers.length === 0 && (!shareOpponents(lobby) || guests.length === 1),
    waiting,
    blockers,
    connectingSeats,
    notReady,
    connecting: connectingSeats.length > 0,
  };
}

export function shareStartLabel(players, gate, soloCopy = '▶  START — TAKE THE PLANET') {
  const list = players || [];
  if (gate?.blockers?.length) {
    return `WAITING FOR ${gate.blockers.map((seat) => seat.name).join(', ')} — MISSION LOCKED`;
  }
  if (gate?.connectingSeats?.length) {
    return `WAITING FOR ${gate.connectingSeats.map((seat) => seat.name).join(', ')} TO CONNECT`;
  }
  if (gate?.notReady?.length) {
    return `WAITING FOR ${gate.notReady.map((seat) => seat.name).join(', ')} TO READY`;
  }
  if (list.length > 1) return `▶  START — ${list.length} HEROES`;
  return soloCopy;
}

// `receivedAt` is when THIS client last heard the host. `hostPresent` is the
// server presence bit. Without either, fall back to the lobby timestamp,
// which is only meaningful on the host's own clock.
export function hostStillHere(lobby, now, { receivedAt = null, hostPresent = false } = {}) {
  if (!lobby || lobby.closed) return false;
  if (lobby.started) return true;
  if (hostPresent) return true;
  const basis = receivedAt == null ? Number(lobby.seenAt || 0) : Number(receivedAt);
  if (!basis) return false;
  return Number(now) - basis <= SHARE_STALE_MS;
}

// Drop guests the host has not heard from. joinedAt is that clock: a heartbeat
// (`here`) or any later signal refreshes it. WebRTC can take longer than the
// grace on a shared NAT, and deleting the seat also destroys the handshake,
// so a live friend must not be removed just because the data channel is still
// opening. Presence, when it names real ids, reaps an absent seat sooner.
export function reapStaleSeats(lobby, now, {
  openIds = new Set(),
  presentIds = null,
  graceMs = SHARE_CONNECT_GRACE_MS,
  absentMs = SHARE_ABSENT_MS,
} = {}) {
  if (!lobby || lobby.started) return { lobby, dropped: [] };
  const at = Number(now) || 0;
  const dropped = [];
  const seats = (lobby.seats || []).filter((seat) => {
    if (seat.host) return true;
    const since = Number(seat.joinedAt || lobby.createdAt || 0);
    const age = at - since;
    const absent = presentIds ? !presentIds.has(seat.id) : false;
    if (absent && age >= absentMs) { dropped.push(seat); return false; }
    if (openIds.has(seat.id)) return true;
    if (age >= graceMs) { dropped.push(seat); return false; }
    return true;
  });
  if (!dropped.length) return { lobby, dropped };
  return { lobby: withShareSeats(lobby, seats, at), dropped };
}

export function touchSeatActivity(lobby, id, now) {
  if (!lobby?.seats?.some((seat) => seat.id === id)) return lobby;
  return touchLobby({
    ...lobby,
    seats: lobby.seats.map((seat) => (seat.id === id ? { ...seat, joinedAt: Number(now) || seat.joinedAt } : seat)),
  }, now);
}

export function seatDisplayName({ accountName = '', username = '', founderName = '', profileName = '' } = {}) {
  return shareName(accountName || username || founderName || profileName);
}

// A joiner who never chose a name gets Guest plus their own id. Vanguard is
// the automatic founder, not a name anyone picked. The host's name is never
// reused, or the blocker line reads as two copies of the host.
const UNNAMED_JOINER = new Set(['', 'commander', 'vanguard']);
export function shareGuestName({ name = '', id = '', hostName = '' } = {}) {
  const clean = String(name || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 24);
  const host = String(hostName || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 24);
  const tail = (String(id || '').replace(/[^0-9a-z]/gi, '').slice(-4) || '0000').toUpperCase();
  const unnamed = !clean || UNNAMED_JOINER.has(clean.toLowerCase());
  if (unnamed || (host && clean.toLowerCase() === host.toLowerCase())) return `Guest ${tail}`;
  return clean;
}

// The seat label and START share this. Connected means the chosen transport
// has carried a message both ways. A seat that is only present is still connecting.
export function shareSeatState(seat) {
  const linked = !!seat?.host || !!seat?.linked;
  return {
    state: linked ? 'connected' : 'connecting',
    ready: !!seat?.host || !!seat?.ready,
  };
}

// Lobby positions can have gaps. Lockstep indices stay compact.
export function shareLobbyPositions(lobby) {
  return (lobby?.seats || []).map((seat, index) => seat.position ?? index + 1);
}

function seatNumber(lobby, id) {
  const index = lobby.seats.findIndex((seat) => seat.id === id);
  return index < 0 ? 0 : index + 1;
}

// Decide whether `guest` may take a seat. Does not mutate the lobby.
export function admitGuest(lobby, guest, now, liveness = {}) {
  if (!lobby || !CODE_RE.test(lobby.code) || !guest) return { ok: false, reason: 'invalid' };
  const id = shareId(guest.id);
  if (!id || id === lobby.hostId) return { ok: false, reason: 'invalid' };
  if (lobby.closed) return { ok: false, reason: 'host_left' };
  const at = Number(now) || 0;
  const seated = lobby.seats.find((seat) => seat.id === id && !seat.host);
  if (!lobby.started && !hostStillHere(lobby, at, liveness)) return { ok: false, reason: 'host_left' };
  if (!lobby.started && at >= Number(lobby.expiresAt || 0)) return { ok: false, reason: 'expired' };
  // A reload can fetch a newer simulation while the host is still playing.
  // Holding a seat does not make those lockstep versions compatible.
  const versions = shareClientMatch(lobby, guest);
  if (!versions.ok) return versions;
  if (lobby.started) {
    return seated
      ? { ok: true, seat: seatNumber(lobby, id), seated: true, started: true }
      : { ok: false, reason: 'started' };
  }
  if (seated) return { ok: true, seat: seatNumber(lobby, id), rejoining: true };
  if (shareOpponents(lobby) && lobby.seats.length >= 2) return { ok: false, reason: 'full' };
  const limit = lobbySeatLimit(lobby.level, lobby.mode);
  const occupied = shareLobbyPositions(lobby);
  const slots = normalizeHostSlots(lobby.hostSlots, limit, occupied);
  for (let position = 2; position <= limit; position++) {
    if (!occupied.includes(position) && !slots[position]?.type) {
      return { ok: true, seat: lobby.seats.length + 1, position };
    }
  }
  return { ok: false, reason: 'full' };
}

export function touchLobby(lobby, now) {
  return { ...lobby, seenAt: Number(now) || lobby.seenAt };
}

// The field closes gaps in position order. A guest who crossed from
// East to West (or changed lane partner) needs to confirm that assignment.
// Remember the change even if another join immediately fills the gap.
function fieldIndex(seats, id) {
  const positions = seats.map((s,i) => ({ id:s.id, position:s.position ?? i + 1 }));
  return positions.sort((a,b) => a.position - b.position).findIndex(s => s.id === id);
}

function withShareSeats(lobby, seats, now) {
  if (lobby.level === CONQUEST_ID) {
    seats = seats.map(seat => {
      if (seat.host) return seat;
      const before = fieldIndex(lobby.seats, seat.id);
      if (before < 0 || before === fieldIndex(seats, seat.id)) return seat;
      return { ...seat, ready:false, readyEpoch:(seat.readyEpoch || 0) + 1 };
    });
  }
  return touchLobby({ ...lobby, seats }, now);
}

export function shareReadySetup(room, id) {
  const seat = room?.seats?.find(s => s.id === id);
  if (!seat || seat.host) return null;
  // Compare the setup as displayed to the guest, including normalized bot slots.
  const slots = normalizeHostSlots(room.hostSlots, lobbySeatLimit(room.level, room.mode), shareLobbyPositions(room));
  let position = seat.position;
  if (room.level === CONQUEST_ID) {
    const index = fieldIndex(room.seats, id);
    position = index === 1 && shareOpponents(room) ? 2 : index;
  }
  return JSON.stringify([room.mode, room.level, room.difficulty, slots, seat.hero,
    room.createdAt, position, seat.readyEpoch || 0, seat.session || '']);
}

export function applyShareReady(room, message, now) {
  if (!room || room.started || room.closed || typeof message?.ready !== 'boolean'
    || typeof message.setup !== 'string' || message.setup !== shareReadySetup(room, message.from)) return room;
  return setSeatReady(room, message.from, message.ready, now);
}

export function seatGuest(lobby, guest, now) {
  const decision = admitGuest(lobby, guest, now);
  if (!decision.ok || decision.rejoining || decision.seated) return { lobby, ...decision };
  const seats = [...lobby.seats.map((seat, index) => ({ ...seat, position: seat.position ?? index + 1 })), {
    position: decision.position,
    id: shareId(guest.id),
    name: shareName(guest.name),
    hero: shareHero(guest.hero),
    host: false,
    ready: lobby.level !== CONQUEST_ID && !!guest.ready,
    linked: false,
    transport: '',
    unlockedLevel: shareUnlocked(guest.unlockedLevel),
    joinedAt: Number(now) || 0,
  }];
  return { lobby: withShareSeats(lobby, seats, now), ...decision, seat: seats.length };
}

export function withSeatHero(lobby, id, hero, name, now) {
  if (!lobby?.seats?.some((seat) => seat.id === id)) return lobby;
  return touchLobby({
    ...lobby,
    seats: lobby.seats.map((seat) => {
      if (seat.id !== id) return seat;
      const nextHero = shareHero(hero);
      return {
        ...seat,
        hero: nextHero,
        name: name ? shareName(name) : seat.name,
        ready: seat.host ? true : nextHero !== seat.hero ? false : !!seat.ready,
        ...(!seat.host && nextHero !== seat.hero ? { readyEpoch: (seat.readyEpoch || 0) + 1 } : {}),
      };
    }),
  }, now);
}

// Free a seat only before the siege starts. After start the hero fights on.
export function releaseGuest(lobby, id, now) {
  if (!lobby || lobby.started) return lobby;
  return withShareSeats(lobby, lobby.seats.filter((seat) => seat.host || seat.id !== id), now);
}

export function markStarted(lobby, now) {
  return touchLobby({ ...lobby, started: true }, now);
}

export function closeLobby(lobby, now) {
  return touchLobby({ ...lobby, closed: true }, now);
}

export function clearGuestReady(lobby, now) {
  return touchLobby({
    ...lobby,
    // A setup can change and change back before a pending vote arrives.
    seats: (lobby?.seats || []).map(seat => seat.host ? { ...seat, ready: true }
      : { ...seat, ready: false, readyEpoch: (seat.readyEpoch || 0) + 1 }),
  }, now);
}

export function setSeatReady(lobby, id, ready, now) {
  return touchLobby({
    ...lobby,
    seats: (lobby?.seats || []).map((seat) => (seat.id === id && !seat.host ? { ...seat, ready: !!ready } : seat)),
  }, now);
}

export function shareRoster(lobby, selfId) {
  return (lobby?.seats || []).map((seat, index) => {
    const view = shareSeatState(seat);
    return {
      seat: seat.position ?? index + 1,
      id: seat.id,
      name: seat.name,
      hero: seat.hero,
      host: !!seat.host,
      you: seat.id === selfId,
      ready: view.ready,
      unlockedLevel: shareUnlocked(seat.unlockedLevel),
      state: view.state,
    };
  });
}

export function shareFailureCopy(reason) {
  switch (reason) {
    case 'invalid': return 'This invite link is not valid.';
    case 'expired': return 'This invite has expired. Ask the host for a new link.';
    case 'removed': return 'The host removed you from this lobby.';
    case 'full': return 'This siege is full.';
    case 'incompatible': return 'This invite is from a different game version. Refresh both browsers and make a new link.';
    case 'host_left': return 'The host left this siege.';
    case 'started': return 'This siege has already started. Friends join before the host launches, not mid-fight.';
    default: return 'Could not join this siege.';
  }
}
