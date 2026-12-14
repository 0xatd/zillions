import { isPostCenter } from './lane-conquest.js';

// Shift orders are local player intent. Each leg still goes through issue()
// and the same network input, validation, replay and fog as a single click.
// Never move from a renderer timer or place unissued orders in a snapshot.
const MAX_QUEUED = 8;

function follows(hero, cmd) {
  if (hero.orderKind !== cmd.k || hero.raidSeat != null) return false;
  if (cmd.id != null) return hero.orderId === cmd.id;
  return hero.orderId == null && hero.orderX === cmd.x && hero.orderZ === cmd.z;
}

export class HeroRoute {
  constructor() {
    this.pending = [];
    this.clear();
  }

  clear() {
    this.current = null;
    this.pending.length = 0;
    this.seen = false;
  }

  // Called for outgoing player commands only. A sprint key up/down without
  // directional movement must not cancel a Shift queue.
  issued(cmd, time) {
    if (cmd.t === 'horder') {
      if (cmd !== this.current) this.clear();
      if (cmd.rival != null) return;
      this.current = cmd;
      this.seen = false;
      this.sent = time;
    } else if (cmd.t === 'hhalt' || cmd.t === 'cast' || cmd.t === 'focus' || cmd.t === 'dodge'
      || (cmd.t === 'hdir' && (cmd.x || cmd.z))) this.clear();
  }

  append(hero, cmd) {
    if (!this.current || hero.dead || cmd.p !== this.current.p) return 'start';
    const last = this.pending.at(-1) || this.current;
    if (last.k === cmd.k && (last.id != null ? last.id === cmd.id
      : cmd.id == null && last.x === cmd.x && last.z === cmd.z)) return 'repeat';
    if (this.pending.length >= MAX_QUEUED) return 'full';
    this.pending.push(cmd);
    return 'queued';
  }

  next(hero, time, valid) {
    const current = this.current;
    if (!current) return;
    if (!hero || hero.dead || hero.hp <= 0 || time < this.sent) return this.clear();
    if (follows(hero,current)) {
      this.seen = true;
      return;
    }
    if (!this.seen) {
      // Wait for the host to apply this leg. A very short move can finish
      // between two drawn frames, including on a slow device.
      // A shared flag assault can finish at either shoulder of the post.
      const flag = current.k === 'attack' && isPostCenter(current.x, current.z);
      const here = current.id == null && !hero.orderKind
        && Math.hypot(hero.x-current.x,hero.z-current.z) <= (flag ? 1.5 : .5);
      if (!here || time <= this.sent) {
        if (time - this.sent > 2.5) this.clear();
        return;
      }
    }
    if (hero.orderKind || hero.mx || hero.mz) return this.clear();
    while (this.pending.length) {
      const cmd = this.pending.shift();
      if (cmd.id != null && !valid(cmd.id)) continue;
      this.current = cmd;
      this.seen = false;
      this.sent = time;
      return cmd;
    }
    this.clear();
  }
}
