# Off-screen hero indicator — 2026-11-29

Builds on #172 (`fa439eb` "In-match guidance: find the flag, keep the camera on the hero, readable minimap"), which added the Space / K recenter, the Hero button and the camera clamp. This adds the missing piece: when the hero is off-screen, a chip on the screen edge points at them and says how far they are.

## What changed

- `src/hero-indicator.js`: pure placement math (`heroIndicator`, `tilesLabel`). It takes the hero's normalized device coordinates and returns the chip's `{ x, y, angle, tiles }` clamped to a rectangle just inside the viewport, or `null` while the hero is on screen. A hero behind the camera projects mirrored, so the direction is flipped back.
- `#hero-indicator` button (shell markup, `style.css`, `ui.setHeroIndicator`): one fixed element moved with `transform` only. Text, title and arrow update only when the rounded distance or the angle changes, so a steady camera writes nothing.
- `main.js`: `_updateHeroIndicator()` runs every frame right after `_updateCamera`. `_hudInsets()` reads the command bar's real top edge once per viewport size so the chip clears it; the side lanes are 72px so the chip is not clipped.
- Clicking the chip calls the same `_centerOnHero()` path as Space and the Hero button. It works both unlocked (normal click) and under pointer lock (the lock's virtual cursor dispatches the click).
- Hidden when the hero is on screen or dead, during the mission intro, pause, end screen or replay, and for spectators.

## Verification

- `tests/hero-indicator.test.mjs` (8 cases): on screen → `null`, each edge, inset clearance, behind-camera flip, label pluralisation, tiny viewport.
- `npm test`: 413 pass, 0 fail.
- Browser (Chromium, 1440×900, static server on the worktree): Barrow Hills (campaign level 4) and Trial of the Howling Depth (Labyrinth 9001). With the camera panned 59–102 tiles from the hero the chip appears on the correct edge, points at the hero and shows the distance in tiles. A real click and a pointer-locked virtual-cursor click both recenter the camera and hide the chip. No console errors; only the known `KHR_parallel_shader_compile` warning.
- Shots: "before" is `main` in the same match with the same camera focus; "after" is this branch. The Labyrinth pose puts the hero behind the camera plane (NDC z > 1), which exercises the mirrored-projection flip.

| Scene | before (main) | after |
|---|---|---|
| Labyrinth, hero 102 tiles south | before-labyrinth-hero-south.webp | after-labyrinth-hero-south.webp |
| Barrow Hills, hero 59 tiles west | before-barrow-hills-hero-west.webp | after-barrow-hills-hero-west.webp |
| Barrow Hills, hero 67 tiles south-east | before-barrow-hills-hero-southeast.webp | after-barrow-hills-hero-southeast.webp |

Side by side: before-after-labyrinth.webp, before-after-barrow-hills.webp. Also after-labyrinth-hero-on-screen.webp (chip hidden while the hero is visible) and after-*-clicked-recentered.webp (after clicking the chip).

## Deliberate limits

- Only the desktop layout was checked. Narrow viewports fall back to the CSS variable estimate for the command bar height.
- This does not replace the camera clamp from #172; it only tells the player where the hero went.
