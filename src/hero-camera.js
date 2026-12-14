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

// Keep the ground under a manual reticle steady as the hero finishes a
// short move. Close the gap at walking pace after the cast, so the whole
// screen doesn't jump out from under an immediate second click. Retain
// only the distance actually used, never a fixed delay on the next move.
export function stepAimPan(dx, dz, distance, aspect, aiming, dt, previous = 0) {
  const limit = Math.min(3.2, .105 * distance * Math.min(1,aspect));
  const drift = Math.hypot(dx,dz);
  const margin = Math.min(drift, limit, aiming ? limit : Math.max(0,previous - 5 * dt));
  return { margin, gain: drift > 0 ? 1 - margin / drift : 0 };
}

// In portrait the lower deck and its upgrade prompt consume the bottom
// 280 px. Keep the focus above that deck even at 320 × 568. Apply a lens
// shift so the map plane, pointer rays and projected labels agree. Do not
// move the field when a prompt opens or while the player is aiming.
export function frameConquest(camera, width, height, active) {
  const raised = active && width <= 760 && height > 500;
  const view = camera.view;
  if (!raised) {
    if (view?.enabled) camera.clearViewOffset();
    return;
  }
  const lift = Math.min(64, Math.round(height * .11));
  if (!view?.enabled || view.width !== width || view.height !== height || view.offsetY !== lift)
    camera.setViewOffset(width,height,0,lift,width,height);
}

// Keep a recent retreat and its countershot together on narrow displays.
// Use only the caster's own visible ground marks. Never track a target
// through the shroud or override a deliberate pan, look or camera lock.
export function rainFraming(hero, flank, distance, aspect) {
  if (hero.key !== 'sniper' || hero.moving || hero.mx || hero.mz || hero.dodgeT > 0) return flank;
  const fields = hero.spells?.effects;
  if (!fields?.some(e => e.key === 'windstep' || (e.key === 'assassinate' && e.channel))) return flank;
  const rain = fields.findLast(e => e.key === 'shrapnel');
  if (!rain) return flank;
  const reach = distance * aspect * .202; // 38% of the view with a 30° lens
  const dx = rain.x - hero.x;
  if (Math.abs(dx - flank) <= reach || Math.abs(dx) > 2*reach + 2) return flank;
  return Math.sign(dx) * Math.min(reach, Math.abs(dx)-reach);
}
