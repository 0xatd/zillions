// Exact landmark positions from the authored perimeter. Shared by the 3D
// gate art and map labels so alternate founding sites stay consistent.
export function cinderGateLandmarks(plots) {
  const keep = plots.find(plot => plot.kind === 'hq');
  const perimeter = keep?.plan?.perimeters?.find(ring => ring.kind === 'base');
  if (!perimeter) return [];

  const arch = new Set(perimeter.tiles.filter(tile => tile.kind === 'gate')
    .map(tile => `${tile.x}:${tile.z}`));
  const gates = plots.filter(plot => plot.gate && arch.has(plot.gate.join(':')))
    .sort((a, b) => a.gate[0] - b.gate[0] || a.id - b.id);
  const west = gates[0];
  const east = gates.at(-1);
  if (!west || west === east) return [];

  return [[west, 'west'], [east, 'east']].map(([plot, side]) => ({
    side, plotId: plot.id, x: plot.gate[0] + 0.5, z: plot.gate[1] + 0.5,
  }));
}
