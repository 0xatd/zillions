// Experimental private Custom Games invites only. The host keeps the actual
// Game. A guest rebuilds a presentation copy from independently usable saves.
// No predicted movement, interpolation or guest RNG enters the host log.
import { Game } from './game.js';
import { SIM_DT } from './config.js';
import { spellMoveSpeed } from './hero-spells.js';
import { guestCommand } from './multiplayer-command.js';

// A repeated procedural city build would grade the same terrain every
// snapshot. Keep its mounted layout. The normal restore fills in plot state,
// occupancy, buildings, heroes and targets from the host, even on a cache hit.
function guestView(game) {
  return class GuestView extends Game {
    _sitePlots(site, ...rest) {
      if (this.commanderBases || this.soloCastleExpansion || site !== game.site) return super._sitePlots(site, ...rest);
      return game.plots.map(plot => ({ ...plot }));
    }

    _buildLaneSystems(site) {
      if (this.commanderBases || this.soloCastleExpansion || this.site !== game.site) return super._buildLaneSystems(site);
      this.laneGraph = game.laneGraph;
      this.cityGi = game.cityGi;
      for (const type of ['nodes', 'nests']) this[type].forEach((entry, i) => {
        entry.gi = game[type][i].gi;
        entry.offMap = game[type][i].offMap;
      });
    }

    // Only AI uses the whole-map swarm and squad distance fields. Prediction
    // still uses fresh occupancy, gates, ramps and the game's collision rules.
    _updateFlow() {
      this._computeEnclosure();
      this.flowDirty = false;
    }
  };
}

export const SNAPSHOT_TICKS = 6; // 5 Hz on the 30 Hz simulation clock
const INTERVAL = SNAPSHOT_TICKS * SIM_DT * 1000;
const PART = 10000; // stay inside a single 12k share-relay envelope
const MAX_PARTS = 128;
const MAX_INPUTS = 64;

export function snapshotsEnabled() {
  try {
    return sessionStorage.getItem('zillions.hostSnapshots') === '1'
      && typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';
  } catch { return false; }
}

export function selectSnapshotMode(lobby, seats, capabilities, sessions, count) {
  return snapshotsEnabled() && lobby?.custom && !lobby.started && count >= 1 && count <= 3
    && seats.every(({ id }) => sessions?.get(id) && capabilities?.get(id) === sessions.get(id));
}

// The relay can drop, duplicate and reorder fragments. A lost frame never
// blocks a newer one. Compress once per frame, independent of guest count.
async function encode(json) {
  const stream = new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  const text = btoa(binary), parts = [];
  for (let i = 0; i < text.length; i += PART) parts.push(text.slice(i, i + PART));
  return parts;
}

async function decode(text) {
  const bytes = Uint8Array.from(atob(text), c => c.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let json = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return JSON.parse(json + decoder.decode());
    json += decoder.decode(value, { stream: true });
    if (json.length > 8_000_000) {
      await reader.cancel();
      throw new Error('Oversized battlefield snapshot');
    }
  }
}

export class SnapshotHost {
  constructor(epoch, count) {
    this.seats = Array.from({ length: count }, () => ({ epoch, ack: 0, queue: new Map() }));
    this.events = [];
    this.messages = [];
    this.metrics = { published: 0, skipped: 0, bytes: 0, captureMs: 0, compressionMs: 0 };
  }

  // A replacement connection starts a new input sequence. Delayed commands
  // from the retired tab can never operate its replacement's hero.
  attach(index) {
    const seat = this.seats[index];
    seat.epoch = crypto.randomUUID();
    seat.ack = 0;
    seat.queue.clear();
    seat.stop = true;
    return this.cursor(index);
  }

  cursor(index) {
    const { epoch, ack } = this.seats[index];
    return { epoch, ack };
  }

  receive(index, packet, game) {
    const seat = this.seats[index];
    if (!seat || packet.epoch !== seat.epoch) return;
    if (packet.t === 'worldDone' && this.finalFrame != null && packet.frame === this.finalFrame) {
      seat.done = true;
      if (this.seats.every(s => s.done)) this.resendResult = null;
      return;
    }
    if (!Array.isArray(packet.inputs)) return;
    for (const input of packet.inputs.slice(0, MAX_INPUTS)) {
      const n = input?.n;
      if (!Number.isSafeInteger(n) || n <= seat.ack || n > seat.ack + MAX_INPUTS || seat.queue.has(n)) continue;
      // A rejected command still consumes its sequence number.
      seat.queue.set(n, guestCommand(input.c, index + 1, game.heroes.length, game));
    }
  }

  step(game, commands) {
    const eventStart = game.events.length, messageStart = game.messages.length;
    for (const command of commands) game.exec(command);
    for (const [index, seat] of this.seats.entries()) {
      if (seat.stop) {
        seat.stop = false;
        const hero = game.heroes[index + 1];
        if (hero.mx || hero.mz || hero.sprint) game.exec({ t: 'hdir', p: index + 1, x: 0, z: 0, s: false });
      }
      while (seat.queue.has(seat.ack + 1)) {
        const command = seat.queue.get(++seat.ack);
        seat.queue.delete(seat.ack);
        if (command) game.exec(command);
      }
    }
    game.update(SIM_DT);
    this.events.push(...game.events.slice(eventStart));
    this.messages.push(...game.messages.slice(messageStart));
  }

