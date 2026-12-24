# Eight Names

Bess returns for her sister aboard the Magpie. The pursuit forces Rill to decide who gets a place in the longboat. The film runs 900 frames at 24 fps. The ten silent H.264 clips use 1440 × 720 pixels in game. [Blender production files](../../../tools/art/magpie/) generate the 1600 × 800 master.

[The player](../../../src/crown/film-motion.js) preloads one clip ahead. [The mixer](../../../src/crown/film-audio.js) starts the voice, orchestra and effects against the same edit points. Keeping them separate allows the music preference, mute, pause and next-line commands to work across the cut. The dialogue is synthetic. [Voice credits and takes](../../audio/last-door/README.md) cover every companion.

- `strings.mp3` carries the original 37.5-second orchestral score. Rill’s theme begins on flute, becomes a horn call during the chase and returns over harp when she talks about her father.
- `weather.mp3` carries surf, wood, rain, wind and the fall of the mast. Impact lands at frame 834. The weather remains audible with the music off.

### Recording credits

The score uses individual [VS Chamber Orchestra 2 Community Edition](https://versilian-studios.com/vsco-community/) notes, recorded by Sam Gossner and Simon Dalzell, sample cutting by Elan Hickler. The [sample library](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e) is released under CC0. The 261 note and percussion events, their musical phrases, orchestration and timings are original to the chase.

The effects combine synthesized wind, rain patter, cloth, impacts and resonances with cuts from the following CC0 recordings.

- [Sea and river wave sounds](https://opengameart.org/content/sea-and-river-wave-sounds) by RandomMind
- [Tree Creaking](https://opengameart.org/content/tree-creaking) by Department64, cleaned by AntumDeluge
- [35 wooden cracks, hits and destructions](https://opengameart.org/content/35-wooden-crackshitsdestructions) by Independent.nu, submitted by qubodup
- [Rain and thunders](https://opengameart.org/content/rain-and-thunders) by kindland
