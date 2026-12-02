// Keyed offsets for the existing rigid armor pivots. Both arms share one
// pitch so the support hand tracks the rifle through the shot.
import { clamp, lerp } from './utils.js';

const channels = ['y', 'z', 'pitch', 'roll', 'armPitch'];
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
