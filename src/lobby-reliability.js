import { roomMapName } from './custom-map-catalog.js';
import { LANE_DUEL_ID, LANE_TEST_ID } from './lane-test.js';
import { lobbySeatLimit, normalizeHostSlots } from './lobby-computers.js';
import { CASTLE_FLAGSHIP_ID, CONQUEST_ID, isKitHold } from './config.js';
// Pure lobby rules shared by the room browser and the match recovery path.
// Nothing here reads the clock of another machine or the simulation RNG.

export const ROOM_HEARTBEAT_MS = 5000;
export const ROOM_SEAT_GRACE_MS = 25000;
export const REJOIN_GRACE_MS = 90000;
export const DESYNC_RECOVERY_LIMIT = 3;
export const DESYNC_RECOVERY_WINDOW_MS = 60000;

// Public rooms use service metadata, not campaign tickets. Only this authored
// high-numbered scenario is admitted; survey/trial IDs never enter a room.
export function publicRoomMapAllowed(level, mode, custom) {
  const n = Number(level);
  if (!Number.isSafeInteger(n) || n < 1) return false;
  if (n === LANE_DUEL_ID || n === LANE_TEST_ID || n === CONQUEST_ID) return !!custom && mode === 'campaign';
  if (n === CASTLE_FLAGSHIP_ID) return !!custom && (mode === 'campaign' || mode === 'battle-or-ally');
  if (isKitHold(n)) return !!custom && mode === 'survival';
  return n <= 1000000 && ['campaign','survival','labyrinth'].includes(mode);
}

export function roomSetupFromRow(game) {
  const metadata = game?.metadata || {};
  const level = Math.max(1, Number(metadata.level || game?.level || 1) || 1);
  const rawMode = metadata.mode || game?.mode;
  const mode = ['survival','labyrinth','battle-or-ally'].includes(rawMode) ? rawMode : 'campaign';
  return {
    level,
    mode,
    difficulty: game?.difficulty || metadata.difficulty || 'normal',
    // Older hosts left metadata.mapName at its original preview value.
    mapName: roomMapName(level, mode),
    setupRevision: Number(metadata.setupRevision || game?._setupRevision || 0) || 0,
  };
}

// One rule for the selected-room action and the empty-state fallback.
// An in-progress room can still be playable for a returning commander.
export function publicRoomAction(game) {
  if (!game || game.protocol_compatible === false) return null;
  if (game.status === 'in_game' && game.canRejoin) return 'Rejoin';
  if (game.status !== 'open') return null;
  const count = Number(game.players ?? 1), limit = Number(game.max_players ?? 4);
  return Number.isInteger(count) && Number.isInteger(limit) && count >= 0 && count < limit ? 'Join' : null;
}

// The listing card and the room screen both read this object.
export function publicRoomSetup(game) {
  const setup = roomSetupFromRow(game);
  return {
    level: setup.level,
    mode: setup.mode,
    difficulty: setup.difficulty,
    mapName: setup.mapName,
    setupRevision: setup.setupRevision,
  };
}

export function committedSetupPatch(game, fields = {}, revision = 1) {
  const current = roomSetupFromRow(game);
  const mode = fields.mode || current.mode;
  const metadata = {
    ...(game?.metadata || {}),
    level: Math.max(1, Number(fields.level || current.level) || 1),
    mode: ['survival','labyrinth','battle-or-ally'].includes(mode) ? mode : 'campaign',
    setupRevision: Number(revision) || 1,
  };
  if (!publicRoomMapAllowed(metadata.level,metadata.mode,game?.custom || metadata.kind === 'custom')) throw new Error('This map and mode cannot be hosted together.');
  metadata.mapName = roomMapName(metadata.level, metadata.mode);
  if (fields.hostSlots) {
    metadata.hostSlots = normalizeHostSlots(fields.hostSlots, lobbySeatLimit(metadata.level, metadata.mode), game?._players?.map(player => player.seat) || [1]);
  } else if (current.level !== metadata.level || current.mode !== metadata.mode) {
    delete metadata.hostSlots;
  }
  const difficulty = fields.difficulty || current.difficulty || 'normal';
  return {
    metadata,
    difficulty,
    level: metadata.level,
    mode: metadata.mode,
    setupRevision: metadata.setupRevision,
  };
}

