// Several controllers can be connected, but there is one local commander.
// A quiet controller yields to a fresh input. A button held on a spare
// controller cannot take over on release, disconnect, or a second HUD poll.
function engaged(pad) {
  if (Math.hypot(pad.axes?.[0] || 0, pad.axes?.[1] || 0) >= .22) return true;
  for (let i=0; i<16; i++) {
    const b = pad.buttons[i];
    if (b?.pressed || ((i===6 || i===7) && b?.value >= .3)) return true;
  }
  return false;
}

export class PlayerPad {
  constructor() {
    this.previous = [];
    this.owner = null;
  }

  read(pads) {
    // Preserve unlabelled menu layouts when no standard pad is present.
    // A wheel or joystick must not mask a standard controller.
    let fallback;
    for (let i=0; i<(pads?.length || 0); i++) {
      const pad = pads[i];
      if (!pad?.buttons || pad.connected === false) continue;
      if (pad.mapping === 'standard') return this.select(pads);
      fallback ??= pad;
    }
    this.owner = null;
    this.previous.length = 0;
    return fallback ?? null;
  }

  select(pads) {
    let current, pressed, idle;
    const next = [];
    for (let i=0; i<pads.length; i++) {
      const pad = pads[i];
      if (!pad?.buttons || pad.connected === false || pad.mapping !== 'standard') continue;
      const index = pad.index ?? i;
      const prior = this.previous[index];
      const known = prior && prior.id === pad.id;
      const busy = engaged(pad);
      const ready = !busy || !!(known && prior.ready);
      next[index] = { id:pad.id, busy, ready, pad };
      if (!ready) continue; // first seen while held: wait for neutral
      if (index === this.owner && known) current = index;
      if (busy && !prior.busy) pressed ??= index;
      if (!busy) idle ??= index;
    }
    // Keep the final release on the same device as its press. This also
    // prevents a trigger on one pad from casting along another's stick.
    const held = current != null && (next[current].busy || this.previous[current].busy);
    this.owner = held ? current : pressed ?? current ?? idle ?? null;
    this.previous = next;
    return this.owner == null ? null : next[this.owner].pad;
  }
}

const player = new PlayerPad();
export function playerPad() {
  return player.read(navigator.getGamepads?.());
}
