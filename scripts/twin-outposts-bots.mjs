// Local AI-vs-AI playback of the playable Twin Outposts Computer Duel.
import { Game } from '../src/game.js';
import { SIM_DT, levelById } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import { LANE_DUEL_ID } from '../src/lane-test.js';
import { castleSideResult } from '../src/castle-relations.js';
import { commandLaneComputer } from '../src/lane-computer.js';

const seconds = Number(process.argv[2] || 600);
if (!Number.isFinite(seconds) || seconds <= 0 || seconds > 1800) throw Error('Use a time limit from 1 to 1800 seconds.');
const names = process.argv.includes('--swap') ? ['Draco', 'Rykus'] : ['Rykus', 'Draco'];
const level = levelById(LANE_DUEL_ID);
const map = new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests });
const game = new Game(map, 'normal', names.map(name => name === 'Rykus' ? 'sniper' : 'draco'), null, level.id);
const keepPeakLoss = [0, 0];
const startingKeepHealth = names.map((_, seat) => game.hqFor(seat).maxHp);
const totalSteps = Math.round(seconds / SIM_DT);
for (let tick = 0; tick < totalSteps && !game.over; tick++) {
  if (tick % 15 === 0) {
    commandLaneComputer(game, 0);
  }
  game.update(SIM_DT);
  names.forEach((_, seat) => {
    const keep = game.hqFor(seat);
    keepPeakLoss[seat] = Math.max(keepPeakLoss[seat], 1 - (keep ? keep.hp / keep.maxHp : 0));
  });
  game.events.length = 0;
}
const outcome = castleSideResult(game.castleRelations);
console.log(JSON.stringify({
  gameSeconds: Number(game.time.toFixed(2)),
  result: outcome ? (outcome.draw ? 'draw' : 'keep destroyed') : 'time limit',
  winner: outcome && !outcome.draw ? names[outcome.winners[0]] : null,
  sides: names.map((name, seat) => ({
    name,
    keepHp: Math.round(game.hqFor(seat)?.hp || 0),
    keepMaxHp: game.hqFor(seat)?.maxHp ?? startingKeepHealth[seat],
    keepPeakLoss: Number(keepPeakLoss[seat].toFixed(3)),
    troops: game.units.filter(unit => !unit.dead && !unit.hero && unit.ownerSeat === seat).length,
  })),
}, null, 2));
