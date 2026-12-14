import { clamp } from './utils.js';

const TAU = Math.PI * 2;
const FOOT_PLANT = .58;
const restPose = new WeakMap();

const damp = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));
const angleDelta = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

function foot(phase, amount, motion, forward) {
  // Keep the support foot low and sweep the free foot under the torso
  // before contact. A planted phase lasts longer than the swing.
  const planted = phase < FOOT_PLANT;
  const swing = planted ? 0 : (phase - FOOT_PLANT) / (1 - FOOT_PLANT);
  const stride = planted ? 1 - 2 * phase / FOOT_PLANT : -Math.cos(swing * Math.PI);
  const lift = Math.sin(Math.PI * swing) ** 1.35;
  const pitch = -stride * amount * .52 * forward;
  return {
    pitch,
    lift: lift * amount * .135 * motion - (1 - Math.cos(pitch)) * .45,
    planted,
  };
}

// The gait belongs to one displayed model. Drive its phase from confirmed
// travel, not wall time or keypresses, so stops, stalls and pause cannot walk
// the figure in place. Between fixed sim ticks, ease toward the new phase.
export function advanceHeroLocomotion(state, unit, dt, { aim = false, reduced = false, strideLength } = {}) {
  const desired = Number.isFinite(unit.facing) ? unit.facing : 0;
  if (!state) state = {
    x: unit.x, z: unit.z, pending: 0, phase: .07, yaw: desired, blend: 0, pace: 0, sampleTime: 0, bank: 0,
  };
  dt = clamp(dt, 0, .08);
  const dx = unit.x - state.x, dz = unit.z - state.z;
  const traveled = Math.hypot(dx, dz);
  state.x = unit.x;
  state.z = unit.z;
  state.sampleTime += dt;
  const moving = !!unit.moving && !unit.dead;
  const nominal = Math.max(2, unit.def?.speed || 4);
  const warp = traveled > Math.max(1.6, nominal * .32);
  if (warp || unit.dead) {
    state.pending = state.blend = state.pace = state.bank = 0;
    state.yaw = desired;
    state.sampleTime = 0;
  } else if (moving && traveled > 1e-4) {
    const sample = Math.max(strideLength ? 1 / 120 : 1 / 45, state.sampleTime);
    const speed = Math.min(nominal * 1.6, traveled / sample);
    state.pace = damp(state.pace, speed / nominal, 18, sample);
    state.sampleTime = 0;
    // A captain's model supplies the distance covered in one cycle.
    // Shorten the cycle with the reach of the legs under a slow.
    const cycle = strideLength ? strideLength * clamp(state.pace * 1.2, .32, 1) : 2.20 + .28 * state.pace;
    state.pending += traveled / cycle;
  }
  if (!moving || state.sampleTime > .095) state.pace = damp(state.pace, 0, 18, dt);
  const step = state.pending * (1 - Math.exp(-(moving ? 27 : 19) * dt));
  state.phase = (state.phase + step) % 1;
  state.pending -= step;
  const drive = moving ? clamp(state.pace * 1.2, 0, 1) : 0;
  state.blend = damp(state.blend, drive, moving ? 13 : aim ? 27 : 17, dt);

  const turn = angleDelta(state.yaw, desired);
  if (aim || reduced) state.yaw = desired;
  else state.yaw += turn * (1 - Math.exp(-(moving ? 13 : 22) * dt));
  state.bank = damp(state.bank, moving && !aim ? clamp(turn * .16, -.20, .20) : 0, 13, dt);

  const motion = reduced ? .48 : 1;
  const amount = state.blend * (.62 + Math.min(1.25, state.pace) * .28) * motion;
  const forward = Math.cos(angleDelta(state.yaw, desired));
  const phase = state.phase * TAU;
  state.legs = {
    left: foot(state.phase, amount, motion, forward),
    right: foot((state.phase + .5) % 1, amount, motion, forward),
  };
  state.pose = {
    x: Math.sin(phase) * amount * .045,
    y: -amount * .032 + Math.sin(phase * 2 - .2) * amount * .042,
    pitch: amount * (.10 + state.pace * .042),
    roll: Math.sin(phase) * amount * .063 - state.bank * motion,
    stride: Math.sin(phase) * amount * .54,
  };
  return state;
}

// Changing orders clears the simulation's attack immediately. Let the arms
// lower out of the last draw without advancing toward a false release. Once
// a strike has landed, finish the actual follow-through over the new stride.
export function advanceAttackPose(previous, unit, dt, substep = 0) {
  if (unit.attack) {
    const { t, duration } = unit.attack;
    // Follow the fractional tick on faster displays. Keep part of the
    // last draw in reserve until the simulation confirms the release.
    const remaining = t - Math.min(substep, t * .5);
    return { charge:clamp(1 - remaining / duration, 0, 1), recovery:0, attackWeight:1 };
  }
  if (unit.attackRecovery > 0) {
    return { charge:0, recovery:clamp((unit.attackRecovery - substep) / .24, 0, 1), attackWeight:1 };
  }
  if (previous?.recovery > 0) {
    const recovery = previous.recovery - dt / .24;
    return recovery > 0 ? { ...previous, recovery } : null;
  }
  if (previous?.charge > 0) {
    const attackWeight = previous.attackWeight - dt / .11;
    return attackWeight > 0 ? { ...previous, attackWeight } : null;
  }
  return null;
}

export function applyHeroLegPose(limbs, legs, facingSign = 1) {
  function apply(node, footPose) {
    if (!node) return;
    if (!restPose.has(node)) restPose.set(node, { y: node.position.y, pitch: node.rotation.x });
    const rest = restPose.get(node);
    node.rotation.x = rest.pitch + footPose.pitch * facingSign;
    node.position.y = rest.y + footPose.lift;
  }
  apply(limbs.legL, legs.left);
  apply(limbs.legR, legs.right);
}
