// A predictable first match, then a different paired threat at the player's
// request. Keep the player's ally, skip duplicate heroes and record the
// actual lineup in heroSetups so rematches and replays never reroll a team.
const pairs = [
  ['tiger','turtle'],
  ['tynor','axe'],
  ['scott','aaron'],
  ['sven','danny'],
  ['alexander','john'],
  ['nightshed','lina'],
  ['rowan','corvin'],
  ['iska','torren'],
  ['kesh','vesper'],
];

export function nextRivals(game) {
  if (!game?.conquest || !game.heroSetups?.length ||
    ![1,2,3].every(seat => game.computerSeats?.[seat])) return null;
  const [player, partner, first, second] = game.heroKeys;
  const start = pairs.findIndex(([a,b])=>a === first && b === second);
  for (let offset = 1; offset <= pairs.length; offset++) {
    const pair = pairs[(start + offset) % pairs.length];
    if (pair.some(key => [player, partner, first, second].includes(key))) continue;
    return game.heroSetups.map((entry,i) => i < 2 ? { ...entry } : { ...entry, k:pair[i-2] });
  }
  return null;
}