  async publish(game, frame, peers) {
    // Keep at most one compression job alive. Ordinary backlogged captures
    // can be skipped. A terminal frame must wait for the encoder and retry.
    if (this.encoding) {
      if (!game.over) { this.metrics.skipped++; return; }
      await this.encoding.catch(() => {});
    }
    const events = this.events.splice(0), messages = this.messages.splice(0);
    if (!peers.length) return;
    const start = performance.now();
    const recipients = this.seats.map((seat, i) => ({ peer: peers[i], ...this.cursor(i) }));
    const result = game.over ? { won: game.won, defeatCause: game.defeatCause, questResults: game.questResults } : null;
    const saved = JSON.stringify({ snap: game.snapshot(), events, messages, result });
    const captured = performance.now();
    this.metrics.captureMs += captured - start;
    this.encoding = encode(saved);
    let parts;
    try { parts = await this.encoding; }
    finally { this.encoding = null; }
    this.metrics.compressionMs += performance.now() - captured;
    if (!parts.length || parts.length > MAX_PARTS) throw new Error('Oversized battlefield snapshot');
    if (result) this.finalFrame = frame;
    this.metrics.published++;
    const send = only => {
      for (const [index, { peer, epoch, ack }] of recipients.entries()) {
        if (only != null && index !== only) continue;
        const seat = this.seats[index];
        if (seat.epoch !== epoch || seat.done || !peer?.open || peer.ch?.bufferedAmount > 256000) continue;
        try {
          parts.forEach((data, i) => {
            const header = { t: 'world', epoch, frame, ack, i, count: parts.length };
            peer.send({ ...header, data });
            this.metrics.bytes += JSON.stringify(header).length + data.length + 10;
          });
        } catch { /* a closing data channel must not stall another seat */ }
      }
    };
    send();
    // No next periodic snapshot follows a result. Repeat this exact frame
    // so the recipient can fill missing fragments without replaying effects.
    if (result) {
      this.resendResult = send;
      for (const ms of [300, 800, 1600, 3200]) setTimeout(() => this.resendResult?.(), ms);
    }
  }
}

// Use the game's collision and sliding rules for direct movement. Orders,
// damage, spells, cooldowns and purchases are exclusively host decisions.
function move(game, hero, elapsed) {
  if (hero.dead || hero.dodgeT > 0 || (!hero.mx && !hero.mz)) return;
  const length = Math.hypot(hero.mx, hero.mz);
  const speed = spellMoveSpeed(hero) * hero.def.speed * (1 + .025 * (hero.level - 1)) * (1 + hero.mods.speed)
    * (hero.sprint && hero.hp >= hero.maxHp - .5 ? 1.5 : 1)
    * (hero.weaveT > 0 ? hero.def.ability.speed || 1.5 : 1);
  for (let t = elapsed / 1000; t > 0; t -= SIM_DT) {
    hero.moving = game._moveActor(hero, hero.mx / length, hero.mz / length, speed, Math.min(t, SIM_DT));
  }
  hero.facing = Math.atan2(hero.mx, hero.mz);
}

export class SnapshotGuest {
  constructor(player, { epoch, ack = 0 }, frame = 0) {
    this.player = player;
    this.epoch = epoch;
    this.frame = frame;
    this.sequence = ack;
    this.pending = [];
    this.fragments = new Map();
    this.tracks = [];
    this.lastSend = -Infinity;
    this.applied = 0;
    this.metrics = { decodeMs: 0, restoreMs: 0, rejected: 0 };
  }

  issue(c, now, peer) {
    if (this.pending.length >= MAX_INPUTS) {
      // Direction changes are edge-triggered. A lost release would keep
      // moving forever. Never rewrite an already transmitted sequence.
      if (c.t === 'hdir') this.deferredDirection = { c, at: now };
      return;
    }
    this.pending.push({ n: ++this.sequence, c, at: now });
    this.flush(now, peer);
  }

  flush(now, peer) {
    if (!peer?.open || !this.pending.length) return;
    this.lastSend = now;
    peer.send({ t: 'input', epoch: this.epoch, inputs: this.pending.map(({ n, c }) => ({ n, c })) });
  }

  async receive({ epoch, frame, ack, i, count, data }) {
    if (epoch !== this.epoch || !Number.isSafeInteger(frame) || frame <= this.frame
      || !Number.isSafeInteger(ack) || ack < 0 || ack > this.sequence
      || !Number.isInteger(count) || count < 1 || count > MAX_PARTS
      || !Number.isInteger(i) || i < 0 || i >= count || typeof data !== 'string' || data.length > PART) return;
    let box = this.fragments.get(frame);
    if (!box) {
      if (this.fragments.size >= 4) this.fragments.delete(this.fragments.keys().next().value);
      box = { parts: new Array(count), received: 0, ack };
      this.fragments.set(frame, box);
    }
    if (box.parts.length !== count || box.ack !== ack || box.parts[i] !== undefined) return;
    box.parts[i] = data;
    if (++box.received !== count) return;
    try {
      const start = performance.now();
      const body = await decode(box.parts.join(''));
      this.metrics.decodeMs += performance.now() - start;
      this.queue({ ...body, frame, ack });
    } catch { this.metrics.rejected++; }
  }

