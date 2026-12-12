import { visibleInFog } from './fog-of-war.js';

// This roster check is separate from the app's room, replay and reward guards.
// A human guest, even one who has disconnected, is never replaced by a bot.
export function isBotSiege(game) {
  const lineup = game?.heroSetups;
  return !!(game?.castleBotsV2 && game.commanderBases && lineup?.length > 1
    && !lineup[0].computer && lineup.slice(1).every(hero => hero.computer));
}

export function botSiegeResult(game, won, seat = 0) {
  if (game.conquest) {
    const side = game.castleRelations.sides[seat];
    const { captures, reinforcements } = game.conquest;
    return {
      mode: '2 vs 2', outcome: !game.castleRelations.alive ? 'Both Keeps fell.'
        : won ? 'Your team took the enemy Keep.' : 'Your Keep fell. Retake outposts to cut off reinforcements.',
      stats: [['Posts captured', captures[side]], ['Troops from posts', reinforcements[side]]],
      roster: game.heroes.map((hero, p) => ({
        name: hero.def.name, difficulty: game.computerSeats[p],
        label: p === seat ? 'You' : game.castleRelations.sides[p] === side ? 'Ally' : 'Rival',
        team: game.castleRelations.sides[p] + 1,
        status: [hero.heroKills, hero.heroDeaths, hero.heroAssists].map(n => n || 0).join(' / '),
      })),
    };
  }
  const sides = game.castleRelations;
  const roster = game.heroes.map((hero, p) => {
    // hqFor falls back to a held outpost, which can keep a commander in play.
    const home = game.hqFor(p);
    const alive = !sides || !!(sides.alive & (1 << p));
    const structure = home?.kind === 'hq' ? 'Keep' : 'Outpost';
    return {
      name: hero.def.name, difficulty: game.computerSeats[p],
      team: sides ? sides.sides[p] + 1 : null, alive,
      status: !alive ? 'Eliminated' : home ? `${structure} ${Math.ceil(100 * home.hp / home.maxHp)}% HP`
        : game.commanderBases[p].crew ? 'Keep lost' : 'No Keep',
    };
  });
  if (!sides) {
    const fronts = game.nests.filter(n => !n.offMap);
    return {
      mode: 'Defend together', roster,
      outcome: won ? 'Your team broke every front and defeated the Regent.' : 'Your team lost every Keep and outpost.',
      stats: [
        ['Fronts broken', `${fronts.filter(n => !n.alive).length}/${fronts.length}`],
        ['Team kills', game.stats.kills],
      ],
    };
  }

  // The sim awards a win only to surviving commanders, even when the last
  // remaining side includes a fallen player's allies.
  const team = roster.filter(row => row.team === roster[0].team);
  const rivals = roster.filter(row => row.team !== roster[0].team);
  const left = team.filter(row => row.alive).length;
  const outcome = !sides.alive ? 'No commander held a Keep or outpost.'
    : won ? 'Your team was the last one standing.'
    : left ? 'You were eliminated. Your allies held the field.'
    : 'Your team lost every Keep and outpost.';
  return {
    mode: 'Team battle', roster, outcome,
    stats: [
      ['Team survivors', `${left}/${team.length}`],
      ['Rivals out', `${rivals.filter(row => !row.alive).length}/${rivals.length}`],
    ],
  };
}

// A main Keep and an outpost both emit expansionLost. Only outposts carry
// expansionSite. Do not disclose positions, or replace the final result.
export function botBaseLoss(game, event, vision = []) {
  if (game.over) return null;
  const p = event.player, sides = game.castleRelations;
  const ally = !sides || sides.sides[p] === sides.sides[0];
  const home = game.hqFor(p);
  const outpost = event.expansionSite != null;
  if (outpost && home) return null;
  // Eliminations are public. A surviving rival's Keep loss is only visible
  // to a commander who can see the fallen site.
  if (!ally && (sides.alive & (1 << p))) {
    const site = game.map?.sites?.[event.site];
    if (!site || !visibleInFog(vision, site.x, site.z)) return null;
  }
  const owner = !p ? 'Your' : `${ally ? 'Ally' : 'Rival'} ${game.heroes[p].def.name}’s`;
  const loss = `${owner} ${outpost ? 'last outpost' : 'Keep'} fell.`;
  const detail = home ? 'An outpost still stands.'
    : sides ? (p ? 'Commander eliminated.' : 'You are out of the battle.')
    : p ? '' : 'Claim a ruin to rebuild.';
  return { text: [loss, detail].filter(Boolean).join(' '), kind: ally ? 'bad' : 'good' };
}
