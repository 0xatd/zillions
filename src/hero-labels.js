import { heroAbility } from './hero-abilities.js';

// A full bar means a basic attack has committed. A projectile can still be
// travelling when it becomes safe to move. Read the simulation directly so a
// refused order, pause or reconnect cannot advance the indicator on its own.
export function releaseCue(hero) {
  if (!hero.dead) {
    for (const effect of hero.spells?.effects || []) {
      if (!effect.channel || effect.delay <= 0) continue;
      const delay = heroAbility(hero.def, effect.slot)?.delay;
      if (delay > 0) return { phase:'channel', progress:1 - effect.delay / delay };
    }
    if (hero.attack) return { phase:'windup', progress:1 - hero.attack.t / hero.attack.duration };
    if (hero.attackRecovery > 0) return { phase:'released', progress:1 };
  }
  return null;
}

// Lay out the four screen-space nameplates from projected head and foot
// positions. No DOM measurements during battle. Hidden heroes are absent
// from both the list and the obstacles, including during a replay.
export function placeHeroLabels(list, width, hud = []) {
  const placed = [];
  for (const label of list) {
    const { x, y, half, height } = label;
    let lowest = Infinity;
    // Stay close to the head. In a column of soldiers slide to the nearer
    // shoulder before moving further up and away from the original figure.
    const left = x - half, right = x + half;
    function consider(cx, cy) {
      cx = Math.max(half + 2, Math.min(width - half - 2, cx));
      cy = Math.max(height, cy);
      const dx = Math.abs(cx - x), dy = Math.abs(cy - y);
      let score = dx + dy * 1.36;
      if (dx > half + label.radius + 9) score += (dx - half - label.radius) * 8;
      if (score >= lowest) return;
      for (const other of placed) {
        if (Math.abs(cx - other.px) < half + other.half + 3 &&
          cy + 2 > other.py - other.height && cy - height - 2 < other.py) return;
      }
      for (const bar of hud) {
        if (cx + half > bar.left && cx - half < bar.right &&
            cy > bar.top && cy - height < bar.bottom) score += 550;
      }
      for (const other of list) {
        const overlap = half + other.radius - Math.abs(cx - other.x);
        const depth = Math.min(other.foot, cy) - Math.max(other.y, cy - height);
        if (overlap > 0 && depth > 0) score += Math.min(depth, overlap) * 9;
      }
      if (score >= lowest) return;
      lowest = score;
      label.px = Math.round(cx);
      label.py = Math.round(cy);
    }
    consider(x, y);
    if (lowest) {
      for (const obstacle of list) {
        if (obstacle === label || left > obstacle.x + obstacle.radius ||
            right < obstacle.x - obstacle.radius || y < obstacle.y || y - height > obstacle.foot) continue;
        const shift = half + obstacle.radius + 3;
        consider(obstacle.x + shift, y);
        consider(obstacle.x - shift, y);
      }
      for (const other of placed) {
        consider(other.px + half + other.half + 4, y);
        consider(other.px - half - other.half - 4, y);
        consider(x, other.py - other.height - 4);
      }
      // If the controls occupy the space above a hero, tuck the plate
      // under their feet or beside a shoulder. Never cover their face.
      if (lowest >= 500) {
        const low = label.foot + height + 6;
        for (const bar of hud) {
          if (bar.right < left || bar.left > right) continue;
          const below = bar.bottom + height + 4;
          if (below > low + 55 || bar.top > label.foot) continue;
          const side = half + label.radius + 5;
          consider(x, Math.max(below,low));
          for (const sign of [-1,1]) {
            consider(x + sign * side, below);
            consider(x + sign * (half + 4), Math.max(below,low));
          }
        }
        consider(x, low);
        for (const other of placed) {
          const edge = half + other.half + 4;
          consider(other.px + edge, low);
          consider(other.px - edge, low);
          consider(x, Math.max(low,other.py + height + 4));
          for (const bar of hud) {
            const below = bar.bottom + height + 5;
            if (bar.left > right || bar.right < left || below > low + 64) continue;
            consider(x, Math.max(below,other.py + height + 4));
            consider(other.px + edge, Math.max(below, low));
            consider(other.px - edge, Math.max(below, low));
          }
        }
      }
      // Narrow screens and the top edge can leave no clear seat above.
      if (lowest === Infinity) {
        const bottom = Math.max(...placed.map(p => p.py));
        consider(x, bottom + height + 3);
      }
    }
    placed.push(label);
  }
}
