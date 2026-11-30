# Sniper hero facing and dark back — 2026-11-29

Live-site report while playing Sniper (Rykus, `assets/art-marines/hero_sniper.glb`): the hero walks
backwards (the model faces away from its travel direction) and the camera-facing side is almost black.
Tynor and Draco share both defects; the suit-pipeline heroes (Scott and the other six) are correct.

## Root cause

- **Facing.** The TRELLIS.2 exports (`hero_sniper`, `hero_tynor`, `hero_draco`, and their `_lod1`
  files) are authored with −Z forward: `socket_muzzle` sits at z = −0.83 in `asset_root` space and
  the weapon is on the −Z side. The suit exports face +Z (`muzzle` z = +0.425, `socket_muzzle`
  z = +0.635). The runtime sets `mesh.rotation.y = atan2(dx, dz)`, which points local +Z along the
  travel direction, so the TRELLIS heroes faced backwards everywhere. Only the title stage had
  compensated (`backFacing` + a `Math.PI` yaw) and the preview camera had its own `Math.PI` patch.
- **Dark back.** Each TRELLIS GLB ships a 2048² normal map that is not a tangent-space map: over
  the UV islands its blue channel averages nz ≈ 0 (a tangent-space map averages ≈ +0.9) and its Z
  sign tracks the *negative* of the geometric normal (back-facing vertices: 74% have nz < 0;
  up-facing: 72%). On Medium/High the map perturbs the shading normals inward. Measured on the
  game light rig with the Standard material: dropping it raises mean figure luminance 10–19% and
  removes 5–9 points of near-black pixels (Sniper front 48.5→57.6, 27%→17% black; Tynor front
  41.6→48.8, 36%→27%). Scott (no normal map) is the control and does not move.

## Fix

- `src/marine-hero-art.js`: `MARINE_HERO_FORWARD_Z` declares each hero GLB's forward axis
  (`sniper`, `tynor`, `draco` = −1; everything else +1) and `MARINE_HERO_DROP_NORMAL_MAP` lists the
  three bad bakes. `marineHeroFacingYaw(name)` and `marineHeroDropsNormalMap(name)` are pure.
- `src/assets.js`: `adoptTemplate` bakes `root.rotation.y = marineHeroFacingYaw(heroName)` into the
  marine template so every clone (battlefield, title stage, Armory, previews) faces +Z, and drops
  the bad normal map on every tier — on the `MeshStandardMaterial` the GLB ships (Medium/High) and
  again in `applyMarineHeroMaterial` (Lambert path).
- `src/main.js`: the two title-stage hacks (`backFacing` yaw and the two-handed preview `Math.PI`)
  are removed; the title hero and preview camera now treat every marine hero like Scott.
- The GLB files are not edited and no assets change.

## Verification

- `tests/marine-hero-facing.test.mjs` reads every marine hero GLB (13 files), evaluates the node
  transforms, and asserts `socket_muzzle` is at +Z after the declared loader yaw. Flipping the
  sniper entry to +1 fails with `socket_muzzle sits at z=-1.334 but the loader declares forward
  Z=1`. The suite also pins the drop list, the loader wiring (drop before the PBR branch), and the
  removal of the title-stage patches.
- In a real browser (High tier, Standard material, deterministic camera) the `socket_muzzle` world
  offset dotted with the travel direction is +0.88…+0.98 in all four directions after the fix and
  −0.87…−0.91 before. Scott is unchanged (−0.53 north, +0.53 south) and has no normal map before or
  after. After the fix no material on the hero carries a normal map at the Low or High tier.
- `before-after-grid.webp` (and the four single crops) were taken at the same camera distance
  with the HUD hidden, before and after, walking north (away) and south (toward the camera).
  Before: front visible when walking away, dark backpack when walking toward the camera.
  After: backpack visible and lit when walking away, lit front when walking toward the camera.
