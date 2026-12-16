# The Last Door

The original Highmere illustrations were created with the built-in image generator. The [art direction](../../docs/art-direction.md) covers the visual match between the illustrated and playable scenes.

- Use `cover` and `faces` together. Fen and Pell occupy the first row of the portraits, Nix and Vesper the second.
- `book-1`, `lockup`, `chains` and `door` are 3 × 3 grids. `src/crown/chronicle.js` selects individual detail panels and shares the crops between the story and the game.
- `watchman` is the brown-eyed title treatment. `reels/` contains 2 × 2 sheets of widescreen illustrations. The prologue, prison, shipwreck and four dawns use the same designs in the book, campaign and film. The Magpie has crimson sails, a gold bird and a black hull. Rill puts on her tricorn for the voyage.
- Read `reels/mark` from left to right, top row first. Use the same index for the portrait, camp, and film. The gameplay model follows the same eye progression.
- `spells` is a 3 × 2 grid. `treasure` is a 4 × 3 grid. Preserve tile order and check the smallest ability icons and the largest shop previews.
- `moss`, `road` and `floor` supply terrain color. `shore` is a complete top-down ground texture aligned with the campfire and the northern idol. The renderer draws paths, wear, highlights and markings for the current room.

Run `node scripts/crown-style-review.mjs` after a change. Inspect the PNG alongside the scene in motion.
