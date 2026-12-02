// Keyed offsets for the existing rigid armor pivots. Both arms share one
// pitch so the support hand tracks the rifle through the shot.
import { clamp, lerp } from './utils.js';

const channels = ['y', 'z', 'pitch', 'roll', 'armPitch'];
export const RYKUS_THIGH = .36;
export const RYKUS_SHIN = .24;
const STANCE = .60;
const aim = [
  [0,    0,      0,     0,     0,       0],
  [.35, -.015,   .02,   .045, -.015,   -.09],
  [.75, -.065,   .075,  .13,  -.04,    -.17],
  [1,   -.07,    .095,  .15,  -.045,   -.18],
];
const recoil = [
  [0,   -.035,  -.17,  -.26,   .07,     .24],
  [.17, -.02,   -.13,  -.21,   .055,    .18],
  [.42, -.035,   .012,  .07,  -.018,   -.09],
  [.68, -.012,   .035,  .055, -.012,   -.04],
  [1,    0,      0,     0,     0,       0],
];
const railRecoil = [
  [0,    .035,  -.23,  -.40,   .075,    .32],
  [.16,  .025,  -.19,  -.31,   .06,     .24],
  [.48, -.045,  -.045, -.09,   .025,    .02],
  [.74, -.035,   .03,   .065, -.012,   -.08],
  [1,    0,      0,     0,     0,       0],
];

export function rykusRiflePose(phase, progress) {
  const sequence = phase === 'aim' ? aim : phase === 'rail' ? railRecoil : recoil;
  const t = clamp(progress, 0, 1);
  const index = sequence.findIndex((key, i) => i > 0 && t <= key[0]);
  const from = sequence[index - 1], to = sequence[index];
  const blend = (t - from[0]) / (to[0] - from[0]);
  const ease = blend * blend * (3 - 2 * blend);
  return Object.fromEntries(channels.map((name, i) => [name, lerp(from[i + 1], to[i + 1], ease)]));
}

// The chest counterturns the stride while the two hands keep their authored
// spacing on the held rifle. Walk weight goes to zero for committed combat.
export function rykusCarryPose(gait, { combat = false, reduced = false } = {}) {
  const weight = combat ? 0 : (gait?.blend || 0) * (reduced ? .5 : 1);
  const phase = (gait?.phase || 0) * Math.PI * 2;
  const transfer = Math.sin(phase);
  const footfall = Math.cos(phase * 2 - .5);
  return {
    y: weight * (.028 * footfall - .022),
    z: weight * .048 * footfall,
    pitch: weight * (.065 + .07 * footfall),
    yaw: weight * .22 * transfer,
    roll: weight * (-.115 * transfer + (gait?.bank || 0) * .35),
  };
}

// In model space the hips are at y=.72 and the soles at y=0. Move the
// ankle along a level support arc, then lift and roll the boot in swing.
export function rykusWalkPose(gait, reduced = false) {
  const weight = clamp(gait.blend, 0, 1) * (reduced ? .48 : 1);
  const phase = gait.phase;
  const settle = .5 + .5 * Math.cos((phase - .05) * Math.PI * 4);
  const drop = weight * (.080 + .035 * settle);
  function leg(step) {
    const planted = step < STANCE;
    const progress = planted ? step / STANCE : (step - STANCE) / (1 - STANCE);
    const forward = weight * .30 * (planted ? 1 - 2 * progress : -Math.cos(Math.PI * progress));
    const lift = planted ? 0 : Math.sin(Math.PI * progress) ** 1.5 * .17 * weight;
    const down = RYKUS_THIGH + RYKUS_SHIN - drop - lift;
    const length = clamp(Math.hypot(forward, down), RYKUS_THIGH - RYKUS_SHIN, RYKUS_THIGH + RYKUS_SHIN);
    const hipOffset = Math.acos(clamp((RYKUS_THIGH ** 2 + length ** 2 - RYKUS_SHIN ** 2) / (2 * RYKUS_THIGH * length), -1, 1));
    const bend = Math.acos(clamp((length ** 2 - RYKUS_THIGH ** 2 - RYKUS_SHIN ** 2) / (2 * RYKUS_THIGH * RYKUS_SHIN), -1, 1));
    const hip = Math.atan2(forward, down) + hipOffset;
    const boot = planted ? 0 : -.36 * Math.sin(2 * Math.PI * progress) * weight;
    return { hip, knee: -bend, ankle: boot - hip + bend };
  }
  return { drop, left: leg(phase), right: leg((phase + .5) % 1) };
}