  // In-session recovery shares the same outstanding input log. Never roll
  // the sender sequence back to the host's last acknowledged command.
  queue(body) {
    if (body.frame > this.frame && body.frame > (this.latest?.frame ?? 0)
      && Number.isSafeInteger(body.ack) && body.ack >= 0 && body.ack <= this.sequence) this.latest = body;
  }

  restore(game, now) {
    const { frame, ack, snap, result, events, messages } = this.latest;
    this.latest = null;
    if (snap?.seed !== game.map.seed || snap.level !== game.levelId || snap.mode !== game.mode
      || !Array.isArray(snap.heroKeys) || snap.heroKeys.join() !== game.heroKeys.join()
      || !Array.isArray(events) || !Array.isArray(messages)) return game;
    this.View ??= guestView(game);
    const next = new this.View(game.map, snap.diff, snap.heroKeys, snap, snap.level, snap.mode);
    // Founding changes terrain and plaza meshes. A lost effects packet must
    // not hide that transition on a later snapshot.
    const sites = next.commanderBases || [next];
    for (const [player, base] of sites.entries()) {
      const old = game.commanderBases?.[player] ?? game;
      const site = game.map.sites[base.site];
      if (site && old.site !== base.site && !events.some(e => e.type === 'founded' && e.site === base.site)) {
        events.push({ type: 'founded', site: base.site, player, x: site.x, z: site.z });
      }
    }
    if (result && !events.some(e => e.type === 'victory' || e.type === 'defeat')) {
      events.push({ type: result.won ? 'victory' : 'defeat' });
    }
    next.events = game.events.concat(events);
    next.messages = game.messages.concat(messages).slice(-64);
    if (result) Object.assign(next, { over: true, won: !!result.won, defeatCause: result.defeatCause, questResults: result.questResults });
    this.pending = this.pending.filter(input => input.n > ack);
    if (this.deferredDirection && this.pending.length < MAX_INPUTS && !next.over) {
      this.pending.push({ n: ++this.sequence, ...this.deferredDirection });
      this.deferredDirection = null;
      this.lastSend = -Infinity;
    }
    this.frame = frame;
    this.receivedAt = now;
    this.applied++;
    this.tracks = [];
    if (next.over) return Object.assign(game, next);

    const hero = next.heroes[this.player];
    this.correction = Math.hypot(hero.x - game.heroes[this.player].x, hero.z - game.heroes[this.player].z);
    // Reapply only unacknowledged local directions on top of the corrected
    // hero, including a release that may still be crossing the network.
    let cursor = Math.max(this.pending[0]?.at ?? now, now - INTERVAL);
    for (const { c, at } of this.pending) {
      move(next, hero, Math.max(0, at - cursor));
      cursor = Math.max(cursor, at);
      if (c.t === 'hdir') next.exec(c, { record: false });
    }
    move(next, hero, now - cursor);
    const before = new Map([...game.units, ...game.zombies].map(actor => [actor.id, actor]));
    for (const actor of [...next.units, ...next.zombies]) {
      const origin = before.get(actor.id);
      if (!origin || actor === hero || actor.dead || origin.dead || Math.hypot(origin.x - actor.x, origin.z - actor.z) > 6) continue;
      this.tracks.push({ actor, x: origin.x, z: origin.z, dx: actor.x - origin.x, dz: actor.z - origin.z });
    }
    // Keep the Game identity used by HUD commands, selection and the fog
    // viewer. Replace its complete actor graph only after restore succeeds.
    return Object.assign(game, next);
  }

  advance(game, now, peer) {
    if (now - this.lastSend >= 120) this.flush(now, peer);
    if (this.latest) {
      const start = performance.now();
      try { game = this.restore(game, now); }
      catch { this.latest = null; this.metrics.rejected++; }
      this.metrics.restoreMs += performance.now() - start;
      if (game.over) peer?.send({ t: 'worldDone', epoch: this.epoch, frame: this.frame });
    } else if (this.receivedAt != null && now - Math.max(this.receivedAt, this.pending.at(-1)?.at ?? 0) <= 2 * INTERVAL) {
      const hero = game.heroes[this.player];
      const direction = this.deferredDirection ?? this.pending.findLast(input => input.c.t === 'hdir');
      if (direction) game.exec(direction.c, { record: false });
      move(game, hero, Math.min(100, now - this.lastAdvance));
    }
    this.lastAdvance = now;
    const blend = Math.min(1, (now - this.receivedAt) / INTERVAL);
    for (const { actor, x, z, dx, dz } of this.tracks) {
      actor.x = x + dx * blend;
      actor.z = z + dz * blend;
    }
    return game;
  }
}
