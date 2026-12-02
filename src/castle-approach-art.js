// Authored Castle variants already draw their approach surfaces against their
// own gates. The inherited study streets predate those walls.
const APPROACH_ART = new Map([
  ['played-SW', 'pearlBell'],
  ['P07', 'emberVault'],
  ['P14', 'siphonCrown'],
  ['P17', 'mourningLoom'],
  ['P19', 'lanternWhale'],
  ['P25', 'blueLung'],
  ['played-south-central', 'wickOak'],
  ['defended-river-fortress', 'heronFerry'],
  ['defended-east-shelf', 'prismShelf'],
]);

export function hasAuthoredApproachArt(game, referenceId) {
  const variant = APPROACH_ART.get(referenceId);
  return variant !== undefined && game[variant] === true;
}
