// Night surges. On a level whose kit swarm rules name `night`, every other
// surge wave (the first, third, ...) comes in the dark: the hold's light
// drains over a few seconds (nightLevel, 0..1) and, while the bugs press the
// walls, the towers pop flares over the worst press. Sim state, snapshotted,
// so every peer and every replay puts the flares in the same places; the
// renderer turns nightLevel into darkness and searchlights, and each flare
// into a light. Pure sim: no RNG, no renderer.
import { swarmRules, pileHeight } from './swarm.js';
import { waveTypeAt } from './wall-kit.js';

const nightRules = (g) => (g.mode === 'survival' ? swarmRules(g)?.night : null) || null;

// Is wave n a night surge? The surges in the plan alternate night and dusk,
// starting with night.
export function nightSurge(g, n) {
  const R = nightRules(g);
  if (!R || n <= 0 || !waveTypeAt(g, n)?.surround) return false;
  let ord = 0;
  for (let k = 1; k < n; k++) if (waveTypeAt(g, k)?.surround) ord++;
  return ord % (R.every || 2) === 0;
}

export function updateNight(g, dt) {
  const R = nightRules(g);
  if (!R) return;
  if (g._nightWave !== g.waveNo) { g._nightWave = g.waveNo; g._nightOn = nightSurge(g, g.waveNo); }
  const want = g._nightOn ? 1 : 0;
  const lv = g.nightLevel || 0;
  g.nightLevel = want > lv ? Math.min(1, lv + dt / R.fade) : Math.max(0, lv - dt / R.fade);
  // Flares: burn out, and while it is dark a new one goes up over the
  // highest heap on a wall every flareEvery seconds.
  if (g.flares?.length) g.flares = g.flares.filter((f) => g.time - f.t < R.flareLife);
  if (g.nightLevel < 0.5) return;
  g._flareT = (g._flareT ?? R.flareEvery) - dt;
  if (g._flareT > 0) return;
  g._flareT = R.flareEvery;
  const N = g.map.size, keys = new Set([...(g.ladders?.keys() || []), ...(g._press?.keys() || [])]);
  let best = -1, bh = 0.6;
  for (const k of [...keys].sort((a, b) => a - b)) { const h = pileHeight(g, k); if (h > bh) { bh = h; best = k; } }
  if (best < 0) return;
  const x = best % N + 0.5, z = ((best / N) | 0) + 0.5;
  const vx = x - (g.hq?.cx ?? x), vz = z - (g.hq?.cz ?? z), d = Math.hypot(vx, vz) || 1;
  const f = { x: x + vx / d * 2, z: z + vz / d * 2, t: g.time };
  (g.flares ||= []).push(f);
  if (g.flares.length > R.maxFlares) g.flares.shift();
  g.emit?.({ type: 'flare', x: f.x, z: f.z });
}

export const snapNight = (g) => (nightRules(g) ? {
  level: g.nightLevel || 0, wave: g._nightWave ?? null, on: !!g._nightOn, flareT: g._flareT ?? null,
  flares: (g.flares || []).map((f) => [f.x, f.z, f.t]),
} : null);
export function restoreNight(g, s) {
  if (!s) return;
  g.nightLevel = s.level; g._nightWave = s.wave ?? undefined; g._nightOn = s.on;
  g._flareT = s.flareT ?? undefined;
  g.flares = (s.flares || []).map(([x, z, t]) => ({ x, z, t }));
}
