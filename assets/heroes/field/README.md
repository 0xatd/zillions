# Hall battle clips

These twenty staged encounters were recorded from Zillions in December
2026. Each uses the original Briarford models, field animation, combat
effects, HUD labels and synthesized game audio. The camera, starting
positions and spell order were chosen to show one combination at a time.

Open the Hall and choose **In battle** to watch. The browser requests
one file on demand. A player can slow it down, scrub and replay it.
The Hall releases the video when the player closes it.

## Updating a clip

- Name the MP4 after the existing hero key in `src/config.js`. Get its
  public character name from `bannerName` in `src/briarford.js`.
- Check the action against the visible spells, caster and target. Update
  `src/hero-films.js` when the move sequence or description changes.
- Export 896 × 504 at 30 frames per second with H.264, 4:2:0 chroma and
  stereo AAC. Put the MP4 index at the start for progressive playback.
- Use `node scripts/hero-films-browser.mjs` to check loading, captions,
  speed, audio and teardown. Review both a phone and a desktop layout.
- Keep the recording independent from simulation and replay storage.
  The clip illustrates the moves. Practice and live matches use the
  current ability definitions.
