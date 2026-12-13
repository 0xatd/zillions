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
    const obscured = 2500;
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
            cy > bar.top && cy - height < bar.bottom) score += obscured;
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
      // The minimap, a wrapped call and three other labels may all meet
      // in the same corner. Only search adjacent edges when a normal
      // shoulder position is blocked or would be far from the figure.
      if (lowest > 135) {
        const shoulder = half + label.radius + 5;
        const under = label.foot + height + 6;
        const columns = [x, x - shoulder, x + shoulder, width - half - 2, half + 2];
        const rows = [y, under];
        for (const bar of hud) {
          if (bar.bottom < y - height * 2 || bar.top > under + 80) continue;
          columns.push(bar.left - half - 4, bar.right + half + 4);
          rows.push(bar.top - 4, bar.bottom + height + 4);
        }
        for (const other of placed) {
          const edge = half + other.half + 4;
          columns.push(other.px - edge, other.px + edge);
          rows.push(other.py - other.height - 4, other.py + height + 4);
        }
        for (const cx of columns) {
          if (Math.abs(cx - x) > half * 3.5) continue;
          for (const cy of rows) {
            if (cy >= y - height * 3 && cy <= under + 115) consider(cx,cy);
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