// The invite and public lobbies show consecutive human seats in
// Conquest. Reordering database rows alone does not move a player.
export function conquestSeatChanged(previous, current) {
  if (current?.level !== CONQUEST_ID || previous?.level !== CONQUEST_ID || current.status !== 'open') return false;
  const guests = room => (room._players || []).filter(p => p.user_id !== room.host_id)
    .sort((a,b) => a.seat - b.seat);
  const before = guests(previous).map(p => p.user_id);
  return guests(current).some((p,index) => {
    const old = before.indexOf(p.user_id);
    return old !== -1 && old !== index && p.ready;
  });
}

// A slow room read must not paint an older map over a setup the host already
// committed. The higher setupRevision wins.
export function mergeRefreshedRoom(local, remote) {
  if (!remote) return local || null;
  if (!local) return remote;
  const localRev = Number(local?.metadata?.setupRevision || local?._setupRevision || 0) || 0;
  const remoteRev = Number(remote?.metadata?.setupRevision || 0) || 0;
  if (localRev <= remoteRev) return { ...remote, _setupRevision: remoteRev };
  const metadata = {
    ...(remote.metadata || {}),
    ...(local.metadata || {}),
    level: local.level,
    mode: local.mode,
    setupRevision: localRev,
  };
  return {
    ...remote,
    metadata,
    level: local.level,
    mode: local.mode,
    difficulty: local.difficulty,
    mapName: roomMapName(metadata.level, metadata.mode),
    _setupRevision: localRev,
  };
}

// Remember when THIS client observed a seat row change. The mark is the
// server's updated_at when the database has one. Staleness is then measured
// on the host clock from that observation, never from the guest's last_seen_at.
export function noteSeatReceipts(previous, players, now) {
  const next = { ...(previous || {}) };
  const at = Number(now) || 0;
  for (const player of players || []) {
    if (!player?.user_id) continue;
    const mark = String(player.updated_at || player.last_seen_at || player.joined_at || '');
    const prior = next[player.user_id];
    if (!prior || prior.mark !== mark) next[player.user_id] = { mark, at };
  }
  return next;
}

export function staleOpenSeatIds(players, {
  hostId, now, graceMs = ROOM_SEAT_GRACE_MS, inGame = false, connectedIds = [], receipts = null,
} = {}) {
  if (inGame) return [];
  const cutoff = Number(now) - graceMs;
  const connected = new Set(connectedIds || []);
  return (players || [])
    .filter((player) => player && player.user_id && player.user_id !== hostId)
    .filter((player) => {
      if (connected.has(player.user_id)) return false;
      const receipt = receipts ? receipts[player.user_id] : null;
      if (!receipt) return false;
      return Number(receipt.at) < cutoff;
    })
    .map((player) => player.user_id);
}

// What a disconnected share-link guest should do on the next heartbeat.
// `retry` means send another join. The caller repeats that until the data
// channel is open or the grace period ends.
export function shareRejoinStep({ open = false, inMatch = false, lostAt = 0, now = 0, hostAlive = true, armed = false } = {}) {
  if (open) return 'stop';
  if (inMatch) return withinRejoinGrace(lostAt, now) ? 'retry' : 'giveUp';
  if (!armed) return 'idle';
  return hostAlive ? 'retry' : 'hostLeft';
}

export function roomStartLabel({
  compatible = true,
  ready = false,
  pending = 0,
  waiting = [],
  connectionNames = '',
  expectedPlayers = 1,
  blockers = [],
} = {}) {
  if (!compatible) {
    const names = (blockers || []).map((player) => player.name || 'a player').join(', ');
    return `LOCKED — ${names || 'A PLAYER'} HAS NOT UNLOCKED THIS MISSION`;
  }
  if (ready) {
    const count = Math.max(1, Number(expectedPlayers) || 1);
    return `▶  START ROOM — LAUNCH ${count} PLAYER${count === 1 ? '' : 'S'}`;
  }
  if (pending) return `WAITING FOR ${connectionNames || 'A PLAYER'} TO CONNECT`;
  const names = (waiting || []).map((player) => player.display_name || player.name || 'A player').join(', ');
  return `WAITING FOR ${names || 'A PLAYER'} TO READY`;
}

export function desyncRecovery({
  attempts = [],
  now = 0,
  limit = DESYNC_RECOVERY_LIMIT,
  windowMs = DESYNC_RECOVERY_WINDOW_MS,
} = {}) {
  const recent = (attempts || []).filter((stamp) => Number(now) - Number(stamp) < windowMs);
  if (recent.length >= limit) return { action: 'terminal', attempts: recent };
  return { action: 'resync', attempts: [...recent, Number(now) || 0] };
}

export function withinRejoinGrace(since, now, graceMs = REJOIN_GRACE_MS) {
  if (!since) return true;
  return Number(now) - Number(since) <= graceMs;
}
