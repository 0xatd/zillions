// Each movement penalty has its own expiry. The weak tail of a basic
// attack must neither cancel a spell nor keep the spell alive indefinitely.
// Guards still expose slowT / slowMul for movement and display.
export function slowGuard(guard, speed, duration = .6) {
  if (!guard.fieldSlows) {
    guard.fieldSlows = {};
    // A resumed game may have just one timer from the previous format.
    if (guard.slowT > 0) guard.fieldSlows[guard.slowMul] = guard.slowT;
  }
  const timers = guard.fieldSlows;
  timers[speed] = Math.max(timers[speed] || 0, duration);
  guard.slowMul = Math.min(guard.slowT > 0 ? guard.slowMul : 1, speed);
  guard.slowT = Math.max(guard.slowT || 0, duration);
}

// Advance while winding up, attacking or stunned, as we do for rival buffs.
// Return the speed at the start of this step for its movement calculation.
export function tickGuardSlows(guard, dt) {
  const speed = guard.slowMul, timers = guard.fieldSlows;
  guard.slowMul = 1;
  guard.slowT = 0;
  for (const key in timers) {
    timers[key] -= dt;
    if (timers[key] <= 1e-8) {
      delete timers[key];
      continue;
    }
    guard.slowMul = Math.min(guard.slowMul, Number(key));
    guard.slowT = Math.max(guard.slowT, timers[key]);
  }
  if (!guard.slowT) delete guard.fieldSlows;
  return speed;
}
