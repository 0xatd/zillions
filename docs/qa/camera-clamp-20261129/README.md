# Camera clamp fix — 2026-11-29

Follow-up to PR #172 (merged as da326c8), which added the camera focus clamp in
`src/main.js _updateCamera` + `src/camera-footprint.js clampViewAxis`. A review of
that merge found three defects; this is the before/after evidence for the fix.

Method: serve the fixed worktree and the `origin/main` code side by side, start
Greenfall Marches (level 1) from the console, pin the pose
(`_cameraPinned=false; _recenter=false; focus.set(..); camYaw; camDist`), hold a
real arrow-key `keydown` for 2–3.5 s, and log `focus` every frame by wrapping
`_updateCamera`. "Pinned" means every later held frame lands within ±0.01 of the
final value. The harness tab has to be in front — a hidden tab throttles rAF to
1 fps and the loop never runs.

## Defect 1 — edge jitter (Greenfall, 780x437, camDist 58, yaw 0, 2 s hold)

| Edge | Build | frames | pinned from frame | held-pinned frames | spread after pin | max step/frame | final |
|---|---|---|---|---|---|---|---|
| West (ArrowLeft) | before | 71 | 70 (never) | 1 | — | — | 36.19–36.38 |
| West | after | 64 | 40 | 24 | 0.009 | 0.003 | 37.168 |
| South (ArrowDown) | before | 64 | 62 (never) | 2 | — | — | 183.67–183.88 |
| South | after | 55 | 29 | 26 | 0.004 | 0.0005 | 182.841 |

Before: `focus` moves ±0.06–0.09 every frame for the whole hold and never
settles. The amplitude tracks the `dt` spread (0.026–0.032 s × 30 tiles/s): the
measurement came from the previous frame's pose (the renderer refreshes
`matrixWorld` only after `_updateCamera` returns), so the bound itself moved by
one pan step every frame. After: the bound comes from the live pose, is
constant, and the focus stops changing the moment it pins.

The pinned values differ because the lagged clamp overshot the bound by a pan
step (west bound 36.45; before sat near 36.3, after at 37.17 — the live-pose
bound there is 37.09, the ground is ~1.7 tiles high at that edge so its
footprint differs slightly from the map centre).

## Defect 3 — far half unreachable when zoomed out

Live extents at camDist 95 on 16:9 are 35/25 at yaw 0 and 63/46 at yaw 45°, under
the new `size/3` cap, so the reach there is unchanged ([36.6, 173.5] at yaw 0 on
both builds). The review's ~46/88 extents need a wider footprint; reproduced with
an ultrawide viewport (2560x800, aspect 3.2, yaw 45°, camDist 95 → extents
93.7 / 68.2):

| Scenario (ultrawide, yaw 45°, camDist 95) | before | after |
|---|---|---|
| Pan west 3.5 s — final focus.x | 92.37 (jitter, spread 0.22) | 67.87 (spread 0.0000) |
| Pan south 3.5 s — final focus.z | 133.31 (spread 0.35; uncapped bound 130.6) | 132.13 (spread 0.0000) |
| Space-recenter on a hero at x=15 — focus.x | 69.9–72.7 (spread 2.8) | 67.87 (spread 0) |

The reachable x-band widens from ~38 tiles ([92.4, 130.6]) to ~64 tiles
([67.9, 132.1]). The recenter row is the second lag failure: with the camera
pinned to the hero, the follow step inflates the lagged extent and the focus
slips past the clamp every frame (2.8 tiles of wander in 15 frames).

Trade-off, stated: at the capped bound a 94-tile-wide view overhangs the map edge
by ~26 tiles in its far corner (`after-ultrawide-recenter-west.webp`, the pale
strip in the top-left corner). Reachability was chosen over a closed edge; 16:9
never hits the cap.

## Defect 2 — no clamp on zero extents

`clampViewAxis(v, 0, 0, size)` returned `v` unchanged (first frame,
non-perspective camera, corner ray missing the ground). It now falls back to
`[pad, size-pad]`; unit-tested in `tests/camera-footprint.test.mjs`. In the
browser the first frame now measures from the posed camera, so zeros only arise
from the degenerate guards.

## Console

0 errors / 0 unhandled rejections in every run, before and after.

## Shots

- `before-west.webp` / `after-west.webp` — camDist 58, west edge, hero parked at the pose so fog clears.
- `before-south.webp` / `after-south.webp` — same, south edge.
- `before-ultrawide-yaw45-95-west.webp` / `after-ultrawide-yaw45-95-west.webp` — pan west at the ultrawide zoomed-out pose.
- `before-ultrawide-recenter-west.webp` / `after-ultrawide-recenter-west.webp` — Space-recenter on a hero at x=15, same pose.
