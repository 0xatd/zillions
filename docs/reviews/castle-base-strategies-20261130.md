# Castle base choices — measured opening tradeoffs

The same registered sites and terrain now support six Zillions playstyles. The new-game plan positions existing guns, camps and mills according to the *actual walkable frontage*, not a hidden multiplier. All start with the same gold. The island uses two dry shoulders near the ford. Compact sites keep their real capacity. A short survey cue is shown as the hero approaches. Old saves retain the original assignments.

## Reproduce
Run `node scripts/castle-strategy-audit.mjs`. For each site, found the keep and fill every available plot. Starting gold is measured before filling; completed builds are a controlled comparison, not a claim that the player bought them immediately. Measure walking steps to mills and camp doors with building collision active. On each sampled frontier place a stationary test walker and run the normal tower update; count which tier-one watchtowers shoot. For four signature sites, run the actual hero movement/collision/pathfinding at five tiles/sec to each sample. This isolates a frontage; it neither reproduces original Warcraft waves nor claims all possible attacks approach there.

|Site|Opening|Buildable cells within 18|Fitted plots|Mill door steps|Sampled direction: walk steps / firing guns / hero seconds if timed|
|--|--|--:|--:|--|--|
|played-SE|fan|554|19|8, 10|east: 27 / 1; northwest: 41 / 0|
|played-south|expansion|891|19|24, 25|northeast: 36 / 0; northwest: 41 / 0|
|P01|ford|614|19|19, 15|south: 15 / 2 / 2.7s|
|P02|split|339|19|10, 4|northeast: 40 / 0; southeast: 31 / 2|
|P03|fan|661|19|12, 13|northwest: 35 / 0; south: 20 / 0|
|P04|expansion|841|19|24, 25|northwest: 35 / 0; east: 31 / 0|
|P05|split|631|19|13, 19|southwest: 34 / 1; southeast: 29 / 1|
|P06|switchback|817|19|19, 19|southwest: 86 / 0 / 13.9s; southeast: 27 / 1 / 4.6s|
|P07|expansion|819|19|24, 24|south: 21 / 2; northeast: 34 / 0|
|P08|expansion|802|19|24, 25|west: 24 / 0; northeast: 41 / 0|
|P09|split|541|19|11, 15|west: 30 / 2 / 4.4s; south: 21 / 2 / 3.4s|
|P10|fan|707|19|14, 12|southeast: 29 / 0; northwest: 100 / 0|
|P11|split|693|19|18, 14|east: 31 / 2; south: 65 / 0|
|P12|expansion|791|19|24, 25|northwest: 32 / 3; northeast: 36 / 0|
|P13|switchback|696|19|12, 9|east: 88 / 2; northwest: 36 / 1|
|P14|fan|608|19|13, 14|north: 31 / 0; south: 25 / 0|
|P15|split|928|19|19, 18|south: 17 / 2; northeast: 39 / 0|
|P16|fan|565|19|19, 8|southwest: 32 / 0; northwest: 37 / 0|
|P17|expansion|855|19|24, 25|east: 30 / 0; northwest: 40 / 0|
|P19|expansion|957|19|24, 25|east: 25 / 2; northwest: 36 / 0|
|P20|fan|653|19|9, 11|west: 22 / 0; north: 27 / 0|
|P21|split|511|19|18, 14|northeast: 60 / 0; southwest: 28 / 1|
|P22|split|752|19|11, 8|east: 26 / 1; north: 26 / 2|
|P23|screen|600|19|12, 9|northwest: 33 / 1|
|played-SW|fan|661|19|9, 8|northwest: 39 / 1; south: 19 / 0|
|played-south-central|screen|375|19|6, 7|north: 31 / 4 / 5.1s|
|defended-river-fortress|fan|644|19|13, 13|west: 45 / 1; northeast: 35 / 0|
|defended-east-shelf|split|730|19|18, 14|south: 25 / 1; northeast: 35 / 1|
|defended-west-cove|fan|713|19|11, 8|northwest: 36 / 0; east: 27 / 0|
|P25|expansion|861|19|24, 25|southwest: 30 / 0; east: 24 / 0|
|P26|expansion|836|19|25, 19|south: 25 / 0; northeast: 34 / 0|
|P27|split|532|19|20, 9|southwest: 36 / 0; northwest: 50 / 0|
|P18|fan|490|19|18, 14|south: 22 / 0; east: 104 / 0|

These results use the *combined* shoreline and relief. The previous west island pad was 10.124 tiles from the ford probe, outside the standard watchtower’s ten-tile range. New island saves fit both pads on legal dry ground within range; old save versions retain their placements.
