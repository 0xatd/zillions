// A collection is a suggested order, independent of room rules and account progress.
const practice = {
  campaign: 'Protect your Keep while your troops push.',
  'iron-rain': 'Shift reserves to a front under pressure.',
  outposts: 'Escort a wave to the enemy Keep.',
  labyrinth: 'Dodge heavy hits and aim spells between attacks.',
  survival: 'Spot a weak lane and reinforce it early.',
};

const routes = [
  ['campaign', 'Sieges', ['Build your first Keep', 'Protect your income', 'Split your defenses', 'Scout the hills', 'Hold the three passes']],
  ['iron-rain', 'Iron Rain', ['Lead a long expedition']],
  ['outposts', 'Twin Outposts', ['Push one lane']],
  ['labyrinth', 'Trials', ['Learn the forks', 'Outrun the pursuit', 'Face the Sunless King']],
  ['survival', 'Survival', ['Build from scratch', 'Hold four gates', 'Guard the crossings']],
];

export function scenarioCollections(maps) {
  const groups = new Map(routes.map(([id]) => [id, []]));
  const other = [];
  for (const map of maps) {
    const key = map.laneRules ? 'outposts' : map.mode === 'campaign'
      ? map.rulesets ? 'iron-rain' : map.id.startsWith('campaign-') ? 'campaign' : null
      : map.mode;
    (groups.get(key) || other).push(map);
  }
  const ordered = routes.flatMap(([key, title, roles]) => {
    const group = groups.get(key);
    return group.map((map, index) => ({ ...map,
      route: { key, title, practice: practice[key], role: roles[index], number: index + 1, total: group.length },
    }));
  });
  return [...ordered, ...other];
}

// The alternate chamber of each fork is sealed only when the hero enters
// a room. The denominator should be stable before and after either choice.
export function trialProgress(game) {
  const rooms = game.map.labyrinthLayout?.encounters || [];
  const total = rooms.length
    ? new Set(rooms.map(room => room.choice || room.key)).size
    : game.nests.filter(nest => !nest.offMap).length;
  return { total, cleared: game.nests.filter(nest => !nest.offMap && !nest.alive).length };
}

// A local attempt has one player. Preserve the recorded bot seats, and
// give other human seats to computers explicitly rather than abandon them.
export function seedLineup(spec) {
  return spec.leaders.map((leader, i) => {
    const seat = typeof leader === 'string' ? { k: leader } : structuredClone(leader);
    delete seat.human;
    if (i === 0) delete seat.computer;
    else seat.computer ||= spec.difficulty;
    return seat;
  });
}
