// West always hosts a Briarford room. To test East with the same matchups,
// let a scripted host use the lane policy while recording ordinary host
// inputs. Both partners retain their original difficulty. The simulation
// still sees two human seats, exactly like a private opposing pair.
import assert from 'node:assert/strict';
import { fieldTeam } from '../src/briarford.js';
import { commandLaneComputer } from '../src/lane-computer.js';
import { guestCommand } from '../src/multiplayer-command.js';

export function eastRoom(lineup, difficulty) {
  const [guest, partner, host, rival] = lineup;
  const room = fieldTeam([host.k, guest.k], difficulty, true);
  return [room[0], { ...rival, team:0 }, room[2], { ...partner, team:1 }];
}

export function issuePilotOrder(game, seat, command) {
  const input = { ...command, p:seat };
  const order = seat ? guestCommand(input, seat, game.heroes.length, game) : input;
  assert.ok(order, 'Guest rejected ' + JSON.stringify(command));
  game.exec(order);
}

export function scriptedHost(game, difficulty) {
  const cadence = difficulty === 'casual' ? 45 : difficulty === 'brutal' ? 9 : 15;
  // Only the policy sees this view. Keep the actual computerSeats and
  // command recording untouched so a replay needs no script to run.
  const view = Object.create(game);
  view.computerSeats = { ...game.computerSeats, 0:difficulty };
  view.exec = command => game.exec(command);
  return () => {
    if (game.steps % cadence === 0) commandLaneComputer(view, 0);
  };
}
