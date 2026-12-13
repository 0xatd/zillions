// Ground-space outline of a directional cast. A wave sweeps a circle from
// its origin to its end. Its two curved caps matter at point-blank range.
export function aimShape(hero, point, ability) {
  const x = point.x - hero.x, z = point.z - hero.z;
  const distance = Math.hypot(x, z);
  if (distance < .001) return null;
  const fan = ability.spell === 'fan';
  const stop = ability.spell === 'stride' || ability.spell === 'tide' || ability.landAtAim;
  const length = stop ? Math.min(distance, ability.range) : ability.range;
  const dx = x / distance, dz = z / distance;
  const outline = [];
  const add = (across, along) => outline.push({
    x:hero.x + dx * along + dz * across, z:hero.z + dz * along - dx * across,
  });
  if (fan) {
    const angle = ability.halfAngle * Math.PI / 180;
    add(0, 0);
    for (let i = -16; i <= 16; i++) {
      const t = angle * i / 16;
      add(Math.sin(t) * length, Math.cos(t) * length);
    }
  } else {
    const r = ability.radius;
    for (let i = 0; i <= 12; i++) {
      const t = i * Math.PI / 12;
      add(-Math.cos(t) * r, length + Math.sin(t) * r);
    }
    for (let i = 0; i <= 12; i++) {
      const t = i * Math.PI / 12;
      add(Math.cos(t) * r, -Math.sin(t) * r);
    }
  }
  return {
    outline, dx, dz,
    center:{ x:hero.x + dx * length / 2, z:hero.z + dz * length / 2 },
    end:{ x:hero.x + dx * length, z:hero.z + dz * length },
  };
}
