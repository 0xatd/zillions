// Lay out the four screen-space nameplates from projected head and foot
// positions. No DOM measurements during battle. Hidden heroes are absent
// from both the list and the obstacles, including during a replay.
export function placeHeroLabels(list, width) {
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
      if (score >= lowest) return;
      for (const other of placed) {
        if (Math.abs(cx - other.px) < half + other.half + 3 &&
          cy + 2 > other.py - other.height && cy - height - 2 < other.py) return;
      }
      for (const other of list) {
        if (other === label) continue;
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
      // Narrow screens and the top edge can leave no clear seat above.
      if (lowest === Infinity) {
        const bottom = Math.max(...placed.map(p => p.py));
        consider(x, bottom + height + 3);
      }
    }
    placed.push(label);
  }
}
