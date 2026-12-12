// Crowds amplify tiny engine-specific differences in movement calculations,
// and a shot or spell's origin is hashed and used again on impact. Use the
// same binary grid for both. Round before checking movement collisions.
// Daily Siege has its own replay version and keeps the original precision.
const GRID = 2 ** 20;
export function simulationCoordinate(value, preservePrecision) {
  return preservePrecision ? value : Math.round(value * GRID) / GRID;
}
