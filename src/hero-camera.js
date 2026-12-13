import { edgePanDelta } from './pointer-lock.js';

// On a small field, opponents routinely run into the scrolling margin.
// Give a flick just long enough to become an order. A click or explicit
// recenter anchors the pointer until it moves away from that spot.
export class HeroCameraEdge {
  constructor() {
    this.reset();
  }
  reset() {
    this.entry = null;
    this.anchor = null;
  }
  commit(pointer) {
    this.entry = null;
    this.anchor = pointer?.in ? { x:pointer.x, y:pointer.y } : null;
  }
  pan(pointer, width, height, now) {
    const delta = edgePanDelta(pointer.x,pointer.y,width,height);
    if (!delta.panX && !delta.panZ) {
      this.reset();
      return delta;
    }
    const hold = { panX:0, panZ:0 };
    if (this.anchor) {
      if (Math.hypot(pointer.x - this.anchor.x,pointer.y - this.anchor.y) < 9) return hold;
      this.anchor = null;
    }
    const x = Math.sign(delta.panX), z = Math.sign(delta.panZ);
    if (!this.entry || x !== this.entry.x || z !== this.entry.z) this.entry = {x,z,now};
    return now-this.entry.now >= 125 ? delta : hold;
  }
}
