# The Last Door

These original December 2026 WebPs were created with the built-in image generator. The [art direction](../../docs/art-direction.md) covers the visual match between the illustrated and playable scenes.

- Use `cover` and `faces` together. Fen and Pell occupy the first row of the portraits, Nix and Vesper the second.
- `book-1`, `lockup`, `chains` and `door` are 3 × 3 grids. `src/crown/chronicle.js` selects a row for each scene and shares the crops between the story and the game.
- `spells` is a 3 × 2 grid. `treasure` is a 4 × 3 grid. Preserve tile order and check the smallest ability icons and the largest shop previews.
- `moss`, `road` and `floor` supply terrain color. The renderer draws paths, wear, highlights and markings for the current room.

Run `node scripts/crown-style-review.mjs` after a change. Inspect the PNG alongside the scene in motion.
